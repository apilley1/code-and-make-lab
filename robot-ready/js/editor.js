// Robot Ready: a small code editor (textarea with line numbers, Python colouring and a run-line marker).
const KW = new Set(['for', 'in', 'if', 'else', 'elif', 'while', 'def', 'return', 'and', 'or', 'not', 'True', 'False', 'None', 'break', 'continue', 'pass', 'import', 'from', 'as']);
const CMDS = new Set(['home', 'move_to', 'move_joint', 'open_gripper', 'close_gripper', 'wait', 'set_speed', 'block_detected', 'say', 'range', 'print', 'str', 'int', 'len']);

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

export function highlight(code) {
  const re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    const [t] = m;
    if (m[1]) out += `<span class="tok-com">${esc(t)}</span>`;
    else if (m[2]) out += `<span class="tok-str">${esc(t)}</span>`;
    else if (m[3]) out += `<span class="tok-num">${t}</span>`;
    else if (KW.has(t)) out += `<span class="tok-kw">${t}</span>`;
    else if (CMDS.has(t)) out += `<span class="tok-cmd">${t}</span>`;
    else out += esc(t);
    last = re.lastIndex;
  }
  return out + esc(code.slice(last)) + '\n';
}

export class Editor {
  constructor({ textarea, hl, gutter, runLine, scroller }) {
    this.ta = textarea; this.hl = hl; this.gutter = gutter; this.runLine = runLine; this.scroller = scroller;
    this.onChange = () => {};
    this.ta.addEventListener('input', () => { this.refresh(); this.onChange(); });
    this.ta.addEventListener('keydown', e => this._keys(e));
    this.refresh();
  }
  get value() { return this.ta.value; }
  set value(v) { this.ta.value = v; this.refresh(); }
  set readOnly(b) { this.ta.readOnly = b; }

  refresh() {
    const code = this.ta.value;
    this.hl.innerHTML = highlight(code);
    const n = code.split('\n').length;
    let g = '';
    for (let i = 1; i <= n; i++) g += `<div data-line="${i}">${i}</div>`;
    this.gutter.innerHTML = g;
    // size the textarea to its content so the outer box scrolls both layers together
    this.ta.style.height = 'auto';
    this.ta.style.height = Math.max(this.ta.scrollHeight, this.scroller.clientHeight) + 'px';
    this.ta.style.width = Math.max(this.hl.scrollWidth, this.scroller.clientWidth - this.gutter.offsetWidth) + 'px';
    if (this._line) this.markLine(this._line, this._kind);
  }

  lineHeight() { return parseFloat(getComputedStyle(this.ta).lineHeight) || 21; }

  markLine(n, kind = 'run') {
    this._line = n; this._kind = kind;
    for (const d of this.gutter.querySelectorAll('.on, .err')) d.classList.remove('on', 'err');
    if (!n) { this.runLine.hidden = true; return; }
    const lh = this.lineHeight();
    this.runLine.hidden = false;
    this.runLine.classList.toggle('err', kind === 'error');
    this.runLine.style.top = (8 + (n - 1) * lh) + 'px';
    const g = this.gutter.querySelector(`[data-line="${n}"]`);
    if (g) g.classList.add(kind === 'error' ? 'err' : 'on');
    // keep the line visible
    const top = 8 + (n - 1) * lh, sc = this.scroller;
    if (top < sc.scrollTop || top + lh > sc.scrollTop + sc.clientHeight) sc.scrollTop = Math.max(0, top - sc.clientHeight / 3);
  }
  clearMark() { this.markLine(null); }

  _keys(e) {
    const ta = this.ta;
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      // Tab indents by 4 spaces; Shift+Tab removes. Press Escape first to leave the editor with Tab.
      if (this._escaped) { this._escaped = false; return; }
      e.preventDefault();
      const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      if (e.shiftKey) {
        const line = v.slice(ls);
        const rm = (line.match(/^ {1,4}/) || [''])[0].length;
        ta.value = v.slice(0, ls) + v.slice(ls + rm);
        ta.selectionStart = ta.selectionEnd = Math.max(ls, s - rm);
      } else if (s !== en && v.slice(s, en).includes('\n')) {
        const block = v.slice(ls, en).replace(/^/gm, '    ');
        ta.value = v.slice(0, ls) + block + v.slice(en);
        ta.selectionStart = ls; ta.selectionEnd = ls + block.length;
      } else {
        ta.setRangeText('    ', s, en, 'end');
      }
      this.refresh(); this.onChange();
    } else if (e.key === 'Escape') {
      this._escaped = true;
    } else if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
      // keep the indent, add 4 spaces after a colon
      e.preventDefault();
      const s = ta.selectionStart, v = ta.value;
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const line = v.slice(ls, s);
      let ind = (line.match(/^\s*/) || [''])[0];
      if (/:\s*(#.*)?$/.test(line)) ind += '    ';
      ta.setRangeText('\n' + ind, s, ta.selectionEnd, 'end');
      this.refresh(); this.onChange();
    } else {
      this._escaped = false;
    }
  }
}
