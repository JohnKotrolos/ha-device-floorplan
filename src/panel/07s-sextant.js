import { esc } from "./00-head.js";
import { dfFlatShape } from "./00b-shape-arc.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  // ------------------------------------------------------------------ Send to Sextant (SPEC-SEXTANT-SYNC)
  // HIDDEN: no menu entry until Sextant's import exists (John, 4 Dec 2026). Opened only by calling _sxOpen().
  // This floor's rooms and placed Bluetooth proxies go into Sextant's own layout (sextant/layout/get → save).
  // Sextant's floor is found by HA floor (else by name). How our picture sits on Sextant's: fitted from the rooms
  // both know (same HA area: scale, turn, shift); with fewer than two, from the top-left of a measured floor.
  // Nothing in Sextant is removed. Its whole layout is kept in HA before every send (Undo).
  // A: small gaps between rooms (< 0.30 m) are closed in what is sent (the DF plan stays as drawn).
  // B: what was sent is kept per plan; a proxy is sent again only if it moved / changed height > 0.05 m, a room only
  //    if its outline changed > 0.05 m (moving a proxy in Sextant starts its calibration again).

  _sxAvailable() {
    return !!(this._hass && this._hass.services && this._hass.services.sextant);
  },

  _sxCentroid(pts) {
    if (!pts || pts.length < 3) return null;
    let a = 0, cx = 0, cy = 0;
    pts.forEach(([x0, y0], i) => {
      const [x1, y1] = pts[(i + 1) % pts.length];
      const c = x0 * y1 - x1 * y0;
      a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
    });
    if (Math.abs(a) < 1e-9) return [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
    return [cx / (3 * a), cy / (3 * a)];
  },

  /** Scale, turn and shift taking the first points onto the second, least squares (as sextant.py fit()). */
  _sxFit(pairs) {
    if (pairs.length < 2) return null;
    const n = pairs.length;
    const m = (i, j) => pairs.reduce((t, p) => t + p[i][j], 0) / n;
    const [mx, my, nx, ny] = [m(0, 0), m(0, 1), m(1, 0), m(1, 1)];
    let sxx = 0, sxy = 0, ss = 0;
    for (const [[x, y], [u, v]] of pairs) {
      const [a, b, c, d] = [x - mx, y - my, u - nx, v - ny];
      sxx += a * c + b * d; sxy += a * d - b * c; ss += a * a + b * b;
    }
    if (ss < 1e-12) return null;
    const k = Math.hypot(sxx, sxy) / ss, th = Math.atan2(sxy, sxx);
    const cs = k * Math.cos(th), sn = k * Math.sin(th);
    const tx = nx - (cs * mx - sn * my), ty = ny - (sn * mx + cs * my);
    return { a: cs, b: -sn, c: sn, d: cs, tx, ty };
  },

  /** A fit {a, b, c, d, tx, ty} as a function: (x, y) → [a·x + b·y + tx, c·x + d·y + ty]. */
  _sxFn(m) {
    return (x, y) => [m.a * x + m.b * y + m.tx, m.c * x + m.d * y + m.ty];
  },

  /** Spec A: close gaps < tol between rooms. rooms = {id: [[x, y], …]} (one unit, e.g. Sextant px); changed in place.
   *  Two sides of different rooms that face each other (near-parallel, within 5°, each outside the other room) and
   *  overlap along their length are both moved to their midline over the overlapping stretch only: a side longer
   *  than the stretch keeps the rest where it was (a small step). Returns the number of gaps closed. */
  _sxCloseGaps(rooms, tol) {
    const ids = Object.keys(rooms);
    const minLen = tol / 3, endTol = tol / 6, cos5 = Math.cos((5 * Math.PI) / 180);
    const area = (P) => P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
    let closed = 0;
    for (let guard = 0; guard < 200; guard++) {
      let best = null;
      for (let ia = 0; ia < ids.length && !best; ia++) {
        const A = rooms[ids[ia]], sa = Math.sign(area(A));
        for (let ib = ia + 1; ib < ids.length && !best; ib++) {
          const B = rooms[ids[ib]], sb = Math.sign(area(B));
          for (let i = 0; i < A.length && !best; i++) {
            const P = A[i], Q = A[(i + 1) % A.length];
            const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
            if (L < minLen) continue;
            const u = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L];
            const nA = [u[1] * sa, -u[0] * sa]; // A's outward normal
            for (let j = 0; j < B.length; j++) {
              const R = B[j], S = B[(j + 1) % B.length];
              const M = Math.hypot(S[0] - R[0], S[1] - R[1]);
              if (M < minLen) continue;
              const v = [(S[0] - R[0]) / M, (S[1] - R[1]) / M];
              if (Math.abs(u[0] * v[0] + u[1] * v[1]) < cos5) continue;
              const nB = [v[1] * sb, -v[0] * sb];
              if (nA[0] * nB[0] + nA[1] * nB[1] > -cos5) continue; // they must face each other
              const t = (X) => (X[0] - P[0]) * u[0] + (X[1] - P[1]) * u[1];
              const d = (X) => (X[0] - P[0]) * nA[0] + (X[1] - P[1]) * nA[1];
              const g = (d(R) + d(S)) / 2; // gap (B's side outside A)
              if (!(g > 0.002 * tol && g < tol)) continue;
              if (Math.abs(d(R) - d(S)) > tol / 3) continue;
              const lo = Math.max(0, Math.min(t(R), t(S))), hi = Math.min(L, Math.max(t(R), t(S)));
              if (hi - lo < minLen) continue;
              best = { A, i, P, u, nA, L, B, j, R, v, nB, M, g, lo, hi };
            }
          }
        }
      }
      if (!best) break;
      const { A, i, P, u, nA, L, B, j, R, v, nB, M, g, lo, hi } = best;
      // Each side moves g/2 towards the other over [lo, hi] (A's length); the same stretch on B's side.
      const shift = (Pl, k, O, dir, n, len, a, b) => {
        const at = (s, m) => [O[0] + dir[0] * s + n[0] * m, O[1] + dir[1] * s + n[1] * m];
        const pts = [];
        if (a > endTol) pts.push(at(a, 0));
        pts.push(at(a <= endTol ? 0 : a, g / 2), at(b >= len - endTol ? len : b, g / 2));
        if (b < len - endTol) pts.push(at(b, 0));
        // The side's own corners: moved when the stretch reaches them, else kept; new points go between them.
        const Q = Pl[(k + 1) % Pl.length];
        if (a <= endTol) { Pl[k][0] = pts[0][0]; Pl[k][1] = pts[0][1]; pts.shift(); }
        if (b >= len - endTol) { const last = pts.pop(); Q[0] = last[0]; Q[1] = last[1]; }
        Pl.splice(k + 1, 0, ...pts);
      };
      const tB = (X) => (X[0] - R[0]) * v[0] + (X[1] - R[1]) * v[1];
      const atA = (s) => [P[0] + u[0] * s, P[1] + u[1] * s];
      const b0 = Math.max(0, Math.min(tB(atA(lo)), tB(atA(hi)))), b1 = Math.min(M, Math.max(tB(atA(lo)), tB(atA(hi))));
      const Pb = [B[j][0], B[j][1]];
      shift(A, i, P.slice(), u, nA, L, lo, hi); // A's side outwards, towards B
      shift(B, j, Pb, v, nB, M, b0, b1); // B's side outwards, towards A
      closed++;
    }
    return closed;
  },

  /** Points of a sent outline / proxy differ by more than tol (same unit)? */
  _sxMoved(a, b, tol) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return true;
    return a.some((p, i) => !b[i] || Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) > tol);
  },

  /** What a send would do, without doing it: {problem} or {layout (the new one), before, rooms, proxies, gaps, sent, how}.
   *  last = what was sent last time for this plan ({fit, rooms: {aid: [[x, y]…]}, proxies: {mac: {x, y, h}}}). */
  _sxPlan(res, last) {
    const p = this._plan();
    const layout = res && res.layout && Array.isArray(res.layout.floor) ? res.layout : null;
    if (!p || !this.work) return { problem: "No floor open." };
    if (!layout) return { problem: "Sextant has no layout yet. Create a floor in Sextant first (its Edit page), then send." };
    const haFloor = p.floor_id && (this._hass.floors || {})[p.floor_id];
    let fi = layout.floor.findIndex((f) => f && p.floor_id && f.floor_id === p.floor_id);
    if (fi < 0) fi = layout.floor.findIndex((f) => f && [p.name, haFloor && haFloor.name].filter(Boolean).map((x) => String(x).toLowerCase()).includes(String(f.name || "").toLowerCase()));
    if (fi < 0) return { problem: `Sextant has no floor for “${p.name}”. Create it in Sextant first (with its picture), link it to the same Home Assistant floor, then send.` };
    const floor = JSON.parse(JSON.stringify(layout.floor[fi]));
    const W = p.width || 0, H = p.height || 0;
    const shapes = Object.entries(this.work.shapes || {}).map(([aid, sp]) => [aid, dfFlatShape(sp, this._ratio())]).filter(([, sp]) => Array.isArray(sp) && sp.length >= 3);
    const toPx = (q) => [(q[0] * W) / 100, (q[1] * H) / 100];
    const zc = (z) => this._sxCentroid((z.cords || []).filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.y)).map((c) => [c.x, c.y]));
    // How our picture's pixels become Sextant's: from the rooms both know, else from the top-left at both scales.
    const pairs = [];
    for (const [aid, sp] of shapes) {
      const z = (floor.zones || []).find((zz) => zz && zz.area_id === aid);
      const a = this._sxCentroid(sp.map(toPx)), b = z && zc(z);
      if (a && b) pairs.push([a, b]);
    }
    const sc = this._scale();
    const L = (last && typeof last === "object" ? last : null) || {};
    // B: the line-up of the last send is kept, so our own earlier send (now Sextant's rooms) can't shift it a little
    // every time; it is fitted again only when the plan's picture size changed.
    let fit = L.fit && L.fit.w === W && L.fit.h === H ? L.fit : null;
    let how = fit ? "Lined up as at the last send." : "";
    if (!fit && (fit = this._sxFit(pairs))) how = `Lined up from ${pairs.length} rooms both have.`;
    if (!fit) {
      if (!sc.x || !sc.y || !floor.scale) return { problem: "Can't line this floor up with Sextant's: draw at least two of the same rooms in both (same Home Assistant areas), or measure this floor and set a scale in Sextant." };
      fit = { a: sc.x * floor.scale, b: 0, c: 0, d: sc.y * floor.scale, tx: 0, ty: 0 };
      how = "Placed from the top-left corner at both floors' scales (fewer than two rooms in common): check it in Sextant.";
    }
    fit = { ...fit, w: W, h: H };
    const T = this._sxFn(fit);
    // Metres per Sextant pixel: Sextant's own scale (px per metre), else ours through the fit.
    const k = Math.hypot(...[0, 1].map((ax) => T(1, 0)[ax] - T(0, 0)[ax]));
    const mpp = floor.scale > 0 ? 1 / floor.scale : sc.x && k > 0 ? sc.x / k : null;
    const r1 = (v) => Math.round(v * 10) / 10;
    // Rooms in Sextant pixels; A: gaps closed on these (only when we know metres).
    const outl = {};
    for (const [aid, sp] of shapes) outl[aid] = sp.map((q) => T(...toPx(q)));
    const gaps = mpp ? this._sxCloseGaps(outl, 0.3 / mpp) : 0;
    const tol = mpp ? 0.05 / mpp : 0.5;
    const sent = { fit, rooms: {}, proxies: {} };
    const rooms = { added: [], updated: [], unchanged: [] };
    floor.zones = Array.isArray(floor.zones) ? floor.zones : [];
    for (const [aid] of shapes) {
      const name = (this.areaById.get(aid) || {}).name || aid;
      const pts = outl[aid].map(([x, y]) => [r1(x), r1(y)]);
      let z = floor.zones.find((zz) => zz && zz.area_id === aid);
      if (!z) z = floor.zones.find((zz) => zz && !zz.area_id && String(zz.name || "").toLowerCase() === name.toLowerCase());
      const prev = (L.rooms || {})[aid];
      if (z && prev && !this._sxMoved(pts, prev, tol)) { rooms.unchanged.push(name); sent.rooms[aid] = prev; continue; }
      sent.rooms[aid] = pts;
      const cords = pts.map(([x, y]) => ({ x, y }));
      if (z) { z.cords = cords; z.area_id = aid; rooms.updated.push(name); }
      else { floor.zones.push({ name, area_id: aid, cords }); rooms.added.push(name); }
    }
    // Bluetooth proxies Sextant knows (Bermuda's scanners), placed on this floor: found by MAC, else by name.
    const hex = (m) => String(m || "").toLowerCase().replace(/[^0-9a-f]/g, "");
    const proxies = { added: [], updated: [], unchanged: [], elsewhere: [] };
    floor.receivers = Array.isArray(floor.receivers) ? floor.receivers : [];
    for (const [addr, scn] of Object.entries(res.scanners || {})) {
      const a = String(addr).toLowerCase(), ah = hex(addr);
      const d = this.devices.find((x) => (x.macs || [x.mac]).some((m) => m && hex(m) === ah)) || this.devices.find((x) => scn.name && x.name === scn.name);
      const pos = d && this.work.positions[d.id];
      if (!pos || pos.approx) continue;
      const name = (d && d.name) || scn.name || scn.slug;
      const match = (r) => r && ((r.address && hex(r.address) === ah) || (scn.slug && r.entity_id === scn.slug));
      if (layout.floor.some((f, i) => i !== fi && (f.receivers || []).some(match))) { proxies.elsewhere.push(name); continue; }
      const [x, y] = T(...toPx([pos.x, pos.y]));
      const h = this._heightOf(d, pos);
      const now = { x: r1(x), y: r1(y), ...(h != null ? { h } : {}) };
      const r = floor.receivers.find(match);
      const prev = (L.proxies || {})[ah];
      const same = prev && !this._sxMoved([[now.x, now.y]], [[prev.x, prev.y]], tol) && ((prev.h == null && now.h == null) || (prev.h != null && now.h != null && Math.abs(prev.h - now.h) <= 0.05));
      if (r && same) { proxies.unchanged.push(name); sent.proxies[ah] = prev; continue; }
      sent.proxies[ah] = now;
      const cords = { x: now.x, y: now.y };
      if (r) { r.cords = cords; if (now.h != null) r.height = now.h; proxies.updated.push(name); }
      else { floor.receivers.push({ entity_id: scn.slug || a, address: a, cords, ...(now.h != null ? { height: now.h } : {}) }); proxies.added.push(name); }
    }
    const n = rooms.added.length + rooms.updated.length + proxies.added.length + proxies.updated.length;
    const out = { ...layout, floor: layout.floor.map((f, i) => (i === fi ? floor : f)) };
    return { layout: out, before: layout, floorName: floor.name, rooms, proxies, gaps, sent, n, how };
  },

  async _sxOpen() {
    const p = this._plan();
    this.s.menu = null;
    this.s.dialog = { type: "sextant", busy: true };
    this._render();
    const d = this.s.dialog;
    try {
      await this._flushSave();
      const [res, sy] = await Promise.all([this._hass.callWS({ type: "sextant/layout/get" }), this._ws("sextant_sync").catch(() => ({}))]);
      d.prevSent = ((sy && sy.sent) || {})[p.id] || null;
      d.plan = this._sxPlan(res, d.prevSent);
      d.backup = sy && sy.backup && sy.backup.plan === p.id ? sy.backup : null;
    } catch (e) {
      d.plan = { problem: `Sextant didn't answer: ${(e && e.message) || e}` };
    }
    d.busy = false;
    if (this.s.dialog === d) this._render();
  },

  async _sxSend() {
    const d = this.s.dialog;
    if (!d || !d.plan || !d.plan.layout || !d.plan.n || d.busy) return;
    d.busy = true; this._render();
    const id = this._plan().id;
    try {
      await this._ws("sextant_sync", { backup: { plan: id, floor: d.plan.floorName, at: Date.now(), layout: d.plan.before, sent: d.prevSent } });
      await this._hass.callWS({ type: "sextant/layout/save", layout: d.plan.layout });
      await this._ws("sextant_sync", { sent: { [id]: d.plan.sent } }).catch(() => null);
      this.s.dialog = null;
      this._toast(`Sent to Sextant: ${d.plan.floorName}`, false);
    } catch (e) {
      d.err = `Sextant refused: ${(e && e.message) || e}. Nothing was changed.`;
      d.busy = false;
    }
    this._render();
  },

  async _sxUndo() {
    const d = this.s.dialog;
    if (!d || !d.backup || d.busy) return;
    d.busy = true; this._render();
    try {
      await this._hass.callWS({ type: "sextant/layout/save", layout: d.backup.layout });
      // The "last sent" state goes back with the layout.
      await this._ws("sextant_sync", { backup: null, sent: { [d.backup.plan]: d.backup.sent || null } });
      this.s.dialog = null;
      this._toast("Sextant's layout is back as it was before the last send", false);
    } catch (e) {
      d.err = `Sextant refused the undo: ${(e && e.message) || e}`;
      d.busy = false;
    }
    this._render();
  },

  _sextantHtml(dlg, wrap) {
    const p = this._plan();
    const head = `<h2>Send to Sextant</h2><p>Rooms and Bluetooth proxies of <b>${esc(p ? p.name : "")}</b> go into Sextant's layout. Nothing in Sextant is removed, and its layout is kept before every send.</p>`;
    if (dlg.busy && !dlg.plan) return wrap(`${head}<p>Asking Sextant…</p>`, 520);
    const P = dlg.plan || {};
    const list = (t, xs) => (xs && xs.length ? `<li><b>${xs.length}</b> ${t}<small> · ${xs.map(esc).join(", ")}</small></li>` : "");
    const body = P.problem ? `<div class="box">${esc(P.problem)}</div>`
      : `<p>Into Sextant's floor <b>${esc(P.floorName)}</b>:</p><ul style="margin:4px 0 8px;padding-left:20px;line-height:1.5">
        ${list("rooms new", P.rooms.added)}${list("rooms updated", P.rooms.updated)}${list("proxies new", P.proxies.added)}${list("proxies updated", P.proxies.updated)}
        ${P.gaps ? `<li>Closed <b>${P.gaps}</b> small gap${P.gaps === 1 ? "" : "s"} between rooms (under 30 cm; your plan stays as drawn)</li>` : ""}
        ${list("rooms unchanged since the last send", P.rooms.unchanged)}${list("proxies unchanged since the last send (moved 5 cm or less)", P.proxies.unchanged)}
        ${list("proxies left alone (on another Sextant floor)", P.proxies.elsewhere)}
        ${P.n ? "" : `<li>Nothing to send: ${P.rooms.unchanged.length + P.proxies.unchanged.length ? "everything is as last sent." : "draw room shapes or place Bluetooth proxies first."}</li>`}</ul>
        <p style="opacity:.75;font-size:13px;margin:0">${esc(P.how)}</p>`;
    const bk = dlg.backup ? `<p style="font-size:13px;margin:10px 0 0">Last send: ${esc(new Date(dlg.backup.at).toLocaleString())}. <b>Undo last send</b> puts Sextant's layout back as it was before it.</p>` : "";
    const canSend = P.layout && P.n > 0;
    return wrap(`${head}${body}${bk}<div class="err" id="formerr">${esc(dlg.err || "")}</div>
      <div class="acts">${dlg.backup ? `<button class="btn" data-act="sxundo" ${dlg.busy ? "disabled" : ""}>Undo last send</button>` : ""}<button class="btn" data-act="closedlg">Close</button>${canSend ? `<button class="btn primary" data-act="sxsend" ${dlg.busy ? "disabled" : ""}>Send</button>` : ""}</div>`, 560);
  },
});

export {};
