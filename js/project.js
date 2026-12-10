// Helpers for the editor's project format: { files: { "main.py": base64 }, projectName }.

export const MAIN_FILE = "main.py";

export function textToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function base64ToText(b64) {
  const binary = atob(b64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function projectFromCode(code, projectName = "My micro:bit program") {
  return { files: { [MAIN_FILE]: textToBase64(code) }, projectName };
}

// Returns { name: text } for every Python file in a project.
export function projectToFiles(project) {
  if (typeof project === "string") return { [MAIN_FILE]: project };
  const out = {};
  for (const [name, content] of Object.entries(project?.files ?? {})) {
    if (!name.endsWith(".py")) continue;
    try {
      out[name] = base64ToText(content);
    } catch {
      out[name] = content;
    }
  }
  return out;
}

export function withLineNumbers(code) {
  const lines = code.replace(/\s+$/, "").split("\n");
  const width = String(lines.length).length;
  return lines.map((l, i) => `${String(i + 1).padStart(width, " ")} | ${l}`).join("\n");
}
