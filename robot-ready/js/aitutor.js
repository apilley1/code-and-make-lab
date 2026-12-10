// Robot Ready: "Ask the AI" form, prompt building and the AI log.
// Students build a prompt, copy it and paste it into the class AI tutor themselves.
// This file never sends anything over the network.
import { assistantUrl } from './config.js';
import { checkAsk, buildPrompt } from './prompt.js';
import {
  VERDICTS, loadLog, saveLog, loadProfile, saveProfile, newEntry, mergeLog,
  isComplete, formatDate, toCsv, toText,
} from './ailog.js';

const $ = (id) => document.getElementById(id);

// hooks: { getCode, getChallenge, getPoses, isRunning, download(filename, text, type) }
export function initAiTutor(hooks) {
  const log = loadLog();
  const profile = loadProfile();
  let openEntryId = null;

  // ---------- simulator messages ----------
  function outputLines() {
    const prefix = { warn: 'Note: ', say: '> ', error: 'Error: ' };
    return [...$('output').children].map((d) => (prefix[d.className] || '') + d.textContent);
  }
  function resultText() {
    const r = $('result');
    if (r.hidden) return '';
    return [...r.childNodes].map((n) => n.textContent.trim()).filter(Boolean).join(' ').replace(/^(NOT YET|PASS|HALFWAY) /, '$1: ');
  }
  function lastMessage() {
    const lines = [...$('output').children];
    const pick = (cls) => [...lines].reverse().find((d) => d.className === cls);
    const err = pick('error');
    if (err) return err.textContent;
    const res = resultText();
    const warn = pick('warn');
    if (warn) return 'Note: ' + warn.textContent;
    return res;
  }

  // ---------- open the form ----------
  function openAsk() {
    const ch = hooks.getChallenge();
    $('askContext').textContent = ch.id === 'free'
      ? 'Asking about: Free play. Your code and the last messages from the simulator will be included.'
      : `Asking about: ${ch.title}. The challenge, your code and the last messages will be included.`;
    const lm = lastMessage();
    $('btnLastMsg').hidden = !lm;
    $('lastMsgPreview').textContent = lm ? `"${lm}"` : '';
    $('askDlg').showModal();
  }
  $('btnAsk').addEventListener('click', openAsk);

  $('btnLastMsg').addEventListener('click', () => {
    const lm = lastMessage();
    if (!lm) return;
    const box = $('ask-happening');
    if (box.value.includes(lm)) return;
    box.value = (box.value.trim() ? box.value.trim() + '\n' : '') + `The simulator said: ${lm}`;
    box.focus();
  });

  const readAsk = () => ({
    explain: $('ask-explain').value, happening: $('ask-happening').value,
    tried: $('ask-tried').value, question: $('ask-question').value,
  });

  $('askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const ask = readAsk();
    const code = hooks.getCode();
    const problems = checkAsk(ask, code);
    const list = $('askProblems');
    list.innerHTML = '';
    document.querySelectorAll('#askForm .needs-work').forEach((el) => el.classList.remove('needs-work'));
    if (problems.length) {
      for (const p of problems) {
        const li = document.createElement('li'); li.textContent = p.message; list.appendChild(li);
        const el = $(p.field); if (el) el.classList.add('needs-work');
      }
      $('askResult').hidden = true;
      return;
    }
    const ch = hooks.getChallenge();
    $('promptOut').value = buildPrompt(ask, {
      code, challenge: ch, poses: hooks.getPoses(),
      output: outputLines().slice(-8), result: resultText(),
    });
    $('copyMsg').textContent = '';
    $('askResult').hidden = false;
    $('askResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // ---------- tutor link ----------
  const url = String(assistantUrl || '').trim();
  if (/^https:\/\//i.test(url)) { $('openTutor').href = url; $('openTutor').hidden = false; }
  else $('noTutor').hidden = false;

  $('btnCopyPrompt').addEventListener('click', async () => {
    const text = $('promptOut').value;
    logPrompt(text);
    try {
      await navigator.clipboard.writeText(text);
      $('copyMsg').textContent = 'Copied, and added to your AI log. Paste it into the AI tutor with Ctrl+V.';
    } catch (_) {
      // Clipboard blocked: select the text so Ctrl+C works.
      $('promptOut').focus(); $('promptOut').select();
      $('copyMsg').textContent = 'Press Ctrl+C to copy the selected prompt. It has been added to your AI log.';
    }
  });

  // ---------- log entries ----------
  function logPrompt(prompt) {
    let entry = log.find((e) => e.prompt === prompt);
    if (!entry) {
      const ch = hooks.getChallenge();
      entry = newEntry({ prompt, question: $('ask-question').value.trim(), challengeId: ch.id, challengeTitle: ch.title });
      log.push(entry);
      saveLog(log);
    }
    openReflect(entry.id);
    updateBadge();
  }

  for (const [value, label] of Object.entries(VERDICTS)) {
    const wrap = document.createElement('div'); wrap.className = 'radio';
    wrap.innerHTML = `<input type="radio" name="verdict" id="v-${value}" value="${value}"><label for="v-${value}"></label>`;
    wrap.querySelector('label').textContent = label;
    $('r-verdict').appendChild(wrap);
  }
  const REFLECT = { 'r-reply': 'aiReply', 'r-checked': 'checked', 'r-why': 'verdictWhy', 'r-changed': 'changed' };

  function openReflect(id) {
    const entry = log.find((e) => e.id === id);
    if (!entry) return;
    openEntryId = id;
    for (const [el, key] of Object.entries(REFLECT)) $(el).value = entry[key];
    document.querySelectorAll('input[name="verdict"]').forEach((r) => { r.checked = r.value === entry.verdict; });
    $('reflect').hidden = false;
    reflectStatus(entry);
  }
  function reflectStatus(entry) {
    $('r-status').textContent = isComplete(entry)
      ? 'Log entry complete. It is saved in your AI log.'
      : 'Saved as you type. To complete it, fill in what the AI said, how you checked it, and whether it was right.';
  }
  function updateEntry() {
    const entry = log.find((e) => e.id === openEntryId);
    if (!entry) return;
    for (const [el, key] of Object.entries(REFLECT)) entry[key] = $(el).value;
    entry.verdict = document.querySelector('input[name="verdict"]:checked')?.value ?? '';
    saveLog(log); reflectStatus(entry); updateBadge();
  }
  $('reflect').addEventListener('input', updateEntry);
  $('reflect').addEventListener('change', updateEntry);

  function updateBadge() {
    const open = log.filter((e) => !isComplete(e)).length;
    $('logBadge').hidden = open === 0;
    $('logBadge').textContent = open ? `${open} to finish` : '';
  }

  // ---------- log dialog ----------
  function renderLog() {
    const list = $('logList'); list.innerHTML = '';
    $('logEmpty').hidden = log.length > 0;
    [...log].reverse().forEach((e) => {
      const li = document.createElement('li'); li.className = isComplete(e) ? 'done' : 'open';
      const head = document.createElement('div'); head.className = 'log-head';
      const meta = document.createElement('span'); meta.className = 'hint';
      meta.textContent = `${formatDate(e.created)} · ${e.challengeTitle || 'Free play'}`;
      const pill = document.createElement('span'); pill.className = `pill ${e.verdict || 'todo'}`;
      pill.textContent = isComplete(e) ? VERDICTS[e.verdict] : 'Not finished';
      head.append(meta, pill);
      const q = document.createElement('p'); q.className = 'log-q'; q.textContent = e.question || '(no question)';
      li.append(head, q);
      const det = document.createElement('details');
      const sum = document.createElement('summary'); sum.textContent = 'Show full entry'; det.appendChild(sum);
      for (const [label, value] of [['Prompt I gave the AI', e.prompt], ['What the AI said', e.aiReply],
        ['How I checked it', e.checked], ['Why I think so', e.verdictWhy], ['What I changed', e.changed]]) {
        const h = document.createElement('h4'); h.textContent = label;
        const p = document.createElement(label.startsWith('Prompt') ? 'pre' : 'p'); p.textContent = value || '-';
        det.append(h, p);
      }
      li.appendChild(det);
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = isComplete(e) ? 'btn tiny light' : 'btn tiny primary';
      btn.textContent = isComplete(e) ? 'Edit' : 'Finish this entry';
      btn.addEventListener('click', () => {
        $('logDlg').close();
        openAsk(); openReflect(e.id);
        $('reflect').scrollIntoView({ block: 'start' });
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }
  $('btnLog').addEventListener('click', () => {
    $('logText').hidden = true; $('logMsg').textContent = '';
    renderLog(); $('logDlg').showModal();
  });

  $('p-name').value = profile.name; $('p-class').value = profile.className;
  for (const [id, key] of [['p-name', 'name'], ['p-class', 'className']]) {
    $(id).addEventListener('input', () => { profile[key] = $(id).value; saveProfile(profile); });
  }
  const stamp = () => new Date().toISOString().slice(0, 10);
  const fileName = (ext) => `Robot-Ready-AI-log${profile.name ? '-' + profile.name.trim().replace(/[^\w-]+/g, '-') : ''}-${stamp()}.${ext}`;

  $('logCsv').addEventListener('click', () => hooks.download(fileName('csv'), toCsv(log), 'text/csv;charset=utf-8'));
  $('logCopy').addEventListener('click', async () => {
    const text = toText(log, profile);
    const box = $('logText'); box.value = text; box.hidden = false;
    try { await navigator.clipboard.writeText(text); $('logMsg').textContent = 'Copied. Paste it into a document with Ctrl+V.'; }
    catch (_) { box.focus(); box.select(); $('logMsg').textContent = 'Press Ctrl+C to copy the selected text.'; }
  });
  $('logPrint').addEventListener('click', () => {
    const area = $('printArea'); area.innerHTML = '';
    const h = document.createElement('h1'); h.textContent = 'Robot Ready: my AI log'; area.appendChild(h);
    const who = document.createElement('p');
    who.textContent = `Name: ${profile.name || '________________'}    Class: ${profile.className || '________'}    Printed: ${new Date().toLocaleDateString('en-AU')}`;
    area.appendChild(who);
    log.forEach((e, i) => {
      const t = document.createElement('table');
      const rows = [[`Entry ${i + 1}`, `${formatDate(e.created)}, ${e.challengeTitle || 'Free play'}`], ['My question', e.question],
        ['Prompt I gave the AI', e.prompt], ['What the AI said', e.aiReply], ['How I checked it', e.checked],
        ['Was the AI right?', `${VERDICTS[e.verdict] ?? ''}${e.verdictWhy ? `. ${e.verdictWhy}` : ''}`], ['What I changed', e.changed]];
      for (const [k, v] of rows) {
        const tr = document.createElement('tr');
        const th = document.createElement('th'); th.textContent = k;
        const td = document.createElement('td');
        if (k.startsWith('Prompt')) { const pre = document.createElement('pre'); pre.textContent = v; td.appendChild(pre); } else td.textContent = v || '';
        tr.append(th, td); t.appendChild(tr);
      }
      area.appendChild(t);
    });
    if (!log.length) { const p = document.createElement('p'); p.textContent = 'No entries yet.'; area.appendChild(p); }
    window.print();
  });

  updateBadge();

  return {
    getLog: () => log.map((e) => ({ ...e })),
    // Merge an aiLog array from a loaded .robot.json file. Returns how many entries were added.
    mergeFromFile(list) { const n = mergeLog(log, list); saveLog(log); updateBadge(); return n; },
    isDialogOpen: () => $('askDlg').open || $('logDlg').open,
  };
}
