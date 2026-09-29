// Reading-order layout of the product grid (needed by the serial/directed models).
// computeLayout is pure (testable); readLayoutFromDOM is the thin DOM adapter.
export function computeLayout(rects, { rowTolerance = 0.5 } = {}) {
  const sorted = [...rects].sort((a, b) => a.top - b.top || a.left - b.left);
  const rows = [];
  for (const r of sorted) {
    const row = rows[rows.length - 1];
    if (row && r.top - row.top <= rowTolerance * (row.height || r.height || 1)) row.items.push(r);
    else rows.push({ top: r.top, height: r.height, items: [r] });
  }
  const byId = {};
  let index = 0;
  let cols = 0;
  rows.forEach((row, ri) => {
    row.items.sort((a, b) => a.left - b.left);
    cols = Math.max(cols, row.items.length);
    row.items.forEach((r, ci) => {
      byId[r.id] = {
        index: index++,
        row: ri,
        col: ci,
        group: r.group ?? null,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
      };
    });
  });
  const groups = [...new Set(Object.values(byId).map((v) => v.group).filter((g) => g != null))];
  return { byId, count: index, rows: rows.length, cols, groups };
}

export function readLayoutFromDOM(root = document, selector = '[data-aoi-type="product-card"]') {
  const rects = [];
  root.querySelectorAll(selector).forEach((el) => {
    const r = el.getBoundingClientRect();
    rects.push({
      id: el.getAttribute("data-aoi-id"),
      top: r.top + window.scrollY,
      left: r.left + window.scrollX,
      width: r.width,
      height: r.height,
      group: el.getAttribute("data-aoi-group"),
    });
  });
  return computeLayout(rects);
}

export function readCTARects(root = document, selector = '[data-aoi-type="cart-button"], [data-cta]') {
  const out = [];
  root.querySelectorAll(selector).forEach((el) => {
    const r = el.getBoundingClientRect();
    out.push({ left: r.left + window.scrollX, top: r.top + window.scrollY, width: r.width, height: r.height });
  });
  return out;
}
