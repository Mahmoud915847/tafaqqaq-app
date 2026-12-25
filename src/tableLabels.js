// Gives every table cell a data-label with the name of its column, so responsive.css can show the table as cards on phones.
function label(table) {
  const heads = [...table.querySelectorAll('thead th')].map((th) => th.textContent.trim());
  if (!heads.length) return;
  table.querySelectorAll('tbody tr').forEach((tr) => {
    [...tr.children].forEach((td, i) => {
      if (td.tagName === 'TD' && td.dataset.label !== (heads[i] ?? '')) td.dataset.label = heads[i] ?? '';
    });
  });
}

let queued = false;
function run() {
  queued = false;
  document.querySelectorAll('table').forEach(label);
}

new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(run);
}).observe(document.documentElement, { childList: true, subtree: true });
