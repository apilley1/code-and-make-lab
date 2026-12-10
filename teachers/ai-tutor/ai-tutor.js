// Shows the tutor instructions (from the .txt files beside this page) with copy buttons.
const files = { "coding-text": "coding-tutor.txt", "robot-text": "robot-tutor.txt" };

for (const [id, file] of Object.entries(files)) {
  const pre = document.getElementById(id);
  fetch(file).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
    .then((t) => { pre.textContent = t; })
    .catch(() => { pre.textContent = "The instructions didn't load. Use the Download button instead."; });
}

for (const btn of document.querySelectorAll("[data-copy]")) {
  const label = btn.textContent;
  btn.addEventListener("click", async () => {
    const pre = document.getElementById(btn.dataset.copy);
    try {
      await navigator.clipboard.writeText(pre.textContent);
      btn.textContent = "Copied ✓";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
      btn.textContent = "Press Ctrl+C to copy";
    }
    setTimeout(() => { btn.textContent = label; }, 2500);
  });
}
