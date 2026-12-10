// Robot Ready: the AI log. One entry per prompt the student copies for the AI tutor.
// Same fields as the AI log on the coding page (js/log.js): prompt, what the AI said, how I checked it,
// was the AI right, what I changed. Kept in this browser (localStorage, when the
// browser allows it) and inside the saved .robot.json program file.

const KEY = 'rr.aiLog';
const PROFILE_KEY = 'rr.profile';

export const VERDICTS = {
  yes: 'Yes, it was right',
  partly: 'Partly right',
  no: 'No, it was wrong',
};

function lsGet(k) { try { return window.localStorage ? localStorage.getItem(k) : null; } catch (_) { return null; } }
function lsSet(k, v) { try { if (window.localStorage) localStorage.setItem(k, v); } catch (_) { /* storage blocked */ } }

const FIELDS = ['aiReply', 'checked', 'verdict', 'verdictWhy', 'changed'];

// Keep only well-formed entries (from storage or from a loaded file).
export function cleanEntry(e) {
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || typeof e.prompt !== 'string') return null;
  const s = (v) => (typeof v === 'string' ? v : '');
  return {
    id: e.id.slice(0, 40),
    created: s(e.created) || new Date().toISOString(),
    challengeId: s(e.challengeId),
    challengeTitle: s(e.challengeTitle),
    question: s(e.question),
    prompt: e.prompt,
    aiReply: s(e.aiReply),
    checked: s(e.checked),
    verdict: VERDICTS[e.verdict] ? e.verdict : '',
    verdictWhy: s(e.verdictWhy),
    changed: s(e.changed),
  };
}

export function loadLog() {
  try {
    const list = JSON.parse(lsGet(KEY) ?? '[]');
    return Array.isArray(list) ? list.map(cleanEntry).filter(Boolean) : [];
  } catch (_) { return []; }
}
export function saveLog(list) { lsSet(KEY, JSON.stringify(list)); }

export function loadProfile() {
  try { return { name: '', className: '', ...JSON.parse(lsGet(PROFILE_KEY) ?? '{}') }; }
  catch (_) { return { name: '', className: '' }; }
}
export function saveProfile(p) { lsSet(PROFILE_KEY, JSON.stringify(p)); }

export function newEntry({ prompt, question, challengeId, challengeTitle }) {
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    created: new Date().toISOString(),
    challengeId, challengeTitle, question, prompt,
    aiReply: '', checked: '', verdict: '', verdictWhy: '', changed: '',
  };
}

// Merge entries from a file into the list. New entries are added; for an entry
// already here, the file's reflection fills in anything still blank.
export function mergeLog(list, incoming) {
  let added = 0;
  for (const raw of Array.isArray(incoming) ? incoming : []) {
    const e = cleanEntry(raw);
    if (!e) continue;
    const have = list.find((x) => x.id === e.id);
    if (!have) { list.push(e); added++; continue; }
    for (const f of FIELDS) if (!have[f] && e[f]) have[f] = e[f];
  }
  list.sort((a, b) => a.created.localeCompare(b.created));
  return added;
}

// An entry is complete when the student has reflected on it.
export const isComplete = (e) => !!(e.aiReply.trim() && e.checked.trim() && e.verdict);

export function formatDate(iso) {
  return new Date(iso).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function toCsv(list) {
  const head = ['Date', 'Challenge', 'My question', 'Prompt I gave the AI', 'What the AI said',
    'How I checked it', 'Was the AI right?', 'Why', 'What I changed'];
  const rows = list.map((e) => [formatDate(e.created), e.challengeTitle, e.question, e.prompt, e.aiReply,
    e.checked, VERDICTS[e.verdict] ?? '', e.verdictWhy, e.changed]);
  return '﻿' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'); // BOM so Excel reads UTF-8
}

export function toText(list, profile = {}) {
  const out = ['Robot Ready: my AI log'];
  if (profile.name || profile.className) out.push([profile.name, profile.className].filter(Boolean).join(', '));
  out.push('');
  list.forEach((e, i) => {
    out.push(`Entry ${i + 1}: ${formatDate(e.created)}, ${e.challengeTitle || 'Free play'}`);
    out.push(`My question: ${e.question || '-'}`);
    out.push(`What the AI said: ${e.aiReply || '-'}`);
    out.push(`How I checked it: ${e.checked || '-'}`);
    out.push(`Was the AI right? ${VERDICTS[e.verdict] ?? '-'}${e.verdictWhy ? ` (${e.verdictWhy})` : ''}`);
    out.push(`What I changed: ${e.changed || '-'}`);
    out.push('Prompt I gave the AI:');
    out.push(e.prompt);
    out.push('');
  });
  if (!list.length) out.push('No entries yet.');
  return out.join('\n');
}
