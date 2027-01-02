// ---- Heating on the plan: the underfloor loops (DESIGN-DF-HEATING-V1); only the card draws them ----
/** HT7 / HT11: the loops (serpentine) inside one heated area: polys = rooms' shapes in plan % (joined areas are
 *  passed together and treated as one: a row runs across every one it crosses), sp / mg = spacing and margin in %
 *  of the width, ar = width / height of the picture. Returns polylines in plan %. */
function dfHeatLoops(polys, sp, mg, ar) {
  if (!polys.length || !(sp > 0)) return [];
  const Y = (p) => p[1] / ar; // y in width units, so spacing is the same both ways
  const rings = polys.map((pl) => pl.map((p) => [p[0], Y(p)]));
  let y0 = Infinity, y1 = -Infinity;
  for (const r of rings) for (const p of r) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  // Crossings of one row with every ring, merged into spans (a span may run over several joined rooms).
  const spansAt = (y) => {
    const xs = [];
    for (const r of rings) {
      const ix = [];
      for (let i = 0; i < r.length; i++) {
        const a = r[i], b = r[(i + 1) % r.length];
        if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) ix.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      ix.sort((p, q) => p - q);
      for (let i = 0; i + 1 < ix.length; i += 2) xs.push([ix[i], ix[i + 1]]);
    }
    xs.sort((p, q) => p[0] - q[0]);
    const out = [];
    for (const s of xs) {
      const last = out[out.length - 1];
      if (last && s[0] <= last[1] + mg * 0.5) last[1] = Math.max(last[1], s[1]); // rooms that touch: one span
      else out.push([...s]);
    }
    return out.map(([a, b]) => [a + mg, b - mg]).filter(([a, b]) => b - a > sp * 0.5);
  };
  // Inside at the margin: a row keeps only the part that is also inside at y ± margin (the margin from the walls above
  // and below, also where a room widens into the next one).
  const cut = (A, B) => {
    const o = [];
    for (const [a, b] of A) for (const [c, d] of B) if (Math.min(b, d) - Math.max(a, c) > sp * 0.5) o.push([Math.max(a, c), Math.min(b, d)]);
    return o;
  };
  const rows = [];
  for (let y = y0 + mg + sp / 2; y < y1 - mg; y += sp) rows.push({ y, s: cut(cut(spansAt(y), spansAt(y - mg)), spansAt(y + mg)) });
  // Join row after row, alternating sides, while the next span lies under the end of the current one.
  const paths = [];
  let cur = null, side = 0;
  for (const r of rows) {
    for (const [a, b] of r.s) {
      const pts = side ? [[b, r.y], [a, r.y]] : [[a, r.y], [b, r.y]];
      const end = cur && cur[cur.length - 1];
      if (end && Math.abs(end[0] - pts[0][0]) < sp * 0.9 && r.y - end[1] < sp * 1.2) cur.push(...pts);
      else {
        if (cur) paths.push(cur);
        cur = pts;
      }
    }
    side ^= 1;
  }
  if (cur) paths.push(cur);
  return paths.map((pl) => pl.map((p) => [p[0], p[1] * ar]));
}

export { dfHeatLoops };
