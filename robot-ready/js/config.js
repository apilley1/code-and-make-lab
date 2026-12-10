import { tutorUrl } from '../../site/tutors.js';
// Robot Ready: shared constants. All lengths in metres, world frame Z-up,
// origin on the bench top under the robot base, +X in front of the robot, +Y to its left.

export const APP_NAME = 'Robot Ready';
export const APP_VERSION = '1.1.0';
// .robot.json format. 1 = code and poses. 2 adds aiLog (the AI log). Format 1 files still load.
export const FILE_FORMAT = 2;

// Link to the class AI tutor for Robot Ready. Set it in ../site/settings.js (robotTutorUrl);
// a school's own tutor from a class link wins. The page never sends anything to the AI:
// students build a prompt, copy it and paste it in. If empty, students see
// "Your teacher will give you the link to the AI tutor (on Canvas)."
export const assistantUrl = tutorUrl('robot');

// Student joint names -> URDF joint names (SO-101 follower, so101_new_calib.urdf)
export const JOINTS = [
  { name: 'base',       urdf: 'shoulder_pan',  motorId: 1, label: 'Base' },
  { name: 'shoulder',   urdf: 'shoulder_lift', motorId: 2, label: 'Shoulder' },
  { name: 'elbow',      urdf: 'elbow_flex',    motorId: 3, label: 'Elbow' },
  { name: 'wrist',      urdf: 'wrist_flex',    motorId: 4, label: 'Wrist' },
  { name: 'wrist_roll', urdf: 'wrist_roll',    motorId: 5, label: 'Wrist roll' },
  { name: 'gripper',    urdf: 'gripper',       motorId: 6, label: 'Gripper' },
];
export const ARM_JOINTS = ['base', 'shoulder', 'elbow', 'wrist', 'wrist_roll']; // what a pose stores

// The robot base_link origin sits this far above the bench top (bottom of the printed base).
export const BASE_Z = 0.0024;
// Pan (base) axis position in the world.
export const PAN_AXIS = [0.0388, 0];

// Gripper geometry (in the URDF gripper_link frame), measured from the official meshes.
export const GRIP_POINT = [0.00462, 0.0004, -0.09377];   // centre of a 25 mm block held near the jaw tips
export const GRIPPER_OPEN = 35;       // degrees, open_gripper()
export const GRIPPER_CLOSED = -10;    // degrees, close_gripper() with nothing in the jaws (URDF lower limit)
export const GRIPPER_CONTACT = 7.7;   // degrees, jaws touch a 25 mm block at this angle
// Points checked for bumps (gripper_link frame unless marked jaw)
export const BUMP_POINTS_GRIPPER = [
  [0, 0, 0], [0.0077, 0.0001, -0.0234], [-0.0194, -0.0008, -0.0668], [-0.0164, -0.0006, -0.0848], [-0.01336, -0.00048, -0.10277],
  [-0.022, 0.0, -0.045], [0.012, 0.0, -0.04],
];
export const BUMP_POINTS_JAW = [   // moving jaw link frame
  [-0.0016, -0.04337, 0.01772], [-0.0046, -0.0614, 0.0179], [-0.00759, -0.07937, 0.01801], [0.0, -0.02, 0.018],
];

export const BLOCK = 0.025;
export const TRAY = { outer: 0.09, inner: 0.08, floor: 0.004, wall: 0.02 };

// Marked spots on the bench (world x, y). Each is 0.20 m from the base axis.
export const SPOTS = {
  red:    [0.2026, 0.1147],
  blue:   [0.2388, 0.0],
  yellow: [0.2026, -0.1147],
  tray:   [0.0545, 0.1793],
};
export const COLOURS = {
  red:    { hex: 0xC53030, css: '#C53030', letter: 'R', text: '#FFFFFF' },
  blue:   { hex: 0x2B6CB0, css: '#2B6CB0', letter: 'B', text: '#FFFFFF' },
  yellow: { hex: 0xECC94B, css: '#ECC94B', letter: 'Y', text: '#1A202C' },
};

// Built-in poses (degrees). Worked out by inverse kinematics from the URDF so the
// gripper points straight down with the block centred between the jaw tips.
export const BUILTIN_POSES = {
  home:         { base: 0,   shoulder: -45, elbow: 10, wrist: 85, wrist_roll: 0 },
  above_red:    { base: -35, shoulder: 1,   elbow: 4,  wrist: 85, wrist_roll: 0 },
  at_red:       { base: -35, shoulder: 8,   elbow: 20, wrist: 62, wrist_roll: 0 },
  above_blue:   { base: 0,   shoulder: 1,   elbow: 4,  wrist: 85, wrist_roll: 0 },
  at_blue:      { base: 0,   shoulder: 8,   elbow: 20, wrist: 62, wrist_roll: 0 },
  above_yellow: { base: 35,  shoulder: 1,   elbow: 4,  wrist: 85, wrist_roll: 0 },
  at_yellow:    { base: 35,  shoulder: 8,   elbow: 20, wrist: 62, wrist_roll: 0 },
  above_tray:   { base: -85, shoulder: -10, elbow: 4,  wrist: 95, wrist_roll: 0 },
  in_tray:      { base: -85, shoulder: -2,  elbow: 31, wrist: 61, wrist_roll: 0 },
};

export const MAX_SPEED_DEG_S = 120; // joint speed at set_speed(100)
export const DEFAULT_SPEED = 50;
