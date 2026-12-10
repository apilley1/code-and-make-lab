// Robot Ready: 3D scene (three.js + urdf-loader), blocks, tray, bump checks and gripping.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import URDFLoader from '../vendor/urdf-loader/URDFLoader.js';
import {
  JOINTS, BASE_Z, GRIP_POINT, BUMP_POINTS_GRIPPER, BUMP_POINTS_JAW, BLOCK, TRAY, SPOTS, COLOURS,
  GRIPPER_CONTACT, PAN_AXIS,
} from './config.js';

const DEG = Math.PI / 180;

function labelTexture(text, bg, fg, size = 128, font = 'bold 84px Nunito, sans-serif') {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, size, size);
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 6; g.strokeRect(3, 3, size - 6, size - 6);
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, size / 2, size / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function benchTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#E8DCC4'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { // soft wood grain
    g.strokeStyle = `rgba(150,110,60,${0.03 + Math.random() * 0.05})`; g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 512; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 3);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
  t.colorSpace = THREE.SRGBColorSpace; return t;
}

function textPlane(text, w, h, colour = '#1A365D', px = 64) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = colour; g.font = `bold ${px}px Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  return m;
}

function spotMarker(size, colour, dashed = false) {
  const s = size / 2, pts = [[-s, -s], [s, -s], [s, s], [-s, s], [-s, -s]];
  const geo = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], p[1], 0)));
  const group = new THREE.Group();
  // thick outline via thin boxes
  const mat = new THREE.MeshBasicMaterial({ color: colour });
  const t = 0.0018;
  for (const [x, y, w, h] of [[0, -s, size + t, t], [0, s, size + t, t], [-s, 0, t, size + t], [s, 0, t, size + t]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, 0); group.add(m);
  }
  geo.dispose();
  return group;
}

export class Sim {
  constructor(container, opts = {}) {
    this.container = container;
    this.onLoad = opts.onLoad || (() => {});
    this.q = { base: 0, shoulder: 0, elbow: 0, wrist: 0, wrist_roll: 0, gripper: 0 };
    this.blocks = {};
    this.held = null;          // colour of block held, or null
    this.heldOffset = null;    // Matrix4: block pose in gripper_link frame
    this.limits = {};
    this._initThree();
    this._buildScene();
    this._loadRobot();
    this._animate();
  }

  _initThree() {
    const w = this.container.clientWidth || 600, h = this.container.clientHeight || 400;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xEAF1F9);
    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.01, 20);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.minDistance = 0.2;
    this.controls.maxDistance = 2.5;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.listenToKeyEvents(this.container);
    this.resetView();
    // World group: Z-up, metres (URDF convention)
    this.world = new THREE.Group();
    this.world.rotation.x = -Math.PI / 2;
    this.scene.add(this.world);
    // Lights
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xC9B896, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(0.6, 1.4, 0.8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera; sc.left = -0.5; sc.right = 0.5; sc.top = 0.5; sc.bottom = -0.5; sc.near = 0.2; sc.far = 3;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xDDE8FF, 0.7); fill.position.set(-0.8, 0.6, -0.6); this.scene.add(fill);
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(this.container);
  }

  resetView() {
    // three.js frame: x = world x, y = world z (up), z = -world y
    this.camera.position.set(0.86, 0.46, 0.36);
    this.controls.target.set(0.12, 0.09, -0.03);
    this.controls.update();
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _buildScene() {
    const W = this.world;
    // Bench (top surface at z = 0)
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.03),
      new THREE.MeshStandardMaterial({ map: benchTexture(), roughness: 0.85 }));
    bench.position.set(0.17, 0.02, -0.015); bench.receiveShadow = true; W.add(bench);
    // bench front edge strip
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.004), new THREE.MeshStandardMaterial({ color: 0xC8B48F }));
    edge.position.set(0.17, 0.02, -0.032); W.add(edge);
    // Clamp holding the base to the bench (behind the base)
    const clampMat = new THREE.MeshStandardMaterial({ color: 0x4A5568, metalness: 0.5, roughness: 0.45 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xF5922F, roughness: 0.6 });
    for (const y of [-0.045, 0.045]) {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.008), clampMat); top.position.set(-0.035, 0, 0.012);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.006), padMat); pad.position.set(-0.012, 0, 0.006);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.07), clampMat); spine.position.set(-0.062, 0, -0.019);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 12), clampMat); screw.rotation.x = Math.PI / 2; screw.position.set(-0.05, 0, -0.045);
      for (const m of [top, pad, spine, screw]) { m.castShadow = true; g.add(m); }
      g.position.y = y; W.add(g);
    }
    // Spot markers and labels
    this.spotGroup = new THREE.Group(); W.add(this.spotGroup);
    for (const c of ['red', 'blue', 'yellow']) {
      const [x, y] = SPOTS[c];
      const yaw = Math.atan2(y - PAN_AXIS[1], x - PAN_AXIS[0]);
      const m = spotMarker(0.034, COLOURS[c].hex); m.position.set(x, y, 0.0006); m.rotation.z = yaw; this.spotGroup.add(m);
      const label = textPlane(c.toUpperCase() + ' SPOT', 0.07, 0.016, '#1A365D', 70);
      const r = 0.035;
      label.position.set(x + Math.cos(yaw) * r, y + Math.sin(yaw) * r, 0.0007);
      label.rotation.z = yaw + Math.PI / 2;
      this.spotGroup.add(label);
    }
    // Tray
    const [tx, ty] = SPOTS.tray;
    const tyaw = Math.atan2(ty - PAN_AXIS[1], tx - PAN_AXIS[0]);
    this.trayYaw = tyaw;
    const tray = new THREE.Group();
    const trayMat = new THREE.MeshStandardMaterial({ color: 0xF5922F, roughness: 0.55 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(TRAY.outer, TRAY.outer, TRAY.floor), trayMat);
    floor.position.z = TRAY.floor / 2; floor.receiveShadow = true; floor.castShadow = true; tray.add(floor);
    const wt = (TRAY.outer - TRAY.inner) / 2;
    for (const [x, y, w, h] of [[0, (TRAY.outer - wt) / 2, TRAY.outer, wt], [0, -(TRAY.outer - wt) / 2, TRAY.outer, wt],
      [(TRAY.outer - wt) / 2, 0, wt, TRAY.inner], [-(TRAY.outer - wt) / 2, 0, wt, TRAY.inner]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, TRAY.wall), trayMat);
      m.position.set(x, y, TRAY.wall / 2); m.castShadow = true; m.receiveShadow = true; tray.add(m);
    }
    const tspot = spotMarker(0.03, 0xffffff); tspot.position.z = TRAY.floor + 0.0004; tray.add(tspot);
    tray.position.set(tx, ty, 0); tray.rotation.z = tyaw; W.add(tray);
    const tl = textPlane('TRAY', 0.05, 0.016, '#1A365D', 80);
    tl.position.set(tx + Math.cos(tyaw) * 0.058, ty + Math.sin(tyaw) * 0.058, 0.0007); tl.rotation.z = tyaw + Math.PI / 2; W.add(tl);
    this.tray = tray;
    // Blocks
    for (const c of ['red', 'blue', 'yellow']) {
      const tex = labelTexture(COLOURS[c].letter, COLOURS[c].css, COLOURS[c].text);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK), mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      W.add(mesh);
      this.blocks[c] = { colour: c, mesh, pos: new THREE.Vector3(), yaw: 0, visible: true };
    }
    this.resetBlocks();
  }

  _loadRobot() {
    const manager = new THREE.LoadingManager();
    const loader = new URDFLoader(manager);
    const printed = new THREE.MeshStandardMaterial({ color: 0xF2F4F7, roughness: 0.55, metalness: 0.0 });
    const servo = new THREE.MeshStandardMaterial({ color: 0x23272E, roughness: 0.4, metalness: 0.2 });
    loader.loadMeshCb = (path, mgr, urdfMaterial, done) => {
      new (this._STLLoader)(mgr).load(path, geom => {
        geom.computeVertexNormals();
        const isServo = /sts3215/.test(path);
        const mesh = new THREE.Mesh(geom, isServo ? servo : printed);
        mesh.castShadow = true; mesh.receiveShadow = true;
        done(mesh);
      }, undefined, err => { console.error('Mesh failed to load', path, err); done(null, err); });
    };
    this.meshesLoaded = 0;
    this.meshErrors = 0;
    import('three/examples/jsm/loaders/STLLoader.js').then(mod => {
      this._STLLoader = mod.STLLoader;
      loader.load('robot/so101_new_calib.urdf', robot => {
        this.robot = robot;
        robot.position.z = BASE_Z;
        this.world.add(robot);
        for (const j of JOINTS) {
          const uj = robot.joints[j.urdf];
          this.limits[j.name] = { lower: uj.limit.lower / DEG, upper: uj.limit.upper / DEG };
        }
        this.gripperLink = robot.links['gripper_link'];
        this.jawLink = robot.links['moving_jaw_so101_v1_link'];
      });
    });
    manager.onLoad = () => {
      robot_done.call(this);
    };
    function robot_done() {
      let n = 0;
      this.robot.traverse(o => { if (o.isMesh) n++; });
      this.meshCount = n;
      this.setJoints(this.q);
      this.loaded = true;
      this.onLoad();
    }
  }

  _animate() {
    const tick = () => {
      requestAnimationFrame(tick);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  // ---------- joints ----------
  clampJoint(name, v) {
    const L = this.limits[name];
    if (!L) return v;
    return Math.min(L.upper, Math.max(L.lower, v));
  }

  applyJoints(q) {
    if (!this.robot) return;
    for (const j of JOINTS) this.robot.joints[j.urdf].setJointValue(q[j.name] * DEG);
    this.robot.updateMatrixWorld(true);
  }

  setJoints(q) {
    Object.assign(this.q, q);
    this.applyJoints(this.q);
    this._updateHeld();
  }

  // Transform from gripper_link to world-group (Z-up) coordinates
  _linkToWorld(link) {
    const inv = new THREE.Matrix4().copy(this.world.matrixWorld).invert();
    return inv.multiply(link.matrixWorld);
  }
  gripperMatrix() { return this._linkToWorld(this.gripperLink); }
  gripPointWorld() { return new THREE.Vector3(...GRIP_POINT).applyMatrix4(this.gripperMatrix()); }

  _updateHeld() {
    if (!this.held || !this.robot) return;
    const b = this.blocks[this.held];
    const M = this.gripperMatrix().multiply(this.heldOffset);
    const p = new THREE.Vector3(), qt = new THREE.Quaternion(), s = new THREE.Vector3();
    M.decompose(p, qt, s);
    b.mesh.position.copy(p); b.mesh.quaternion.copy(qt);
    b.pos.copy(p);
  }

  // ---------- obstacles and bumps ----------
  _blockBoxContains(b, p, margin) {
    const dx = p.x - b.pos.x, dy = p.y - b.pos.y, dz = p.z - b.pos.z;
    const c = Math.cos(-b.yaw), s = Math.sin(-b.yaw);
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    const h = BLOCK / 2 + margin;
    return Math.abs(lx) < h && Math.abs(ly) < h && Math.abs(dz) < h;
  }
  _trayHit(p) {
    const [tx, ty] = SPOTS.tray;
    const c = Math.cos(-this.trayYaw), s = Math.sin(-this.trayYaw);
    const dx = p.x - tx, dy = p.y - ty;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    const o = TRAY.outer / 2, i = TRAY.inner / 2;
    if (Math.abs(lx) > o || Math.abs(ly) > o) return false;
    if (p.z < TRAY.floor - 0.0005) return true;                                        // floor
    if ((Math.abs(lx) > i || Math.abs(ly) > i) && p.z < TRAY.wall - 0.0005) return true; // walls
    return false;
  }
  trayLocal(p) {
    const [tx, ty] = SPOTS.tray;
    const c = Math.cos(-this.trayYaw), s = Math.sin(-this.trayYaw);
    const dx = p.x - tx, dy = p.y - ty;
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  }

  // Returns null if the current robot pose is clear, otherwise a short description of what was bumped.
  checkBump() {
    if (!this.robot) return null;
    const G = this.gripperMatrix();
    const J = this._linkToWorld(this.jawLink);
    const pts = [];
    for (const p of BUMP_POINTS_GRIPPER) pts.push(new THREE.Vector3(...p).applyMatrix4(G));
    for (const p of BUMP_POINTS_JAW) pts.push(new THREE.Vector3(...p).applyMatrix4(J));
    const wrist = new THREE.Vector3().setFromMatrixPosition(this._linkToWorld(this.robot.links['wrist_link']));
    pts.push(wrist);
    const heldPts = [];
    if (this.held) {
      const b = this.blocks[this.held];
      const h = BLOCK / 2 - 0.0005;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        heldPts.push(new THREE.Vector3(sx * h, sy * h, sz * h).applyQuaternion(b.mesh.quaternion).add(b.pos));
      }
      heldPts.push(new THREE.Vector3(0, 0, -h).applyQuaternion(b.mesh.quaternion).add(b.pos));
    }
    for (const p of pts.concat(heldPts)) {
      if (p.z < -0.0005) return heldPts.includes(p) ? 'the bench (with the block it is holding)' : 'the bench';
    }
    for (const p of pts.concat(heldPts)) {
      if (this._trayHit(p)) return 'the tray';
    }
    for (const c in this.blocks) {
      const b = this.blocks[c];
      if (!b.visible || c === this.held || c === this.ignoreBlock) continue;
      for (const p of pts) if (this._blockBoxContains(b, p, 0.0005)) return `the ${c} block`;
      for (const p of heldPts) if (this._blockBoxContains(b, p, -0.001)) return `the ${c} block`;
    }
    return null;
  }

  // ---------- blocks ----------
  resetBlocks(opts = {}) {
    this.held = null; this.heldOffset = null;
    for (const c of ['red', 'blue', 'yellow']) {
      const b = this.blocks[c];
      const [sx, sy] = SPOTS[c];
      // Test worlds can nudge a block off its spot: opts.offsets = { red: [dx, dy] } in metres.
      const [dx, dy] = opts.offsets?.[c] ?? [0, 0];
      const x = sx + dx, y = sy + dy;
      b.yaw = Math.atan2(sy - PAN_AXIS[1], sx - PAN_AXIS[0]);
      b.pos.set(x, y, BLOCK / 2);
      b.visible = opts[c] !== false;
      b.mesh.visible = b.visible;
      this._placeMesh(b);
    }
  }
  _placeMesh(b) {
    b.mesh.position.copy(b.pos);
    b.mesh.quaternion.setFromEuler(new THREE.Euler(0, 0, b.yaw));
  }

  // Which free block (if any) sits between the jaws, ready to be gripped.
  graspCandidate() {
    if (!this.robot) return null;
    const Ginv = this.gripperMatrix().invert();
    let best = null, bestD = 1;
    for (const c in this.blocks) {
      const b = this.blocks[c];
      if (!b.visible || c === this.held) continue;
      const l = b.pos.clone().applyMatrix4(Ginv);
      const dx = l.x - GRIP_POINT[0], dy = l.y - GRIP_POINT[1], dz = l.z - GRIP_POINT[2];
      if (Math.abs(dx) <= 0.010 && Math.abs(dy) <= 0.008 && Math.abs(dz) <= 0.009) {
        const d = Math.hypot(dx, dy, dz);
        if (d < bestD) { bestD = d; best = c; }
      }
    }
    return best;
  }

  // For the mission log: the free block nearest the middle of the jaws, and how far away it is (mm).
  nearestToGrip() {
    if (!this.robot) return null;
    const g = this.gripPointWorld();
    let best = null;
    for (const c in this.blocks) {
      const b = this.blocks[c];
      if (!b.visible || c === this.held) continue;
      const mm = Math.round(g.distanceTo(b.pos) * 1000);
      if (!best || mm < best.mm) best = { colour: c, mm };
    }
    return best;
  }

  // Mission log replay: remember and restore the whole scene.
  saveState() {
    const blocks = {};
    for (const c in this.blocks) {
      const b = this.blocks[c];
      blocks[c] = { pos: b.pos.clone(), yaw: b.yaw, visible: b.visible, mpos: b.mesh.position.clone(), mquat: b.mesh.quaternion.clone() };
    }
    return { q: { ...this.q }, held: this.held, heldOffset: this.heldOffset ? this.heldOffset.clone() : null, blocks };
  }
  loadState(st) {
    this.held = null; this.heldOffset = null;
    for (const c in st.blocks) {
      const b = this.blocks[c], v = st.blocks[c];
      b.pos.copy(v.pos); b.yaw = v.yaw; b.visible = v.visible; b.mesh.visible = v.visible;
      b.mesh.position.copy(v.mpos); b.mesh.quaternion.copy(v.mquat);
    }
    this.held = st.held; this.heldOffset = st.heldOffset ? st.heldOffset.clone() : null;
    this.setJoints(st.q);
  }

  grasp(c) {
    const b = this.blocks[c];
    // the jaws push the block into the centre of the grip
    const G = this.gripperMatrix();
    const target = new THREE.Matrix4();
    // keep block rotation (snap to the nearest quarter turn about the jaw axis), centre it on the grip point
    const Ginv = G.clone().invert();
    const rel = new THREE.Matrix4().multiplyMatrices(Ginv, b.mesh.matrix);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    rel.decompose(p, q, s);
    target.compose(new THREE.Vector3(...GRIP_POINT), q, new THREE.Vector3(1, 1, 1));
    this.held = c;
    this.heldOffset = target;
    this._updateHeld();
    this.settle(false);
  }

  release() {
    if (!this.held) return null;
    const b = this.blocks[this.held];
    this.held = null; this.heldOffset = null;
    // keep the yaw, drop flat
    const e = new THREE.Euler().setFromQuaternion(b.mesh.quaternion, 'ZYX');
    // choose yaw from the block axis that is most horizontal
    const xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(b.mesh.quaternion);
    const yAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(b.mesh.quaternion);
    const zAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(b.mesh.quaternion);
    const flat = [xAxis, yAxis, zAxis].sort((a, b2) => Math.abs(a.z) - Math.abs(b2.z))[0];
    b.yaw = Math.atan2(flat.y, flat.x);
    void e;
    return b.colour;
  }

  // Height of the surface under (x, y) ignoring block `skip`.
  supportHeight(x, y, skip, belowZ = Infinity) {
    let z = 0;
    const tl = this.trayLocal({ x, y });
    const o = TRAY.outer / 2, i = TRAY.inner / 2;
    if (Math.abs(tl.x) <= i && Math.abs(tl.y) <= i) z = TRAY.floor;
    else if (Math.abs(tl.x) <= o + BLOCK * 0.3 && Math.abs(tl.y) <= o + BLOCK * 0.3) z = TRAY.wall; // resting on the rim
    for (const c in this.blocks) {
      const b = this.blocks[c];
      if (c === skip || !b.visible || c === this.held || b.pos.z >= belowZ - 0.001) continue;
      if (Math.hypot(b.pos.x - x, b.pos.y - y) < BLOCK * 0.9) z = Math.max(z, b.pos.z + BLOCK / 2);
    }
    return z;
  }

  // Let free blocks fall to whatever is below them. Returns a promise when animate is true.
  settle(animate = true) {
    const order = Object.values(this.blocks).filter(b => b.visible && b.colour !== this.held).sort((a, b) => a.pos.z - b.pos.z);
    const moves = [];
    for (const b of order) {
      const target = this.supportHeight(b.pos.x, b.pos.y, b.colour, b.pos.z) + BLOCK / 2;
      if (Math.abs(b.pos.z - target) > 0.0002 || this._isTilted(b)) {
        moves.push({ b, from: b.pos.z, to: target });
        b.pos.z = target; // logical position updates at once so later blocks stack correctly
      }
    }
    if (!moves.length) return Promise.resolve();
    if (!animate) { for (const m of moves) this._placeMesh(m.b); return Promise.resolve(); }
    return new Promise(res => {
      const t0 = performance.now();
      const fall = Math.max(...moves.map(m => Math.abs(m.from - m.to)));
      const dur = Math.max(80, Math.sqrt(2 * fall / 9.81) * 1000);
      const startQ = moves.map(m => m.b.mesh.quaternion.clone());
      const endQ = moves.map(m => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, m.b.yaw)));
      const step = () => {
        const t = Math.min(1, (performance.now() - t0) / dur);
        moves.forEach((m, k) => {
          m.b.mesh.position.set(m.b.pos.x, m.b.pos.y, m.from + (m.to - m.from) * t * t);
          m.b.mesh.quaternion.slerpQuaternions(startQ[k], endQ[k], Math.min(1, t * 1.5));
        });
        if (t < 1) setTimeout(step, 16); else { moves.forEach(m => this._placeMesh(m.b)); res(); }
      };
      step();
    });
  }
  _isTilted(b) {
    const z = new THREE.Vector3(0, 0, 1).applyQuaternion(b.mesh.quaternion);
    return Math.abs(Math.abs(z.z) - 1) > 1e-3 && Math.abs(z.x) + Math.abs(z.y) > 1e-3 && !this._axisAligned(b);
  }
  _axisAligned(b) {
    const axes = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map(a => a.applyQuaternion(b.mesh.quaternion));
    return axes.some(a => Math.abs(a.z) > 0.999);
  }

  // Facts used by block_detected() and the challenge checks
  blockAtSpot(c) {
    const b = this.blocks[c];
    if (!b || !b.visible || this.held === c) return false;
    const [x, y] = SPOTS[c];
    return Math.hypot(b.pos.x - x, b.pos.y - y) < 0.015 && b.pos.z < BLOCK / 2 + 0.003;
  }
  blockInTray(c) {
    const b = this.blocks[c];
    if (!b || !b.visible || this.held === c) return false;
    const tl = this.trayLocal(b.pos);
    const i = TRAY.inner / 2;
    return Math.abs(tl.x) <= i && Math.abs(tl.y) <= i && b.pos.z > TRAY.floor;
  }
  blockState() {
    const out = {};
    for (const c in this.blocks) {
      const b = this.blocks[c];
      out[c] = { x: +b.pos.x.toFixed(4), y: +b.pos.y.toFixed(4), z: +b.pos.z.toFixed(4), visible: b.visible, held: this.held === c, inTray: this.blockInTray(c), atSpot: this.blockAtSpot(c) };
    }
    return out;
  }

  snapshot() { return this.renderer.domElement.toDataURL('image/png'); }
}

export { GRIPPER_CONTACT };
