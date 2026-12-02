Object.assign(DeviceFloorplanPanel.prototype, {

  // ------------------------------------------------------------------ 0.15.0.1: Send to Sextant
  // This floor's rooms and placed Bluetooth proxies go into Sextant's own layout (sextant/layout/get → save).
  // Sextant's floor is found by HA floor (else by name). How our picture sits on Sextant's: fitted from the rooms
  // both know (same HA area: scale, turn, shift), the same idea as part 1; with fewer than two, from the top-left
  // of a measured floor. Nothing in Sextant is removed. Its whole layout is kept in HA before every send (Undo).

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
    return (x, y) => [cs * x - sn * y + tx, sn * x + cs * y + ty];
  },

  /** What a send would do, without doing it: {problem} or {layout (the new one), rooms, proxies, how}. */
  _sxPlan(res) {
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
    const shapes = Object.entries(this.work.shapes || {}).filter(([, sp]) => Array.isArray(sp) && sp.length >= 3);
    const toPx = (pt) => [(pt[0] * W) / 100, (pt[1] * H) / 100];
    const zc = (z) => this._sxCentroid((z.cords || []).filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.y)).map((c) => [c.x, c.y]));
    // How our picture's pixels become Sextant's: from the rooms both know, else from the top-left at both scales.
    const pairs = [];
    for (const [aid, sp] of shapes) {
      const z = (floor.zones || []).find((zz) => zz && zz.area_id === aid);
      const a = this._sxCentroid(sp.map(toPx)), b = z && zc(z);
      if (a && b) pairs.push([a, b]);
    }
    let T = this._sxFit(pairs), how = T ? `Lined up from ${pairs.length} rooms both have.` : "";
    if (!T) {
      const sc = this._scale();
      if (!sc.x || !sc.y || !floor.scale) return { problem: "Can't line this floor up with Sextant's: draw at least two of the same rooms in both (same Home Assistant areas), or measure this floor and set a scale in Sextant." };
      T = (x, y) => [x * sc.x * floor.scale, y * sc.y * floor.scale];
      how = "Placed from the top-left corner at both floors' scales (fewer than two rooms in common): check it in Sextant.";
    }
    const pt = (x, y) => { const [u, v] = T(x, y); return { x: Math.round(u * 10) / 10, y: Math.round(v * 10) / 10 }; };
    // Rooms: the one with the same HA area (else the same name) gets our outline; a new one is added.
    const rooms = { added: [], updated: [] };
    floor.zones = Array.isArray(floor.zones) ? floor.zones : [];
    for (const [aid, sp] of shapes) {
      const name = (this.areaById.get(aid) || {}).name || aid;
      const cords = sp.map((q) => pt(...toPx(q)));
      let z = floor.zones.find((zz) => zz && zz.area_id === aid);
      if (!z) z = floor.zones.find((zz) => zz && !zz.area_id && String(zz.name || "").toLowerCase() === name.toLowerCase());
      if (z) { z.cords = cords; z.area_id = aid; rooms.updated.push(name); }
      else { floor.zones.push({ name, area_id: aid, cords }); rooms.added.push(name); }
    }
    // Bluetooth proxies Sextant knows (Bermuda's scanners), placed on this floor: found by MAC, else by name.
    const proxies = { added: [], updated: [], elsewhere: [] };
    floor.receivers = Array.isArray(floor.receivers) ? floor.receivers : [];
    for (const [addr, sc] of Object.entries(res.scanners || {})) {
      const a = String(addr).toLowerCase();
      const d = this.devices.find((x) => (x.macs || [x.mac]).filter(Boolean).includes(a)) || this.devices.find((x) => sc.name && x.name === sc.name);
      const pos = d && this.work.positions[d.id];
      if (!pos || pos.approx) continue;
      const name = (d && d.name) || sc.name || sc.slug;
      const match = (r) => r && ((r.address && String(r.address).toLowerCase() === a) || (sc.slug && r.entity_id === sc.slug));
      if (layout.floor.some((f, i) => i !== fi && (f.receivers || []).some(match))) { proxies.elsewhere.push(name); continue; }
      const cords = pt(...toPx([pos.x, pos.y]));
      const r = floor.receivers.find(match);
      if (r) { r.cords = cords; if (Number.isFinite(pos.h)) r.height = pos.h; proxies.updated.push(name); }
      else { floor.receivers.push({ entity_id: sc.slug || a, address: a, cords, ...(Number.isFinite(pos.h) ? { height: pos.h } : {}) }); proxies.added.push(name); }
    }
    const out = { ...layout, floor: layout.floor.map((f, i) => (i === fi ? floor : f)) };
    return { layout: out, before: layout, floorName: floor.name, rooms, proxies, how };
  },

  async _sxOpen() {
    const p = this._plan();
    this.s.menu = null;
    this.s.dialog = { type: "sextant", busy: true };
    this._render();
    const d = this.s.dialog;
    try {
      await this._flushSave();
      const [res, bk] = await Promise.all([this._hass.callWS({ type: "sextant/layout/get" }), this._ws("sextant_backup").catch(() => ({}))]);
      d.plan = this._sxPlan(res);
      d.backup = bk && bk.backup && bk.backup.plan === p.id ? bk.backup : null;
    } catch (e) {
      d.plan = { problem: `Sextant didn't answer: ${(e && e.message) || e}` };
    }
    d.busy = false;
    if (this.s.dialog === d) this._render();
  },

  async _sxSend() {
    const d = this.s.dialog;
    if (!d || !d.plan || !d.plan.layout || d.busy) return;
    d.busy = true; this._render();
    try {
      await this._ws("sextant_backup", { set: true, backup: { plan: this._plan().id, floor: d.plan.floorName, at: Date.now(), layout: d.plan.before } });
      await this._hass.callWS({ type: "sextant/layout/save", layout: d.plan.layout });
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
      await this._ws("sextant_backup", { set: true, backup: null });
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
    const list = (t, xs) => (xs.length ? `<li><b>${xs.length}</b> ${t}<small> · ${xs.map(esc).join(", ")}</small></li>` : "");
    const body = P.problem ? `<div class="box">${esc(P.problem)}</div>`
      : `<p>Into Sextant's floor <b>${esc(P.floorName)}</b>:</p><ul style="margin:4px 0 8px;padding-left:20px;line-height:1.5">
        ${list("rooms new", P.rooms.added)}${list("rooms updated", P.rooms.updated)}${list("proxies new", P.proxies.added)}${list("proxies updated", P.proxies.updated)}
        ${list("proxies left alone (on another Sextant floor)", P.proxies.elsewhere)}
        ${P.rooms.added.length + P.rooms.updated.length + P.proxies.added.length + P.proxies.updated.length ? "" : "<li>Nothing to send: draw room shapes or place Bluetooth proxies first.</li>"}</ul>
        <p style="opacity:.75;font-size:13px;margin:0">${esc(P.how)}</p>`;
    const bk = dlg.backup ? `<p style="font-size:13px;margin:10px 0 0">Last send: ${esc(new Date(dlg.backup.at).toLocaleString())}. <b>Undo last send</b> puts Sextant's layout back as it was before it.</p>` : "";
    const canSend = P.layout && (P.rooms.added.length + P.rooms.updated.length + P.proxies.added.length + P.proxies.updated.length) > 0;
    return wrap(`${head}${body}${bk}<div class="err" id="formerr">${esc(dlg.err || "")}</div>
      <div class="acts">${dlg.backup ? `<button class="btn" data-act="sxundo" ${dlg.busy ? "disabled" : ""}>Undo last send</button>` : ""}<button class="btn" data-act="closedlg">Close</button>${canSend ? `<button class="btn primary" data-act="sxsend" ${dlg.busy ? "disabled" : ""}>Send</button>` : ""}</div>`, 560);
  },
});
