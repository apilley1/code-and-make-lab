// Blocks mode: MakeCode for micro:bit in a frame, for students who need it.
// Unlocked with a class code. NOTE: the code is in this page's source, so it's a
// classroom nudge, not security.
import { MakeCodeFrameDriver, createMakeCodeURL } from "./vendor/makecode-frame-driver.js";

const KEYS = {
  unlocked: "code-and-make-lab:blocks-unlocked",
  mode: "code-and-make-lab:mode",
  project: "code-and-make-lab:makecode-project",
};

const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* blocked */ } };

const NEW_PROJECT = {
  text: {
    "main.blocks": '<xml xmlns="http://www.w3.org/1999/xhtml">\n  <block type="pxt-on-start" x="20" y="20"></block>\n</xml>',
    "main.ts": "\n",
    "README.md": " ",
    "pxt.json": JSON.stringify({ name: "My blocks project", dependencies: { core: "*", radio: "*" }, description: "", files: ["main.blocks", "main.ts", "README.md"] }, null, 4),
  },
};

export function createBlocks({ passcode, makecodeUrl, onCode, onModeChange }) {
  let project = read(KEYS.project, NEW_PROJECT);
  let driver = null;
  const frame = document.getElementById("makecode");

  const isUnlocked = () => read(KEYS.unlocked, false) === true;
  const mode = () => (isUnlocked() && read(KEYS.mode, "python") === "blocks" ? "blocks" : "python");

  // The code the AI prompt uses: MakeCode keeps a JavaScript copy of the blocks.
  const files = () => {
    const ts = project?.text?.["main.ts"] ?? "";
    return { "main.ts (MakeCode blocks, shown as JavaScript)": ts };
  };

  function start() {
    if (driver) return;
    driver = new MakeCodeFrameDriver({
      controllerId: "code-and-make-lab",
      initialProjects: async () => [project],
      onWorkspaceSave: (event) => {
        project = event.project;
        write(KEYS.project, project);
        onCode(files());
      },
    }, () => frame);
    driver.initialize();
    frame.src = createMakeCodeURL(makecodeUrl, undefined, "en", 1, undefined);
  }

  function setMode(next) {
    if (next === "blocks" && !isUnlocked()) return;
    write(KEYS.mode, next);
    const blocks = next === "blocks";
    if (blocks) start();
    document.getElementById("editor").hidden = blocks;
    frame.hidden = !blocks;
    document.body.classList.toggle("blocks-mode", blocks);
    for (const b of document.querySelectorAll("[data-mode]")) {
      b.setAttribute("aria-pressed", String(b.dataset.mode === next));
    }
    onModeChange(next);
  }

  function unlock(attempt) {
    if (String(attempt).trim().toLowerCase() !== String(passcode).trim().toLowerCase()) return false;
    write(KEYS.unlocked, true);
    document.getElementById("mode-switch").hidden = false;
    return true;
  }

  function lock() {
    write(KEYS.unlocked, false);
    setMode("python");
    document.getElementById("mode-switch").hidden = true;
  }

  // Initial state
  document.getElementById("mode-switch").hidden = !isUnlocked();
  for (const b of document.querySelectorAll("[data-mode]")) {
    b.addEventListener("click", () => setMode(b.dataset.mode));
  }

  // Replace the saved blocks project (from a file). MakeCode only reads it when it
  // starts, so if blocks are showing, the page reloads to open it.
  function setProject(p) {
    if (!p || typeof p !== "object" || !p.text || typeof p.text["main.blocks"] !== "string") throw new Error("not a blocks project");
    project = p;
    write(KEYS.project, project);
    if (driver) location.reload();
  }

  return { mode, setMode, unlock, lock, isUnlocked, files, getProject: () => project, setProject };
}
