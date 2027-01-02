import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";
import { dfClock, dfH, dfNum, dfT } from "./../i18n/i18n.js";
import { clone, dfSrv, esc } from "./00-head.js";
import { dfFlatShape } from "./00b-shape-arc.js";
import { inPolyXY } from "./10l-lightb.js";
const SX_BT = "M14.88,16.29L13,18.17V14.41M13,5.83L14.88,7.71L13,9.58M17.71,7.71L12,2H11V9.58L6.41,5L5,6.41L10.59,12L5,17.58L6.41,19L11,14.41V22H12L17.71,16.29L13.41,12L17.71,7.71Z"; // mdi:bluetooth, for the small plan pictures of Review changes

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
    if (f) return { f, sent: true, how: dfT("ed.sx.sent_from_device_floorplan") };
    f = p.floor_id && fl.find((x) => x.floor_id === p.floor_id);
    if (f) return { f, how: dfT("ed.sx.matched_by_home_assistant_floor") };
    f = fl.find((x) => nm(x.name) === nm(p.name));
    if (f) return { f, how: dfT("ed.sx.matched_by_name") };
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
      d.err = dfT("ed.sx.sextant_didn_t_answer", { message: dfSrv((e && e.message) || e) });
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
    if (d.screen === "A") d.choice = !d.match ? "df" : d.match.sent ? "df" : null;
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
    for (const z of zones) if (!z.area_id || !dfRooms[z.area_id]) rooms.sx.push(z.entity_id || z.area_id || dfT("ed.sx.room"));
    // Bluetooth proxies: Sextant's receivers on this floor, DF's placed devices that are Sextant scanners.
    const scn = (res && res.scanners) || {};
    const prox = { both: [], df: [], sx: [] };
    const seen = new Set();
    const toDf = (x, y) => [fit.a * x + fit.b * y + fit.tx, fit.c * x + fit.d * y + fit.ty];
    const pct = (c) => { const [x, y] = toDf(c.x, c.y), r3 = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1000) / 1000; return [r3((x * 100) / W), r3((y * 100) / H)]; };
    for (const r of f.receivers || []) {
      if (!r || !r.cords) continue;
      const dv = r.address ? this._sxScannerDevice(r.address, scn[String(r.address).toLowerCase()]) : null;
      const pos = dv && this.work.positions[dv.id];
      if (!pos) { prox.sx.push({ name: (dv && dv.name) || r.entity_id || r.address, r, dv, to: fit ? pct(r.cords) : null, hSx: typeof r.height === "number" ? r.height : null }); continue; }
      seen.add(dv.id);
      const [x, y] = toDf(r.cords.x, r.cords.y);
      const cm = fit && mpp ? Math.round(Math.hypot(x - (pos.x * W) / 100, y - (pos.y * H) / 100) * mpp * 100) : null;
      const hSx = typeof r.height === "number" ? r.height : null, hDf = this._heightOf(dv, pos);
      const hDiff = hSx != null && hDf != null ? Math.abs(hSx - hDf) >= 0.05 : hSx != null && hDf == null;
      prox.both.push({ name: dv.name, dv, r, cm, hSx, hDf, hDiff, to: [Math.round(Math.min(100, Math.max(0, (x * 100) / W)) * 1000) / 1000, Math.round(Math.min(100, Math.max(0, (y * 100) / H)) * 1000) / 1000], dh: hSx });
    }
    for (const [addr, s] of Object.entries(scn)) {
      const dv = this._sxScannerDevice(addr, s);
      if (dv && this.work.positions[dv.id] && !seen.has(dv.id)) { seen.add(dv.id); prox.df.push({ name: dv.name, dv, addr, hDf: this._heightOf(dv, this.work.positions[dv.id]) }); }
    }
    const pins = { df: this._sxAnchors(p, W, H).pins.length, sx: (f.pins || []).length };
    const size = fit && mpp && f.scale ? (fit.k * f.scale) * mpp : null; // a metre in Sextant is this many metres here
    return { own, fit: fit && (fit.own || fit.n >= 2) ? fit : null, mpp, W, H, rooms, prox, pins, size, wDf: mpp ? W * sc.x : null };
  },

  // ---------------------------------------------------------------- the window
  _sxSyncHtml(d, wrap) {
    const head = (sub, title) => `<div class="ashd rdhd"><span class="asi big"><ha-icon icon="mdi:map-marker-radius-outline"></ha-icon></span><span class="ast"><b>${title || dfH("ed.sx.sextant_and_device_floorplan")}</b><small>${sub}</small></span></div>`;
    if (d.busy && !d.res) return wrap(`${head(dfT("ed.sx.asking_sextant"))}<div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.sx.close")}</button></div>`, 720);
    if (d.preview) return wrap(this._sxPreviewHtml(d, head), 720);
    const p = this._plan();
    const floors = this.plans.filter((q) => q.kind === "floor" && !q.site);
    const sxNew = this._sxNewFloors(d.res);
    const opt = (v, t) => `<option value="${esc(v)}" ${String(d.pick) === String(v) ? "selected" : ""}>${esc(t)}</option>`;
    const pickHtml = `<label class="sxpick"><ha-icon icon="mdi:map-outline"></ha-icon><select data-act="sxpick">${floors.map((q) => { const m = this._sxMatch(d.res, q); return opt(q.id, m ? dfT("ed.sx.sextant", { name: q.name, name2: m.f.name }) : dfT("ed.sx.not_in_sextant", { name: q.name })); }).join("")}${sxNew.map((x) => opt(`sx:${x.name}`, (x.rooms ? dfT("ed.sx.new_from_sextant", { name: x.name }) : dfT("ed.sx.new_from_sextant_empty", { name: x.name })))).join("")}</select></label>`;
    const body = d.screen === "B" ? this._sxScreenB(d, p) : this._sxScreenA(d, p, sxNew);
    return wrap(`${head(d.screen === "B" ? dfT("ed.sx.connected_to_sextant_s", { name: esc(d.match.f.name) }) : d.sxOnly ? dfT("ed.sx.a_sextant_floor_device_floorplan_has") : d.match ? dfT("ed.sx.connect_this_floor") : dfT("ed.sx.sextant_doesn_t_have_this_floor"))}
      ${pickHtml}${body}<div class="err" id="formerr">${esc(d.err || "")}</div>`, 720);
  },

  /** The summary line: green when the floors share 2+ rooms, else a plain amber line. */
  _sxSummary(d) {
    const C = d.cmp;
    if (!C) return "";
    if (!C.fit) return `<div class="sxst amber"><ha-icon icon="mdi:alert-outline"></ha-icon>${dfH("ed.sx.these_floors_share_no_rooms_with")}</div>`;
    const pic = d.same === true ? ` ${dfT("ed.sx.same_picture_as_sextant")}` : d.same === false ? (C.own ? ` ${dfT("ed.sx.sextant_s_picture_is_no_longer")}` : ` ${dfT("ed.sx.different_pictures_lined_up_within_cm", { v: C.fit.own ? 0 : Math.round(C.fit.err * C.mpp * 100) })}`) : "";
    return `<div class="sxst green"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${dfH("ed.sx.matching_floor_found_rooms_and_in", { n: C.rooms.both.length, count: dfH("ed.sx.bluetooth_proxies", { n: C.prox.both.length }), pic })}</div>`;
  },

  /** Compare floorplans (collapsed, read only). */
  _sxCompareHtml(d) {
    const C = d.cmp;
    if (!C) return "";
    const open = !!d.open.cmp;
    const m = (v) => (v == null ? "–" : dfNum(Math.round(v * 10) / 10));
    let inner = "";
    if (open) {
      const rowsN = [[dfT("ed.sx.rooms"), C.rooms.both.length + C.rooms.df.length, C.rooms.both.length + C.rooms.sx.length], [dfT("ed.sx.bluetooth_proxies_2"), C.prox.both.length + C.prox.df.length, C.prox.both.length + C.prox.sx.length]];
      if (C.wDf && C.size) rowsN.push([dfT("ed.sx.floor_width"), `${m(C.wDf)} ${dfT("ed.g.m")}`, `${m(C.wDf / C.size)} ${dfT("ed.g.m")}`]);
      const tab = d.open.tab || "diff";
      const diffs = [...C.prox.both.filter((x) => x.cm != null && x.cm >= 5).map((x) => ({ ic: "mdi:bluetooth", n: x.name, v: x.cm >= 100 ? dfT("ed.sx.m_apart", { v: Math.round(x.cm / 10) / 10 }) : dfT("ed.sx.cm_apart", { cm: x.cm }) })),
        ...C.rooms.both.filter((x) => x.diff > 0.1).map((x) => ({ ic: "mdi:floor-plan", n: x.name, v: `${m(x.m2df)} / ${m(x.m2sx)} m²` }))];
      const only = (a) => a.map((x) => ({ ic: x.dv || x.addr || x.r ? "mdi:bluetooth" : "mdi:floor-plan", n: typeof x === "string" ? x : x.name, v: "" }));
      const list = tab === "diff" ? diffs : tab === "df" ? only([...C.rooms.df, ...C.prox.df]) : only([...C.rooms.sx, ...C.prox.sx]);
      const sameL = [...C.prox.both.filter((x) => x.cm != null && x.cm < 5).map((x) => x.name), ...C.rooms.both.filter((x) => x.diff <= 0.1).map((x) => x.name)];
      const same = sameL.length;
      inner = `<table class="sxcmp"><tr><th></th><th>DF</th><th>Sextant</th></tr>${rowsN.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("")}</table>
        ${C.fit && !C.fit.own ? `<p class="sxnote">${Math.abs(C.fit.turn) >= 0.1 ? dfH("ed.sx.lined_up_on_rooms_room_centres", { n: C.fit.n, v: Math.round(C.fit.err * C.mpp * 100), v2: Math.round(Math.abs(C.fit.turn) * 10) / 10 }) : dfH("ed.sx.lined_up_on_rooms_room_centres_2", { n: C.fit.n, v: Math.round(C.fit.err * C.mpp * 100) })}</p>` : ""}
        <div class="sxtabs">${[["diff", dfT("ed.sx.differences")], ["df", dfT("ed.sx.only_in_df")], ["sx", dfT("ed.sx.only_in_sextant")]].map(([k, t]) => `<button class="${tab === k ? "on" : ""}" data-act="sxtab" data-v="${k}">${t}</button>`).join("")}</div>
        <div class="sxlist">${list.length ? list.map((x) => `<div class="sxrow"><ha-icon icon="${x.ic}"></ha-icon><span>${esc(x.n)}</span><small>${esc(x.v)}</small></div>`).join("") : `<p class="sxnote">${dfH("ed.sx.nothing_here")}</p>`}
        ${tab === "diff" && same ? `<button class="sxsame" data-act="sxfold" data-v="same">${dfH("ed.sx.the_same_on_both_sides", { same })}<ha-icon icon="mdi:chevron-${d.open.same ? "up" : "down"}"></ha-icon></button>${d.open.same ? `<p class="sxnote">${sameL.map((x) => esc(x)).join(", ")}</p>` : ""}` : ""}</div>`;
    }
    return `<div class="sxsec"><button class="sxsech" data-act="sxfold" data-v="cmp"><ha-icon icon="mdi:compare-horizontal"></ha-icon><b>${dfH("ed.sx.compare_floorplans")}</b><ha-icon class="chev" icon="mdi:chevron-${open ? "up" : "down"}"></ha-icon></button>${inner}</div>`;
  },

  _sxInfo(k) {
    const T = {
      df: [dfT("ed.sx.use_df_s_floorplan_in_sextant"), dfT("ed.sx.sextant_adopts_your_df_floorplan_image")],
      sx: [dfT("ed.sx.use_sextant_s_floorplan_in_df"), dfT("ed.sx.df_adopts_your_sextant_floorplan_image")],
      proxies: [dfT("ed.sx.bluetooth_proxies_only"), dfT("ed.sx.keep_your_existing_floorplans_measurements_a")],
    }[k];
    return this._tip(`sx_${k}`, T);
  },

  _sxScreenA(d, p, sxNew) {
    if (d.sxOnly) {
      const x = sxNew.find((q) => q.name === d.sxOnly) || {};
      return `<div class="sxst green"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${x.file ? dfH("ed.sx.sextant_s_rooms", { n: x.rooms, sxOnly: esc(d.sxOnly), rooms: x.rooms || 0, count: dfH("ed.sx.bluetooth_proxies_3", { n: x.proxies, proxies: x.proxies || 0 }) }) : dfH("ed.sx.sextant_s_rooms_no_plan_picture", { n: x.rooms, sxOnly: esc(d.sxOnly), rooms: x.rooms || 0, count: dfH("ed.sx.bluetooth_proxies_3", { n: x.proxies, proxies: x.proxies || 0 }) })}</div>
        <p class="sxq">${dfH("ed.sx.how_would_you_like_to_connect")}</p>
        <label class="sxopt on"><input type="radio" checked disabled><span><b>${dfH("ed.sx.use_sextant_s_floorplan_in_df")}</b><small>${dfH("ed.sx.a_new_df_floor_with_sextant")}</small></span></label>
        <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.sx.close")}</button><button class="btn primary" data-act="sxprev" ${x.file ? "" : "disabled"}>${dfH("ed.sx.preview")}</button></div>`;
    }
    const C = d.cmp;
    const can = { df: !d.match || (C && C.fit), sx: !!(d.match && C && C.fit), proxies: !!(d.match && C && C.fit) };
    const ch = (k, t, sub, extra = "") => `<label class="sxopt ${d.choice === k ? "on" : ""} ${can[k] ? "" : "off"}"><input type="radio" name="sxch" data-act="sxchoice" value="${k}" ${d.choice === k ? "checked" : ""} ${can[k] ? "" : "disabled"}><span><b>${t}</b><small>${sub}</small>${extra}</span>${this._sxInfo(k)}</label>`;
    const dirSw = d.choice === "proxies" ? `<span class="sxseg">${[["sx", dfT("ed.sx.sextant_df")], ["df", dfT("ed.sx.df_sextant")]].map(([k, t]) => `<button class="${d.pdir === k ? "on" : ""}" data-act="sxpdir" data-v="${k}">${t}</button>`).join("")}</span>` : "";
    const opts = !d.match ? ch("df", dfT("ed.sx.use_df_s_floorplan_in_sextant"), dfT("ed.sx.a_new_sextant_floor_with_this"))
      : ch("df", dfT("ed.sx.1_use_df_s_floorplan_in"), dfT("ed.sx.floorplan_measurements_rooms_and_bluetooth_p")) + ch("sx", dfT("ed.sx.2_use_sextant_s_floorplan_in"), dfT("ed.sx.floorplan_measurements_rooms_and_bluetooth_p")) + ch("proxies", dfT("ed.sx.3_bluetooth_proxies_only"), dfT("ed.sx.keep_both_floorplans_as_they_are"), dirSw);
    const vNote = d.match && !C.own && d.choice === "df" && !d.takeOk ? `<p class="sxnote">${d.ver ? dfH("ed.sx.this_needs_sextant_2026_12_13", { ver: esc(d.ver) }) : dfH("ed.sx.this_needs_sextant_2026_12_13_2")}</p>` : "";
    return `${this._sxSummary(d)}${this._sxCompareHtml(d)}<p class="sxq">${dfH("ed.sx.how_would_you_like_to_connect")}</p>${opts}${vNote}
      <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.sx.close")}</button><button class="btn primary" data-act="sxprev" ${d.choice && !(d.choice === "df" && d.match && !C.own && !d.takeOk) ? "" : "disabled"}>${dfH("ed.sx.preview")}</button></div>`;
  },

  /** What waits on a connected floor whose proxies are kept in step (John 27 Dec 23:05, agreed 28 Dec 11:42): on the side
   *  the sync comes from, a proxy moved or its height changed, added, or removed since the last agreed state (where each
   *  was on both sides at the last sync). kind: moved / height / new / removed; other: the receiving side changed it too.
   *  An agreed state with one side empty: that proxy was left out by the user, so it isn't offered until it moves. */
  _sxPending(d) {
    const C = d.cmp, c = d.conn;
    if (!C || !C.fit || !c || !c.keep) return [];
    const ag = ((((this._sxState || {}).agreed || {})[this._plan().id]) || {}).proxies || null;
    const f = d.match.f, out = [], fromDf = c.pdir === "df", side = fromDf ? "df" : "sx", W = this.work.positions;
    const far = (h, h0) => h != null && (h0 == null || Math.abs(h - h0) >= 0.05); // a height first set since the sync counts too (John 24 Dec 15:15)
    const sxMv = (r, h, a) => Math.hypot(r.cords.x / f.scale - a.sx[0], r.cords.y / f.scale - a.sx[1]) >= 0.05 || far(h, a.hsx);
    const dfMv = (pos, h, a) => (C.mpp ? Math.hypot(((pos.x - a.df[0]) * C.W) / 100, ((pos.y - a.df[1]) * C.H) / 100) * C.mpp >= 0.05 : false) || far(h, a.hdf);
    for (const x of C.prox.both) {
      const a = ag && ag[x.dv.id], pos = W[x.dv.id], differ = (x.cm != null && x.cm >= 5) || x.hDiff;
      const sxMoved = a && a.sx ? sxMv(x.r, x.hSx, a) : differ, dfMoved = a && a.df ? dfMv(pos, x.hDf, a) : differ;
      if ((fromDf ? dfMoved : sxMoved) && differ) out.push({ ...x, kind: x.cm != null && x.cm >= 5 ? "moved" : "height", side, other: !!(a && a.sx && a.df && (fromDf ? sxMoved : dfMoved)) });
    }
    // Added here. Known on both sides at the last sync and gone from the other: only when it was changed here too.
    for (const x of fromDf ? C.prox.df : C.prox.sx) {
      if (!x.dv || (!fromDf && (this._bondOf(x.dv.id) || this.plans.some((q) => (this._planPos(q) || {})[x.dv.id])))) continue;
      const a = ag && ag[x.dv.id], was = a && (fromDf ? a.df : a.sx);
      if (was && !(fromDf ? dfMv(W[x.dv.id], x.hDf, a) : sxMv(x.r, x.hSx, a))) continue;
      out.push({ ...x, kind: "new", isNew: true, side, other: !!(a && a.df && a.sx) });
    }
    // Removed here: on both sides at the last sync, now only on the other.
    for (const [id, a] of Object.entries(ag || {})) {
      if (!a || !a.df || !a.sx || C.prox.both.some((x) => x.dv.id === id)) continue;
      const dv = this.byId.get(id), addr = String(a.addr || "").toLowerCase();
      const r = (f.receivers || []).find((q) => q && q.cords && ((addr && String(q.address || "").toLowerCase() === addr) || C.prox.sx.some((x) => x.r === q && x.dv && x.dv.id === id)));
      if (fromDf ? !W[id] && r : W[id] && !r) {
        const x = C.prox.sx.find((q) => q.r === r);
        out.push({ kind: "removed", side, name: (dv && dv.name) || (x && x.name) || id, dv: dv || { id }, r, now: fromDf ? (x && x.to) : [W[id].x, W[id].y], held: !fromDf && !!this._bondOf(id), other: fromDf ? sxMv(r, typeof r.height === "number" ? r.height : null, a) : dfMv(W[id], this._heightOf(dv, W[id]), a) });
      }
    }
    return out;
  },

  /** Where each proxy is on both sides now (DF %, Sextant metres): the floor's agreed state after a sync. only: the
   *  proxies this sync handled (the others still wait); declined: seen by the user and left out. */
  async _sxAgreeNow(planId, { only = null, declined = [] } = {}) {
    const res = await this._hass.callWS({ type: "sextant/layout/get" });
    const p = this.plans.find((q) => q.id === planId) || this._plan();
    const m = this._sxMatch(res, p);
    if (!m) return;
    const C = this._sxCompare(res, p, m.f), old = ((((this._sxState || {}).agreed || {})[planId]) || {}).proxies || {};
    const proxies = only ? { ...old } : {}, left = new Set(declined), mine = (id) => !only || only.has(id);
    const dfAt = (id) => [this.work.positions[id].x, this.work.positions[id].y], sxAt = (r) => [r.cords.x / m.f.scale, r.cords.y / m.f.scale];
    for (const x of C.prox.both) if (mine(x.dv.id)) proxies[x.dv.id] = { addr: String(x.r.address || "").toLowerCase(), df: dfAt(x.dv.id), sx: sxAt(x.r), hdf: x.hDf, hsx: x.hSx };
    for (const x of [...C.prox.df, ...C.prox.sx.filter((q) => q.dv)]) {
      const id = x.dv.id;
      if (!mine(id) || !(left.has(id) || old[id])) continue;
      proxies[id] = x.r ? { addr: String(x.r.address || "").toLowerCase(), df: null, sx: sxAt(x.r), hdf: null, hsx: x.hSx } : { addr: String(x.addr || "").toLowerCase(), df: dfAt(id), sx: null, hdf: x.hDf, hsx: null };
    }
    this._sxWaitFrom(await this._ws("sextant_sync", { agreed: { [planId]: { at: Date.now(), proxies } }, ...(only ? {} : { waiting: { [planId]: null } }) }));
  },

  /** "1 new · 2 moved · 1 removed" of some rows. */
  _sxCounts(rows) {
    return ["new", "moved", "height", "removed"].map((k) => [k, rows.filter((x) => x.kind === k).length]).filter(([, n]) => n).map(([k, n]) => dfT(`ed.sx.chip_${k}`, { n })).join(" · ");
  },

  /** What one change does, said about the side that changes: "Will move 41 cm to match its position in Sextant." */
  _sxSay(x, row = false) {
    const to = x.side === "df" ? "sx" : "df", h = (v) => (v == null ? dfT("ed.sx.not_set") : `${dfNum(Math.round(v * 100) / 100)} ${dfT("ed.g.m")}`);
    const a = [];
    if (x.kind === "new") a.push(x.other ? dfT(`ed.sx.say_back_${to}`) : dfT(`ed.sx.say_new_${to}`));
    else if (x.kind === "removed") a.push(dfT(`ed.sx.say_removed_${to}`));
    else {
      if (x.cm != null && x.cm >= 5) a.push(dfT(`ed.sx.say_moved_${to}`, { dist: this._sxDist(x.cm) }));
      const h0 = to === "df" ? x.hDf : x.hSx, h1 = to === "df" ? x.hSx : x.hDf;
      if (x.hDiff) a.push((h0 == null ? dfT(`ed.sx.say_height_set_${to}`, { h1: h(h1) }) : dfT(`ed.sx.say_height_${to}`, { h0: h(h0), h1: h(h1) })) + (x.kind === "height" ? ` ${dfT("ed.sx.say_stays")}` : ""));
    }
    const warn = [x.other && x.kind !== "new" ? dfT(x.kind === "removed" ? `ed.sx.say_other_removed_${to}` : `ed.sx.say_other_${to}`) : "", x.held ? dfT("ed.sx.say_bonded") : ""].filter(Boolean).join(" ");
    if (warn) a.push(row ? `</em><em class="wn"><ha-icon icon="mdi:alert-outline"></ha-icon><span>${warn}</span>` : `<span class="sxamb">${warn}</span>`);
    return a.join(" ");
  },

  _sxDist(cm) {
    return cm >= 100 ? `${dfNum(Math.round(cm / 10) / 10)} ${dfT("ed.g.m")}` : dfT("ed.sx.cm", { cm });
  },

  /** A small piece of DF's plan around the change: its place now (dashed) and after (blue), new (green), removed (crossed). */
  _sxThumb(x, C) {
    const pos = x.dv && this.work.positions[x.dv.id], here = pos ? [pos.x, pos.y] : null, sxP = x.to || null;
    const now = x.kind === "removed" ? x.now : x.kind === "new" ? null : x.side === "df" ? sxP : here;
    const to = x.kind === "removed" ? null : x.side === "df" ? here : sxP;
    const P = [now, to].filter(Boolean), src = this._imgSrc(this._plan());
    if (!P.length) return `<span class="sxth"></span>`;
    const BW = 132, BH = 92, asp = C.H / C.W;
    // both places with room around them: between 14 % and the whole width of the plan
    const mx = P.map((q) => q[0]), my = P.map((q) => q[1] * asp), spX = Math.max(...mx) - Math.min(...mx), spY = Math.max(...my) - Math.min(...my);
    const vw = Math.min(100, Math.max(14, spX * 2.4, (spY * 2.4 * BW) / BH)), k = BW / vw, vh = BH / k;
    const at = (lo, hi, v, full) => Math.max(0, Math.min(Math.max(0, full - v), (lo + hi) / 2 - v / 2));
    const ox = at(Math.min(...mx), Math.max(...mx), vw, 100), oy = at(Math.min(...my), Math.max(...my), vh, 100 * asp);
    const px = (q) => [(q[0] - ox) * k, (q[1] * asp - oy) * k].map((v) => Math.round(v * 10) / 10);
    // the proxies of the picture: Bluetooth discs, 8 px
    const r = 8.2, bt = (c, q) => `<g class="${c}"><circle cx="${q[0]}" cy="${q[1]}" r="${r}"/><path transform="translate(${q[0] - r * 0.72},${q[1] - r * 0.72}) scale(${(r * 1.44) / 24})" d="${SX_BT}"/></g>`;
    let g = "";
    const a = now && px(now), b = to && px(to), R = r * 1.3;
    if (x.kind === "removed") g = `${bt("rm", a)}<path class="rmx" d="M${a[0] - R} ${a[1] - R}L${a[0] + R} ${a[1] + R}"/>`;
    else {
      if (a && b && x.kind === "moved") {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        g += `<circle class="was" cx="${a[0]}" cy="${a[1]}" r="${r}"/>`;
        if (L > 2 * r + 7) {
          const e = [b[0] - ux * (r + 2.5), b[1] - uy * (r + 2.5)];
          g += `<path class="arw" d="M${a[0] + ux * r} ${a[1] + uy * r}L${e[0] - ux * 3} ${e[1] - uy * 3}"/><path class="arh" d="M${e[0]} ${e[1]}l${-ux * 6 - uy * 4} ${-uy * 6 + ux * 4}l${uy * 8} ${-ux * 8}z"/>`;
        }
      }
      if (b) g += bt(x.kind === "new" ? "nw" : "to", b) + (x.kind === "new" ? `<circle class="halo" cx="${b[0]}" cy="${b[1]}" r="${r * 1.7}"/>` : "");
    }
    return `<span class="sxth"${src ? ` style="background-image:url('${esc(src)}');background-size:${100 * k}px ${100 * asp * k}px;background-position:${-ox * k}px ${-oy * k}px"` : ""}><svg viewBox="0 0 ${BW} ${BH}" aria-hidden="true">${g}</svg></span>`;
  },

  /** The room (on DF's plan) a point lies in. */
  _sxRoomAt(q) {
    if (!q) return "";
    const id = Object.keys(this.work.shapes || {}).find((k) => { const P = dfFlatShape(this.work.shapes[k], this._ratio()); return Array.isArray(P) && P.length >= 3 && inPolyXY(q[0], q[1], P); });
    return id ? (this.areaById.get(id) || {}).name || "" : "";
  },

  _sxChangeRow(x, i, C) {
    const pos = x.dv && this.work.positions[x.dv.id], at = x.kind === "removed" ? x.now : x.side === "df" ? pos && [pos.x, pos.y] : x.to;
    const room = this._sxRoomAt(at), col = { moved: "blue", height: "blue", new: "green", removed: "amber" }[x.kind];
    return `<label class="sxrow sxch"><input type="checkbox" data-act="sxrowtick" data-i="${i}" ${x.on ? "checked" : ""} ${x.held ? "disabled" : ""}>${this._sxThumb(x, C)}<span class="sxct"><b><span>${esc(x.name)}</span></b>${room ? `<small>${esc(room)}</small>` : ""}<i class="sxck ${col}">${dfT(`ed.sx.kind_${x.kind}`)}</i><em>${this._sxSay(x, true)}</em></span></label>`;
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
    const when = (t) => dfClock(t, { day: "numeric", month: "short" });
    const OPT = { df: dfT("ed.sx.1_use_df_s_floorplan_in"), sx: dfT("ed.sx.2_use_sextant_s_floorplan_in"), proxies: dfT("ed.sx.3_bluetooth_proxies_only") };
    const ini = hist.find((h) => h.kind === "initial");
    const top = hist[0];
    const undoBtn = (h) => (h === top && !h.undone ? `<button class="btn" data-act="sxlastundo">${dfH("ed.sx.undo")}</button>` : h.undone ? `<small class="sxmuted">${dfH("ed.sx.undone")}</small>` : "");
    // one proxy of a sync: what was done to it ("moved 41 cm"); syncs before 0.17 kept no kind
    const did = (m) => (m.kind === "new" ? dfT("ed.sx.did_new") : m.kind === "removed" ? dfT("ed.sx.did_removed") : [m.cm >= 5 ? dfT("ed.sx.did_moved", { dist: this._sxDist(m.cm) }) : "", m.kind && m.h_to != null && m.h_from !== m.h_to ? `${dfT("ed.sx.did_height", { h0: m.h_from == null ? dfT("ed.sx.not_set") : `${dfNum(m.h_from)} ${dfT("ed.g.m")}`, h1: `${dfNum(m.h_to)} ${dfT("ed.g.m")}` })}` : ""].filter(Boolean).join(" · ") || (m.from || m.sent ? "" : dfT("ed.sx.placed")));
    const items = (h) => (h.moves && h.moves.length ? `<div class="sxitems">${h.moves.map((m) => { const t = did(m); return `<span>${esc(m.name || "")}${t ? ` · ${t}` : ""}</span>`; }).join("")}</div>` : "");
    const iniLine = `<div class="sxkv"><span>${dfH("ed.sx.initial_sync")}</span><span>${OPT[c.mode] || ""}${c.mode === "proxies" ? ` · ${c.ipdir === "df" ? dfT("ed.sx.df_sextant") : dfT("ed.sx.sextant_df")}` : ""}${ini ? ` · ${esc(when(ini.at))}` : c.at ? ` · ${esc(when(c.at))}` : ""}</span>${ini ? undoBtn(ini) : ""}</div>`;
    let st = "";
    if (!C || !C.fit) st = `<div class="sxst amber"><ha-icon icon="mdi:alert-outline"></ha-icon>${dfH("ed.sx.these_floors_share_no_rooms_with_2")}</div>`;
    // Last changes: what waits (one line, from where things are now), then one line per sync.
    const open = (k) => !!d.open[k];
    const fold = (k) => `<button class="sxfoldb" data-act="sxfold" data-v="${k}"><ha-icon icon="mdi:chevron-${open(k) ? "up" : "down"}"></ha-icon></button>`;
    const both = pend.filter((x) => x.other).length;
    const wait = pend.length ? `<div class="sxhrow wait"><span class="sxwhen">${dfH("ed.sx.waiting")}</span><span class="sxwhat">${dfH(pend[0].side === "sx" ? "ed.sx.changed_in_sextant" : "ed.sx.changed_in_df", { list: `<b>${this._sxCounts(pend)}</b>` })}${both ? ` · <span class="sxamb">${dfH(pend[0].side === "sx" ? "ed.sx.also_changed_in_df" : "ed.sx.also_changed_in_sextant", { n: both })}</span>` : ""}</span><button class="btn primary" data-act="sxreview">${dfH("ed.sx.review_changes")}</button>${fold("wait")}</div>
      ${open("wait") ? `<div class="sxitems">${pend.map((x) => `<span>${esc(x.name)} · ${this._sxSay(x)}</span>`).join("")}</div>` : ""}` : "";
    const later = hist.filter((h) => h.kind !== "initial");
    const shown = open("earlier") ? later : later.slice(0, 5);
    const rows = shown.map((h, i) => `<div class="sxhrow"><span class="sxwhen">${esc(when(h.at))}</span><span class="sxwhat">${h.dir === "sx" ? dfT("ed.sx.sextant_df") : dfT("ed.sx.df_sextant")} · ${(h.moves || []).length ? dfT("ed.sx.n_proxies", { n: h.moves.length }) : dfT("ed.sx.proxies")}${h.why === "Sync pressed" || !h.why ? "" : ` · ${dfT("ed.sx.automatically")}`}</span>${undoBtn(h)}${h.moves && h.moves.length ? fold(`h${i}`) : ""}</div>${open(`h${i}`) ? items(h) : ""}`).join("");
    const changes = wait || rows ? `${wait}${rows}${later.length > 5 && !open("earlier") ? `<button class="sxsame" data-act="sxfold" data-v="earlier">${dfH("ed.sx.earlier")}<ha-icon icon="mdi:chevron-down"></ha-icon></button>` : ""}` : `<p class="sxnote">${dfH("ed.sx.nothing_has_changed_since_the_initial")}</p>`;
    // Keep Bluetooth proxies in sync: off by default; direction and how.
    const seg = (act, cur, opts) => `<span class="sxseg">${opts.map(([k, t]) => `<button class="${cur === k ? "on" : ""}" data-act="${act}" data-v="${k}">${t}</button>`).join("")}</span>`;
    const keep = `<div class="sxkeep"><span><b>${dfH("ed.sx.keep_bluetooth_proxies_in_sync")}</b><small>${dfH("ed.sx.positions_and_heights_off_by_default")}</small></span>
      <label class="sxsw"><input type="checkbox" data-act="sxkeep" ${c.keep ? "checked" : ""}><i></i></label></div>
      ${c.keep ? `<div class="sxkv"><span>${dfH("ed.sx.direction")}</span>${seg("sxkdir", c.pdir === "df" ? "df" : "sx", [["sx", dfT("ed.sx.sextant_df")], ["df", dfT("ed.sx.df_sextant")]])}</div>
      <div class="sxkv"><span>${dfH("ed.sx.how")}</span>${seg("sxkauto", c.auto ? "1" : "0", [["0", dfT("ed.sx.manually")], ["1", dfT("ed.sx.automatically_2")]])}</div>
      <p class="sxnote sxind">${c.auto ? dfT("ed.sx.auto_what") : c.pdir === "df" ? dfT("ed.sx.review_and_approve_changes_before_applying") : dfT("ed.sx.review_and_approve_changes_before_applying_2")}</p>` : ""}`;
    return `${st}${iniLine}<hr class="sxhr"><p class="sxq">${dfH("ed.sx.last_changes")}</p>${changes}<hr class="sxhr">${keep}${this._sxCompareHtml(d)}
      <div class="acts" style="justify-content:space-between"><span><button class="link danger" data-act="sxdisc">${dfH("ed.sx.disconnect")}</button></span>
      <span><button class="btn" data-act="closedlg">${dfH("ed.sx.close")}</button></span></div>`;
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
        const side = pdir === "df" ? "df" : "sx";
        const rows = (review ? this._sxPending(d) : [
          ...d.cmp.prox.both.filter((x) => (x.cm != null && x.cm >= 5) || x.hDiff).map((x) => ({ ...x, kind: x.cm != null && x.cm >= 5 ? "moved" : "height", side })),
          ...(side === "sx" ? d.cmp.prox.sx.filter((x) => x.dv && !this._bondOf(x.dv.id) && !this.plans.some((q) => (this._planPos(q) || {})[x.dv.id])) : d.cmp.prox.df).map((x) => ({ ...x, kind: "new", isNew: true, side })),
        ]).map((x) => ({ ...x, on: x.kind !== "removed" })); // a removal is never ticked beforehand
        const amb = pdir === "sx" ? d.cmp.prox.sx.filter((x) => !x.dv || this.plans.some((q) => (this._planPos(q) || {})[x.dv.id])) : [];
        d.preview = { kind: "proxies", pdir, rows, amb, same: d.cmp.prox.both.length - rows.filter((x) => x.kind === "moved" || x.kind === "height").length };
      }
      d.preview.review = review;
    } catch (e) {
      d.err = `${dfSrv((e && e.message) || e)}`;
      d.preview = null;
    }
    d.busy = false;
    this._render();
  },

  /** The Undo section of every preview (John 24 Dec 00:33, word for word; never "restore the original floorplan"). */
  _sxUndoNote() {
    return `<div class="sxpvok"><b><ha-icon icon="mdi:history"></ha-icon>${dfH("ed.sx.undo_last_sync")}</b><span>${dfH("ed.sx.a_backup_will_be_created_before")}</span></div>`;
  },

  _sxPreviewHtml(d, head) {
    const v = d.preview, p = this._plan();
    const back = `<button class="btn" data-act="sxback" style="margin-right:auto">← ${dfH("ed.sx.back")}</button>`;
    let body = "";
    if (v.kind === "start") body = `<p>${dfH("ed.sx.when_you_press_sync_a_new", { name: esc(v.name) })}</p>${this._sxUndoNote()}`;
    else if (v.kind === "df") {
      // ChatGPT's layout and texts (John 24 Dec 00:27), word for word; no anchors.
      const f = this._sxFloorRep(v.report);
      const R = v.report || {};
      const scn = (d.res && d.res.scanners) || {};
      const pname = (x) => { const a = String((x && x.address) || x || "").toLowerCase(); const dv = this._sxScannerDevice(a, scn[a]); return (dv && dv.name) || (scn[a] && scn[a].name) || this._sxItem(x); };
      const chip = (n, t, c) => (n ? `<span class="sxchip ${c}">${dfT(`ed.sx.chip_${t}`, { n })}</span>` : "");
      const ro = f.rooms || {}, px = f.proxies || {};
      const len = (a) => (a || []).length;
      const roomLine = [len(ro.created) ? dfT("ed.sx.will_be_added", { join: ro.created.map((x) => esc(this._sxItem(x))).join(", ") }) : "", len(ro.updated) ? dfT("ed.sx.existing_rooms_will_be_updated", { n: len(ro.updated) }) : "", len(ro.removed) ? dfT("ed.sx.will_be_removed", { join: ro.removed.map((x) => esc(this._sxItem(x))).join(", ") }) : ""].filter(Boolean).join(" ");
      const pxLine = [len(px.created) ? dfT("ed.sx.will_be_added", { join: px.created.map((x) => esc(pname(x))).join(", ") }) : "", len(px.updated) ? px.updated.map((x) => esc(pname(x))).join(", ") : ""].filter(Boolean).join(" ");
      const row = (ic, t, chips, line) => `<div class="sxpvrow"><div><ha-icon icon="${ic}"></ha-icon><b>${t}</b><span class="sxchips">${chips}</span></div>${line ? `<small>${line}</small>` : ""}</div>`;
      const pic = (R.images || []).length || f.created;
      const changeRows = (pic ? row("mdi:map-outline", dfT("ed.sx.floorplan_and_measurements"), `<span class="sxchip blue">${f.created ? dfT("ed.sx.new") : dfT("ed.sx.replace")}</span>`, "") : "")
        + (len(ro.created) + len(ro.updated) + len(ro.removed) ? row("mdi:home-outline", dfT("ed.sx.rooms"), chip(len(ro.created), "new", "green") + chip(len(ro.updated), "updates", "blue") + chip(len(ro.removed), "removed", "amber"), roomLine) : "")
        + (len(px.created) + len(px.updated) + len(px.removed) ? row("mdi:bluetooth", dfT("ed.sx.bluetooth_proxies_2"), chip(len(px.created), "new", "green") + chip(len(px.updated), "updates", "blue") + chip(len(px.removed), "removed", "amber"), pxLine) : "")
        + (this._sxSiteGoes(d.res, p) ? row("mdi:map-marker-radius-outline", dfT("ed.sx.map_position"), `<span class="sxchip blue">${d.res && d.res.layout && d.res.layout.site ? dfT("ed.sx.replace") : dfT("ed.sx.new")}</span>`, "") : "");
      const ap = v.P.approxSx || [];
      const apBox = ap.length ? `<div class="sxpvbox amber"><b><ha-icon icon="mdi:information-outline"></ha-icon>${dfH("ed.sx.proxies_will_not_be_updated", { n: ap.length })}</b><span>${ap.length === 1 ? dfT("ed.sx.has_an_approximate_position_in_df", { v: esc(ap[0]) }) : dfT("ed.sx.have_an_approximate_position_in_df", { join: ap.map((x) => esc(x)).join(", ") })}</span></div>` : "";
      // John 24 Dec 02:05: the alignment details, as rows (his picture, word for word).
      const F = v.P.fit, kv = (k, val) => `<div class="sxpvkv"><span>${k}</span><b>${val}</b></div>`;
      const pct = F ? Math.round((1 / F.size - 1) * 100) : 0;
      const alRows = F ? kv(dfT("ed.sx.common_rooms_used_for_alignment"), F.n) + kv(dfT("ed.sx.sextant_floorplan_size"), pct === 0 ? dfT("ed.sx.same_size") : dfT(pct > 0 ? "ed.sx.pct_larger" : "ed.sx.pct_smaller", { n: Math.abs(pct) })) + kv(dfT("ed.sx.rotation_difference"), `${Math.round(Math.abs(F.turn) * 10) / 10}°`) + kv(dfT("ed.sx.average_room_centre_alignment_difference"), dfT("ed.sx.cm", { cm: F.cm })) : "";
      const alNote = v.P.skewNote ? `<p class="sxpvkvn${alRows ? "" : ` ${dfT("ed.sx.top")}`}">${esc(v.P.skewNote)}</p>` : "";
      const alBox = alRows || alNote ? `<div class="sxsec"><button class="sxsech" data-act="sxfold" data-v="pvdet"><ha-icon icon="mdi:ruler"></ha-icon><b>${dfH("ed.sx.floorplan_alignment_details")}</b><ha-icon class="chev" icon="mdi:chevron-${d.open.pvdet ? "up" : "down"}"></ha-icon></button>${d.open.pvdet ? `<div class="sxpvdet">${alRows}${alNote}</div>` : ""}</div>` : "";
      body = `<div class="sxpvbox info"><b><ha-icon icon="mdi:information-outline"></ha-icon>${dfH("ed.sx.use_df_s_floorplan_in_sextant_2")}</b><span>${dfH("ed.sx.sextant_will_adopt_your_df_floorplan")}</span><span>${dfH("ed.sx.nothing_has_changed_yet")}</span></div>
        <p class="sxpvh">${dfH("ed.sx.what_will_change_in_sextant")}</p><div class="sxpvlist">${changeRows || `<div class="sxpvrow"><small>${dfH("ed.sx.nothing_to_change")}</small></div>`}</div>
        <p class="sxpvh">${dfH("ed.sx.what_will_be_preserved")}</p><ul class="sxpvul"><li>${dfH("ed.sx.your_existing_sextant_devices_spots_no")}</li><li>${dfH("ed.sx.your_sextant_room_settings_and_assigned")}</li><li>${dfH("ed.sx.your_df_floorplan_and_configuration_will")}</li></ul>
        ${apBox}${alBox}
        ${this._sxUndoNote()}
        <p class="sxpvfoot">${dfH("ed.sx.after_synchronisation_sextant_will_rebuild_i")}</p>`;
    } else if (v.kind === "sx") {
      // ChatGPT's layout and texts (John 24 Dec 00:38), with the four checked changes; compact.
      const n = v.plan;
      const row = (ic, t, sub, act, c) => `<div class="sxpvrow"><div><ha-icon icon="${ic}"></ha-icon><b>${t}${sub ? `<small class="sxpvsub">${sub}</small>` : ""}</b><span class="sxchip ${c}">${act}</span></div></div>`;
      const rows = row("mdi:map-outline", dfT("ed.sx.floorplan_and_measurements"), "", dfT("ed.sx.replace"), "blue")
        + (n.shapes ? row("mdi:home-outline", dfT("ed.sx.room_shape", { n: n.shapes }), dfT("ed.sx.use_sextant_s_room_geometry"), dfT("ed.sx.update"), "blue") : "")
        + (n.added ? row("mdi:home-plus-outline", dfT("ed.sx.room_from_sextant", { n: n.added }), "", dfT("ed.sx.add"), "green") : "")
        + (n.kept ? row("mdi:home-outline", dfT("ed.sx.additional_df_room", { n: n.kept }), "", dfT("ed.sx.retain"), "green") : "")
        + (n.devices ? row("mdi:map-marker-outline", dfT("ed.sx.placed_device", { n: n.devices }), "", dfT("ed.sx.reposition"), "amber") : "")
        + (n.openings ? row("mdi:door", dfH("ed.sx.door_and_amp_windows", { n: n.openings }), "", dfT("ed.sx.reposition"), "amber") : "")
        + (n.proxies ? row("mdi:bluetooth", dfT("ed.sx.bluetooth_prox", { n: n.proxies }), dfT("ed.sx.use_sextant_s_positions"), dfT("ed.sx.update"), "blue") : "");
      const eff = [dfT("ed.sx.device_positions_and_distances"), n.walls ? dfT("ed.sx.wall_recognition_will_need_to_run") : n.openings ? dfT("ed.door.doors_and_windows") : "", n.lights ? dfH("ed.sx.lighting_and_day_night") : "", n.rooms ? dfT("ed.sx.comfort_overlays_and_room_occupancy_highligh") : "", n.align ? dfT("ed.sx.property_alignment_will_need_to_be") : "", n.robots ? dfT("ed.sx.robot_vacuum_map_alignment_will_need") : ""].filter(Boolean);
      const det = d.open.pvdet ? `<div class="sxpvdet"><p class="sxnote">${dfH("ed.sx.lined_up_on_rooms_room_centres_3", { n: n.fitN, cm: n.cm })}</p></div>` : "";
      body = `<div class="sxpvbox info"><b><ha-icon icon="mdi:information-outline"></ha-icon>${dfH("ed.sx.use_sextant_s_floorplan_in_df_2")}</b><span>${dfH("ed.sx.df_will_adopt_sextant_s_floorplan")}</span><span class="sxmuted">${dfH("ed.sx.nothing_has_changed_yet")}</span></div>
        <p class="sxpvh">${dfH("ed.sx.what_will_change_in_df")}</p><div class="sxpvlist">${rows}</div>
        <div class="sxpvbox amber"><b><ha-icon icon="mdi:alert-outline"></ha-icon>${dfH("ed.sx.how_this_may_affect_your_df")}</b><span>${dfH("ed.sx.replacing_your_floorplan_measurements_and_ro")}</span><ul class="sxpvul cols">${eff.map((x) => `<li>${x}</li>`).join("")}</ul><span>${dfH("ed.sx.some_fine_tuning_may_be_needed")}</span></div>
        <p class="sxpvh">${dfH("ed.sx.what_will_remain_unchanged")}</p><div class="sxpvchk">${[dfT("ed.sx.your_existing_device_settings_and_assignment"), dfT("ed.sx.your_df_dashboard_card_configurations"), dfT("ed.sx.your_home_assistant_devices_and_automations"), dfT("ed.sx.your_existing_sextant_setup")].map((x) => `<span><ha-icon icon="mdi:check-circle-outline"></ha-icon>${x}</span>`).join("")}</div>
        <div class="sxsec"><button class="sxsech" data-act="sxfold" data-v="pvdet"><ha-icon icon="mdi:ruler"></ha-icon><b>${dfH("ed.sx.floorplan_alignment_details")}</b><ha-icon class="chev" icon="mdi:chevron-${d.open.pvdet ? "up" : "down"}"></ha-icon></button>${det}</div>
        ${this._sxUndoNote()}`;
    } else {
      const n = v.rows.filter((x) => x.on).length;
      body = `<div class="sxhl"></div><div class="sxchh"><b>${dfH(v.pdir === "sx" ? "ed.sx.what_will_change_in_df" : "ed.sx.what_will_change_in_sextant")}</b><span class="lg"><span><svg viewBox="0 0 16 16" aria-hidden="true"><circle class="o" cx="8" cy="8" r="6.4"/></svg>${dfH("ed.sx.now")}</span><span><svg viewBox="0 0 16 16" aria-hidden="true"><circle class="d" cx="8" cy="8" r="7"/></svg>${dfH("ed.sx.after")}</span></span></div>${v.rows.length ? `<div class="sxchl">${v.rows.map((x, i) => this._sxChangeRow(x, i, d.cmp)).join("")}</div>` : `<p class="sxnote">${dfH("ed.sx.nothing_to_change")}</p>`}
        ${v.amb.length ? `<p class="sxnote">${dfH("ed.sx.not_synced_because_df_can_t", { n: v.amb.length, join: v.amb.map((x) => esc(x.name)).join(", ") })}</p>` : ""}<p class="sxnote">${dfH("ed.sx.n_of_n_selected", { n, n2: v.rows.length })}${v.same > 0 ? ` · ${dfH("ed.sx.proxies_unchanged", { n: v.same })}` : ""}</p>${this._sxUndoNote()}`;
    }
    const picked = v.kind === "proxies" ? v.rows.filter((x) => x.on).length : 0, none = v.kind === "proxies" && !picked;
    const dirT = v.pdir === "df" ? dfT("ed.sx.df_sextant") : dfT("ed.sx.sextant_df");
    return `${v.kind === "proxies" ? head(`${esc(p.name)} · ${dirT}`, dfH(v.review ? "ed.sx.review_changes" : "ed.sx.preview")) : head(`${v.review ? dfT("ed.sx.review_changes") : dfT("ed.sx.preview")} · ${esc(v.kind === "start" ? v.name : p.name)}${v.kind === "df" ? ` · ${dfT("ed.sx.df_sextant")}` : v.kind === "sx" ? ` · ${dfT("ed.sx.sextant_df")}` : ""}`)}${body}<div class="err" id="formerr">${esc(d.err || "")}</div>
      <div class="acts">${back}<button class="btn primary" data-act="sxdo" ${d.busy || none ? "disabled" : ""}>${d.busy ? dfT("ed.sx.syncing") : v.kind === "proxies" ? (none ? dfT("ed.sx.sync") : dfT("ed.sx.sync_selected", { n: picked })) : (v.kind === "df" || v.kind === "sx") && !v.review ? dfH("ed.sx.connect_and_sync") : dfT("ed.sx.sync")}</button></div>`;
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
        await this._sxRecord(r.plan.id, { at, dir: "sx", kind: "initial", what: dfT("ed.sx.new_floor_from_sextant") });
        this._openPlan(r.plan.id);
        msg = (r.skipped.length ? dfT("ed.sx.new_floor_from_sextant_rooms_proxies", { name: r.plan.name, rooms: r.rooms, proxies: r.proxies, join: r.skipped.join(", ") }) : dfT("ed.sx.new_floor_from_sextant_rooms_proxies_2", { name: r.plan.name, rooms: r.rooms, proxies: r.proxies }));
      } else if (v.kind === "df") {
        if (d.res && d.res.layout) await this._ws("sextant_sync", { backup: { plan: p.id, floor: p.name, at: Date.now(), layout: d.res.layout, sent: null } });
        await this._ws("sextant_import", { plan_id: p.id, floor: v.floor, dry_run: false, picture: true });
        await this._sxSiteSync().catch((e) => console.warn("Device Floorplan: Sextant map position", e)); // John 24 Dec 14:54
        const at = Date.now();
        await this._ws("sextant_sync", { sent: { [p.id]: v.P.sent }, settings: { [p.id]: { mode: "df", at, keep: false } } });
        await this._sxRecord(p.id, { at, dir: "df", kind: "initial", what: dfT("ed.sx.floorplan_sent"), undo: "layout" });
        msg = dfT("ed.sx.sent_to_sextant_2", { name: p.name });
      } else if (v.kind === "sx") {
        await this._sxApplyFromSextant(d, v.plan);
        msg = dfT("ed.sx.now_uses_sextant_s_floorplan", { name: p.name });
      } else msg = await this._sxProxiesDo(d, v);
      await this._sxAgreeNow(v.kind === "start" ? this.s.planId : p.id, { declined: (v.rows || []).filter((x) => !x.on && x.kind === "new" && x.dv).map((x) => x.dv.id) }).catch(() => null);
      if (msg) this._toast(msg, false);
      const pick = v.kind === "start" ? this.s.planId : d.pick;
      await this._sxSyncOpen(pick);
    } catch (e) {
      d.err = dfT("ed.sx.nothing_was_changed", { message: dfSrv((e && e.message) || e) });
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
        if (x.kind === "removed") {
          // Taken off this floor with its placed parts; what was there is kept for Undo.
          const keys = [x.dv.id, ...this._splitSpots(x.dv.id)].filter((k) => this.work.positions[k]);
          moves.push({ device: x.dv.id, name: x.name, kind: "removed", from: x.now, to: null, was: Object.fromEntries(keys.map((k) => [k, clone(this.work.positions[k])])) });
          continue;
        }
        const to = x.to || (x.r && x.r.cords ? [r3(((F.a * x.r.cords.x + F.b * x.r.cords.y + F.tx) * 100) / d.cmp.W), r3(((F.c * x.r.cords.x + F.d * x.r.cords.y + F.ty) * 100) / d.cmp.H)] : null);
        if (!to || !x.dv) continue;
        const pos = this.work.positions[x.dv.id];
        moves.push({ device: x.dv.id, name: x.name, kind: x.kind, ...(x.cm != null ? { cm: x.cm } : {}), from: pos ? [pos.x, pos.y] : null, to, ...(x.hSx != null ? { h_from: pos && Number.isFinite(pos.h) ? pos.h : null, h_to: x.hSx } : {}) });
      }
      this._change(() => {
        for (const m of moves) {
          if (m.kind === "removed") { for (const k of Object.keys(m.was)) delete this.work.positions[k]; continue; }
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
      return on.length ? dfT("ed.sx.updated_from_sextant_2", { join: on.map((x) => x.name).join(", ") }) : "";
    }
    // DF → Sextant: every proxy Sextant has stays in the list (missing and deselected ones at Sextant's own place), so
    // only a removal the user ticked is left out; the selected ones go at DF's place, in Sextant's pixels.
    const C = d.cmp, f = d.match.f, t = C.fit;
    const det = t.a * t.d - t.b * t.c;
    const toSx = (xp, yp) => { const X = xp - t.tx, Y = yp - t.ty; return [Math.round(((t.d * X - t.b * Y) / det) * 10) / 10, Math.round(((-t.c * X + t.a * Y) / det) * 10) / 10]; };
    const sel = new Set(on.map((x) => x.dv && x.dv.id));
    const list = [], gone = new Set(on.filter((x) => x.kind === "removed" && x.r).map((x) => String(x.r.address).toLowerCase()));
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
    if (gone.size) {
      // Sextant takes away only what is DF's: a proxy Sextant drew itself becomes DF's first (adopt), at its own place
      const own = (r) => r.source && r.source.integration === "device_floorplan";
      if ((f.receivers || []).some((r) => r && gone.has(String(r.address).toLowerCase()) && !own(r))) await this._ws("sextant_import", { plan_id: p.id, floor, dry_run: false });
      floor.proxies = list.filter((x) => !gone.has(x.address));
    }
    await this._ws("sextant_import", { plan_id: p.id, floor, dry_run: false });
    if (gone.size) {
      const now = this._sxMatch(await this._hass.callWS({ type: "sextant/layout/get" }), p);
      if (now && (now.f.receivers || []).some((r) => r && gone.has(String(r.address).toLowerCase()))) throw new Error(dfT("ed.sx.sextant_kept_removed"));
    }
    const at = Date.now();
    if (!v.review) await this._ws("sextant_sync", { settings: { [p.id]: { mode: "proxies", ipdir: "df", at, keep: false } } });
    await this._sxRecord(p.id, { at, dir: "df", kind: v.review ? "sync" : "initial", why: v.auto ? "after a save" : "Sync pressed", what: dfT("ed.sx.proxies_sent", { n: on.length }), moves: on.map((x) => ({ device: x.dv.id, name: x.name, kind: x.kind, ...(x.cm != null ? { cm: x.cm } : {}), ...(x.hDiff ? { h_from: x.hSx, h_to: x.hDf } : {}), from: null, to: null, sent: true })), undo: "layout" });
    return on.length ? dfT("ed.sx.sent_to_sextant", { join: on.map((x) => x.name).join(", ") }) : "";
  },

  // ---------------------------------------------------------------- option 2 on an existing DF floor
  /** What "Use Sextant's floorplan in DF" would do: DF's items move from this picture to Sextant's (inverse of the
   *  line-up), Sextant's rooms replace the shared ones, the proxies go where Sextant has them. */
  _sxPlanFromSextant(d) {
    const C = d.cmp, w = this.work, f = d.match.f;
    if (!C.fit) throw new Error(dfT("ed.sx.these_floors_can_t_be_lined"));
    if (!this._sxMapFile(d.res, f.name)) throw new Error(dfT("ed.sx.sextant_has_no_plan_picture_for", { name: f.name }));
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
    if (!resp.ok) throw new Error(dfT("ed.sx.sextant_s_plan_picture_couldn_t", { status: resp.status }));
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
    await this._sxRecord(p.id, { at, dir: "sx", kind: "initial", what: dfT("ed.sx.floorplan_taken_from_sextant"), undo: "dfbackup" });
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
        if (!sy.backup || sy.backup.plan !== p.id) throw new Error(dfT("ed.sx.no_backup_of_sextant_s_layout"));
        await this._hass.callWS({ type: "sextant/layout/save", layout: sy.backup.layout });
        await this._ws("sextant_sync", { backup: null });
      } else if (last.undo === "dfbackup") {
        const sy = await this._ws("sextant_sync", { with_backup: true });
        const bk = ((sy.dfbackup || {})[p.id] || {}).data;
        if (!bk) throw new Error(dfT("ed.sx.no_backup_of_this_floor"));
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
        // what the undone sync had added or taken away isn't offered again until it changes
        await this._sxAgreeNow(p.id, { declined: (last.moves || []).map((m) => m.device) }).catch(() => null);
      }
      this._toast(last.kind === "initial" ? dfT("ed.sx.initial_sync_undone_this_floor_isn") : dfT("ed.sx.last_sync_undone"), false);
      await this._sxSyncOpen(p.id);
    } catch (e) {
      d.err = dfT("ed.sx.undo_failed", { message: dfSrv((e && e.message) || e) });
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
        if (act === "sxkdir") {
          // the other way round: what was left out one way may be wanted the other way
          const ag = ((this._sxState.agreed || {})[id]) || null;
          if (ag && ag.proxies) {
            const proxies = Object.fromEntries(Object.entries(ag.proxies).filter(([, a]) => a && a.df && a.sx));
            this._sxState = await this._ws("sextant_sync", { agreed: { [id]: { ...ag, proxies } }, waiting: { [id]: null } });
          }
        }
        d.busy = true;
        this._render();
        // Automatically: what can go by itself goes now; the window then shows where things are.
        if (d.conn.pdir !== "df") await this._ws("sextant_sync", { follow: true }).catch(() => null);
        else if (d.conn.auto) await this._sxPush(id).catch((e) => this._toast(dfT("ed.sx.sextant_didn_t_take_the_moved", { message: dfSrv((e && e.message) || e) }), false));
        if (this.s.dialog === d) await this._sxSyncOpen(d.pick);
        return true;
      }
      case "sxdisc":
        this._sxWaitFrom(await this._ws("sextant_sync", { settings: { [this._plan().id]: null }, agreed: { [this._plan().id]: null }, waiting: { [this._plan().id]: null } }));
        this._toast(dfT("ed.sx.disconnected_from_sextant_nothing_was_delete"), false);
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
