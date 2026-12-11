// Mobile card: Activity: Just Happened, Home Review, History; HA's
// notifications as a row. One job per place: the Home screen says what is happening now (the warning system stays
// the one source of active issues); Activity says what changed and what was significant today.
import { cesc, domainOf } from "./00-head.js";
import { dfT } from "../i18n/i18n.js";
import { dfRestartBetween, dfRestartWins, dfSpanLive } from "./00r-restarts.js";
import { ambientTemp, dfcCat, impossibleReading, kindOf } from "./02-night-look.js";
import { DeviceFloorplanMobile, dfmAir } from "./26-mobile-model.js";

const DFM_ACT_SAFE = { moisture: "leak", smoke: "smoke", gas: "gas", carbon_monoxide: "co", heat: "heat", safety: "safety" };
const DFM_ACT_OPEN = new Set(["door", "window", "garage_door", "opening", "gate"]);

Object.assign(DeviceFloorplanMobile.prototype, {
  // ------------------------------------------------------------- data
  /** The entities whose changes count: the placed devices' entities, people, the alarm panel. */
  _actEnts(m) {
    const S = this._hass.states;
    const ents = new Set();
    for (const x of m.items) for (const e of x.ents) if (S[e] && !["diagnostic", "config"].includes(dfcCat(e))) ents.add(e);
    for (const p of m.people) ents.add(p.entity);
    for (const e of Object.keys(S)) if (e.startsWith("alarm_control_panel.")) ents.add(e);
    return [...ents];
  },

  /** One device per entity: an entity listed on two plans (the house floor and the
   * site plan, a bond) is taken once, on its own floor (a house floor before the site plan). */
  _actOwn(m) {
    const site = new Set(m.floors.filter((f) => f.grp === "site").map((f) => f.id));
    const own = new Map();
    for (const x of m.items) {
      for (const e of x.ents) {
        const was = own.get(e);
        if (!was || (site.has(was.floor) && !site.has(x.floor))) own.set(e, x);
      }
    }
    return own;
  },

  /** Readings that can cross a band (room temperature / humidity, air). */
  _actReadings(m) {
    const S = this._hass.states;
    const out = [];
    for (const [e, x] of this._actOwn(m)) {
      {
        const st = S[e];
        if (!st || !e.startsWith("sensor.")) continue;
        const k = kindOf(e, st);
        if (dfmAir(e, st)) out.push({ e, x, k: "air" });
        else if (k === "temperature" && ambientTemp(e, st, x.item)) out.push({ e, x, k: "t" });
        else if (k === "humidity" && !impossibleReading(e, st) && dfcCat(e) !== "diagnostic") out.push({ e, x, k: "h" });
      }
    }
    return out;
  },

  /** Load the last 24 hours (logbook + readings' history), at most every 20 s while the sheet is open. */
  async _actLoad(m, force = false) {
    if (!force && this._act && Date.now() - this._act.at < 20000) return;
    const busy = (this._act && this._act.busy) || null;
    if (busy) return;
    this._act = { ...(this._act || {}), busy: true };
    const end = new Date();
    const start = new Date(end.getTime() - 24 * 3600 * 1000);
    const ents = this._actEnts(m);
    dfRestartWins(this._hass); // 0.14.9.42: HA's restarts, loaded with the history
    const rd = this._actReadings(m);
    let log = [];
    let hist = {};
    try {
      log = await this._hass.callWS({ type: "logbook/get_events", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ents });
    } catch (_e) {
      log = [];
    }
    try {
      if (rd.length) hist = await this._hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: rd.map((r) => r.e), minimal_response: true, no_attributes: true, significant_changes_only: false });
    } catch (_e) {
      hist = {};
    }
    this._act = { at: Date.now(), log: Array.isArray(log) ? log : [], hist: hist || {}, rd, busy: false };
    this._kick(true);
  },

  /** HA's notifications (persistent), kept live while the card is shown. */
  _notifSub() {
    if (this._notifUnsub || !this._hass || !this._hass.connection) return;
    this._notifs = this._notifs || {};
    this._notifUnsub = true;
    this._hass.connection.subscribeMessage((ev) => {
      if (ev.type === "current") this._notifs = { ...ev.notifications };
      else if (ev.type === "added" || ev.type === "updated") Object.assign(this._notifs, ev.notifications);
      else if (ev.type === "removed") for (const k of Object.keys(ev.notifications || {})) delete this._notifs[k];
      if (this._sheet && ["act", "notifs"].includes(this._sheet.step)) this._kick(true);
    }, { type: "persistent_notification/subscribe" }).then((u) => (this._notifUnsub = u)).catch(() => (this._notifUnsub = null));
  },

  // ------------------------------------------------------------- events → rows
  /** Raw events: {t, eid, x, fam, verb, att, val, room, floor, name, icon}. */
  _actEvents(m) {
    const A = this._act;
    if (!A) return [];
    const S = this._hass.states;
    const byEnt = this._actOwn(m);
    const ev = [];
    const name = (x, e) => (x ? x.name : (S[e] && S[e].attributes.friendly_name) || e);
    const room = (x) => (x ? this._roomName(x) : "");
    const add = (o) => ev.push({ room: room(o.x), floor: o.x ? o.x.floor : null, name: name(o.x, o.eid), ...o });
    const offAt = new Map();
    const log = [...A.log].sort((a, b) => a.when - b.when);
    // 0.14.9.42: a restart is one row ("Home Assistant restarted", down for …); what
    // it restores inside its window (stop → started + 2 min) is not a change.
    const wins = dfRestartWins(this._hass).filter((w) => Date.now() - w.b < 24 * 3600 * 1000);
    const inWin = (t) => wins.some((w) => t >= w.a && t <= w.b);
    for (const w of wins) ev.push({ t: w.start, eid: "", x: null, fam: "ha", verb: "restart", att: false, name: "Home Assistant", room: "", floor: null, val: w.stop && w.started ? dfT("act.down", { d: this._actDur(w.started - w.stop) }) : "" });
    for (const l of log) {
      const e = l.entity_id;
      const s = l.state;
      if (!e || s == null) continue;
      const t = l.when * 1000;
      if (inWin(t)) {
        offAt.delete(e);
        continue;
      }
      const x = byEnt.get(e) || null;
      const d = domainOf(e);
      const st = S[e];
      // Offline: only the device's main entity, and only when it lasted (or lasts) more than 5 minutes.
      if (s === "unavailable" || s === "unknown") {
        if (x && x.lead === e) offAt.set(e, t);
        continue;
      }
      if (offAt.has(e)) {
        const t0 = offAt.get(e);
        offAt.delete(e);
        if (t - t0 >= 5 * 60000) {
          add({ t: t0, eid: e, x, fam: "off", verb: "offline", att: false });
          add({ t, eid: e, x, fam: "off", verb: "online", att: false, val: this._actDur(t - t0) });
        }
      }
      if (d === "person") {
        add({ t, eid: e, x: null, fam: "person", verb: s === "home" ? "arrived" : s === "not_home" ? "left" : "zone", zone: s, att: false, person: e });
        continue;
      }
      if (d === "alarm_control_panel") {
        if (s === "triggered") add({ t, eid: e, x, fam: "alarm", verb: "triggered", att: true });
        else if (s === "disarmed") add({ t, eid: e, x, fam: "alarm", verb: "disarmed", att: false });
        else if (s.startsWith("armed_")) add({ t, eid: e, x, fam: "alarm", verb: "armed", mode: s, att: false });
        continue;
      }
      if (!x || !st) continue;
      const k = kindOf(e, st);
      const dc = String(st.attributes.device_class || "");
      if (d === "binary_sensor" && DFM_ACT_SAFE[dc]) add({ t, eid: e, x, fam: "safe", what: DFM_ACT_SAFE[dc], verb: s === "on" ? "detected" : "cleared", att: s === "on" });
      else if (k === "opening" && (d === "binary_sensor" ? DFM_ACT_OPEN.has(dc) : true) && ["on", "off", "open", "closed"].includes(s)) add({ t, eid: e, x, fam: "opening", verb: ["on", "open"].includes(s) ? "opened" : "closed", att: false });
      else if (d === "lock" && ["locked", "unlocked", "jammed"].includes(s)) add({ t, eid: e, x, fam: "lock", verb: s, att: s === "jammed" });
      else if (d === "cover" && ["open", "closed"].includes(s)) add({ t, eid: e, x, fam: "cover", verb: s === "open" ? "opened" : "closed", att: false });
      // 0.14.9.42: a device speaks through its main entity: a light on a non-light device (a purifier's indicator)
      // is a setting, not activity.
      else if (((d === "light" && (x.g === "lights" || x.lead === e)) || ((d === "switch" || d === "fan") && x.lead === e)) && ["on", "off"].includes(s)) add({ t, eid: e, x, fam: d === "light" || x.g === "lights" ? "light" : "switch", verb: s, att: false });
      else if (d === "vacuum" || d === "lawn_mower") {
        if (["cleaning", "mowing"].includes(s)) add({ t, eid: e, x, fam: "robot", verb: "started", mow: d === "lawn_mower", att: false });
        else if (s === "docked") add({ t, eid: e, x, fam: "robot", verb: "finished", att: false });
        else if (s === "error") add({ t, eid: e, x, fam: "robot", verb: "stuck", att: true });
      } else if (d === "climate" && x.lead === e) add({ t, eid: e, x, fam: "climate", verb: "mode", mode: s, att: false });
    }
    for (const [e, t0] of offAt) if (Date.now() - t0 >= 5 * 60000) add({ t: t0, eid: e, x: byEnt.get(e), fam: "off", verb: "offline", att: false });
    // Our own events: appliances finished (the card's appliance state).
    const seenAp = new Set();
    for (const x of m.items) {
      if (byEnt.get(x.lead) !== x || seenAp.has(x.lead)) continue; // one device once
      seenAp.add(x.lead);
      const done = x.ap && x.h && x.h._applDone ? x.h._applDone[x.item.id] : null;
      if (typeof done === "number" && Date.now() - done < 24 * 3600 * 1000) add({ t: done, eid: x.lead, x, fam: "appl", verb: "finished", att: false });
    }
    // Readings crossing their band: air (good / moderate / poor), room temperature and humidity (comfort range).
    // A band is crossed only when the reading goes clearly past the edge (1° / 5 %),
    // and comes back only when it is clearly inside again (no rows from a sensor hovering at the edge). A sudden
    // change (2° / 10 % within 30 min) is a row of its own, inside or outside the band.
    const R = this._comfortRange();
    for (const r of A.rd || []) {
      const h = (A.hist || {})[r.e] || [];
      const unit = r.k === "air" ? "" : r.k === "t" ? "°" : "%";
      const mg = r.k === "t" ? 1 : 5;
      const jump = r.k === "t" ? 2 : 10;
      const [lo, hi] = r.k === "t" ? [R.t0, R.t1] : [R.h0, R.h1];
      const fmt = (v) => `${Math.round(v * 10) / 10}${unit}`;
      let band = null;
      let pv = null;
      let win = []; // the last 30 min of readings (t / h)
      for (const p of h) {
        const v = Number(p.s != null ? p.s : p.state);
        if (!Number.isFinite(v)) continue;
        const t = p.lu != null ? p.lu * 1000 : Date.parse(p.last_updated || p.last_changed);
        if (inWin(t)) continue;
        if (r.k === "air") {
          const q = dfmAir(r.e, { state: String(v), attributes: (S[r.e] || {}).attributes || {} });
          const nb = q ? q.r : null;
          if (nb == null) continue;
          if (band != null && nb !== band) {
            const label = (dfmAir(r.e, S[r.e]) || {}).label || "";
            add({ t, eid: r.e, x: r.x, fam: "rd-air", rk: "air", band: nb, verb: "band", att: nb === 2, val: `${label} ${Math.round(v)}`.trim() });
          }
          band = nb;
          continue;
        }
        let nb = band;
        if (band == null) nb = v < lo ? -1 : v > hi ? 1 : 0;
        else if (v <= lo - mg) nb = -1;
        else if (v >= hi + mg) nb = 1;
        else if (band !== 0 && v >= lo + Math.min(mg, (hi - lo) / 2) && v <= hi - Math.min(mg, (hi - lo) / 2)) nb = 0;
        if (band != null && nb !== band) add({ t, eid: r.e, x: r.x, fam: `rd-${r.k}`, rk: r.k, band: nb, verb: "band", att: false, val: `${fmt(pv)} → ${fmt(v)}` });
        band = nb;
        win = win.filter((q) => t - q.t <= 30 * 60000);
        const ref = win.find((q) => Math.abs(v - q.v) >= jump);
        if (ref) {
          add({ t, eid: r.e, x: r.x, fam: `rd-${r.k}`, rk: r.k, verb: v < ref.v ? "drop" : "rise", band: nb, att: false, d: Math.round(Math.abs(v - ref.v) * 10) / 10, val: `${fmt(ref.v)} → ${fmt(v)}` });
          win = [];
        }
        win.push({ t, v });
        pv = v;
      }
    }
    return ev.filter((e) => e.fam === "ha" || !inWin(e.t)).sort((a, b) => a.t - b.t);
  },

  /** The grouping rules (agreed 1 Dec): one device back and forth within 1 min = one row; one room, same kind,
   *  within 2 min = one row; start and end stay two rows (the end says how long); a reading at most once per room
   *  and hour; attention is never merged into a normal row. Newest first. */
  _actRows(m) {
    const ev = this._actEvents(m);
    // 1. one device, within 1 min
    const rows = [];
    const lastOf = new Map();
    for (const e of ev) {
      const key = `${e.eid}|${e.fam}`;
      const r = lastOf.get(key);
      if (r && !e.att && !r.att && ["opening", "light", "switch", "cover", "lock"].includes(e.fam) && e.t - r.t1 < 60000 && !dfRestartBetween(this._hass, r.t1, e.t)) {
        r.t1 = e.t;
        r.n += 1;
        r.verbs.push(e.verb);
        continue;
      }
      const row = { ...e, t1: e.t, n: 1, verbs: [e.verb], ids: [e.eid] };
      rows.push(row);
      lastOf.set(key, row);
    }
    // safety / offline ends say how long
    for (const r of rows) {
      if (r.fam === "safe" && r.verb === "cleared") {
        const st = rows.filter((q) => q.fam === "safe" && q.eid === r.eid && q.verb === "detected" && q.t <= r.t).pop();
        if (st) r.val = this._actDur(r.t - st.t);
      }
    }
    // 2. one room, same kind and verb, within 2 min (never attention)
    const out = [];
    for (const r of rows) {
      const g = !r.att && r.n === 1 && r.room && ["light", "cover", "opening"].includes(r.fam)
        ? out.find((q) => q.grp !== false && !q.att && q.fam === r.fam && q.room === r.room && q.floor === r.floor && q.verbs.length === 1 && q.verbs[0] === r.verb && r.t - q.t1 < 120000 && !q.ids.includes(r.eid) && !dfRestartBetween(this._hass, q.t1, r.t))
        : null;
      if (g) {
        g.ids.push(r.eid);
        g.t1 = r.t;
        g.k = g.ids.length;
      } else out.push({ ...r });
    }
    // 5. readings: at most one row per room, reading and hour (the latest)
    const seen = new Set();
    const res = [];
    for (const r of out.sort((a, b) => b.t1 - a.t1)) {
      if (r.fam.startsWith("rd-")) {
        const key = `${r.floor}|${r.room}|${r.fam}|${Math.floor(r.t1 / 3600000)}`;
        if (seen.has(key)) continue;
        seen.add(key);
      }
      res.push(r);
    }
    return res;
  },

  _actDur(ms) {
    const min = Math.max(1, Math.round(ms / 60000));
    if (min < 60) return dfT("act.dur_m", { m: min });
    const h = Math.floor(min / 60);
    return min % 60 ? dfT("act.dur_hm", { h, m: min % 60 }) : dfT("act.dur_h", { h });
  },

  /** A row's sentence. */
  _actText(r) {
    const n = r.k > 1 ? null : r.name;
    if (r.k > 1) return dfT(`act.g_${r.fam}_${r.verb}`, { k: r.k });
    if (r.n > 2) return dfT("act.times", { n, k: r.n });
    if (r.n === 2 && r.verbs[0] !== r.verbs[1]) return dfT(`act.${r.fam === "lock" ? "lock" : ["light", "switch"].includes(r.fam) ? "onoff" : "openclose"}_${r.verbs[0]}`, { n });
    switch (r.fam) {
      case "opening":
      case "cover": return dfT(`act.${r.verb}`, { n });
      case "light":
      case "switch": return dfT(r.verb === "on" ? "act.on" : "act.off", { n });
      case "lock": return dfT(`act.${r.verb}`, { n });
      case "safe": return dfT(`act.${r.what}_${r.verb}`);
      case "robot": return dfT(r.verb === "started" ? (r.mow ? "act.mow_start" : "act.clean_start") : `act.robot_${r.verb}`, { n });
      case "appl": return dfT("act.finished", { n });
      case "climate": return dfT("act.mode", { n, s: this._actState(r.eid, r.mode) });
      case "alarm": return r.verb === "armed" ? dfT("act.armed", { s: this._actState(r.eid, r.mode) }) : dfT(`act.alarm_${r.verb}`);
      case "person": return r.verb === "zone" ? dfT("act.zone", { n, z: this._actState(r.eid, r.zone) }) : dfT(`act.${r.verb}`, { n });
      case "off": return dfT(r.verb === "offline" ? "act.offline" : "act.online", { n });
      case "ha": return dfT("act.ha_restart");
      default:
        if (r.fam.startsWith("rd-")) {
          if (r.rk === "air") return dfT(["act.air_good", "act.air_mod", "act.air_poor"][r.band]);
          if (r.verb === "drop" || r.verb === "rise") return dfT(`act.${r.rk}_${r.verb}`, { d: r.d });
          return dfT(`act.${r.rk}_${r.band < 0 ? "low" : r.band > 0 ? "high" : "ok"}`);
        }
        return n;
    }
  },

  /** A state in the user's language (HA's own words when it has them). */
  _actState(eid, s) {
    const st = this._hass.states[eid];
    try {
      if (st && this._hass.formatEntityState) return this._hass.formatEntityState(st, s);
    } catch (_e) { /* older HA */ }
    return String(s).replace(/_/g, " ");
  },

  /** The row's tile: the device's own icon (as its marker), else the kind's; a person's picture. */
  _actIcon(r, m) {
    if (r.fam === "person") {
      const p = m.people.find((q) => q.entity === r.eid);
      return p && p.pic ? `<img src="${cesc(p.pic)}" alt="">` : cesc(((p && p.name) || "?").charAt(0));
    }
    if (r.k > 1) return `<ha-icon icon="${{ light: "mdi:lightbulb-group", cover: "mdi:roller-shade", opening: "mdi:door-open" }[r.fam] || "mdi:circle-small"}"></ha-icon>`;
    if (r.fam.startsWith("rd-")) return `<ha-icon icon="${{ "rd-air": "mdi:weather-windy", "rd-t": "mdi:thermometer", "rd-h": "mdi:water-percent" }[r.fam]}"></ha-icon>`;
    if (r.fam === "alarm") return `<ha-icon icon="mdi:shield-home-outline"></ha-icon>`;
    if (r.fam === "ha") return `<ha-icon icon="mdi:home-assistant"></ha-icon>`;
    // 0.14.9.42: the device's icon (Edit markers → its main entity's → its kind), never the entity that changed
    // When that ends at HA's generic default, the row's kind (never a bookmark).
    const ic = r.x ? this._iconOf(r.x) : null;
    if (ic) return `<ha-icon icon="${cesc(ic)}"></ha-icon>`;
    const lead = r.x ? r.x.lead : r.eid;
    const st = this._hass.states[lead];
    const own = st && (st.attributes.icon || (["light", "switch", "fan", "cover", "lock", "climate", "vacuum", "lawn_mower", "binary_sensor", "sensor", "person", "media_player", "camera"].includes(domainOf(lead))));
    const kind = { light: "mdi:lightbulb", switch: "mdi:toggle-switch-variant", opening: "mdi:door", cover: "mdi:roller-shade", lock: "mdi:lock", safe: "mdi:alert-circle-outline", robot: "mdi:robot-vacuum", appl: "mdi:washing-machine", climate: "mdi:thermostat", off: "mdi:lan-disconnect" }[r.fam] || "mdi:circle-medium";
    return own ? `<ha-state-icon data-ent="${cesc(lead)}"></ha-state-icon>` : `<ha-icon icon="${kind}"></ha-icon>`;
  },

  _actTone(r) {
    if (r.att) return r.fam === "rd-air" ? "amber" : "red";
    return { ha: "amber", light: "lt", switch: "lt", opening: "sec", lock: "sec", cover: "sec", alarm: "sec", safe: "", robot: "appl", appl: "appl", climate: "cf", person: "ppl", off: "amber", "rd-t": "cf", "rd-h": "cf", "rd-air": "cf" }[r.fam] || "";
  },

  _actWhen(t) {
    const min = Math.round((Date.now() - t) / 60000);
    if (min < 1) return dfT("act.now");
    if (min < 60) return dfT("act.min_ago", { n: min });
    return new Date(t).toLocaleTimeString(this._hass.language || undefined, { hour: "2-digit", minute: "2-digit" });
  },

  /** A tap never leaves Activity: a device (person, alarm, reading) Opens HA's more-info
   * of the entity the row is about, on top; a group row opens in place to list its devices; the restart row is
   * only information. */
  _actRow(r, m) {
    const sub = [r.room, this._actWhen(r.t1)].filter(Boolean).join(" · ");
    const key = `${r.fam}|${r.ids.join(",")}|${r.t}`;
    const open = r.k > 1 && ((this._sheet || {}).exp || []).includes(key);
    const go = r.fam === "ha" ? "" : r.k > 1 ? `data-a="actexp" data-v="${cesc(key)}" aria-expanded="${open}"` : r.eid ? `data-a="more" data-v="${cesc(r.eid)}"` : "";
    const tag = go ? "button" : "div";
    const chev = r.k > 1 ? `<ha-icon class="chev" icon="${open ? "mdi:chevron-up" : "mdi:chevron-down"}"></ha-icon>` : "";
    const row = `<${tag} class="arow ${r.att ? "att" : ""}" ${go}><span class="atile ${this._actTone(r)}">${this._actIcon(r, m)}</span><span class="txt"><span class="nm">${cesc(this._actText(r))}</span><span class="sub">${cesc(sub)}</span></span>${r.val ? `<span class="aval ${this._actTone(r)}">${cesc(r.val)}</span>` : ""}${chev}</${tag}>`;
    if (!open) return row;
    const S = this._hass.states;
    const kids = r.ids.map((e) => {
      const x = m.items.find((q) => q.ents.includes(e));
      const nm = x ? x.name : (S[e] && S[e].attributes.friendly_name) || e;
      return `<button class="arow sub1" data-a="more" data-v="${cesc(e)}"><span class="atile ${this._actTone(r)}">${this._actIcon({ ...r, k: 1, eid: e, x }, m)}</span><span class="txt"><span class="nm">${cesc(nm)}</span></span></button>`;
    }).join("");
    return row + kids;
  },

  // ------------------------------------------------------------- the sheet
  _actSheet(m) {
    const sh = this._sheet;
    this._actLoad(m);
    this._notifSub();
    const tab = sh.tab || "just";
    const tabs = ["just", "review"].map((t) => `<button class="${t === tab ? "on" : ""}" data-a="acttab" data-v="${t}">${dfT(`act.tab_${t}`)}</button>`).join("");
    const head = `<div class="acthd"><h3 class="sh"><ha-icon icon="dfp:activity"></ha-icon>${dfT("act.title")}<button class="x" data-a="close" aria-label="${dfT("mob.close")}"><ha-icon icon="mdi:close"></ha-icon></button></h3><div class="atabs">${tabs}</div></div>`;
    let body = "";
    if (!this._act || (this._act.busy && !this._act.log)) body = `<p class="empty">${dfT("act.loading")}</p>`;
    else if (tab === "review") body = this._actReview(m);
    else body = this._actJust(m);
    return head + body;
  },

  _actJust(m) {
    const sh = this._sheet;
    const att = sh.filter === "att";
    const all = this._actRows(m).filter((r) => !att || r.att);
    const n = sh.n || 30;
    const horizon = sh.n > 30 ? 24 : 2;
    const list = all.filter((r) => Date.now() - r.t1 < horizon * 3600000).slice(0, n);
    const notifs = Object.keys(this._notifs || {}).length;
    const nrow = notifs && !att ? `<button class="arow" data-a="notifs"><span class="atile"><ha-icon icon="mdi:bell-outline"></ha-icon></span><span class="txt"><span class="nm">${dfT("act.notifs", { n: notifs })}</span><span class="sub">${dfT("act.notifs_sub")}</span></span><ha-icon class="chev" icon="mdi:chevron-right"></ha-icon></button>` : "";
    const live = `<div class="actlive"><span class="dot"></span><span>${dfT("act.live")}</span><select class="actf" data-a="actfilter" aria-label="${dfT("act.filter")}"><option value="all" ${att ? "" : "selected"}>${dfT("act.f_all")}</option><option value="att" ${att ? "selected" : ""}>${dfT("act.f_att")}</option></select></div>`;
    let rows = "";
    let lastH = null;
    for (const r of list) {
      const h = Date.now() - r.t1 < 3600000 ? "hour" : "earlier";
      if (h !== lastH) rows += `<div class="acth">${dfT(`act.h_${h}`)}</div>`;
      lastH = h;
      rows += this._actRow(r, m);
    }
    const more = all.length > list.length ? `<button class="actmore" data-a="actmore">${dfT("act.more")}</button>` : "";
    return `${live}${nrow}${rows || `<p class="empty">${dfT(att ? "act.empty_att" : "act.empty")}</p>`}${more}`;
  },

  /** Home Review: today, only checkable facts; "Current issues" opens the existing attention list. */
  _actReview(m) {
    const t0 = new Date();
    t0.setHours(0, 0, 0, 0);
    const day = this._actEvents(m).filter((e) => e.t >= t0.getTime());
    const iss = this._issues(m).length;
    const facts = [];
    const dur = (list, onV) => {
      // total time "on" per device, from today's events (open now counts until now)
      const per = new Map();
      for (const e of list) {
        const p = per.get(e.eid) || { e, ms: 0, at: null };
        if (onV(e)) p.at = p.at == null ? e.t : p.at;
        else if (p.at != null) {
          p.ms += dfSpanLive(this._hass, p.at, e.t);
          p.at = null;
        }
        p.e = e;
        per.set(e.eid, p);
      }
      for (const p of per.values()) if (p.at != null) p.ms += dfSpanLive(this._hass, p.at, Date.now());
      return [...per.values()];
    };
    for (const p of dur(day.filter((e) => e.fam === "rd-air"), (e) => e.band === 2)) if (p.ms >= 10 * 60000) facts.push({ tone: "amber", icon: "mdi:weather-windy", t: dfT("act.r_air", { r: p.e.room || p.e.name }), s: dfT("act.r_air_s", { d: this._actDur(p.ms) }) });
    for (const p of dur(day.filter((e) => e.fam === "opening"), (e) => e.verb === "opened")) if (p.ms >= 30 * 60000) facts.push({ tone: "sec", x: p.e.x, eid: p.e.eid, t: p.e.name, s: dfT("act.r_open_s", { d: this._actDur(p.ms) }) });
    for (const e of day.filter((q) => q.fam === "safe" && q.verb === "detected")) {
      const end = day.find((q) => q.fam === "safe" && q.eid === e.eid && q.verb === "cleared" && q.t > e.t);
      facts.push({ tone: "red", x: e.x, eid: e.eid, t: dfT(`act.${e.what}_detected`), s: end ? dfT("act.r_resolved", { d: this._actDur(end.t - e.t) }) : dfT("act.r_active") });
    }
    if (day.some((e) => e.fam === "alarm" && e.verb === "triggered")) facts.push({ tone: "red", icon: "mdi:shield-alert-outline", t: dfT("act.alarm_triggered"), s: dfT("act.r_today") });
    const robots = new Map();
    for (const e of day.filter((q) => q.fam === "robot")) robots.set(e.eid, e);
    for (const e of robots.values()) facts.push({ tone: e.verb === "stuck" ? "red" : "appl", x: e.x, eid: e.eid, t: e.name, s: e.verb === "finished" ? dfT("act.r_robot_done") : e.verb === "stuck" ? dfT("act.r_robot_stuck") : dfT("act.r_robot_run") });
    const appl = new Map();
    for (const e of day.filter((q) => q.fam === "appl")) appl.set(e.eid, e);
    for (const e of appl.values()) facts.push({ tone: "appl", x: e.x, eid: e.eid, t: e.name, s: dfT("act.r_finished_at", { t: this._actWhen(e.t).replace(/^.*ago$/, new Date(e.t).toLocaleTimeString(this._hass.language || undefined, { hour: "2-digit", minute: "2-digit" })) }) });
    const arr = new Set(day.filter((e) => e.fam === "person" && e.verb === "arrived").map((e) => e.eid));
    if (arr.size) facts.push({ tone: "ppl", icon: "mdi:home-account", t: dfT("act.r_family"), s: dfT("act.r_family_s", { n: arr.size }) });
    for (const p of dur(day.filter((e) => e.fam === "off"), (e) => e.verb === "offline")) if (p.ms >= 30 * 60000) facts.push({ tone: "amber", x: p.e.x, eid: p.e.eid, t: p.e.name, s: dfT("act.r_offline_s", { d: this._actDur(p.ms) }) });
    const ha = day.filter((e) => e.fam === "ha");
    if (ha.length) {
      const down = dfRestartWins(this._hass).filter((w) => w.start >= t0.getTime() && w.stop && w.started).reduce((s, w) => s + (w.started - w.stop), 0);
      facts.push({ tone: "amber", icon: "mdi:home-assistant", t: dfT("act.r_ha", { n: ha.length }), s: down ? dfT("act.down", { d: this._actDur(down) }) : dfT("act.r_today") });
    }
    // A link to a list never leads to an empty list: with nothing to look at, "All good" is only information.
    const cur = iss
      ? `<button class="arow" data-a="issues"><span class="atile amber"><ha-icon icon="mdi:alert-outline"></ha-icon></span><span class="txt"><span class="nm">${dfT("act.r_issues")}</span><span class="sub">${dfT("mob.need_att", { n: iss })}</span></span><ha-icon class="chev" icon="mdi:chevron-right"></ha-icon></button>`
      : `<div class="arow"><span class="atile ok"><ha-icon icon="mdi:check"></ha-icon></span><span class="txt"><span class="nm">${dfT("act.r_issues")}</span><span class="sub">${dfT("mob.all_good")}</span></span></div>`;
    const fx = facts.map((f) => {
      const ic = f.icon ? `<ha-icon icon="${f.icon}"></ha-icon>` : f.x && this._iconOf(f.x) ? `<ha-icon icon="${cesc(this._iconOf(f.x))}"></ha-icon>` : `<ha-icon icon="mdi:information-outline"></ha-icon>`;
      // A fact about one device opens its more-info, on top of Activity
      const tag = f.eid ? "button" : "div";
      return `<${tag} class="arow rv" ${f.eid ? `data-a="more" data-v="${cesc(f.eid)}"` : ""}><span class="atile ${f.tone}">${ic}</span><span class="txt"><span class="nm">${cesc(f.t)}</span><span class="sub">${cesc(f.s)}</span></span></${tag}>`;
    }).join("");
    return `<div class="acth">${dfT("act.h_review")}</div>${cur}<div class="acth">${dfT("act.h_notable")}</div>${fx || `<p class="empty">${dfT("act.r_quiet")}</p>`}`;
  },

  /** HA's notifications, newest first; dismiss one. */
  _notifSheet() {
    const list = Object.values(this._notifs || {}).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const rows = list.map((n) => `<div class="ncard"><div class="ntop"><b>${cesc(n.title || dfT("act.notif"))}</b><button class="x" data-a="ndismiss" data-v="${cesc(n.notification_id)}" aria-label="${dfT("act.dismiss")}"><ha-icon icon="mdi:close"></ha-icon></button></div><div class="nmsg">${cesc(String(n.message || "").replace(/[*_`#>]/g, ""))}</div><small>${cesc(new Date(n.created_at).toLocaleString(this._hass.language || undefined))}</small></div>`).join("");
    return `<h3 class="sh"><button class="bk" data-a="actback" aria-label="${dfT("mob.back")}"><ha-icon icon="mdi:arrow-left"></ha-icon></button>${dfT("act.notifs", { n: list.length })}${list.length > 1 ? `<button class="x" data-a="ndismissall" title="${dfT("act.dismiss_all")}" aria-label="${dfT("act.dismiss_all")}"><ha-icon icon="mdi:notification-clear-all"></ha-icon></button>` : ""}</h3>${rows || `<p class="empty">${dfT("act.no_notifs")}</p>`}`;
  },
});

export { DFM_ACT_OPEN, DFM_ACT_SAFE };
