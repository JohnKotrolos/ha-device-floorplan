// 0.15.2: rooms with curved sides. A room corner is [x, y, open?, bulge?] in % of the plan: the bulge belongs to the side
// from this corner to the next (0 = straight; ±1 = a half circle; its sign = which side it bends to), as CAD "bulge" =
// the arc's height / half the side's length. Everything that works with room shapes uses the shape flattened into short
// straight pieces (dfFlatShape); only drawing in the Editor uses the corners and their bulges.

/** The extra values of a corner after x and y (open edge flag, bulge), kept when a corner is moved. */
function dfPtRest(q) {
  const b = Number(q && q[3]) || 0;
  if (b) return [q[2] ? 1 : 0, b];
  return q && q[2] ? [1] : [];
}

/** Points on the arc from A to B (both excluded), in "true" units (y already divided by the plan's ratio). */
function dfArcPts(A, B, b, n = 12) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const c = Math.hypot(dx, dy);
  if (!b || c < 1e-9) return [];
  b = Math.max(-1, Math.min(1, b));
  const h = c / 2, s = b * h;
  const nx = -dy / c, ny = dx / c;
  const apex = [(A[0] + B[0]) / 2 + nx * s, (A[1] + B[1]) / 2 + ny * s];
  const r = (h * h + s * s) / (2 * Math.abs(s));
  const sg = s > 0 ? 1 : -1;
  const C = [apex[0] - nx * sg * r, apex[1] - ny * sg * r];
  const th = 4 * Math.atan(Math.abs(b));
  const a0 = Math.atan2(A[1] - C[1], A[0] - C[0]);
  const at = (a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];
  const m1 = at(a0 + th / 2), m2 = at(a0 - th / 2);
  const dir = Math.hypot(m2[0] - apex[0], m2[1] - apex[1]) < Math.hypot(m1[0] - apex[0], m1[1] - apex[1]) ? -1 : 1;
  const k = Math.max(4, Math.round((n * th) / Math.PI));
  const out = [];
  for (let i = 1; i < k; i++) out.push(at(a0 + (dir * th * i) / k));
  return out;
}

/** The middle of a side (its arc's top when bent), in % of the plan. */
function dfSideMid(P, Q, ratio = 1) {
  const R = ratio || 1;
  const b = Number(P[3]) || 0;
  const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2;
  if (!b) return [mx, my];
  const dx = Q[0] - P[0], dy = (Q[1] - P[1]) / R;
  const c = Math.hypot(dx, dy) || 1;
  const s = b * (c / 2);
  return [mx + (-dy / c) * s, my + (dx / c) * s * R];
}

/** The shape as straight pieces: arcs become short lines (open-edge flags carried along). Straight shapes unchanged. */
function dfFlatShape(pts, ratio = 1) {
  if (!Array.isArray(pts) || !pts.some((p) => p && Number(p[3]))) return pts;
  const R = ratio || 1;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const P = pts[i], Q = pts[(i + 1) % pts.length];
    const f = P[2] ? [1] : [];
    out.push([P[0], P[1], ...f]);
    for (const q of dfArcPts([P[0], P[1] / R], [Q[0], Q[1] / R], Number(P[3]) || 0)) out.push([r3(Math.min(100, Math.max(0, q[0]))), r3(Math.min(100, Math.max(0, q[1] * R))), ...f]);
  }
  return out;
}

/** A shape's area in "% × %" of the plan (shoelace, flattened), for m²: × (width px / 100) × (height px / 100) × m/px². */
function dfShapeArea(pts, ratio = 1) {
  const F = dfFlatShape(pts, ratio) || [];
  let A = 0;
  for (let i = 0; i < F.length; i++) {
    const P = F[i], Q = F[(i + 1) % F.length];
    A += P[0] * Q[1] - Q[0] * P[1];
  }
  return Math.abs(A) / 2;
}

export { dfArcPts, dfFlatShape, dfPtRest, dfShapeArea, dfSideMid };
