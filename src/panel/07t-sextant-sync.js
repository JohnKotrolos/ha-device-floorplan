Object.assign(DeviceFloorplanPanel.prototype, {

  // ------------------------------------------------------------------ Sextant and Device Floorplan (0.16.10)
  // SPEC-SEXTANT-SYNC "The window" (John 23 Dec 18:31-18:57): one window, two screens per floor.
  //  A  Connect this floor (one-off): identify → compare (read only) → choose 1 / 2 / 3 → preview → sync.
  //  B  Connected floor: status, how it is connected, keep in sync (Manually / Automatically), last sync with Undo,
  //     Review changes (preview first), compare, Change connection · Disconnect.
  // A floor is connected when its sync settings hold a connection ({mode: "df" | "sx" | "proxies", pdir, auto}).

  /** The Sextant floor that goes with a DF floor: DF's marker, else the same HA floor, else the same name. */
  _sxMatch(res, p) {
    const fl = ((res && res.layout && res.layout.floor) || []).filter(Boolean);
    const nm = (t) => String(t || "").trim().toLowerCase();
    let f = fl.find((x) => x.source && x.source.integration === "device_floorplan" && x.source.id === p.id);
    if (f) return { f, how: "Sent from Device Floorplan" };
    f = p.floor_id && fl.find((x) => x.floor_id === p.floor_id);
    if (f) return { f, how: "Matched by Home Assistant floor" };
    f = fl.find((x) => nm(x.name) === nm(p.name));
    if (f) return { f, how: "Matched by name" };
    return null;
  },

  _sxConn(planId) {
    const c = ((this._sxState && this._sxState.settings) || {})[planId];
    return c && c.mode ? c : null;
  },

  async _sxSyncOpen(pick = null) {
    this.s.menu = null;
    const d = { type: "sxsync", busy: true, screen: null, open: {} };
    this.s.dialog = d;
    this._render();
    try {
      await this._flushSave();
      const [res, sy, ver] = await Promise.all([this._hass.callWS({ type: "sextant/layout/get" }), this._ws("sextant_sync").catch(() => ({})), this._sxVersion()]);
      Object.assign(d, { res, ver, takeOk: this._sxAtLeast(ver, "2026.12.13.5") });
      this._sxState = sy || {};
      const p = this._plan();
      d.pick = pick || (p && p.kind === "floor" && !p.site ? p.id : (this.plans.find((q) => q.kind === "floor" && !q.site) || {}).id || "");
      await this._sxLoadPick(d);
    } catch (e) {
      d.err = `Sextant didn't answer: ${(e && e.message) || e}`;
    }
    d.busy = false;
    if (this.s.dialog === d) this._render();
  },

  /** The picked floor: a DF floor (opened in the Editor behind the window) or a Sextant floor DF has no plan for. */
  async _sxLoadPick(d) {
    Object.assign(d, { cmp: null, choice: null, preview: null, err: "", same: null, pdir: "sx" });
    if (String(d.pick).startsWith("sx:")) {
      d.sxOnly = d.pick.slice(3);
      d.screen = "A";
      d.choice = "sx";
      return;
    }
    d.sxOnly = null;
    if (this.s.planId !== d.pick) this._openPlan(d.pick);
    const p = this._plan();
    d.match = this._sxMatch(d.res, p);
    d.cmp = d.match ? this._sxCompare(d.res, p, d.match.f) : null;
    d.conn = this._sxConn(p.id);
    d.screen = d.conn && d.match ? "B" : "A";
    if (d.screen === "A") d.choice = !d.match ? "df" : d.match.how === "Sent from Device Floorplan" ? "df" : null;
    if (d.conn) d.pdir = d.conn.pdir || "sx";
    if (d.match) this._sxSamePicture(d.res, p, d.match.f.name).then((v) => { d.same = v; if (this.s.dialog === d) this._render(); });
  },

  /** What is different today between this DF floor and its Sextant floor (independent of any choice). */
  _sxCompare(res, p, f) {
    const W = p.width || 0, H = p.height || 0, sc = this._scale();
    const mpp = sc.x && sc.y ? (sc.x + sc.y) / 2 : null;
    const dfRooms = {};
    const hidden = new Set(this.work.hidden_rooms || []);
    for (const [aid, sp0] of Object.entries(this.work.shapes || {})) {
      if (hidden.has(aid)) continue;
      const sp = dfFlatShape(sp0, this._ratio());
      if (Array.isArray(sp) && sp.length >= 3) dfRooms[aid] = sp.map((q) => [(q[0] * W) / 100, (q[1] * H) / 100]);
    }
    const own = !!(f.source && f.source.integration === "device_floorplan" && f.source.id === p.id);
    const iK = 1 / this._sxFrame(W, H).k; // DF's own floor in Sextant: its 2000-wide frame back to this picture's pixels
    const fit = own ? { a: iK, b: 0, c: 0, d: iK, tx: 0, ty: 0, k: iK, turn: 0, n: 0, err: 0, own: true } : this._sxFit(f, dfRooms);
    const area = (P) => Math.abs(P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2);
    const nameOf = (aid) => (this.areaById.get(aid) || {}).name || aid;
    const zones = (f.zones || []).filter((z) => z && !z.no_go && Array.isArray(z.cords) && z.cords.length >= 3);
    const sxA = new Map(zones.filter((z) => z.area_id).map((z) => [z.area_id, z]));
    const rooms = { both: [], df: [], sx: [] };
    for (const aid of Object.keys(dfRooms)) {
      if (!sxA.has(aid)) { rooms.df.push(nameOf(aid)); continue; }
      const z = sxA.get(aid);
      // After the line-up: Sextant's room moved onto DF's picture and measured with DF's measurements, so only a
      // different shape shows (John 24 Dec 01:37), not the two measurements disagreeing.
      const m2df = mpp ? area(dfRooms[aid]) * mpp * mpp : null;
      const zPx = fit ? z.cords.map((c) => [fit.a * c.x + fit.b * c.y + fit.tx, fit.c * c.x + fit.d * c.y + fit.ty]) : null;
      const m2sx = zPx && mpp ? area(zPx) * mpp * mpp : null;
      rooms.both.push({ aid, name: nameOf(aid), m2df, m2sx, diff: m2df && m2sx ? Math.abs(m2df - m2sx) / Math.max(m2df, m2sx) : 0 });
    }
    for (const z of zones) if (!z.area_id || !dfRooms[z.area_id]) rooms.sx.push(z.entity_id || z.area_id || "Room");
    // Bluetooth proxies: Sextant's receivers on this floor, DF's placed devices that are Sextant scanners.
    const scn = (res && res.scanners) || {};
    const prox = { both: [], df: [], sx: [] };
    const seen = new Set();
    const toDf = (x, y) => [fit.a * x + fit.b * y + fit.tx, fit.c * x + fit.d * y + fit.ty];
    for (const r of f.receivers || []) {
      if (!r || !r.cords) continue;
      const dv = r.address ? this._sxScannerDevice(r.address, scn[String(r.address).toLowerCase()]) : null;
      const pos = dv && this.work.positions[dv.id];
      if (!pos) { prox.sx.push({ name: r.entity_id || r.address, r, dv }); continue; }
      seen.add(dv.id);
      const [x, y] = toDf(r.cords.x, r.cords.y);
      const cm = fit && mpp ? Math.round(Math.hypot(x - (pos.x * W) / 100, y - (pos.y * H) / 100) * mpp * 100) : null;
      const hSx = typeof r.height === "number" ? r.height : null, hDf = this._heightOf(dv, pos);
      const hDiff = hSx != null && hDf != null ? Math.abs(hSx - hDf) >= 0.05 : hSx != null && hDf == null;
      prox.both.push({ name: dv.name, dv, r, cm, hSx, hDf, hDiff, to: [Math.round(Math.min(100, Math.max(0, (x * 100) / W)) * 1000) / 1000, Math.round(Math.min(100, Math.max(0, (y * 100) / H)) * 1000) / 1000], dh: hSx });
    }
    for (const [addr, s] of Object.entries(scn)) {
      const dv = this._sxScannerDevice(addr, s);
      if (dv && this.work.positions[dv.id] && !seen.has(dv.id)) { seen.add(dv.id); prox.df.push({ name: dv.name, dv, addr }); }
    }
    const pins = { df: this._sxAnchors(p, W, H).pins.length, sx: (f.pins || []).length };
    const size = fit && mpp && f.scale ? (fit.k * f.scale) * mpp : null; // a metre in Sextant is this many metres here
    return { own, fit: fit && (fit.own || fit.n >= 2) ? fit : null, mpp, W, H, rooms, prox, pins, size, wDf: mpp ? W * sc.x : null };
  },

  // ---------------------------------------------------------------- the window
  _sxSyncHtml(d, wrap) {
    const head = (sub) => `<div class="ashd rdhd"><span class="asi big"><ha-icon icon="mdi:map-marker-radius-outline"></ha-icon></span><span class="ast"><b>Sextant and Device Floorplan</b><small>${sub}</small></span></div>`;
    if (d.busy && !d.res) return wrap(`${head("Asking Sextant…")}<div class="acts"><button class="btn" data-act="closedlg">Close</button></div>`, 720);
    if (d.preview) return wrap(this._sxPreviewHtml(d, head), 720);
    const p = this._plan();
    const floors = this.plans.filter((q) => q.kind === "floor" && !q.site);
    const sxNew = this._sxNewFloors(d.res);
    const opt = (v, t) => `<option value="${esc(v)}" ${String(d.pick) === String(v) ? "selected" : ""}>${esc(t)}</option>`;
    const pickHtml = `<label class="sxpick"><ha-icon icon="mdi:map-outline"></ha-icon><select data-act="sxpick">${floors.map((q) => { const m = this._sxMatch(d.res, q); return opt(q.id, m ? `${q.name} ↔ Sextant: ${m.f.name}` : `${q.name} · not in Sextant`); }).join("")}${sxNew.map((x) => opt(`sx:${x.name}`, `New from Sextant: ${x.name}${x.rooms ? "" : " (empty)"}`)).join("")}</select></label>`;
    const body = d.screen === "B" ? this._sxScreenB(d, p) : this._sxScreenA(d, p, sxNew);
    return wrap(`${head(d.screen === "B" ? `Connected to Sextant's ${esc(d.match.f.name)}` : d.sxOnly ? "A Sextant floor Device Floorplan has no plan for" : d.match ? "Connect this floor" : "Sextant doesn't have this floor yet")}
      ${pickHtml}${body}<div class="err" id="formerr">${esc(d.err || "")}</div>`, 720);
  },

  /** The summary line: green when the floors share 2+ rooms, else a plain amber line. */
  _sxSummary(d) {
    const C = d.cmp;
    if (!C) return "";
    if (!C.fit) return `<div class="sxst amber"><ha-icon icon="mdi:alert-outline"></ha-icon>These floors share no rooms with the same Home Assistant area, so they can't be lined up. Check that this is the right floor.</div>`;
    const pic = d.same === true ? " Same picture as Sextant." : d.same === false ? (C.own ? " Sextant's picture is no longer the one DF sent." : ` Different pictures, lined up within ${C.fit.own ? 0 : Math.round(C.fit.err * C.mpp * 100)} cm.`) : "";
    return `<div class="sxst green"><ha-icon icon="mdi:check-circle-outline"></ha-icon>Matching floor found: ${C.rooms.both.length} room${C.rooms.both.length === 1 ? "" : "s"} and ${C.prox.both.length} Bluetooth prox${C.prox.both.length === 1 ? "y" : "ies"} in common.${pic}</div>`;
  },

  /** Compare floorplans (collapsed, read only). */
  _sxCompareHtml(d) {
    const C = d.cmp;
    if (!C) return "";
    const open = !!d.open.cmp;
    const m = (v) => (v == null ? "–" : `${Math.round(v * 10) / 10}`);
    let inner = "";
    if (open) {
      const rowsN = [["Rooms", C.rooms.both.length + C.rooms.df.length, C.rooms.both.length + C.rooms.sx.length], ["Bluetooth proxies", C.prox.both.length + C.prox.df.length, C.prox.both.length + C.prox.sx.length]];
      if (C.wDf && C.size) rowsN.push(["Floor width", `${m(C.wDf)} m`, `${m(C.wDf / C.size)} m`]);
      const tab = d.open.tab || "diff";
      const diffs = [...C.prox.both.filter((x) => x.cm != null && x.cm >= 5).map((x) => ({ ic: "mdi:bluetooth", n: x.name, v: x.cm >= 100 ? `${Math.round(x.cm / 10) / 10} m apart` : `${x.cm} cm apart` })),
        ...C.rooms.both.filter((x) => x.diff > 0.1).map((x) => ({ ic: "mdi:floor-plan", n: x.name, v: `${m(x.m2df)} / ${m(x.m2sx)} m²` }))];
      const only = (a) => a.map((x) => ({ ic: x.dv || x.addr || x.r ? "mdi:bluetooth" : "mdi:floor-plan", n: typeof x === "string" ? x : x.name, v: "" }));
      const list = tab === "diff" ? diffs : tab === "df" ? only([...C.rooms.df, ...C.prox.df]) : only([...C.rooms.sx, ...C.prox.sx]);
      const sameL = [...C.prox.both.filter((x) => x.cm != null && x.cm < 5).map((x) => x.name), ...C.rooms.both.filter((x) => x.diff <= 0.1).map((x) => x.name)];
      const same = sameL.length;
      inner = `<table class="sxcmp"><tr><th></th><th>DF</th><th>Sextant</th></tr>${rowsN.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("")}</table>
        ${C.fit && !C.fit.own ? `<p class="sxnote">Lined up on ${C.fit.n} rooms: room centres within ${Math.round(C.fit.err * C.mpp * 100)} cm on average${Math.abs(C.fit.turn) >= 0.1 ? `, turned ${Math.round(Math.abs(C.fit.turn) * 10) / 10}°` : ""}.</p>` : ""}
        <div class="sxtabs">${[["diff", "Differences"], ["df", "Only in DF"], ["sx", "Only in Sextant"]].map(([k, t]) => `<button class="${tab === k ? "on" : ""}" data-act="sxtab" data-v="${k}">${t}</button>`).join("")}</div>
        <div class="sxlist">${list.length ? list.map((x) => `<div class="sxrow"><ha-icon icon="${x.ic}"></ha-icon><span>${esc(x.n)}</span><small>${esc(x.v)}</small></div>`).join("") : `<p class="sxnote">Nothing here.</p>`}
        ${tab === "diff" && same ? `<button class="sxsame" data-act="sxfold" data-v="same">${same} the same on both sides<ha-icon icon="mdi:chevron-${d.open.same ? "up" : "down"}"></ha-icon></button>${d.open.same ? `<p class="sxnote">${sameL.map((x) => esc(x)).join(", ")}</p>` : ""}` : ""}</div>`;
    }
    return `<div class="sxsec"><button class="sxsech" data-act="sxfold" data-v="cmp"><ha-icon icon="mdi:compare-horizontal"></ha-icon><b>Compare floorplans</b><ha-icon class="chev" icon="mdi:chevron-${open ? "up" : "down"}"></ha-icon></button>${inner}</div>`;
  },

  _sxInfo(k) {
    const T = {
      df: ["Use DF's floorplan in Sextant", "Sextant adopts your DF floorplan image, measurements, rooms and Bluetooth proxy positions.\nWhat happens to your existing Sextant setup?\n- Your existing spots, no-go areas, radars, access points, notes and additional Bluetooth proxies are preserved and aligned with the new floorplan.\n- Your room settings and assigned sensors are retained.\n- Sextant rebuilds its Wi-Fi signal map.\nCan I undo this?\nA backup will be created before synchronisation, allowing you to undo the changes. Each new sync replaces the previous backup, so only the most recent sync can be undone.\nYour Device Floorplan setup remains unchanged."],
      sx: ["Use Sextant's floorplan in DF", "DF adopts your Sextant floorplan image, measurements, rooms and Bluetooth proxy positions.\nWhat happens to your existing DF setup?\n- All your placed devices are preserved and aligned with the new floorplan.\n- Doors, windows and light shapes are repositioned accordingly.\n- Check the floor's alignment within your property afterwards.\nCan I undo this?\nA backup will be created before synchronisation, allowing you to undo the changes. Each new sync replaces the previous backup, so only the most recent sync can be undone.\nYour Sextant setup remains unchanged."],
      proxies: ["Bluetooth proxies only", "Keep your existing floorplans, measurements and room shapes in both integrations. Synchronise only the positions and mounting heights of Bluetooth proxies.\nChoose your synchronisation direction:\n- Sextant → DF: Update the positions of Bluetooth proxies already placed in DF to match their locations in Sextant, and place the ones DF hasn't placed yet.\n- DF → Sextant: Update existing Bluetooth proxy positions in Sextant and add any additional proxies from DF. Sextant recalibrates the proxies that have moved.\nDF automatically translates positions between the two floorplans using their common rooms.\nCan I undo this?\nA backup will be created before synchronisation, allowing you to undo the changes. Each new sync replaces the previous backup, so only the most recent sync can be undone."],
    }[k];
    return this._tip(`sx_${k}`, T);
  },

  _sxScreenA(d, p, sxNew) {
    if (d.sxOnly) {
      const x = sxNew.find((q) => q.name === d.sxOnly) || {};
      return `<div class="sxst green"><ha-icon icon="mdi:check-circle-outline"></ha-icon>Sextant's “${esc(d.sxOnly)}”: ${x.rooms || 0} room${x.rooms === 1 ? "" : "s"}, ${x.proxies || 0} Bluetooth prox${x.proxies === 1 ? "y" : "ies"}${x.file ? "" : ", no plan picture"}.</div>
        <p class="sxq">How would you like to connect this floor?</p>
        <label class="sxopt on"><input type="radio" checked disabled><span><b>Use Sextant's floorplan in DF</b><small>A new DF floor with Sextant's floorplan, measurements, rooms and Bluetooth proxies</small></span></label>
        <div class="acts"><button class="btn" data-act="closedlg">Close</button><button class="btn primary" data-act="sxprev" ${x.file ? "" : "disabled"}>Preview</button></div>`;
    }
    const C = d.cmp;
    const can = { df: !d.match || (C && C.fit), sx: !!(d.match && C && C.fit), proxies: !!(d.match && C && C.fit) };
    const ch = (k, t, sub, extra = "") => `<label class="sxopt ${d.choice === k ? "on" : ""} ${can[k] ? "" : "off"}"><input type="radio" name="sxch" data-act="sxchoice" value="${k}" ${d.choice === k ? "checked" : ""} ${can[k] ? "" : "disabled"}><span><b>${t}</b><small>${sub}</small>${extra}</span>${this._sxInfo(k)}</label>`;
    const dirSw = d.choice === "proxies" ? `<span class="sxseg">${[["sx", "Sextant → DF"], ["df", "DF → Sextant"]].map(([k, t]) => `<button class="${d.pdir === k ? "on" : ""}" data-act="sxpdir" data-v="${k}">${t}</button>`).join("")}</span>` : "";
    const opts = !d.match ? ch("df", "Use DF's floorplan in Sextant", "A new Sextant floor with this floorplan, measurements, rooms and Bluetooth proxies")
      : ch("df", "1. Use DF's floorplan in Sextant", "Floorplan, measurements, rooms and Bluetooth proxies") + ch("sx", "2. Use Sextant's floorplan in DF", "Floorplan, measurements, rooms and Bluetooth proxies") + ch("proxies", "3. Bluetooth proxies only", "Keep both floorplans as they are. Synchronise only proxy positions and heights.", dirSw);
    const vNote = d.match && !C.own && d.choice === "df" && !d.takeOk ? `<p class="sxnote">This needs Sextant 2026.12.13.5 or newer${d.ver ? ` (you have ${esc(d.ver)})` : ""}. Update Sextant first.</p>` : "";
    return `${this._sxSummary(d)}${this._sxCompareHtml(d)}<p class="sxq">How would you like to connect this floor?</p>${opts}${vNote}
      <div class="acts"><button class="btn" data-act="closedlg">Close</button><button class="btn primary" data-act="sxprev" ${d.choice && !(d.choice === "df" && d.match && !C.own && !d.takeOk) ? "" : "disabled"}>Preview</button></div>`;
  },

  /** What waits on a connected floor whose proxies are kept in step: per proxy, moved in Sextant / in DF since the
   *  last agreed state (where each was on both sides at the last sync); rows in the chosen direction, with the other
   *  side's move flagged. Without an agreed state: the proxies that differ. */
  _sxPending(d) {
    const C = d.cmp, c = d.conn;
    if (!C || !c || !c.keep) return [];
    const ag = ((((this._sxState || {}).agreed || {})[this._plan().id]) || {}).proxies || null;
    const f = d.match.f, out = [];
    for (const x of C.prox.both) {
      const a = ag && ag[x.dv.id];
      const sxM = [x.r.cords.x / f.scale, x.r.cords.y / f.scale];
      const pos = this.work.positions[x.dv.id];
      const sxMoved = a && a.sx ? Math.hypot(sxM[0] - a.sx[0], sxM[1] - a.sx[1]) >= 0.05 || (x.hSx != null && (a.hsx == null || Math.abs(x.hSx - a.hsx) >= 0.05)) : x.cm >= 5 || x.hDiff; // a height first set since the sync counts too (John 24 Dec 15:15)
      const dfMoved = a && a.df && C.mpp ? Math.hypot(((pos.x - a.df[0]) * C.W) / 100, ((pos.y - a.df[1]) * C.H) / 100) * C.mpp >= 0.05 || (x.hDf != null && (a.hdf == null || Math.abs(x.hDf - a.hdf) >= 0.05)) : x.cm >= 5 || x.hDiff;
      const mine = c.pdir === "df" ? dfMoved : sxMoved;
      if (mine && ((x.cm != null && x.cm >= 5) || x.hDiff)) out.push({ ...x, side: c.pdir === "df" ? "df" : "sx", other: c.pdir === "df" ? !!(a && sxMoved) : !!(a && dfMoved) });
    }
    return out;
  },

  /** Where each proxy is on both sides now (DF %, Sextant metres): the floor's agreed state after a sync. */
  async _sxAgreeNow(planId) {
    const res = await this._hass.callWS({ type: "sextant/layout/get" });
    const p = this.plans.find((q) => q.id === planId) || this._plan();
    const m = this._sxMatch(res, p);
    if (!m) return;
    const C = this._sxCompare(res, p, m.f);
    const proxies = {};
    for (const x of C.prox.both) proxies[x.dv.id] = { df: [this.work.positions[x.dv.id].x, this.work.positions[x.dv.id].y], sx: [x.r.cords.x / m.f.scale, x.r.cords.y / m.f.scale], hdf: x.hDf, hsx: x.hSx };
    this._sxWaitFrom(await this._ws("sextant_sync", { agreed: { [planId]: { at: Date.now(), proxies } }, waiting: { [planId]: null } }));
  },

  /** A history line for this floor (newest first, the last 10); also kept as its Last sync for Undo. */
  async _sxRecord(planId, entry, extra = {}) {
    const hist = [entry, ...((((this._sxState || {}).hist || {})[planId]) || [])].slice(0, 10);
    this._sxState = await this._ws("sextant_sync", { hist: { [planId]: hist }, last: { [planId]: entry }, ...extra });
  },

  _sxScreenB(d, p) {
    const c = d.conn, C = d.cmp;
    const hist = (((this._sxState || {}).hist || {})[p.id]) || [];
    const pend = this._sxPending(d);
    const when = (t) => new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const OPT = { df: "1. Use DF's floorplan in Sextant", sx: "2. Use Sextant's floorplan in DF", proxies: "3. Bluetooth proxies only" };
    const ini = hist.find((h) => h.kind === "initial");
    const top = hist[0];
    const undoBtn = (h) => (h === top && !h.undone ? `<button class="btn" data-act="sxlastundo">Undo</button>` : h.undone ? `<small class="sxmuted">undone</small>` : "");
    const items = (h) => (h.moves && h.moves.length ? `<div class="sxitems">${h.moves.map((m) => `<span>${esc(m.name || "")}${m.from ? "" : " · placed"}</span>`).join("")}</div>` : "");
    const iniLine = `<div class="sxkv"><span>Initial sync</span><span>${OPT[c.mode] || ""}${c.mode === "proxies" ? ` · ${c.ipdir === "df" ? "DF → Sextant" : "Sextant → DF"}` : ""}${ini ? ` · ${esc(when(ini.at))}` : c.at ? ` · ${esc(when(c.at))}` : ""}</span>${ini ? undoBtn(ini) : ""}</div>`;
    let st = "";
    if (!C || !C.fit) st = `<div class="sxst amber"><ha-icon icon="mdi:alert-outline"></ha-icon>These floors share no rooms with the same Home Assistant area any more, so they can't be lined up.</div>`;
    // Last changes: what waits (one line, from where things are now), then one line per sync.
    const open = (k) => !!d.open[k];
    const fold = (k) => `<button class="sxfoldb" data-act="sxfold" data-v="${k}"><ha-icon icon="mdi:chevron-${open(k) ? "up" : "down"}"></ha-icon></button>`;
    const cmTxt = (cm) => (cm >= 100 ? `${Math.round(cm / 10) / 10} m` : `${cm} cm`);
    const wait = pend.length && !c.auto ? `<div class="sxhrow wait"><span class="sxwhen">Waiting</span><span class="sxwhat">${pend.length} prox${pend.length === 1 ? "y" : "ies"} moved in ${pend[0].side === "sx" ? "Sextant" : "DF"}${pend.some((x) => x.other) ? ` · <span class="sxamb">${pend.filter((x) => x.other).length} also moved in ${pend[0].side === "sx" ? "DF" : "Sextant"}</span>` : ""}</span>${fold("wait")}</div>
      ${open("wait") ? `<div class="sxitems">${pend.map((x) => `<span>${esc(x.name)} · ${cmTxt(x.cm)}${x.other ? ` · <span class="sxamb">also moved in ${x.side === "sx" ? "DF" : "Sextant"}</span>` : ""}</span>`).join("")}</div>` : ""}` : "";
    const later = hist.filter((h) => h.kind !== "initial");
    const shown = open("earlier") ? later : later.slice(0, 5);
    const rows = shown.map((h, i) => `<div class="sxhrow"><span class="sxwhen">${esc(when(h.at))}</span><span class="sxwhat">${h.dir === "sx" ? "Sextant → DF" : "DF → Sextant"} · ${(h.moves || []).length || ""} ${(h.moves || []).length === 1 ? "proxy" : "proxies"}${h.why === "Sync pressed" || !h.why ? "" : " · automatically"}</span>${undoBtn(h)}${h.moves && h.moves.length ? fold(`h${i}`) : ""}</div>${open(`h${i}`) ? items(h) : ""}`).join("");
    const changes = wait || rows ? `${wait}${rows}${later.length > 5 && !open("earlier") ? `<button class="sxsame" data-act="sxfold" data-v="earlier">Earlier<ha-icon icon="mdi:chevron-down"></ha-icon></button>` : ""}` : `<p class="sxnote">Nothing has changed since the initial sync.</p>`;
    // Keep Bluetooth proxies in sync: off by default; direction and how.
    const seg = (act, cur, opts) => `<span class="sxseg">${opts.map(([k, t]) => `<button class="${cur === k ? "on" : ""}" data-act="${act}" data-v="${k}">${t}</button>`).join("")}</span>`;
    const keep = `<div class="sxkeep"><span><b>Keep Bluetooth proxies in sync</b><small>Positions and heights. Off by default.</small></span>
      <label class="sxsw"><input type="checkbox" data-act="sxkeep" ${c.keep ? "checked" : ""}><i></i></label></div>
      ${c.keep ? `<div class="sxkv"><span>Direction</span>${seg("sxkdir", c.pdir === "df" ? "df" : "sx", [["sx", "Sextant → DF"], ["df", "DF → Sextant"]])}</div>
      <div class="sxkv"><span>How</span>${seg("sxkauto", c.auto ? "1" : "0", [["0", "Manually"], ["1", "Automatically"]])}</div>
      <p class="sxnote sxind">${c.auto ? "Keep the selected information synchronised in the chosen direction after the initial setup." : c.pdir === "df" ? "Review and approve changes before applying them." : "Review and approve changes before applying them. DF tells you in the Editor, and with a Home Assistant notification, when something changed."}</p>` : ""}`;
    return `${st}${iniLine}<hr class="sxhr"><p class="sxq">Last changes</p>${changes}<hr class="sxhr">${keep}${this._sxCompareHtml(d)}
      <div class="acts" style="justify-content:space-between"><span><button class="link danger" data-act="sxdisc">Disconnect</button></span>
      <span><button class="btn" data-act="closedlg">Close</button>${pend.length && !c.auto ? `<button class="btn primary" data-act="sxreview">Review changes</button>` : ""}</span></div>`;
  },

  // ---------------------------------------------------------------- preview and sync
  async _sxPreview(d, review = false) {
    const p = this._plan();
    d.busy = true; d.err = ""; this._render();
    try {
      const mode = review ? "proxies" : d.choice;
      const pdir = review ? d.conn.pdir || "sx" : d.pdir;
      if (d.sxOnly) d.preview = { kind: "start", name: d.sxOnly };
      else if (mode === "df") {
        this._sxForce = { picture: { dir: "df" }, rooms: { dir: "df" }, anchors: { dir: "df" }, proxies: { dir: "df" } };
        const P = this._sxPayload(d.res, null);
        this._sxForce = null;
        if (P.problem || (P.problems || []).length) throw new Error(P.problem || P.problems.join(" "));
        const f = { ...P.full };
        if (!d.match || d.cmp.own) {
          delete f.adopt;
          delete f.transform;
        }
        d.preview = { kind: "df", P, floor: f, report: await this._ws("sextant_import", { plan_id: p.id, floor: f, dry_run: true, picture: true }) };
      } else if (mode === "sx") d.preview = { kind: "sx", plan: this._sxPlanFromSextant(d) };
      else {
        const rows = (review ? this._sxPending(d) : d.cmp.prox.both.filter((x) => (x.cm != null && x.cm >= 5) || x.hDiff)).map((x) => ({ ...x, on: true }));
        const extra = pdir === "sx" ? d.cmp.prox.sx.filter((x) => x.dv && !this.plans.some((q) => (this._planPos(q) || {})[x.dv.id])).map((x) => ({ ...x, isNew: true, on: true }))
          : d.cmp.prox.df.map((x) => ({ ...x, isNew: true, on: true }));
        const amb = pdir === "sx" ? d.cmp.prox.sx.filter((x) => !x.dv || this.plans.some((q) => (this._planPos(q) || {})[x.dv.id])) : [];
        d.preview = { kind: "proxies", pdir, rows: [...rows, ...extra], amb, same: d.cmp.prox.both.length - rows.length };
      }
      d.preview.review = review;
    } catch (e) {
      d.err = `${(e && e.message) || e}`;
      d.preview = null;
    }
    d.busy = false;
    this._render();
  },

  /** The Undo section of every preview (John 24 Dec 00:33, word for word; never "restore the original floorplan"). */
  _sxUndoNote() {
    return `<div class="sxpvok"><b><ha-icon icon="mdi:history"></ha-icon>Undo last sync</b><span>A backup will be created before synchronisation, allowing you to undo the changes. Each new sync replaces the previous backup, so only the most recent sync can be undone.</span></div>`;
  },

  _sxPreviewHtml(d, head) {
    const v = d.preview, p = this._plan();
    const back = `<button class="btn" data-act="sxback" style="margin-right:auto">← Back</button>`;
    let body = "";
    if (v.kind === "start") body = `<p>When you press Sync, a new DF floor “${esc(v.name)}” will be made from Sextant's floor: its floorplan image, its measurements, its rooms and its Bluetooth proxies (except those already placed on another DF floor). Sextant won't change.</p>${this._sxUndoNote()}`;
    else if (v.kind === "df") {
      // ChatGPT's layout and texts (John 24 Dec 00:27), word for word; no anchors.
      const f = this._sxFloorRep(v.report);
      const R = v.report || {};
      const scn = (d.res && d.res.scanners) || {};
      const pname = (x) => { const a = String((x && x.address) || x || "").toLowerCase(); const dv = this._sxScannerDevice(a, scn[a]); return (dv && dv.name) || (scn[a] && scn[a].name) || this._sxItem(x); };
      const chip = (n, t, c) => (n ? `<span class="sxchip ${c}">${n} ${t}</span>` : "");
      const ups = (n) => (n === 1 ? "update" : "updates");
      const ro = f.rooms || {}, px = f.proxies || {};
      const len = (a) => (a || []).length;
      const roomLine = [len(ro.created) ? `${ro.created.map((x) => esc(this._sxItem(x))).join(", ")} will be added.` : "", len(ro.updated) ? `${len(ro.updated)} existing room${len(ro.updated) === 1 ? "" : "s"} will be updated.` : "", len(ro.removed) ? `${ro.removed.map((x) => esc(this._sxItem(x))).join(", ")} will be removed.` : ""].filter(Boolean).join(" ");
      const pxLine = [len(px.created) ? `${px.created.map((x) => esc(pname(x))).join(", ")} will be added.` : "", len(px.updated) ? px.updated.map((x) => esc(pname(x))).join(", ") : ""].filter(Boolean).join(" ");
      const row = (ic, t, chips, line) => `<div class="sxpvrow"><div><ha-icon icon="${ic}"></ha-icon><b>${t}</b><span class="sxchips">${chips}</span></div>${line ? `<small>${line}</small>` : ""}</div>`;
      const pic = (R.images || []).length || f.created;
      const changeRows = (pic ? row("mdi:map-outline", "Floorplan and measurements", `<span class="sxchip blue">${f.created ? "New" : "Replace"}</span>`, "") : "")
        + (len(ro.created) + len(ro.updated) + len(ro.removed) ? row("mdi:home-outline", "Rooms", chip(len(ro.created), "new", "green") + chip(len(ro.updated), ups(len(ro.updated)), "blue") + chip(len(ro.removed), "removed", "amber"), roomLine) : "")
        + (len(px.created) + len(px.updated) + len(px.removed) ? row("mdi:bluetooth", "Bluetooth proxies", chip(len(px.created), "new", "green") + chip(len(px.updated), ups(len(px.updated)), "blue") + chip(len(px.removed), "removed", "amber"), pxLine) : "")
        + (this._sxSiteGoes(d.res, p) ? row("mdi:map-marker-radius-outline", "Map position", `<span class="sxchip blue">${d.res && d.res.layout && d.res.layout.site ? "Replace" : "New"}</span>`, "") : "");
      const ap = v.P.approxSx || [];
      const apBox = ap.length ? `<div class="sxpvbox amber"><b><ha-icon icon="mdi:information-outline"></ha-icon>${ap.length === 1 ? "One proxy will not be updated" : `${ap.length} proxies will not be updated`}</b><span>${ap.length === 1 ? `${esc(ap[0])} has an approximate position in DF. Its existing Sextant position will not be overwritten by the approximate DF position.` : `${ap.map((x) => esc(x)).join(", ")} have an approximate position in DF. Their existing Sextant positions will not be overwritten by the approximate DF positions.`}</span></div>` : "";
      // John 24 Dec 02:05: the alignment details, as rows (his picture, word for word).
      const F = v.P.fit, kv = (k, val) => `<div class="sxpvkv"><span>${k}</span><b>${val}</b></div>`;
      const pct = F ? Math.round((1 / F.size - 1) * 100) : 0;
      const alRows = F ? kv("Common rooms used for alignment", F.n) + kv("Sextant floorplan size", pct === 0 ? "Same size" : `${Math.abs(pct)}% ${pct > 0 ? "larger" : "smaller"}`) + kv("Rotation difference", `${Math.round(Math.abs(F.turn) * 10) / 10}°`) + kv("Average room centre alignment difference", `${F.cm} cm`) : "";
      const alNote = v.P.skewNote ? `<p class="sxpvkvn${alRows ? "" : " top"}">${esc(v.P.skewNote)}</p>` : "";
      const alBox = alRows || alNote ? `<div class="sxsec"><button class="sxsech" data-act="sxfold" data-v="pvdet"><ha-icon icon="mdi:ruler"></ha-icon><b>Floorplan alignment details</b><ha-icon class="chev" icon="mdi:chevron-${d.open.pvdet ? "up" : "down"}"></ha-icon></button>${d.open.pvdet ? `<div class="sxpvdet">${alRows}${alNote}</div>` : ""}</div>` : "";
      body = `<div class="sxpvbox info"><b><ha-icon icon="mdi:information-outline"></ha-icon>Use DF's floorplan in Sextant</b><span>Sextant will adopt your DF floorplan and measurements. Your existing Sextant setup will be aligned with the new floorplan.</span><span>Nothing has changed yet.</span></div>
        <p class="sxpvh">What will change in Sextant</p><div class="sxpvlist">${changeRows || `<div class="sxpvrow"><small>Nothing to change.</small></div>`}</div>
        <p class="sxpvh">What will be preserved</p><ul class="sxpvul"><li>Your existing Sextant devices, spots, no-go areas and other placed items will be aligned with the new floorplan.</li><li>Your Sextant room settings and assigned sensors will be retained.</li><li>Your DF floorplan and configuration will remain unchanged.</li></ul>
        ${apBox}${alBox}
        ${this._sxUndoNote()}
        <p class="sxpvfoot">After synchronisation, Sextant will rebuild its Wi-Fi signal map. Refresh any open Sextant pages to see the updated floorplan.</p>`;
    } else if (v.kind === "sx") {
      // ChatGPT's layout and texts (John 24 Dec 00:38), with the four checked changes; compact.
      const n = v.plan;
      const row = (ic, t, sub, act, c) => `<div class="sxpvrow"><div><ha-icon icon="${ic}"></ha-icon><b>${t}${sub ? `<small class="sxpvsub">${sub}</small>` : ""}</b><span class="sxchip ${c}">${act}</span></div></div>`;
      const pl = (k, a, b) => (k === 1 ? a : b);
      const rows = row("mdi:map-outline", "Floorplan and measurements", "", "Replace", "blue")
        + (n.shapes ? row("mdi:home-outline", `${n.shapes} room shape${pl(n.shapes, "", "s")}`, "Use Sextant's room geometry", "Update", "blue") : "")
        + (n.added ? row("mdi:home-plus-outline", `${n.added} room${pl(n.added, "", "s")} from Sextant`, "", "Add", "green") : "")
        + (n.kept ? row("mdi:home-outline", `${n.kept} additional DF room${pl(n.kept, "", "s")}`, "", "Retain", "green") : "")
        + (n.devices ? row("mdi:map-marker-outline", `${n.devices} placed device${pl(n.devices, "", "s")}`, "", "Reposition", "amber") : "")
        + (n.openings ? row("mdi:door", `${n.openings} door${pl(n.openings, "", "s")} &amp; windows`, "", "Reposition", "amber") : "")
        + (n.proxies ? row("mdi:bluetooth", `${n.proxies} Bluetooth prox${pl(n.proxies, "y", "ies")}`, "Use Sextant's positions", "Update", "blue") : "");
      const eff = ["Device positions and distances", n.walls ? "Wall recognition will need to run again on the new floorplan" : n.openings ? "Doors and windows" : "", n.lights ? "Lighting and day &amp; night effects" : "", n.rooms ? "Comfort overlays and room occupancy highlighting" : "", n.align ? "Property alignment will need to be redone" : "", n.robots ? "Robot vacuum map alignment will need to be redone" : ""].filter(Boolean);
      const det = d.open.pvdet ? `<div class="sxpvdet"><p class="sxnote">Lined up on ${n.fitN} rooms: room centres within ${n.cm} cm on average.</p></div>` : "";
      body = `<div class="sxpvbox info"><b><ha-icon icon="mdi:information-outline"></ha-icon>Use Sextant's floorplan in DF</b><span>DF will adopt Sextant's floorplan image, measurements and room shapes. Your existing devices and openings will be repositioned to fit the new floorplan.</span><span class="sxmuted">Nothing has changed yet.</span></div>
        <p class="sxpvh">What will change in DF</p><div class="sxpvlist">${rows}</div>
        <div class="sxpvbox amber"><b><ha-icon icon="mdi:alert-outline"></ha-icon>How this may affect your DF setup</b><span>Replacing your floorplan, measurements and room shapes may affect the appearance and accuracy of your existing DF dashboards.</span><ul class="sxpvul cols">${eff.map((x) => `<li>${x}</li>`).join("")}</ul><span>Some fine-tuning may be needed after synchronisation.</span></div>
        <p class="sxpvh">What will remain unchanged</p><div class="sxpvchk">${["Your existing device settings and assignments", "Your DF dashboard card configurations", "Your Home Assistant devices and automations", "Your existing Sextant setup"].map((x) => `<span><ha-icon icon="mdi:check-circle-outline"></ha-icon>${x}</span>`).join("")}</div>
        <div class="sxsec"><button class="sxsech" data-act="sxfold" data-v="pvdet"><ha-icon icon="mdi:ruler"></ha-icon><b>Floorplan alignment details</b><ha-icon class="chev" icon="mdi:chevron-${d.open.pvdet ? "up" : "down"}"></ha-icon></button>${det}</div>
        ${this._sxUndoNote()}`;
    } else {
      const row = (x, i) => `<label class="sxrow"><input type="checkbox" data-act="sxrowtick" data-i="${i}" ${x.on ? "checked" : ""}><ha-icon icon="mdi:bluetooth"></ha-icon><span>${esc(x.name)}<small>${x.isNew ? (v.pdir === "sx" ? "New in Sextant, will be placed in DF" : "Only in DF, will be added to Sextant") : [x.cm != null && x.cm >= 5 ? `Position changed · ${x.cm >= 100 ? `${Math.round(x.cm / 10) / 10} m` : `${x.cm} cm`}` : "", x.hDiff ? `Height ${v.pdir === "sx" ? `${x.hDf == null ? "not set" : `${x.hDf} m`} → ${x.hSx} m` : `${x.hSx == null ? "not set" : `${x.hSx} m`} → ${x.hDf} m`}` : ""].filter(Boolean).join(" · ")}</small></span></label>`;
      const n = v.rows.filter((x) => x.on).length;
      body = `<p><b>Bluetooth proxies</b> · ${v.pdir === "sx" ? "Sextant → DF" : "DF → Sextant"}</p>${v.rows.length ? `<div class="sxlist">${v.rows.map(row).join("")}</div>` : `<p class="sxnote">Nothing to change.</p>`}
        ${v.amb.length ? `<p class="sxnote">Not synced, because DF can't tell which device ${v.amb.length === 1 ? "it is" : "they are"}: ${v.amb.map((x) => esc(x.name)).join(", ")}.</p>` : ""}${v.same > 0 ? `<p class="sxnote">${v.same} unchanged.</p>` : ""}
        <p class="sxnote">When you press Sync, the selected proxies will move. Proxies missing on one side will never be deleted on the other. ${n} of ${v.rows.length} selected.</p>${this._sxUndoNote()}`;
    }
    return `${head(`${v.review ? "Review changes" : "Preview"} · ${esc(v.kind === "start" ? v.name : p.name)}${v.kind === "df" ? " · DF → Sextant" : v.kind === "sx" ? " · Sextant → DF" : ""}`)}${body}<div class="err" id="formerr">${esc(d.err || "")}</div>
      <div class="acts">${back}<button class="btn primary" data-act="sxdo" ${d.busy ? "disabled" : ""}>${d.busy ? "Syncing…" : v.kind === "proxies" ? "Sync selected" : (v.kind === "df" || v.kind === "sx") && !v.review ? "Connect &amp; sync" : "Sync"}</button></div>`;
  },

  async _sxDo(d) {
    const v = d.preview, p = this._plan();
    d.busy = true; d.err = ""; this._render();
    try {
      let msg;
      if (v.kind === "start") {
        const r = await this._sxStartFrom(v.name);
        const at = Date.now();
        await this._ws("sextant_sync", { settings: { [r.plan.id]: { mode: "sx", at, keep: false } } });
        await this._sxRecord(r.plan.id, { at, dir: "sx", kind: "initial", what: "new floor from Sextant" });
        this._openPlan(r.plan.id);
        msg = `New floor from Sextant: ${r.plan.name} · ${r.rooms} rooms, ${r.proxies} proxies${r.skipped.length ? ` (not placed: ${r.skipped.join(", ")})` : ""}`;
      } else if (v.kind === "df") {
        if (d.res && d.res.layout) await this._ws("sextant_sync", { backup: { plan: p.id, floor: p.name, at: Date.now(), layout: d.res.layout, sent: null } });
        await this._ws("sextant_import", { plan_id: p.id, floor: v.floor, dry_run: false, picture: true });
        await this._sxSiteSync().catch((e) => console.warn("Device Floorplan: Sextant map position", e)); // John 24 Dec 14:54
        const at = Date.now();
        await this._ws("sextant_sync", { sent: { [p.id]: v.P.sent }, settings: { [p.id]: { mode: "df", at, keep: false } } });
        await this._sxRecord(p.id, { at, dir: "df", kind: "initial", what: "floorplan sent", undo: "layout" });
        msg = `Sent to Sextant: ${p.name}`;
      } else if (v.kind === "sx") {
        await this._sxApplyFromSextant(d, v.plan);
        msg = `${p.name} now uses Sextant's floorplan`;
      } else msg = await this._sxProxiesDo(d, v);
      await this._sxAgreeNow(v.kind === "start" ? this.s.planId : p.id).catch(() => null);
      if (msg) this._toast(msg, false);
      const pick = v.kind === "start" ? this.s.planId : d.pick;
      await this._sxSyncOpen(pick);
    } catch (e) {
      d.err = `Nothing was changed: ${(e && e.message) || e}`;
      d.busy = false;
      this._render();
    }
  },

  async _sxProxiesDo(d, v) {
    const p = this._plan();
    const on = v.rows.filter((x) => x.on);
    if (v.pdir === "sx") {
      // The list first, from the ticked rows; then exactly that list is applied and recorded (Undo knows every one).
      const F = d.cmp.fit, r3 = (q) => Math.round(Math.min(100, Math.max(0, q)) * 1000) / 1000;
      const moves = [];
      for (const x of on) {
        const to = x.to || (x.r && x.r.cords ? [r3(((F.a * x.r.cords.x + F.b * x.r.cords.y + F.tx) * 100) / d.cmp.W), r3(((F.c * x.r.cords.x + F.d * x.r.cords.y + F.ty) * 100) / d.cmp.H)] : null);
        if (!to || !x.dv) continue;
        const pos = this.work.positions[x.dv.id];
        moves.push({ device: x.dv.id, name: x.name, from: pos ? [pos.x, pos.y] : null, to, ...(x.hSx != null ? { h_from: pos && Number.isFinite(pos.h) ? pos.h : null, h_to: x.hSx } : {}) });
      }
      this._change(() => {
        for (const m of moves) {
          const pos = this.work.positions[m.device];
          if (pos) { Object.assign(pos, { x: m.to[0], y: m.to[1] }); delete pos.approx; }
          else this.work.positions[m.device] = { x: m.to[0], y: m.to[1], approx: true };
          if (m.h_to != null) this.work.positions[m.device].h = m.h_to;
        }
      });
      await this._flushSave();
      const at = Date.now();
      if (!v.review) await this._ws("sextant_sync", { settings: { [p.id]: { mode: "proxies", ipdir: "sx", at, keep: false } } });
      await this._sxRecord(p.id, { at, dir: "sx", kind: v.review ? "sync" : "initial", why: "Sync pressed", moves });
      return on.length ? `Updated from Sextant: ${on.map((x) => x.name).join(", ")}` : "";
    }
    // DF → Sextant: every proxy Sextant has stays in the list (missing and deselected ones at Sextant's own place),
    // so nothing is ever deleted there; the selected ones go at DF's place, in Sextant's pixels.
    const C = d.cmp, f = d.match.f, t = C.fit;
    const det = t.a * t.d - t.b * t.c;
    const toSx = (xp, yp) => { const X = xp - t.tx, Y = yp - t.ty; return [Math.round(((t.d * X - t.b * Y) / det) * 10) / 10, Math.round(((-t.c * X + t.a * Y) / det) * 10) / 10]; };
    const sel = new Set(on.map((x) => x.dv && x.dv.id));
    const list = [];
    for (const r of f.receivers || []) {
      if (!r || !r.address || !r.cords) continue;
      const x = C.prox.both.find((q) => q.r === r);
      const pos = x && sel.has(x.dv.id) ? this.work.positions[x.dv.id] : null;
      const [sx, sy] = pos ? toSx((pos.x * C.W) / 100, (pos.y * C.H) / 100) : [r.cords.x, r.cords.y];
      const h = pos ? this._heightOf(x.dv, pos) : r.height;
      list.push({ address: String(r.address).toLowerCase(), x: sx, y: sy, ...(typeof h === "number" ? { height: h } : {}) });
    }
    for (const x of on.filter((q) => q.isNew && q.addr)) {
      const pos = this.work.positions[x.dv.id];
      const [sx, sy] = toSx((pos.x * C.W) / 100, (pos.y * C.H) / 100);
      const h = this._heightOf(x.dv, pos);
      list.push({ address: String(x.addr).toLowerCase(), x: sx, y: sy, ...(typeof h === "number" ? { height: h } : {}) });
    }
    const floor = { id: p.id, name: f.name, ...(f.floor_id ? { floor_id: f.floor_id } : {}), adopt: true, proxies: list };
    if (d.res && d.res.layout) await this._ws("sextant_sync", { backup: { plan: p.id, floor: p.name, at: Date.now(), layout: d.res.layout, sent: null } });
    await this._ws("sextant_import", { plan_id: p.id, floor, dry_run: false });
    const at = Date.now();
    if (!v.review) await this._ws("sextant_sync", { settings: { [p.id]: { mode: "proxies", ipdir: "df", at, keep: false } } });
    await this._sxRecord(p.id, { at, dir: "df", kind: v.review ? "sync" : "initial", why: v.auto ? "after a save" : "Sync pressed", what: `${on.length} prox${on.length === 1 ? "y" : "ies"} sent`, moves: on.map((x) => ({ device: x.dv.id, name: x.name, from: null, to: null, sent: true })), undo: "layout" });
    return on.length ? `Sent to Sextant: ${on.map((x) => x.name).join(", ")}` : "";
  },

  // ---------------------------------------------------------------- option 2 on an existing DF floor
  /** What "Use Sextant's floorplan in DF" would do: DF's items move from this picture to Sextant's (inverse of the
   *  line-up), Sextant's rooms replace the shared ones, the proxies go where Sextant has them. */
  _sxPlanFromSextant(d) {
    const C = d.cmp, w = this.work, f = d.match.f;
    if (!C.fit) throw new Error("These floors can't be lined up (fewer than 2 shared rooms).");
    if (!this._sxMapFile(d.res, f.name)) throw new Error(`Sextant has no plan picture for “${f.name}”.`);
    const p = this._plan();
    const prox = new Set(C.prox.both.map((x) => x.dv.id));
    const dfRooms = new Set(Object.keys(w.shapes || {}));
    const sxRooms = (f.zones || []).filter((z) => z && !z.no_go && z.area_id && this.areaById.get(z.area_id)).map((z) => z.area_id);
    const pos = Object.entries(w.positions || {});
    return {
      fitN: C.fit.n, cm: Math.round(C.fit.err * C.mpp * 100),
      shapes: sxRooms.filter((a) => dfRooms.has(a)).length,
      added: sxRooms.filter((a) => !dfRooms.has(a)).length,
      kept: [...dfRooms].filter((a) => !sxRooms.includes(a)).length,
      devices: pos.filter(([id]) => !prox.has(id)).length,
      openings: Object.keys(w.openings || {}).length,
      proxies: prox.size,
      // What the new picture affects, from what this floor has (built from its data, not a fixed list).
      walls: !!(w.reader && w.reader.read && Object.keys(w.reader.read).length),
      lights: pos.some(([, q]) => q && q.light) || Object.keys(w.openings || {}).length > 0,
      rooms: dfRooms.size > 0,
      align: !!((p.align && "x" in p.align) || (p.on_site && "x" in p.on_site)),
      robots: !!(p.robots && Object.keys(p.robots).length),
    };
  },

  /** Every point DF keeps on this picture, moved by mv([x%, y%]) → [x%, y%]; lengths in % of the width by k. */
  _sxMoveWork(w, mv, k) {
    const r3 = (v) => Math.round(v * 1000) / 1000;
    const pt = (o, a, b) => { if (o && typeof o[a] === "number" && typeof o[b] === "number") { const [x, y] = mv([o[a], o[b]]); o[a] = r3(x); o[b] = r3(y); } };
    const pts = (L) => (Array.isArray(L) ? L.map((q) => (Array.isArray(q) && q.length >= 2 && typeof q[0] === "number" ? [...mv(q).map(r3), ...q.slice(2)] : q)) : L);
    const obj = (o) => {
      if (!o || typeof o !== "object") return;
      pt(o, "x", "y"); pt(o, "cx", "cy"); pt(o, "x1", "y1"); pt(o, "x2", "y2");
      if (Array.isArray(o.pts)) o.pts = pts(o.pts);
    };
    for (const pos of Object.values(w.positions || {})) {
      obj(pos); obj(pos.box); obj(pos.opening); obj(pos.air); obj(pos.win);
      if (pos.light) { obj(pos.light); if (typeof pos.light.r === "number") pos.light.r = r3(pos.light.r * k); }
    }
    for (const ph of Object.values(w.phantoms || {})) obj(ph);
    for (const a of Object.values(w.anchors || {})) obj(a);
    for (const o of Object.values(w.openings || {})) obj(o);
    for (const o of Object.values(w.op_legacy || {})) obj(o && o.opening);
    for (const [aid, sp] of Object.entries(w.shapes || {})) w.shapes[aid] = pts(dfFlatShape(sp, this._ratio()));
  },

  async _sxApplyFromSextant(d) {
    const p = this._plan(), C = d.cmp, f = d.match.f;
    // The backup first: the whole floor with its picture (Undo, and Export → Plan backup's format).
    const backup = await this._planJsonData();
    await this._ws("sextant_sync", { dfbackup: { [p.id]: { at: Date.now(), data: backup } } });
    const W0 = p.width, H0 = p.height, t = C.fit;
    const det = t.a * t.d - t.b * t.c;
    const file = this._sxMapFile(d.res, f.name);
    const resp = await this._hass.fetchWithAuth(`/api/sextant/map/${encodeURIComponent(file)}`);
    if (!resp.ok) throw new Error(`Sextant's plan picture couldn't be read (${resp.status}).`);
    const blob = await resp.blob();
    const work = clone(this.work);
    await this._uploadFile(p, new File([blob], file, { type: blob.type || (/\.svg$/i.test(file) ? "image/svg+xml" : "image/png") }), true);
    const W = p.width, H = p.height, SF = this._sxFrame(W, H), dfScale = f.scale / SF.k; // Sextant's points: its 2000-wide frame
    // DF picture % → DF px → Sextant px (inverse of the line-up) → % of Sextant's frame, i.e. of its picture.
    const mv = ([x, y]) => { const X = (x * W0) / 100 - t.tx, Y = (y * H0) / 100 - t.ty; return [Math.min(100, Math.max(0, (((t.d * X - t.b * Y) / det) * 100) / SF.w)), Math.min(100, Math.max(0, (((-t.c * X + t.a * Y) / det) * 100) / SF.h))]; };
    this._sxMoveWork(work, mv, (W0 / t.k) / SF.w);
    const pc = (v, n) => Math.round(Math.min(100, Math.max(0, (v * 100) / n)) * 1000) / 1000;
    for (const z of f.zones || []) if (z && !z.no_go && z.area_id && this.areaById.get(z.area_id) && Array.isArray(z.cords) && z.cords.length >= 3) work.shapes[z.area_id] = z.cords.map((c) => [pc(c.x, SF.w), pc(c.y, SF.h)]);
    for (const x of C.prox.both) if (work.positions[x.dv.id] && x.r && x.r.cords) Object.assign(work.positions[x.dv.id], { x: pc(x.r.cords.x, SF.w), y: pc(x.r.cords.y, SF.h) });
    const refs = [{ ax: 25, ay: 50, bx: 75, by: 50, length: Math.round(((W * 0.5) / dfScale) * 1000) / 1000, dir: "h" }, { ax: 50, ay: 25, bx: 50, by: 75, length: Math.round(((H * 0.5) / dfScale) * 1000) / 1000, dir: "v" }];
    const reader = work.reader ? { ...work.reader, read: {} } : undefined; // its outlines were read from the old picture
    const upd = await this._ws("plan/update", { plan_id: p.id, positions: work.positions, anchors: work.anchors, shapes: work.shapes, openings: work.openings || {}, phantoms: work.phantoms || {}, refs, ...(reader ? { reader } : {}) });
    Object.assign(p, upd);
    this._openPlan(p.id);
    const at = Date.now();
    await this._ws("sextant_sync", { settings: { [p.id]: { mode: "sx", at, keep: false } } });
    await this._sxRecord(p.id, { at, dir: "sx", kind: "initial", what: "floorplan taken from Sextant", undo: "dfbackup" });
    this._sxNames(d.res, p.id);
  },

  async _sxLastUndo(d) {
    const p = this._plan();
    const last = ((((this._sxState || {}).hist || {})[p.id]) || [])[0] || ((this._sxState && this._sxState.last) || {})[p.id];
    if (!last) return;
    d.busy = true; this._render();
    try {
      if (last.undo === "layout") {
        const sy = await this._ws("sextant_sync");
        if (!sy.backup || sy.backup.plan !== p.id) throw new Error("No backup of Sextant's layout for this floor.");
        await this._hass.callWS({ type: "sextant/layout/save", layout: sy.backup.layout });
        await this._ws("sextant_sync", { backup: null });
      } else if (last.undo === "dfbackup") {
        const sy = await this._ws("sextant_sync", { with_backup: true });
        const bk = ((sy.dfbackup || {})[p.id] || {}).data;
        if (!bk) throw new Error("No backup of this floor.");
        if (bk.image) {
          const blob = await (await fetch(bk.image)).blob();
          await this._uploadFile(p, new File([blob], `plan.${(blob.type || "image/png").split("/")[1] || "png"}`, { type: blob.type || "image/png" }), true);
        }
        this._restoreData = bk;
        await this._restorePlan();
      } else {
        await this._ws("sextant_sync", { undo_follow: p.id });
      }
      if (last.kind === "initial") {
        // Undoing the initial sync: the floor is not connected any more (screen A).
        this._sxWaitFrom(await this._ws("sextant_sync", { settings: { [p.id]: null }, hist: { [p.id]: null }, agreed: { [p.id]: null }, waiting: { [p.id]: null }, last: { [p.id]: null } }));
      } else {
        const hist = (((this._sxState || {}).hist || {})[p.id]) || [];
        await this._ws("sextant_sync", { hist: { [p.id]: [{ ...last, undone: Date.now() }, ...hist.slice(1)] }, last: { [p.id]: { ...last, undone: Date.now() } } });
        await this._sxAgreeNow(p.id).catch(() => null);
      }
      this._toast(last.kind === "initial" ? "Initial sync undone: this floor isn't connected to Sextant any more" : "Last sync undone", false);
      await this._sxSyncOpen(p.id);
    } catch (e) {
      d.err = `Undo failed: ${(e && e.message) || e}`;
      d.busy = false;
      this._render();
    }
  },

  async _sxOnClick(act, el) {
    const d = this.s.dialog;
    if (!d || d.type !== "sxsync") return false;
    switch (act) {
      case "sxfold": d.open[el.dataset.v] = !d.open[el.dataset.v]; break;
      case "sxtab": d.open.tab = el.dataset.v; break;
      case "sxpdir": d.pdir = el.dataset.v; break;
      case "sxprev": await this._sxPreview(d); return true;
      case "sxreview": await this._sxPreview(d, true); return true;
      case "sxback": d.preview = null; d.err = ""; break;
      case "sxdo": await this._sxDo(d); return true;
      case "sxlastundo": await this._sxLastUndo(d); return true;
      case "sxkdir":
      case "sxkauto": {
        const id = this._plan().id;
        d.conn = { ...d.conn, ...(act === "sxkdir" ? { pdir: el.dataset.v } : { auto: el.dataset.v === "1" }) };
        await this._ws("sextant_sync", { settings: { [id]: d.conn } });
        this._sxState.settings = { ...(this._sxState.settings || {}), [id]: d.conn };
        if (d.conn.pdir !== "df") this._ws("sextant_sync", { follow: true }).then((r) => { this._sxState = { ...this._sxState, ...r }; if (this.s.dialog === d) this._render(); }).catch(() => null);
        break;
      }
      case "sxdisc":
        this._sxWaitFrom(await this._ws("sextant_sync", { settings: { [this._plan().id]: null }, agreed: { [this._plan().id]: null }, waiting: { [this._plan().id]: null } }));
        this._toast("Disconnected from Sextant. Nothing was deleted on either side.", false);
        await this._sxSyncOpen(d.pick);
        return true;
      default: return false;
    }
    this._render();
    return true;
  },

  /** Inputs of the window (change events). */
  async _sxOnInput(act, t) {
    const d = this.s.dialog;
    if (!d || d.type !== "sxsync") return false;
    if (act === "sxpick") { d.pick = t.value; d.busy = true; this._render(); await this._sxLoadPick(d); d.busy = false; }
    else if (act === "sxchoice") d.choice = t.value;
    else if (act === "sxrowtick" && d.preview) d.preview.rows[Number(t.dataset.i)].on = t.checked;
    else if (act === "sxkeep") {
      const id = this._plan().id;
      d.conn = { pdir: "sx", auto: false, ...d.conn, keep: t.checked };
      // Switching it on starts from where things are now: what differs today is not a change since the last sync.
      if (t.checked && !((((this._sxState || {}).agreed || {})[id]) || {}).proxies) await this._sxAgreeNow(id).catch(() => null);
      this._sxWaitFrom(await this._ws("sextant_sync", { settings: { [id]: d.conn }, ...(t.checked ? {} : { waiting: { [id]: null } }) }));
    } else return false;
    this._render();
    return true;
  },
});
