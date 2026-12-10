// The AI log: one entry per prompt the student copies for the AI assistant.
// Kept in this browser only. Columns:
// prompt, what the AI said, how I checked it, was the AI right.

const KEY = "code-and-make-lab:ai-log";
const PROFILE_KEY = "code-and-make-lab:profile";

export const VERDICTS = {
  yes: "Yes, it was right",
  partly: "Partly right",
  no: "No, it was wrong",
};

export function loadLog() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveLog(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage blocked: the log only lasts until the page closes */
  }
}

export function loadProfile() {
  try {
    return { name: "", className: "", ...JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "{}") };
  } catch {
    return { name: "", className: "" };
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore */
  }
}

export function newEntry({ prompt, question, situation, taskId, taskTitle }) {
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    created: new Date().toISOString(),
    taskId,
    taskTitle,
    situation,
    question,
    prompt,
    aiReply: "",
    checked: "",
    verdict: "",
    verdictWhy: "",
    changed: "",
  };
}

// An entry is complete when the student has reflected on it.
export const isComplete = (e) =>
  !!(e.aiReply.trim() && e.checked.trim() && e.verdict);

export function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-AU", {
    weekday: "short", day: "numeric", month: "short",
    hour: "numeric", minute: "2-digit",
  });
}

const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export function toCsv(list) {
  const head = ["Date", "Task", "My question", "Prompt I gave the AI", "What the AI said",
    "How I checked it", "Was the AI right?", "Why", "What I changed"];
  const rows = list.map((e) => [
    formatDate(e.created), e.taskTitle, e.question, e.prompt, e.aiReply,
    e.checked, VERDICTS[e.verdict] ?? "", e.verdictWhy, e.changed,
  ]);
  // BOM so Excel opens it as UTF-8.
  return "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function download(filename, text, type = "text/plain") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
