import { CARDS, GROUPS, DRAWERS } from "./cards-data.js";

// MakeCode's drawer colours, darkened just enough for white text to be easy to
// read (WCAG AA, 4.5:1). Same hue, so blocks still match the drawers.
function lum(hex) {
  const c = hex.replace("#", "").match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function readable(hex) {
  let [r, g, b] = hex.replace("#", "").match(/../g).map((x) => parseInt(x, 16));
  const toHex = () => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  for (let i = 0; i < 40 && 1.05 / (lum(toHex()) + 0.05) < 4.6; i++) { r *= 0.94; g *= 0.94; b *= 0.94; }
  return toHex();
}

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// [drawer, text, inner?] -> a block shape; blocks with inner blocks are C-shaped.
function drawBlock([drawer, text, inner]) {
  const b = el("div", inner ? "blk c" : "blk");
  b.style.setProperty("--c", readable(DRAWERS[drawer] ?? "#666"));
  const head = el("div", "blk-head", text);
  head.title = `${drawer} drawer`;
  b.appendChild(head);
  if (inner) {
    const body = el("div", "blk-body");
    for (const i of inner) body.appendChild(drawBlock(i));
    b.append(body, el("div", "blk-foot"));
  }
  return b;
}

function card(c) {
  const art = el("article", "code-card");
  art.id = c.id;
  const h = el("h3", null, c.title);
  const tag = el("span", "skill", c.skill);
  art.append(h, tag);
  const cols = el("div", "cols");
  const blocks = el("div", "col blocks");
  blocks.appendChild(el("p", "col-label", "MakeCode blocks"));
  const drawers = new Set();
  const walk = (b) => { drawers.add(b[0]); (b[2] ?? []).forEach(walk); };
  c.blocks.forEach(walk);
  (c.also ?? []).forEach((d) => drawers.add(d));
  for (const b of c.blocks) blocks.appendChild(drawBlock(b));
  blocks.appendChild(el("p", "drawers", `Drawers: ${[...drawers].join(", ")}`));
  const py = el("div", "col python");
  const label = el("p", "col-label", "Python");
  const copy = el("button", "copy", "Copy");
  copy.type = "button";
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(c.python); copy.textContent = "Copied"; }
    catch { copy.textContent = "Select and copy"; }
    setTimeout(() => (copy.textContent = "Copy"), 1800);
  });
  label.appendChild(copy);
  const pre = el("pre", null);
  pre.appendChild(el("code", null, c.python));
  py.append(label, pre);
  cols.append(blocks, py);
  art.appendChild(cols);
  if (c.note) art.appendChild(el("p", "card-note", c.note));
  art.dataset.search = [c.title, c.skill, c.note, c.python, JSON.stringify(c.blocks)].join(" ").toLowerCase();
  return art;
}

const root = $("cards");
const index = $("cards-index");
for (const g of GROUPS) {
  const sec = el("section", "card-group");
  sec.id = `group-${g.id}`;
  sec.appendChild(el("h2", null, g.title));
  for (const c of CARDS.filter((x) => x.group === g.id)) sec.appendChild(card(c));
  root.appendChild(sec);
  const a = el("a", null, g.title);
  a.href = `#group-${g.id}`;
  index.appendChild(a);
}

function filter() {
  const q = $("cards-search").value.trim().toLowerCase();
  let n = 0;
  for (const a of root.querySelectorAll(".code-card")) {
    const show = !q || q.split(/\s+/).every((w) => a.dataset.search.includes(w));
    a.hidden = !show;
    if (show) n++;
  }
  for (const s of root.querySelectorAll(".card-group")) s.hidden = !s.querySelector(".code-card:not([hidden])");
  $("cards-count").textContent = q ? `${n} card${n === 1 ? "" : "s"}` : `${CARDS.length} cards`;
}
$("cards-search").addEventListener("input", filter);
filter();
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
window.addEventListener("site:go", (e) => document.getElementById(e.detail)?.scrollIntoView({ behavior: "smooth" }));
