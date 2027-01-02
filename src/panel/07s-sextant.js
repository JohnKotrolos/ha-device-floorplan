import { dfH, dfT } from "./../i18n/i18n.js";
import { clone, dfSrv, lsGet, lsSet } from "./00-head.js";
import { esc } from "./00-head.js";
import { dfFlatShape } from "./00b-shape-arc.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  // ------------------------------------------------------------------ Send to Sextant (SPEC-SEXTANT-SYNC, 0.15.11)
  // Sextant's own import (sextant.import_layout, Sextant 2026.12.8.1+), one floor at a time: the plan's picture (copied
  // under /local/ by DF), its scale (px per metre), the rooms (HA areas, small gaps < 0.30 m closed), anchor pins shared
  // by all floors of the house, and the placed Bluetooth proxies. Coordinates are the plan picture's pixels.
  // Everything DF creates in Sextant carries source device_floorplan; a sent list replaces DF's items of that kind, a
  // list left out isn't touched (B: a kind whose items didn't change since the last send is left out).
  // Always a dry run first: the user sees what Sextant would create, update, remove or skip, then sends. A floor drawn
  // in Sextant is only changed with "Take over" (adopt). Sextant's whole layout is kept before every send (Undo).
  // Changes made in Sextant to DF's items come back: proxies moved there move here (Undo), room shapes ask first.

  _sxAvailable() {
    const sv = this._hass && this._hass.services && this._hass.services.sextant;
    return !!(sv && sv.import_layout);
  },

  /** Spec A: close gaps < tol between rooms. rooms = {id: [[x, y], …]} (one unit, e.g. picture px); changed in place.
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

  /** The floor's sync settings per kind {picture, rooms, anchors, proxies}: {dir, auto}, from its connection
   *  (mode df: all DF → Sextant; sx: from Sextant; proxies: only them, in pdir). _sxForce overrides (a preview). */
  _sxSettings(planId) {
    if (this._sxForce) return { picture: { dir: "df", auto: false }, rooms: { dir: "df", auto: false }, anchors: { dir: "df", auto: false }, proxies: { dir: "df", auto: false }, ...this._sxForce };
    const c = ((this._sxState && this._sxState.settings) || {})[planId] || {};
    const a = !!c.auto, k = (dir) => ({ dir, auto: a });
    if (c.mode === "sx") return { picture: k("off"), rooms: k("sx"), anchors: k("off"), proxies: k("sx") };
    if (c.mode === "proxies") return { picture: k("off"), rooms: k("off"), anchors: k("off"), proxies: k(c.pdir === "df" ? "df" : "sx") };
    return { picture: k("df"), rooms: k("df"), anchors: k("df"), proxies: k("df") };
  },

  /** How Sextant's drawing of this floor sits on DF's picture: the similarity (turn, one scale, shift) from Sextant's
   *  pixels to this picture's pixels, least squares on the centres of the rooms both have (same HA area). k = scale,
   *  err = the average distance left (this picture's pixels), n = rooms used. Null with fewer than 2 rooms. */
  _sxFit(sxFloor, dfRooms) {
    const cen = (P) => {
      let a = 0, cx = 0, cy = 0;
      P.forEach(([x0, y0], i) => { const [x1, y1] = P[(i + 1) % P.length]; const c = x0 * y1 - x1 * y0; a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c; });
      return Math.abs(a) < 1e-9 ? [P.reduce((t, q) => t + q[0], 0) / P.length, P.reduce((t, q) => t + q[1], 0) / P.length] : [cx / (3 * a), cy / (3 * a)];
    };
    const pairs = [];
    for (const z of sxFloor.zones || []) {
      if (!z || z.no_go || !z.area_id || !dfRooms[z.area_id] || !Array.isArray(z.cords) || z.cords.length < 3) continue;
      pairs.push([cen(z.cords.map((c) => [c.x, c.y])), cen(dfRooms[z.area_id])]);
    }
    if (pairs.length < 2) return null;
    const n = pairs.length;
    const mx = pairs.reduce((t, q) => t + q[0][0], 0) / n, my = pairs.reduce((t, q) => t + q[0][1], 0) / n;
    const nx = pairs.reduce((t, q) => t + q[1][0], 0) / n, ny = pairs.reduce((t, q) => t + q[1][1], 0) / n;
    let sxx = 0, sxy = 0, ss = 0;
    for (const [[x, y], [u, v]] of pairs) {
      const a = x - mx, b = y - my, c = u - nx, d = v - ny;
      sxx += a * c + b * d; sxy += a * d - b * c; ss += a * a + b * b;
    }
    if (ss < 1e-9) return null;
    const k = Math.hypot(sxx, sxy) / ss, th = Math.atan2(sxy, sxx);
    const co = k * Math.cos(th), si = k * Math.sin(th), r6 = (v) => Math.round(v * 1e6) / 1e6;
    const t = { a: r6(co), b: r6(-si), c: r6(si), d: r6(co), tx: r6(nx - (co * mx - si * my)), ty: r6(ny - (si * mx + co * my)), k, turn: (th * 180) / Math.PI, n };
    t.err = pairs.reduce((s2, [[x, y], [u, v]]) => s2 + Math.hypot(t.a * x + t.b * y + t.tx - u, t.c * x + t.d * y + t.ty - v), 0) / n;
    return t;
  },

  /** Sextant's version (manifest), e.g. "2026.12.21.2"; Take over needs 2026.12.13.5 (Undo brings the picture back). */
  async _sxVersion() {
    if (this._sxVer !== undefined) return this._sxVer;
    try { this._sxVer = ((await this._hass.callWS({ type: "manifest/get", integration: "sextant" })) || {}).version || null; } catch (e) { this._sxVer = null; }
    return this._sxVer;
  },

  _sxAtLeast(v, want) {
    const a = String(v || "").split(".").map(Number), b = want.split(".").map(Number);
    for (let i = 0; i < b.length; i++) { if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; }
    return true;
  },

  _sxHex(m) {
    return String(m || "").toLowerCase().replace(/[^0-9a-f]/g, "");
  },

  /** The DF device that is a Sextant scanner (Bermuda's Bluetooth proxies): by MAC (its Bluetooth or Wi-Fi one), else name. */
  /** Sextant's coordinate frame for a picture W × H: every floor's points are on the picture stretched to 2000 pixels
   *  wide (Sextant's sextant-map.js MAP_FRAME_WIDTH: "The layout's coordinate frame is NOT the image's natural
   *  pixels"), and its scale is pixels of that frame per metre. k = Sextant pixels per DF picture pixel. */
  _sxFrame(W, H) {
    const w = 2000;
    return { w, h: W ? (w * H) / W : 0, k: W ? w / W : 1 };
  },

  /** The Sextant notification's link, ?sextant=<plan id> (John 24 Dec 14:59): that floor, then the Sextant window.
   *  The address is put back without it, so a reload doesn't open the window again. */
  _sxFromUrl() {
    const u = new URL(window.location.href), pid = u.searchParams.get("sextant");
    if (pid === null) return;
    u.searchParams.delete("sextant");
    window.history.replaceState(window.history.state, "", u.pathname + (u.search || "") + u.hash);
    const p = this.plans.find((x) => x.id === pid);
    if (!p) return;
    if (p.id !== this.s.planId) this._openPlan(p.id);
    void this._sxSyncOpen(p.id).catch(() => {});
  },

  // ------------------------------------------------- map position (John 24 Dec 14:54: it goes with DF's main floor)
  /** DF's main floor (the property's; without a property, the only floor), when it is aligned on the map. */
  _sxSiteMain(p) {
    const pr = this.property || {};
    const main = pr.main_plan ? this.plans.find((x) => x.id === pr.main_plan) : (p && this.plans.filter((x) => x.kind === "floor").length <= 1 ? p : null);
    return main && main.geo && typeof main.geo.lat === "number" && typeof main.geo.lon === "number" && main.north != null && main.width && main.height && this._mpp(main) ? main : null;
  },

  /** Whether option 1 on plan p will set Sextant's map position: the main floor is aligned and is p, or is in Sextant already. */
  _sxSiteGoes(res, p) {
    const m = this._sxSiteMain(p);
    if (!m) return false;
    const mine = (f) => f && f.source && f.source.integration === "device_floorplan" && f.source.id === m.id;
    return m.id === p.id || (((res && res.layout && res.layout.floor) || []).some(mine));
  },

  /** After option 1: Sextant's map position from DF's main floor. Sextant's site is where its house frame's origin is
   *  (lat / lon) and its turn (° clockwise); the frame is Sextant's reference floor in metres (sextant/property gives
   *  each floor's place in it). DF's main floor: its picture's centre at geo, turned by wrap(−north). */
  async _sxSiteSync() {
    const m = this._sxSiteMain(this._plan());
    if (!m) return;
    const res = await this._hass.callWS({ type: "sextant/layout/get" });
    const f = ((res && res.layout && res.layout.floor) || []).find((x) => x && x.source && x.source.integration === "device_floorplan" && x.source.id === m.id);
    if (!f || !(f.scale > 0)) return;
    const prop = await this._hass.callWS({ type: "sextant/property" });
    const frames = (prop && prop.frames) || {}, fr = frames[f.name];
    if (!fr || (!fr.registered && Object.keys(frames).length > 1)) return; // not in the house frame yet: nothing sure to send
    const SF = this._sxFrame(m.width, m.height), wrap = (a) => ((a % 360) + 360) % 360, rad = (a) => (a * Math.PI) / 180;
    const rot = ([x, y], a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [x * c - y * s, x * s + y * c]; };
    const theta = (Math.atan2(fr.sin, fr.cos) * 180) / Math.PI;
    const rM = wrap(-Number(m.north)), rs = wrap(rM - theta);
    const mc = [SF.w / 2 / f.scale, SF.h / 2 / f.scale]; // the picture's centre, in the floor's metres
    // The origin of the house frame, in metres east / south of the main floor's centre on the map.
    const a = rot([-fr.tx, -fr.ty], rs), b = rot(mc, rM), off = [a[0] - b[0], a[1] - b[1]];
    const lat0 = m.geo.lat, R = 6378137;
    const lat = lat0 - (off[1] / R) * (180 / Math.PI), lon = m.geo.lon + (off[0] / (R * Math.cos(rad(lat0)))) * (180 / Math.PI);
    const cur = res.layout.site;
    if (cur && Math.abs(cur.lat - lat) < 1e-7 && Math.abs(cur.lon - lon) < 1e-7 && Math.abs(wrap((cur.rotation || 0) - rs + 180) - 180) < 0.01) return;
    await this._hass.callWS({ type: "sextant/site/set", lat: Math.round(lat * 1e8) / 1e8, lon: Math.round(lon * 1e8) / 1e8, rotation: Math.round(rs * 1000) / 1000 });
  },

  _sxScannerDevice(addr, scn, positions) {
    // John 24 Dec 02:32: one board can be several DF devices with the same MAC (ESPHome Kitchen and its FRITZ!Box
    // tracker). The one placed on this floor wins, a confirmed place before an approximate one; then the Bluetooth MAC
    // before the Wi-Fi MAC; then the one with Sextant's name; then DF's own order.
    const ah = this._sxHex(addr), wh = this._sxHex(scn && scn.wifi_mac);
    const pos = positions || (this.work && this.work.positions) || {};
    const macOf = (x) => (x.macs || [x.mac]).map((m) => this._sxHex(m)).filter(Boolean);
    const how = (x) => { const m = macOf(x); return m.includes(ah) ? 0 : wh && m.includes(wh) ? 1 : scn && scn.name && x.name === scn.name ? 2 : -1; };
    const placed = (x) => (pos[x.id] ? (pos[x.id].approx ? 1 : 0) : 2);
    let best = null, bk = null;
    for (const x of this.devices) {
      const h = how(x);
      if (h < 0) continue;
      const k = [placed(x), h, scn && scn.name && x.name === scn.name ? 0 : 1];
      if (!best || k[0] < bk[0] || (k[0] === bk[0] && (k[1] < bk[1] || (k[1] === bk[1] && k[2] < bk[2])))) { best = x; bk = k; }
    }
    return best;
  },

  /** For the background sync (Sextant's map names proxies by a slug only): slug → the DF device on this floor. */
  _sxNames(res, planId) {
    const p = this.plans.find((q) => q.id === planId);
    if (!p) return;
    const pos = (this.work && this._plan() && this._plan().id === planId ? this.work.positions : p.positions) || {};
    const slug = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "_").replace(/^_+|_+$/g, "");
    const names = {};
    for (const [addr, scn] of Object.entries((res && res.scanners) || {})) {
      const d = this._sxScannerDevice(addr, scn, pos);
      if (!d) continue; // one not placed yet too: the background sync can place it (28 Dec)
      if (scn && scn.name) names[slug(scn.name)] = d.id;
      if (scn && scn.entity_id) names[slug(String(scn.entity_id).split(".").pop())] = d.id;
    }
    for (const f of ((res && res.layout && res.layout.floor) || [])) {
      for (const r of (f && f.receivers) || []) {
        if (!r || !r.address || !r.entity_id) continue;
        const d = this._sxScannerDevice(r.address, ((res && res.scanners) || {})[String(r.address).toLowerCase()], pos);
        if (d) names[slug(String(r.entity_id).split(".").pop())] = d.id;
      }
    }
    void this._ws("sextant_sync", { names: { [planId]: names } }).catch(() => {});
  },

  /** Anchor pins: the same named points on every floor of the house, so Sextant lines the floors up. Three corners of
   *  the part all floors share (in the house frame, 5 % inside), in this floor's picture pixels. Only floors lined up
   *  with the house; a house of one floor needs none. */
  _sxAnchors(p, W, H) {
    const fe = p.frame_eff || {};
    if (!fe.house || !fe.box) return { pins: [], note: "" };
    const lined = (q) => q.id === fe.ref || !!(q.align && "x" in q.align);
    if (!lined(p)) return { pins: [], note: "" }; // internal: Sextant's floors are lined up by these; nothing to say to the user
    const boxes = this.plans.filter((q) => (q.frame_eff || {}).house && q.frame_eff.ref === fe.ref && q.frame_eff.box && lined(q)).map((q) => q.frame_eff.box);
    if (boxes.length < 2) return { pins: [], note: "" };
    let x1 = Math.max(...boxes.map((b) => b.x)), y1 = Math.max(...boxes.map((b) => b.y));
    let x2 = Math.min(...boxes.map((b) => b.x + b.w)), y2 = Math.min(...boxes.map((b) => b.y + b.h));
    if (x2 - x1 <= 0 || y2 - y1 <= 0) return { pins: [], note: "" }; // internal, nothing to tell the user
    const ix = (x2 - x1) * 0.05, iy = (y2 - y1) * 0.05;
    [x1, x2, y1, y2] = [x1 + ix, x2 - ix, y1 + iy, y2 - iy];
    const b = fe.box, r1 = (v) => Math.round(v * 10) / 10;
    const at = (rx, ry) => [r1(((rx - b.x) / b.w) * W), r1(((ry - b.y) / b.h) * H)];
    const pins = [[x1, y1], [x2, y1], [x1, y2]].map(([rx, ry], i) => { const [x, y] = at(rx, ry); return { id: `df_anchor_${i + 1}`, name: dfT("ed.sx.df_anchor", { v: i + 1 }), x, y }; });
    return { pins, note: "" };
  },

  /** What a send would do: {problem} or {floor (the import's floor entry), counts, sent, gaps, notes}.
   *  res = sextant/layout/get (for the scanners), last = what was sent last time for this plan (v 2). */
  _sxPayload(res, last) {
    const p = this._plan();
    if (!p || !this.work) return { problem: dfT("ed.sx.no_floor_open") };
    if (p.kind !== "floor" || p.site) return { problem: dfT("ed.sx.only_floors_go_to_sextant_this_is") };
    const W = p.width || 0, H = p.height || 0;
    const sc = this._scale();
    if (!W || !H || !sc.x || !sc.y) return { problem: dfT("ed.sx.measure_this_floor_first_in_the") };
    const mpp = (sc.x + sc.y) / 2, r1 = (v) => Math.round(v * 10) / 10;
    const FR = this._sxFrame(W, H).k; // DF picture pixels → Sextant's frame (what is sent); the rest stays DF pixels
    const problems = [], notes = [];
    if (/\//.test(p.name) || /\.[A-Za-z0-9]{1,5}$/.test(p.name)) problems.push(dfT("ed.sx.sextant_refuses_a_floor_name_with", { name: p.name }));
    // Rooms (spec A: gaps under 30 cm closed in what is sent; the DF plan stays as drawn).
    const hidden = new Set(this.work.hidden_rooms || []);
    const outl = {};
    for (const [aid, sp0] of Object.entries(this.work.shapes || {})) {
      if (hidden.has(aid)) continue;
      const sp = dfFlatShape(sp0, this._ratio());
      if (Array.isArray(sp) && sp.length >= 3) outl[aid] = sp.map((q) => [(q[0] * W) / 100, (q[1] * H) / 100]);
    }
    const gaps = this._sxCloseGaps(outl, 0.3 / mpp);
    const curRooms = {}, rooms = [], byName = {};
    for (const [aid, pts0] of Object.entries(outl)) {
      const name = (this.areaById.get(aid) || {}).name || aid;
      const pts = pts0.map(([x, y]) => [r1(x), r1(y)]);
      curRooms[aid] = pts;
      (byName[name.toLowerCase()] = byName[name.toLowerCase()] || []).push(name);
      rooms.push({ id: aid, name, area_id: aid, cords: pts.map(([x, y]) => ({ x: r1(x * FR), y: r1(y * FR) })) });
    }
    for (const list of Object.values(byName)) if (list.length > 1) problems.push(dfT("ed.sx.two_rooms_on_this_floor_are", { v: list[0] }));
    // Anchors.
    const an = this._sxAnchors(p, W, H);
    if (an.note) notes.push(an.note);
    const curPins = {};
    for (const q of an.pins) curPins[q.name] = [q.x, q.y];
    // Bluetooth proxies Sextant knows, placed on this floor (an approximate place isn't sent).
    const curProx = {}, proxies = [], approx = [], approxSx = [];
    for (const [addr, scn] of Object.entries((res && res.scanners) || {})) {
      const d = this._sxScannerDevice(addr, scn);
      const pos = d && this.work.positions[d.id];
      if (!pos) continue;
      if (pos.approx) { approx.push(scn && scn.name && scn.name !== d.name ? dfT("ed.sx.in_sextant", { name: d.name, name2: scn.name }) : d.name); approxSx.push((scn && scn.name) || d.name); continue; }
      const h = this._heightOf(d, pos);
      const now = { x: r1((pos.x * W) / 100), y: r1((pos.y * H) / 100), ...(h != null ? { h } : {}) };
      curProx[this._sxHex(addr)] = now;
      proxies.push({ address: String(addr).toLowerCase(), x: r1(now.x * FR), y: r1(now.y * FR), ...(h != null ? { height: h } : {}) });
    }
    if (approx.length) notes.push(approx.length === 1 ? dfT("ed.sx.won_t_be_sent_because_its", { v: approx[0] }) : dfT("ed.sx.won_t_be_sent_because_their", { join: approx.join(", ") }));
    // B: per kind, a list whose items didn't change since the last send is left out (Sextant doesn't touch it).
    const L = last && last.v === 3 ? last : null; // v3 (0.16.16): sent in Sextant's frame; a v2 send went in DF pixels, so it is sent again whole
    const tol = 0.05 / mpp;
    const sameKeys = (a, b) => { const ka = Object.keys(a).sort(), kb = Object.keys(b || {}).sort(); return ka.length === kb.length && ka.every((k, i) => k === kb[i]); };
    const roomsSame = !!L && sameKeys(curRooms, L.rooms) && Object.keys(curRooms).every((k) => !this._sxMoved(curRooms[k], L.rooms[k], tol));
    const pinsSame = !!L && sameKeys(curPins, L.pins) && Object.keys(curPins).every((k) => !this._sxMoved([curPins[k]], [L.pins[k]], tol));
    const proxSame = !!L && sameKeys(curProx, L.proxies) && Object.keys(curProx).every((k) => {
      const a = curProx[k], b = L.proxies[k];
      return !this._sxMoved([[a.x, a.y]], [[b.x, b.y]], tol) && ((a.h == null && b.h == null) || (a.h != null && b.h != null && Math.abs(a.h - b.h) <= 0.05));
    });
    const floor = { id: p.id, name: p.name, ...(p.floor_id ? { floor_id: p.floor_id } : {}), level: Number.isFinite(p.level) ? p.level : 0, scale: Math.round((FR / mpp) * 1000) / 1000 };
    // 0.16.10: only the kinds set to go DF → Sextant (the floor's sync settings); a kind that follows Sextant, or isn't
    // shared, is left out, so Sextant keeps (and on a take-over moves) its own.
    const S = this._sxSettings(p.id);
    const goes = { rooms: S.rooms.dir === "df", pins: S.anchors.dir === "df", proxies: S.proxies.dir === "df" };
    // A list goes when it changed, or on the first send when it has items (an empty list would only remove).
    if (goes.rooms && (L ? !roomsSame : rooms.length)) floor.rooms = rooms;
    const pinsSx = an.pins.map((q) => ({ ...q, x: r1(q.x * FR), y: r1(q.y * FR) }));
    if (goes.pins && (L ? !pinsSame : an.pins.length)) floor.pins = pinsSx;
    if (goes.proxies && (L ? !proxSame : proxies.length)) floor.proxies = proxies;
    const kinds = ["rooms", "pins", "proxies"].filter((k) => k in floor);
    // Taken over (adopt), every kind that goes DF → Sextant goes whole; the rest of Sextant's floor moves into this
    // picture's frame with the fit (transform, Sextant 2026.12.9.1+).
    const full = { ...floor, adopt: true };
    if (goes.rooms) full.rooms = rooms;
    if (goes.pins) full.pins = pinsSx;
    if (goes.proxies) full.proxies = proxies;
    const sxFloor = ((res && res.layout && res.layout.floor) || []).find((f) => f && ((f.source && f.source.integration === "device_floorplan" && f.source.id === p.id) || (p.floor_id && f.floor_id === p.floor_id) || String(f.name || "").trim().toLowerCase() === p.name.trim().toLowerCase()));
    const fit = sxFloor && !(sxFloor.source && sxFloor.source.integration === "device_floorplan") ? this._sxFit(sxFloor, curRooms) : null;
    if (fit) full.transform = { a: fit.a * FR, b: fit.b * FR, c: fit.c * FR, d: fit.d * FR, tx: fit.tx * FR, ty: fit.ty * FR }; // Sextant's old frame → DF pixels → Sextant's new frame
    if (fit) fit.size = (fit.k * (sxFloor.scale || 0)) / (1 / mpp); // a metre in Sextant is this many metres here
    if (fit) fit.cm = Math.round((fit.err * mpp) * 100);
    // Sextant has one scale per floor: when this floor's two directions differ, DF sends their mean. Said in the
    // preview only, and only when the chosen settings send this picture and its scale (John 23 Dec 18:03).
    const skew = Math.abs(sc.x - sc.y) / mpp;
    let skewNote = "";
    if (skew > 0.015 && S.picture.dir === "df") {
      skewNote = dfT("ed.sx.df_s_horizontal_and_vertical_measurement", { v: Math.round(skew * 1000) / 10 });
    }
    return {
      floor, full, kinds, problems, notes, gaps, fit, sxFloor: sxFloor ? sxFloor.name : null, goes, approxSx, skewNote,
      counts: { rooms: rooms.length, pins: an.pins.length, proxies: proxies.length },
      same: { rooms: roomsSame, pins: pinsSame, proxies: proxSame },
      sent: { v: 3, rooms: curRooms, pins: curPins, proxies: curProx },
    };
  },

  /** The floor entry of Sextant's report and how many items it creates, updates or removes. */
  _sxFloorRep(rep) {
    return ((rep && rep.floors) || [])[0] || {};
  },

  _sxCount(rep) {
    const f = this._sxFloorRep(rep);
    return ["rooms", "pins", "proxies"].reduce((t, k) => t + ["created", "updated", "removed"].reduce((u, w) => u + (((f[k] || {})[w]) || []).length, 0), 0);
  },

  _sxItem(x) {
    if (x == null) return "";
    if (typeof x !== "object") return String(x);
    const nm = x.name || x.item || x.id || x.address || "";
    const why = x.reason || x.why || "";
    return why ? `${nm} (${why})` : String(nm);
  },

  /** 0.16.10: what a take-over moves (Sextant's dry run) and how the two drawings line up. */
  _sxMovedHtml(dlg, P) {
    const f = this._sxFloorRep(dlg.report);
    const R = dlg.report || {};
    const out = [];
    if (P.fit) {
      const pct = Math.round((1 / P.fit.size - 1) * 100);
      out.push((pct === 0 ? (Math.abs(P.fit.turn) >= 0.1 ? dfH("ed.sx.lined_up_on_rooms_sextant_s", { n: P.fit.n, v: Math.round(Math.abs(P.fit.turn) * 10) / 10, cm: P.fit.cm }) : dfH("ed.sx.lined_up_on_rooms_sextant_s_2", { n: P.fit.n, cm: P.fit.cm })) : (pct > 0 ? (Math.abs(P.fit.turn) >= 0.1 ? dfH("ed.sx.lined_up_on_rooms_sextant_s_3", { n: P.fit.n, abs: Math.abs(pct), v: Math.round(Math.abs(P.fit.turn) * 10) / 10, cm: P.fit.cm }) : dfH("ed.sx.lined_up_on_rooms_sextant_s_4", { n: P.fit.n, abs: Math.abs(pct), cm: P.fit.cm })) : (Math.abs(P.fit.turn) >= 0.1 ? dfH("ed.sx.lined_up_on_rooms_sextant_s_5", { n: P.fit.n, abs: Math.abs(pct), v: Math.round(Math.abs(P.fit.turn) * 10) / 10, cm: P.fit.cm }) : dfH("ed.sx.lined_up_on_rooms_sextant_s_6", { n: P.fit.n, abs: Math.abs(pct), cm: P.fit.cm })))));
    }
    if ((R.images || []).length) out.push(dfT("ed.sx.sextant_s_plan_picture_of_will", { name: esc(f.floor || (this._plan() || {}).name || dfT("ed.guide.this_floor")) }));
    out.push(dfT("ed.sx.sextant_will_measure_its_wi_fi"));
    return out.map((x) => `<p style="font-size:13px;margin:0 0 6px">${x}</p>`).join("");
  },

  /** Is Sextant's plan picture of this floor the same file as DF's (byte for byte)? true / false, or null when
   *  either can't be read. For the window's summary (John 23 Dec 18:07). */
  async _sxSamePicture(res, p, sxName) {
    try {
      const file = this._sxMapFile(res, sxName);
      const src = this._imgSrc(p);
      if (!file || !src) return null;
      const [a, b] = await Promise.all([
        this._hass.fetchWithAuth(`/api/sextant/map/${encodeURIComponent(file)}`).then((r) => (r.ok ? r.arrayBuffer() : null)),
        fetch(src).then((r) => (r.ok ? r.arrayBuffer() : null)),
      ]);
      if (!a || !b) return null;
      if (a.byteLength !== b.byteLength) return false;
      const x = new Uint8Array(a), y = new Uint8Array(b);
      for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
      return true;
    } catch (e) {
      return null;
    }
  },

  // ------------------------------------------------------------------ Start from Sextant (0.16.10, scenario B)
  /** The Sextant floors DF has no plan for (matched by DF's marker, HA floor or name), with what each holds. */
  _sxNewFloors(res) {
    return ((res && res.layout && res.layout.floor) || []).filter((f) => f && f.name && f.scale > 0
      && !this.plans.some((q) => (f.source && f.source.integration === "device_floorplan" && f.source.id === q.id) || (f.floor_id && q.floor_id === f.floor_id) || q.name.trim().toLowerCase() === String(f.name).trim().toLowerCase()))
      .map((f) => ({ name: f.name, floor_id: f.floor_id || null, rooms: (f.zones || []).filter((z) => z && !z.no_go && z.area_id).length, proxies: (f.receivers || []).length, file: this._sxMapFile(res, f.name) }));
  },

  /** A floor's plan picture in Sextant: the map whose name is the floor's, ignoring case, spaces, _ - and extension. */
  _sxMapFile(res, floorName) {
    const key = (t) => String(t || "").replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[\s_-]+/g, "");
    return ((res && res.maps) || []).find((m) => key(m) === key(floorName)) || null;
  },

  /** A new DF floor from a Sextant floor: its picture, its scale as the measurement, its rooms (by HA area, with a room
   *  pin at each centre) and its proxies (by MAC, on DF devices not placed on another plan). Sextant's floor stays
   *  Sextant's. Returns {plan, rooms, proxies, skipped} or throws. */
  async _sxStartFrom(floorName) {
    await this._flushSave();
    const res = await this._hass.callWS({ type: "sextant/layout/get" });
    const f = ((res && res.layout && res.layout.floor) || []).find((x) => x && x.name === floorName);
    if (!f || !(f.scale > 0)) throw new Error(dfT("ed.sx.sextant_s_floor_has_no_measurements", { floorName }));
    const file = this._sxMapFile(res, f.name);
    if (!file) throw new Error(dfT("ed.sx.sextant_has_no_plan_picture_for", { name: f.name }));
    const resp = await this._hass.fetchWithAuth(`/api/sextant/map/${encodeURIComponent(file)}`);
    if (!resp.ok) throw new Error(dfT("ed.sx.sextant_s_plan_picture_couldn_t", { status: resp.status }));
    const blob = await resp.blob();
    const type = blob.type || (/\.svg$/i.test(file) ? "image/svg+xml" : "image/png");
    const floorOk = f.floor_id && this.floors.some((x) => x.floor_id === f.floor_id) && !this.plans.some((x) => x.floor_id === f.floor_id);
    let lv = Number.isInteger(f.level) ? f.level : 0;
    while (!floorOk && this.plans.some((x) => x.kind === "floor" && x.level === lv)) lv++;
    const plan = await this._ws("plan/create", { name: f.name, kind: "floor", ...(floorOk ? { floor_id: f.floor_id } : { floor_id: null, level: lv }) });
    this.plans.push(plan);
    await this._uploadFile(plan, new File([blob], file, { type }), true);
    const W = plan.width, H = plan.height;
    if (!W || !H) throw new Error(dfT("ed.sx.the_plan_picture_has_no_size"));
    const pc = (v, n) => Math.round(Math.min(100, Math.max(0, (v * 100) / n)) * 1000) / 1000;
    const SF = this._sxFrame(W, H), dfScale = f.scale / SF.k; // Sextant's points are in its 2000-wide frame
    // The scale as two measurements, across and down, half the picture each (Sextant has one scale).
    const refs = [
      { ax: 25, ay: 50, bx: 75, by: 50, length: Math.round(((W * 0.5) / dfScale) * 1000) / 1000, dir: "h" },
      { ax: 50, ay: 25, bx: 50, by: 75, length: Math.round(((H * 0.5) / dfScale) * 1000) / 1000, dir: "v" },
    ];
    const shapes = {}, anchors = {};
    for (const z of f.zones || []) {
      if (!z || z.no_go || !z.area_id || !this.areaById.get(z.area_id) || !Array.isArray(z.cords) || z.cords.length < 3) continue;
      const pts = z.cords.map((c) => [pc(c.x, SF.w), pc(c.y, SF.h)]);
      shapes[z.area_id] = pts;
      const cx = pts.reduce((t, q) => t + q[0], 0) / pts.length, cy = pts.reduce((t, q) => t + q[1], 0) / pts.length;
      anchors[z.area_id] = { x: Math.round(cx * 1000) / 1000, y: Math.round(cy * 1000) / 1000 };
    }
    const positions = {}, skipped = [];
    for (const r of f.receivers || []) {
      if (!r || !r.cords || !r.address) continue;
      const d = this._sxScannerDevice(r.address, ((res && res.scanners) || {})[String(r.address).toLowerCase()], {});
      if (!d) { skipped.push(r.entity_id || r.address); continue; }
      if (this.plans.some((q) => q.id !== plan.id && (q.positions || {})[d.id])) { skipped.push(d.name); continue; }
      positions[d.id] = { x: pc(r.cords.x, SF.w), y: pc(r.cords.y, SF.h), ...(typeof r.height === "number" ? { h: r.height } : {}) };
    }
    const upd = await this._ws("plan/update", { plan_id: plan.id, refs, shapes, anchors, positions, anchors_centered: true });
    Object.assign(plan, upd);
    this._sxNames(res, plan.id);
    this.plans.sort((a, b) => this._planOrder(a) - this._planOrder(b));
    return { plan, rooms: Object.keys(shapes).length, proxies: Object.keys(positions).length, skipped };
  },

  // ------------------------------------------------------------------ Changes made in Sextant (0.16.10)
  /** The backend follows Sextant for the kinds set to Sextant → DF, automatically (DF open or not) and says what it
   *  moved (device_floorplan_sextant_synced): the open floor takes the same moves, so a later save doesn't undo them. */
  _sxWatch(conn) {
    if (!conn || typeof conn.subscribeEvents !== "function" || !this._sxAvailable() || this._sxUnsub) return;
    // Offered once (per browser), the first time DF finds Sextant (John 23 Dec 16:55).
    if (!lsGet("sx_hint", false)) { lsSet("sx_hint", true); setTimeout(() => this._toast(dfT("ed.sx.sextant_found_connect_your_floors_in"), false), 4000); }
    conn.subscribeEvents((ev) => this._sxSynced(ev), "device_floorplan_sextant_synced").then((u) => { this._sxUnsub = u; }).catch(() => {});
    // Manually: what waits shows in the Editor (a dot on Settings & tools and one line with Review).
    conn.subscribeEvents((ev) => this._sxWaitNote((ev.data || {}).n), "device_floorplan_sextant_waiting").then((u) => { this._sxUnsub2 = u; }).catch(() => {});
    this._ws("sextant_sync").then((st) => {
      this._sxState = st || {};
      const n = Object.values((st && st.waiting) || {}).reduce((t, w) => t + ((w && w.rows) || []).length, 0);
      if (n) this._sxWaitNote(n);
    }).catch(() => {});
    // The MACs of Sextant's proxies, once per Editor session (the background follow matches them by slug).
    this._hass && this._hass.callWS({ type: "sextant/layout/get" }).then((res) => {
      for (const q of this.plans) if (q.kind === "floor" && !q.site) this._sxNames(res, q.id);
    }).catch(() => {});
  },

  /** After a save: a floor whose proxies are kept in step DF → Sextant, automatically, sends the proxies moved in DF
   *  since the last sync (a few seconds after the last save, so dragging doesn't send every step). */
  _sxAfterSave(planId) {
    const c = ((this._sxState && this._sxState.settings) || {})[planId];
    if (!c || !c.keep || c.pdir !== "df" || !c.auto || !this._sxAvailable()) return;
    clearTimeout(this._sxPushT);
    this._sxPushT = setTimeout(async () => {
      try {
        if (this.s.planId !== planId || (this.s.dialog && this.s.dialog.type === "sxsync")) return;
        await this._sxPush(planId);
      } catch (e) {
        this._toast(dfT("ed.sx.sextant_didn_t_take_the_moved", { message: dfSrv((e && e.message) || e) }), false);
      }
    }, 4000);
  },

  /** DF → Sextant, automatically: moved, changed and added proxies go; a removed one, or one Sextant changed too, waits. */
  async _sxPush(planId) {
    const res = await this._hass.callWS({ type: "sextant/layout/get" });
    const p = this._plan();
    const match = p && p.id === planId ? this._sxMatch(res, p) : null;
    if (!match) return;
    const d = { res, match, conn: this._sxConn(planId), cmp: this._sxCompare(res, p, match.f) };
    const all = this._sxPending(d);
    // a place DF only guessed isn't sent by itself (as in a whole send)
    const go = all.filter((x) => x.kind !== "removed" && !x.other && !(this.work.positions[x.dv.id] || {}).approx).map((x) => ({ ...x, on: true }));
    const wait = all.length - go.length;
    if (go.length) {
      await this._sxProxiesDo(d, { kind: "proxies", pdir: "df", rows: go, review: true, auto: true });
      await this._sxAgreeNow(planId, { only: new Set(go.map((x) => x.dv.id)) });
      this._toast(dfT("ed.sx.sent_to_sextant", { join: go.map((x) => x.name).join(", ") }), false);
    }
    if (wait && wait !== this._sxHeldN && !(this.s.dialog && this.s.dialog.type === "sxsync")) this._toast(dfT("ed.sx.n_changes_wait", { n: wait }), false, [["sxopen", dfT("ed.sx.review")]]);
    this._sxHeldN = wait;
  },

  /** After the user reviewed (or the floor was disconnected): the dot and the count follow what still waits. */
  _sxWaitFrom(st) {
    if (!st) return;
    this._sxState = st;
    this._sxWaitN = Object.values(st.waiting || {}).reduce((t, w) => t + ((w && w.rows) || []).length, 0);
  },

  _sxWaitNote(n) {
    this._sxWaitN = n || 0;
    if (n) this._toast(dfT("ed.sx.bluetooth_proxies_moved_in_sextant", { n }), false, [["sxopen", dfT("ed.sx.review")]]);
    this._render();
  },

  _sxSynced(ev) {
    const e = (ev && ev.data) || {};
    const p = this._plan();
    if (!p || !this.work || e.plan_id !== p.id || !Array.isArray(e.moves) || !e.moves.length) return;
    const names = [];
    for (const m of e.moves) {
      names.push((this.byId.get(m.device) || {}).name || m.name);
      // An Undo of a removal: the device and its parts come back as they were.
      if (m.was) { for (const [k, v] of Object.entries(m.was)) if (!this.work.positions[k]) this.work.positions[k] = clone(v); continue; }
      // An Undo of a first placement takes the device off the plan again (to: null).
      if (!m.to) { delete this.work.positions[m.device]; if (p.positions) delete p.positions[m.device]; continue; }
      const had = this.work.positions[m.device], pos = had || (this.work.positions[m.device] = {});
      Object.assign(pos, { x: m.to[0], y: m.to[1] });
      if (had) delete pos.approx;
      else pos.approx = true; // placed by the sync, as when it is reviewed
      if ("h_to" in m) { if (m.h_to == null) delete pos.h; else pos.h = m.h_to; }
    }
    // Like the backend's copy, not a change of the user's: nothing to save, no Undo step here (Undo is in Sync).
    if (p.positions) for (const m of e.moves) for (const k of m.was ? Object.keys(m.was) : m.to ? [m.device] : []) if (this.work.positions[k]) p.positions[k] = clone(this.work.positions[k]);
    if (names.length) this._toast(`${e.undo ? dfT("ed.sx.sextant_sync_undone") : dfT("ed.sx.updated_from_sextant")}: ${names.join(", ")}`, false);
    this._render();
  },

  _sxUnwatch() {
    if (this._sxUnsub) { try { this._sxUnsub(); } catch (e) { /* the connection is gone */ } }
    if (this._sxUnsub2) { try { this._sxUnsub2(); } catch (e) { /* the connection is gone */ } }
    this._sxUnsub2 = null;
    this._sxUnsub = null;
  },


});
