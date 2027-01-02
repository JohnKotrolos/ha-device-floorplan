import { dfEntState } from "./../shared/05-entstate.js";
import { dfClimOn, dfStuckTxt, dfTbNum, dfTbPick, dfTbSeasons } from "./04t-thermal.js";
import { entName } from "./00-head.js";
import { dfLocale } from "./../i18n/i18n.js";
import { fmtKwh, powerW } from "./02-night-look.js";
// Mobile card, portrait: the Home, room and Control pages, their rows, tiles and bars (split from 26-mobile, #86).
import { OVERLAYS, cesc, domainOf, live, lsGet, num } from "./00-head.js";
import { dfT } from "../i18n/i18n.js";
import { dfInRestart, dfRestartWins } from "./00r-restarts.js";
import { APPL_ICON, applPhase, cardSign, dfcHidden, fmtW, guessOpenAs } from "./02-night-look.js";
import { DFM_AGO, DFM_GICON, DFM_GOV, DFM_GROUPS, DFM_OVC, DFM_TOGGLE, DeviceFloorplanMobile, dfmAvg, dfmGroupLabel } from "./26-mobile-model.js";

Object.assign(DeviceFloorplanMobile.prototype, {
  /** #96: the Home sections to show, in order (all four by default). */
  _secOrder() {
    // 0.14.9.41: this user's own order and choice (the gear), else the dashboard's.
    const ps = this._psSections();
    if (ps) return ps.filter((x) => x.on).map((x) => x.k);
    return this._secOrderBase();
  },

  /** #91: the greeting on one line, always whole: its font shrinks to the space (0.15 #18: 16 → 13 px).
   *  Measured, so any name and language fits. */
  _fitGreet() {
    const hd = this.shadowRoot && this.shadowRoot.querySelector(".hd.top");
    const h1 = hd && hd.querySelector(".h1");
    if (!h1 || !h1.clientWidth) return;
    // #102: measured only when the text or the space changed; otherwise the last result is put back (the redraw
    // resets it) without measuring again.
    const key = `${h1.textContent}|${hd.clientWidth}`;
    const g = this._greetFit;
    if (g && g.key === key) {
      hd.style.setProperty("--dfm-greet", `${g.px}px`);
      hd.classList.toggle("tight", g.tight);
      return;
    }
    hd.classList.remove("tight"); // in the same frame: no flicker
    let px = 16;
    hd.style.setProperty("--dfm-greet", `${px}px`);
    while (h1.scrollWidth > h1.clientWidth + 1 && px > 13) hd.style.setProperty("--dfm-greet", `${--px}px`);
    if (h1.scrollWidth > h1.clientWidth + 1) hd.classList.add("tight");
    this._greetFit = { key, px, tight: hd.classList.contains("tight") };
  },

  // ------------------------------------------------------------- shared pieces
  _stateTxt(x) {
    const st = x.st;
    if (!st) return "";
    if (x.offline) return dfT("mob.offline");
    let s = "";
    try {
      s = dfEntState(this._hass, st);
    } catch (_e) {
      s = st.state;
    }
    if (x.lk === "light" && st.state === "on" && num(st.attributes.brightness)) s += ` · ${Math.round((st.attributes.brightness / 255) * 100)}%`;
    if (x.lk === "climate" && st.state !== "off") {
      const tg = st.attributes.temperature;
      if (num(tg)) s = dfT("mob.climate_to", { s, t: tg });
    }
    // #66: an AC that is off still says the room's temperature.
    if (x.lk === "climate" && st.state === "off" && num(st.attributes.current_temperature)) s += ` · ${Math.round(Number(st.attributes.current_temperature) * 10) / 10}°`;
    return s;
  },

  /** #67: "13 minutes ago" in Home Assistant's language. */
  _ago(ts) {
    const t = Date.parse(ts);
    if (!Number.isFinite(t)) return "";
    const lang = (this._hass.locale && this._hass.locale.language) || this._hass.language || "en";
    if (!this._rtf || this._rtfL !== lang) {
      try {
        this._rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
      } catch (_e) {
        this._rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
      }
      this._rtfL = lang;
    }
    const sec = Math.max(0, (Date.now() - t) / 1000);
    if (sec < 60) return this._rtf.format(0, "second");
    const [u, d] = sec < 3600 ? ["minute", 60] : sec < 86400 ? ["hour", 3600] : ["day", 86400];
    return this._rtf.format(-Math.floor(sec / d), u);
  },

  /** 0.14.2: true when a time is just Home Assistant's last restart, not a real change: a restart stamps most
   *  entities with the same moment. Found from the states themselves: the busiest minute, when it holds at
   *  least a quarter of all entities. Worked out once a minute. */
  _atBoot(ts) {
    const t = Date.parse(ts);
    if (!Number.isFinite(t) || !this._hass) return false;
    // 0.14.9.42: HA's own restarts when the integration has seen one; else the guess below.
    if (dfRestartWins(this._hass).length) return !!dfInRestart(this._hass, t);
    const now = Date.now();
    if (!this._boot || now - this._boot.at > 60000) {
      const all = Object.values(this._hass.states).map((q) => Date.parse(q.last_changed)).filter(Number.isFinite).sort((a, b) => a - b);
      let best = 0;
      let from = 0;
      for (let i = 0, j = 0; j < all.length; j++) {
        while (all[j] - all[i] > 60000) i++;
        if (j - i + 1 > best) {
          best = j - i + 1;
          from = all[i];
        }
      }
      this._boot = { at: now, from: best >= 20 && best >= all.length / 4 ? from : null };
    }
    return this._boot.from != null && t >= this._boot.from && t <= this._boot.from + 60000;
  },

  /** 0.14.9.42: when it really changed (ms), 0 when unknown (no time, or a restart's time). */
  _chgAt(ts) {
    const t = Date.parse(ts || "");
    return Number.isFinite(t) && !this._atBoot(ts) ? t : 0;
  },

  /** #67: the icon of a row: the device's own, the entity's own, else by what it is and its state (open / closed …). */
  _iconOf(x) {
    const own = ((this._base || {}).devices || {})[x.item.id];
    if (own && own.icon) return own.icon;
    const st = x.st;
    if (!st) return null;
    if (st.attributes.icon) return st.attributes.icon;
    const on = ["on", "open", "opening", "unlocked", "unlocking"].includes(st.state);
    const dc = String(st.attributes.device_class || "");
    const nm = `${x.lead} ${x.name}`.toLowerCase();
    switch (x.lk) {
      case "opening": {
        // 0.15 #19: door / window / shutter as chosen in the Floorplan Editor (else guessed), as on the plan.
        const as = guessOpenAs(x.lead, this._hass, x.name, x.item.as);
        if (as === "shutter") return on ? "mdi:window-shutter-open" : "mdi:window-shutter";
        if (dc === "garage_door" || /garage/.test(nm)) return on ? "mdi:garage-open-variant" : "mdi:garage-variant";
        if (/slid|συρ/.test(nm)) return on ? "mdi:door-sliding-open" : "mdi:door-sliding";
        if (dc === "window" || /window|παράθ/.test(nm)) return on ? "mdi:window-open-variant" : "mdi:window-closed-variant";
        if (x.item.as === "window") return on ? "mdi:window-open-variant" : "mdi:window-closed-variant";
        return on ? "mdi:door-open" : "mdi:door-closed";
      }
      case "motion":
        return ["occupancy", "presence"].includes(dc) ? (on ? "mdi:account" : "mdi:account-outline") : on ? "mdi:motion-sensor" : "mdi:motion-sensor-off";
      case "cover":
        if (["curtain"].includes(dc)) return on ? "mdi:curtains" : "mdi:curtains-closed";
        if (["blind", "shade"].includes(dc)) return on ? "mdi:blinds-open" : "mdi:blinds";
        if (dc === "garage") return on ? "mdi:garage-open-variant" : "mdi:garage-variant";
        return on ? "mdi:window-shutter-open" : "mdi:window-shutter";
      case "lock":
        return on ? "mdi:lock-open-variant" : "mdi:lock";
      case "temperature":
      case "humidity":
        return x.temps.length ? "mdi:thermometer" : "mdi:water-percent";
      case "safety":
        return on ? "mdi:alert-outline" : "mdi:shield-check-outline";
      default:
        return x.air.length && !x.temps.length ? "mdi:air-filter" : null; // the rest: Home Assistant's own icon
    }
  },

  /** #68: the colour of a row's icon says its state. */
  _stCls(x) {
    if (x.alarm.length) return "s-alarm";
    if (x.alertOpen.length) return "s-open";
    const st = x.st;
    if (!st || x.offline) return "";
    if (x.lk === "climate" && st.state !== "off") {
      // the heating status Home Assistant gives (HT6), else the mode
      const act = st.attributes.hvac_action;
      if (domainOf(x.lead) === "climate" && !dfClimOn(st)) return "";
      return act === "heating" || act === "preheating" || (!act && st.state === "heat") ? "s-warm" : act === "cooling" || (!act && st.state === "cool") ? "s-cool" : "s-act";
    }
    if (x.on) return ["light", "switch"].includes(x.lk) ? "s-on" : "s-act";
    if (["motion", "opening", "lock", "cover"].includes(x.lk) && ["on", "open", "opening", "unlocked"].includes(st.state)) return "s-act";
    return "";
  },

  _row(x, opts = {}) {
    const eid = x.lead;
    const st = x.st;
    const d = domainOf(eid);
    const tog = st && DFM_TOGGLE.has(d) && !x.offline && !(d === "cover" && !["open", "closed"].includes(st.state));
    const dim = d === "light" && st && st.state === "on" && (st.attributes.supported_color_modes || []).some((c) => c !== "onoff");
    const badges = [];
    // John 23 Dec 14:46: a badge never repeats what the row's own line already says (its state is the lead's: an open
    // window says "Open" once, an offline device "Offline" once); the row's colour still marks it
    const why = opts.why && x.warn.length;
    if (x.offline && !(x.st && x.st.state === "unavailable")) badges.push(`<b class="bd amber">${dfT("mob.offline")}</b>`);
    const openElse = x.open.filter((e) => e !== eid);
    if (openElse.length) badges.push(`<b class="bd ${x.alertOpen.some((e) => e !== eid) ? "red" : ""}">${dfT("mob.open_n", { n: openElse.length })}</b>`);
    if (x.alarm.some((e) => e !== eid)) badges.push(`<b class="bd red">${cesc(this._fmtE(x.alarm.find((e) => e !== eid)))}</b>`);
    if (!why && x.warn.some((e) => e !== eid)) badges.push(`<b class="bd amber">${cesc(((e) => (x.stuck[e] ? dfStuckTxt(this._hass, e, x.stuck[e]).at : this._fmtE(e)))(x.warn.find((e) => e !== eid)))}</b>`);
    if (x.battery != null && x.battery <= 15) badges.push(`<b class="bd amber">${dfT("mob.battery", { n: Math.round(x.battery) })}</b>`);
    if (x.power != null && x.power >= 5 && !opts.noPower) badges.push(`<b class="bd">${cesc(fmtW(x.power))}</b>`);
    const extra = opts.value ? `<span class="val">${cesc(opts.value)}</span>` : "";
    const room = `${x.doorOpen ? ` · ${dfT("mob.door_open")}` : ""}${opts.room ? ` · ${cesc(opts.room)}` : ""}`;
    // John 23 Dec 14:21: in a list of warnings, a row says what is wrong ("HMS errors · Problem"), not the device's state
    const whyTxt = why ? x.warn.map((e) => (x.stuck[e] ? Object.values(dfStuckTxt(this._hass, e, x.stuck[e])).join(" · ") : `${this._entShort(x, e)} · ${this._fmtE(e)}`)).join(" · ") : "";
    const stk = opts.why && (x.offline || Object.keys(x.stuck).length > 0) && ["temperature", "humidity"].includes(x.lk); // TB16: amber, with its own icon
    return `<div class="row ${x.on ? "on" : ""} ${x.attention ? "att" : ""} ${stk ? "stk" : ""}" data-a="more" data-v="${cesc(why && x.stuck[x.warn[0]] ? x.warn[0] : eid || "")}">
      <span class="tile ${this._stCls(x)}">${stk ? `<ha-icon icon="mdi:thermometer-alert"></ha-icon>` : this._iconOf(x) ? `<ha-icon icon="${cesc(this._iconOf(x))}"></ha-icon>` : st ? `<ha-state-icon data-ent="${cesc(eid)}"></ha-state-icon>` : `<ha-icon icon="${DFM_GICON[x.g]}"></ha-icon>`}</span>
      <span class="txt"><span class="nm"><span class="t">${cesc(x.name)}</span>${badges.join("")}</span><span class="sub">${whyTxt ? cesc(whyTxt) : `${this._rowVals(x)}${room}`}</span>
      ${dim ? `<input type="range" class="bri" min="1" max="100" value="${Math.round((st.attributes.brightness || 255) / 2.55)}" data-a="bri" data-v="${cesc(eid)}" aria-label="${dfT("mob.brightness")}">` : ""}</span>
      ${extra}${tog ? `<button class="sw ${x.on || (st && st.state === "on") ? "on" : ""}" role="switch" aria-checked="${x.on}" data-a="tog" data-v="${cesc(eid)}" aria-label="${cesc(x.name)}"><i></i></button>` : ""}
    </div>`;
  },

  /** An entity's own name without its device's ("P2S HMS errors" → "HMS errors"), as the Editor shortens it. */
  _entShort(x, e) {
    const hass = this._hass;
    const ids = x.item.bond ? x.item.members || [] : [x.item.id];
    const dns = ids.map((d) => (hass.devices || {})[d]).filter(Boolean).map((dv) => dv.name_by_user || dv.name).filter(Boolean).sort((p, q) => q.length - p.length);
    let n = entName(hass, e);
    for (const dn of dns) if (n.toLowerCase().startsWith(dn.toLowerCase())) n = n.slice(dn.length).replace(/^[\s\-_·:]+/, "");
    return n || entName(hass, e);
  },

  /** #51: an air / climate sensor shows all its readings in one line ("20.6° · 63% · PM2.5 6 · VOC 178" + its air dot). */
  // #66: a device that measures the room shows all its readings, temperature first; #67: on / off things say since when.
  _rowVals(x) {
    if (!x.offline && x.stuck[x.lead] && !x.temps.length) return cesc([dfStuckTxt(this._hass, x.lead, x.stuck[x.lead]).at, x.hums.length ? `${Math.round(x.hums[0])}%` : ""].filter(Boolean).join(" · "));
    if (!x.offline && (x.air.length || ["temperature", "humidity"].includes(x.lk))) {
      const p = [x.temps.length ? `${Math.round(x.temps[0] * 10) / 10}°` : "", x.hums.length ? `${Math.round(x.hums[0])}%` : "", ...x.air.map((q) => `${q.label} ${q.v}`)].filter(Boolean).join(" · ");
      if (p) return `${x.air.length ? this._airDot(x.airR) : ""}${cesc(p)}`;
    }
    const t = cesc(this._stateTxt(x));
    // Detailed density: every device says since when (Balanced: the things that open or switch).
    const ago = x.st && !x.offline && (DFM_AGO.has(x.lk) || (this._ps || {}).density === "detailed") && !this._atBoot(x.st.last_changed) ? this._ago(x.st.last_changed) : "";
    return ago ? `${t} · <span class="ago">${cesc(ago)}</span>` : t;
  },

  /** A room's line in lists by the personal density: Detailed tells everything (readings, air, lights on, power,
   *  who is there, devices); otherwise the readings and the devices. */
  _roomLine(r, dn) {
    if (dn !== "detailed") return this._vals(r);
    return [r.temp != null ? `${r.temp}°` : "", r.hum != null ? `${Math.round(r.hum)}%` : "", r.airR != null ? this._airTxt(r.airR) : "", r.lightsOn ? dfT("mob.lights_on", { n: r.lightsOn }) : "", r.power >= 1 ? fmtW(r.power) : "", r.people.map((p) => p.name).join(", "), dfT("mob.n_devices", { n: r.items.length })].filter(Boolean).join(" · ");
  },

  _vals(r) {
    return [r.temp != null ? `${r.temp}°` : "", r.hum != null ? `${Math.round(r.hum)}%` : "", dfT("mob.n_devices", { n: r.items.length })].filter(Boolean).join(" · ");
  },


  _pname(p) {
    const st = this._hass.states[p.entity];
    return ((st && st.attributes.friendly_name) || p.entity).split(" ")[0];
  },

  /** TB1: what tells the outside temperature: the source chosen in the Editor, else (or while it is offline) the weather
   *  service. {entity, name, v} */
  _outSrc() {
    const f = this._m && (this._m.floors.find((q) => q.id === this._s.floor) || this._m.floors[0]), hs = this._hass.states;
    const s = f && f.a.outside && hs[f.a.outside];
    if (s && live(s)) {
      const wx = domainOf(s.entity_id) === "weather", v = wx ? s.attributes.temperature : s.state;
      if (num(v)) return { entity: s.entity_id, name: ((this._hass.devices || {})[((this._hass.entities || {})[s.entity_id] || {}).device_id] || {}).name_by_user || ((this._hass.devices || {})[((this._hass.entities || {})[s.entity_id] || {}).device_id] || {}).name || s.attributes.friendly_name || s.entity_id, v: `${Math.round(Number(v) * 10) / 10}${(wx ? s.attributes.temperature_unit : s.attributes.unit_of_measurement) || "°"}` };
    }
    const w = this._weather();
    return w ? { entity: w.entity_id, name: w.attributes.friendly_name || w.entity_id, v: `${Math.round(Number(w.attributes.temperature) * 10) / 10}${w.attributes.temperature_unit || "°"}` } : null;
  },

  _weather() {
    return Object.values(this._hass.states).find((s) => s.entity_id.startsWith("weather.") && num(s.attributes.temperature)) || null;
  },

  _outside() {
    const o = this._outSrc();
    return o ? o.v : null;
  },

  /** 0.15 #23: the comfortable range (the Floorplan card's Comfort settings; defaults 19–25 °C, 30–60 %). */
  _comfortRange() {
    const c = (this._base && this._base.comfort) || {};
    const n = (v, d) => (num(v) ? Number(v) : d);
    return { t0: n(c.range_t_min, 19), t1: n(c.range_t_max, 25), h0: n(c.range_h_min, 30), h1: n(c.range_h_max, 60) };
  },

  /** 0.15 #23: one full-width strip under the header: Air · Outside · Inside (Air only with air sensors). Adaptive:
   *  poor air soft red naming the room, moderate amber; inside values outside the comfortable range amber;
   *  outside never coloured. Each part opens its own view. */
  _climStrip(m, fid) {
    const multi = m.floors.length > 1;
    const climOf = (id) => {
      const rs = m.rooms.filter((r) => r.floor === id);
      const ar = rs.filter((r) => r.airR != null).sort((a, b) => b.airR - a.airR);
      return { t: dfmAvg(rs.filter((r) => r.temp != null).map((r) => r.temp)), h: dfmAvg(rs.filter((r) => r.hum != null).map((r) => r.hum)), air: ar.length ? ar[0].airR : null, worst: ar[0] || null };
    };
    // #65: the shown floor's climate (its rooms); a floor without any: the main floor's, named.
    let cf = fid;
    let cl = climOf(fid);
    if (cl.t == null && cl.h == null && cl.air == null) {
      cf = this._mainFloor(m);
      cl = climOf(cf);
    }
    const w = this._outSrc();
    const out = w && w.v;
    const R = this._comfortRange();
    const tOff = cl.t != null && (cl.t < R.t0 || cl.t > R.t1);
    const hOff = cl.h != null && (cl.h < R.h0 || cl.h > R.h1);
    // 0.15: which way it is off, not only that it is: cold / hot, humid / dry.
    const way = (ic, tip) => `<ha-icon icon="${ic}" title="${cesc(tip)}"></ha-icon>`;
    const tWay = !tOff ? "" : cl.t < R.t0 ? way("mdi:snowflake", dfT("mob.too_cold")) : way("mdi:fire", dfT("mob.too_warm"));
    const hWay = !hOff ? "" : cl.h > R.h1 ? way("mdi:water", dfT("mob.too_humid")) : way("mdi:water-off-outline", dfT("mob.too_dry"));
    const inV = [cl.t != null ? `<span class="${tOff ? "off" : ""}">${cesc(`${cl.t}°`)}${tWay}</span>` : "", cl.h != null ? `<span class="${hOff ? "off" : ""}">${Math.round(cl.h)}%${hWay}</span>` : ""].filter(Boolean).join(" · ");
    const cfName = multi ? (m.floors.find((q) => q.id === cf) || {}).name || "" : "";
    const part = (cls, a, v, icon, label, val) => `<button class="cp ${cls}" data-a="${a}" data-v="${cesc(v)}"><span class="cpl"><ha-icon icon="${icon}"></ha-icon>${cesc(label)}</span><b>${val}</b></button>`;
    const parts = [
      cl.air != null && part(["", "warn", "bad"][cl.air], "ovs", "comfort", "mdi:air-filter", dfT("mob.air_l"), cesc(dfT(`mob.aq_${cl.air}`)) + (cl.air === 2 && cl.worst ? ` <small>${cesc(dfT("mob.in_room", { room: cl.worst.name }))}</small>` : "")),
      out && part("", w ? "more" : "ovs", w ? w.entity : "comfort", "mdi:weather-partly-cloudy", `${dfT("mob.outside_l")} · ${w.name}`, cesc(out)),
      inV && part(tOff || hOff ? "warn" : "", "ovs", "comfort", "mdi:home-thermometer-outline", cfName ? `${dfT("mob.inside")} · ${cfName}` : dfT("mob.inside"), inV),
    ].filter(Boolean);
    return parts.length ? `<div class="cstrip" style="--n:${parts.length}">${parts.join("")}</div>` : "";
  },

  /** The devices of an overlay: what the Floorplan card shows there, with the user's settings (#25). */
  _members(o, list) {
    if (o === "live") return list.filter((x) => x.now.has("live") || x.attention);
    return list.filter((x) => x.ovs.has(o) && !(o === "security" && x.camOnly));
  },

  /** What an overlay has to say now for a set of devices (one line), or "" when there is nothing. */
  _sum(o, list, quiet = false) {
    const m = this._m;
    const mem = this._members(o, list);
    const n = (f) => mem.filter(f).length;
    if (o === "live") return mem.length ? dfT("mob.now_n", { n: mem.length }) : quiet ? dfT("mob.quiet") : "";
    if (o === "lights") {
      const k = n((x) => x.on);
      return k ? dfT("mob.n_on", { n: k }) : quiet ? dfT("mob.all_off") : "";
    }
    if (o === "comfort") {
      const t = dfmAvg(mem.flatMap((x) => x.temps));
      const ac = mem.find((x) => x.lk === "climate" && x.on);
      return [t != null ? `${t}°` : "", ac ? `${ac.name} · ${this._stateTxt(ac)}` : ""].filter(Boolean).join(" · ");
    }
    if (o === "security") {
      const k = mem.reduce((t, x) => t + x.open.length, 0);
      const al = n((x) => x.alarm.length);
      return al ? dfT("mob.alert") : k ? dfT("mob.open_n", { n: k }) : quiet ? dfT("mob.all_closed") : "";
    }
    if (o === "network") {
      const k = n((x) => x.offline);
      return k ? dfT("mob.n_offline", { n: k }) : quiet ? dfT("mob.all_online") : "";
    }
    if (o === "health") {
      const k = n((x) => x.battery != null && x.battery <= 15);
      const w = n((x) => x.warn.length);
      const t = [k ? dfT("mob.n_low", { n: k }) : "", w ? dfT("mob.n_warn", { n: w }) : ""].filter(Boolean).join(" · ");
      return t || (quiet ? dfT("mob.all_fine") : "");
    }
    if (o === "energy") {
      const w = mem.reduce((t, x) => t + (x.power || 0), 0);
      return w > 0 ? fmtW(w) : "";
    }
    if (o === "cleaning") {
      const r = mem.find((x) => x.on);
      return r ? `${r.name} · ${this._stateTxt(r)}` : "";
    }
    if (o === "people") return dfT("mob.n_home", { n: m.people.filter((p) => p.home).length });
    const k = n((x) => x.now.has(o));
    return k ? dfT("mob.n_shown", { n: k }) : "";
  },

  /** The devices an overlay lists in full, most important first. */
  _list(o, list) {
    const mem = this._members(o, list);
    const att = (a, b) => b.attention - a.attention || Number(b.now.has(o) || b.on) - Number(a.now.has(o) || a.on) || a.name.localeCompare(b.name, dfLocale());
    if (o === "network") return mem.sort((a, b) => Number(b.offline) - Number(a.offline) || a.name.localeCompare(b.name, dfLocale()));
    if (o === "health") return mem.sort((a, b) => b.warn.length - a.warn.length || (a.battery ?? 101) - (b.battery ?? 101) || a.name.localeCompare(b.name, dfLocale()));
    if (o === "energy") return mem.sort((a, b) => (b.power || 0) - (a.power || 0));
    return mem.sort(att);
  },


  _fmtE(eid) {
    const st = this._hass.states[eid];
    if (!live(st)) return "—";
    try {
      return dfEntState(this._hass, st);
    } catch (_e) {
      return st.state;
    }
  },

  _roomName(x) {
    const r = this._m.rooms.find((q) => q.id === x.room && q.floor === x.floor);
    return r ? r.name : "";
  },

  _peopleHtml(people) {
    if (!people.length) return `<div class="none">${dfT("mob.no_people")}</div>`;
    return people.map((p) => {
      const where = p.room ? p.room.name : p.st ? this._fmtE(p.entity) : "";
      return `<div class="row" data-a="${p.room ? "room" : "more"}" data-v="${cesc(p.room ? `${p.room.floor}|${p.room.id}` : p.entity)}">
        <span class="av ${p.home ? "home" : ""}">${p.pic ? `<img src="${cesc(p.pic)}" alt="">` : cesc(p.name.slice(0, 1))}</span>
        <span class="txt"><span class="nm">${cesc(p.name)}</span><span class="sub">${cesc(where)}</span></span>
        ${p.room ? '<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>' : ""}</div>`;
    }).join("");
  },

  _thumb(f, room) {
    const ar = room && f.a.areas[room];
    const shape = ar && Array.isArray(ar.shape) && ar.shape.length >= 3 ? ar.shape : null;
    const ratio = f.a.image_width && f.a.image_height ? f.a.image_width / f.a.image_height : 1.6;
    const img = this._img(f);
    return `<span class="thumb" style="aspect-ratio:${ratio}" data-a="gohome" data-v="${cesc(f.id)}">${img ? `<img src="${cesc(img)}" alt="">` : ""}<svg viewBox="0 0 100 100" preserveAspectRatio="none">${shape ? `<polygon points="${shape.map((p) => p.join(",")).join(" ")}"/>` : ar ? `<ellipse cx="${ar.x}" cy="${ar.y}" rx="6" ry="6"/>` : ""}</svg></span>`;
  },

  /** The plan picture (signed once a day). */
  _img(f) {
    const url = f.a.image_url;
    if (!url) return "";
    this._imgs = this._imgs || {};
    if (this._imgs[url] === undefined) {
      this._imgs[url] = "";
      cardSign(this._hass, url).then((p) => {
        this._imgs[url] = p;
        this._kick(true);
      }).catch(() => {
        this._imgs[url] = url;
      });
    }
    return this._imgs[url];
  },

  // ------------------------------------------------------------- portrait
  _portHtml(m) {
    const s = this._s;
    let body = "";
    if (s.page === "room") body = this._roomPage(m);
    else if (s.page === "rooms") body = this._homePage(m); // #71: portrait has no separate floor page
    else if (s.page === "devices") body = this._devPage(m);
    else if (s.page === "people") body = this._pplPage(m);
    else if (s.page === "control") body = this._ctlPage(m);
    else body = this._homePage(m);
    const ctlOn = ["control", "devices", "people"].includes(s.page);
    // #85: ☰ · the place you are in (opens the Navigator) · Control: a tab bar, always there.
    const f = m.floors.find((q) => q.id === s.floor);
    const r = s.page === "room" ? m.rooms.find((q) => q.id === s.room && q.floor === s.floor) : null;
    const place = r ? r.name : m.floors.length > 1 && f && s.page !== "house" ? f.name : this._placeName(m);
    // 0.15 #20: three rounded squares. Left: HA's ☰ on Home, Back everywhere else; middle: the
    // place you are in (width follows its name), it opens the rooms panel above the bar; right: Control (icon only).
    const onHome = !["room", "devices", "people", "control"].includes(s.page);
    const navOpen = !!(this._sheet && this._sheet.step === "nav");
    const left = !onHome ? `<button class="tb sq back" data-a="back" aria-label="${dfT("mob.back")}"><ha-icon icon="mdi:arrow-left-bold"></ha-icon></button>` : this._hdrOn ? `<button class="tb sq" data-a="menu" aria-label="${dfT("mob.menu")}"><ha-icon icon="mdi:menu"></ha-icon></button>` : `<span class="tbgap"></span>`;
    const bar = `<div class="barwrap ${navOpen ? "navopen" : ""}"><nav class="bar">${left}<button class="pill3 ${navOpen ? "on" : ""}" data-a="home" aria-expanded="${navOpen}"><ha-icon icon="${cesc(r ? r.icon : "mdi:home-outline")}"></ha-icon><span class="p3t">${cesc(place)}</span><ha-icon class="up" icon="${navOpen ? "mdi:chevron-down" : "mdi:chevron-up"}"></ha-icon></button><button class="tb sq ${ctlOn ? "on" : ""}" data-a="${ctlOn ? "back" : "tab"}" data-v="control" aria-label="${dfT("mob.control")}" aria-pressed="${ctlOn}"><ha-icon icon="mdi:view-dashboard-outline"></ha-icon></button></nav></div>`;
    // #54: the bar, the sheets and their backdrop live in a layer of their own on the page (fixed = the screen).
    this._layerHtml = `${bar}${this._sheet ? this._sheetHtml(m) : ""}`;
    const inline = !this._useLayer();
    return `<div class="port"><div class="bgfix"></div><div class="pg" data-scroll="pg">${body}<div class="pad"></div></div>${inline ? this._layerHtml : ""}</div>`;
  },

  /** #58: a section's title with its grid / row switch. */
  _secHead(key, icon, title, extra = "") {
    const grid = !!(lsGet("dfm_grid") || {})[key];
    return `<h2><ha-icon icon="${icon}"></ha-icon>${title}${extra}<button class="gt" data-a="grid" data-v="${key}" aria-label="${dfT(grid ? "mob.as_row" : "mob.as_grid")}"><ha-icon icon="${grid ? "mdi:view-carousel-outline" : "mdi:view-grid-outline"}"></ha-icon></button></h2>`;
  },

  _secBody(key, html) {
    const grid = !!(lsGet("dfm_grid") || {})[key];
    return `<div class="${grid ? "gridw" : "hs"}" data-scroll="h${key}">${html}</div>`;
  },

  /** #51: "Air good / moderate / poor" with its dot. */
  _airTxt(r) {
    return r == null ? "" : dfT(["mob.air_good", "mob.air_mod", "mob.air_poor"][r]);
  },

  _airDot(r) {
    return r == null ? "" : `<i class="adot a${r}"></i>`;
  },

  /** The real issues (open doors / windows, alarms, poor air), one entry each. */
  _issues(m) {
    const out = [];
    for (const x of m.items) {
      for (const e of x.alarm) out.push({ x, e, txt: x.name, st: this._fmtE(e), p: 0 });
      for (const e of x.alertOpen) out.push({ x, e, txt: x.name, st: this._fmtE(e), p: 2 });
    }
    for (const r of m.rooms) if (r.airR === 2) {
      const worst = r.items.flatMap((x) => x.air).filter((q) => q.r === 2)[0];
      out.push({ room: r, e: null, txt: dfT("mob.air_poor"), st: worst ? `${worst.label} ${worst.v}` : "", p: 1 });
    }
    // #92-3: the most important first (alarms, poor air, then open), the latest first inside each.
    const t = (i) => this._chgAt(((i.e && this._hass.states[i.e]) || {}).last_changed); // 0.14.9.42: a restart's time sorts as unknown
    return out.sort((a, b) => a.p - b.p || t(b) - t(a));
  },

  /** #64: a floor's devices for the bar under the plan: "open" = doors / windows, "cover" = shutters, "alarm" = alarms. */
  _floorItems(m, floor, kind) {
    const fi = m.items.filter((x) => x.floor === floor);
    // #87: the ones that are open first; inside each group the latest change first.
    const t = (x) => this._chgAt(x.st && x.st.last_changed);
    const by = (first) => (a, b) => Number(first(b)) - Number(first(a)) || t(b) - t(a);
    if (kind === "open") return fi.filter((x) => x.nOpen).sort(by((x) => x.open.length > 0));
    if (kind === "cover") return fi.filter((x) => x.ents.some((e) => domainOf(e) === "cover")).sort(by((x) => x.on));
    if (kind === "alarm") return fi.filter((x) => x.alarm.length).sort(by(() => true));
    // #117: the top bar's lists, by the same rules as its numbers.
    if (kind === "offline") return fi.filter((x) => x.offline).sort(by(() => true));
    if (kind === "low") return fi.filter((x) => x.battery != null && x.battery <= 15).sort((a, b) => a.battery - b.battery);
    if (kind === "warn") return fi.filter((x) => x.warn.length).sort(by(() => true));
    return [];
  },

  /** #64: one full-width bar of equal segments (icon + value); a segment opens its list. */
  _segBar(segs, cls = "") {
    const on = segs.filter(Boolean);
    return on.length ? `<div class="segs ${cls}">${on.map((g) => `<button class="seg ${g.tone || ""}" data-a="${g.a}" data-v="${cesc(g.v || "")}" aria-label="${cesc(g.label)}"><ha-icon icon="${g.icon}"></ha-icon>${g.txt != null ? `<span>${cesc(String(g.txt))}</span>` : ""}</button>`).join("")}</div>` : "";
  },

  _homePage(m) {
    const s = this._s;
    const f = m.floors.find((q) => q.id === s.floor);
    const hr = new Date().getHours();
    const user = this._hass.user || {};
    const first = String(user.name || "").split(" ")[0];
    const me = m.people.find((p) => p.st && p.st.attributes.user_id && p.st.attributes.user_id === user.id);
    const greet = dfT(hr < 12 ? "mob.morning" : hr < 18 ? "mob.afternoon" : "mob.evening") + (first ? `, ${first}` : "");
    const home = m.people.filter((p) => p.home).length;
    const iss = this._issues(m);
    // 0.15 #21: "6/10 home · 3 need attention" (a tap opens the list); "· all good" when nothing; "Away · …" when
    // this user's person is not home.
    const who = me && !me.home ? dfT("mob.away") : m.people.length ? dfT("mob.k_of_n_home", { k: home, n: m.people.length }) : "";
    const sumLine = cesc(who) + (who ? " · " : "")
      + (iss.length ? `<button class="isslink" data-a="issues">${cesc(dfT("mob.need_att", { n: iss.length }))}</button>` : cesc(who ? dfT("mob.all_good_s") : dfT("mob.all_good")));
    const clim = this._climStrip(m, f.id);
    const multi = m.floors.length > 1;
    // #64 / #74: what is going on on the shown floor: icon + number, zero hidden.
    const fi = m.items.filter((x) => x.floor === f.id);
    const lightsAll = this._members("lights", fi);
    const lightsOn = lightsAll.filter((x) => x.on).length;
    const off = fi.filter((x) => x.offline).length;
    const low = fi.filter((x) => x.battery != null && x.battery <= 15).length;
    const wn = fi.filter((x) => x.warn.length).length;
    // #116: the top bar is only what needs a look (gone when nothing does); #117: each opens exactly what it counts.
    const top = this._segBar([
      off && { a: "items", v: "offline", icon: "mdi:lan-disconnect", txt: off, label: dfT("mob.n_offline", { n: off }), tone: "warn" },
      low && { a: "items", v: "low", icon: "mdi:battery-alert-variant-outline", txt: low, label: dfT("mob.n_low", { n: low }), tone: "warn" },
      wn && { a: "items", v: "warn", icon: "mdi:alert-outline", txt: wn, label: dfT("mob.n_warn", { n: wn }), tone: "warn" },
    ]);
    // #64: under the plan, like the Wallpanel's row: this floor's openings and shutters, the house's alarm.
    const nAl = fi.reduce((t, x) => t + x.alarm.length, 0);
    const opDev = fi.filter((x) => x.nOpen);
    const nOp = opDev.reduce((t, x) => t + x.open.length, 0);
    const nOpA = opDev.reduce((t, x) => t + x.alertOpen.length, 0);
    const covs = [...new Set(fi.flatMap((x) => x.ents.filter((e) => domainOf(e) === "cover")))];
    const nCv = covs.filter((e) => ["open", "opening"].includes((this._hass.states[e] || {}).state)).length;
    const acp = Object.keys(this._hass.states).filter((e) => e.startsWith("alarm_control_panel.") && live(this._hass.states[e]));
    const ast = acp.length ? this._hass.states[acp[0]] : null;
    const aTone = !ast ? "" : ast.state === "triggered" ? "att" : ["arming", "pending"].includes(ast.state) ? "warn" : ast.state.startsWith("armed") ? "act" : "";
    const bottom = this._segBar([
      // #116: lights belong to the floor's state, under its plan (first: the one used most).
      lightsAll.length && { a: "ovs", v: "lights", icon: "mdi:lightbulb-outline", txt: lightsOn || dfT("scene.all_off"), label: dfT("mob.lights_on", { n: lightsOn }), tone: lightsOn ? "lt" : "" },
      nAl && { a: "items", v: "alarm", icon: "mdi:alarm-light", txt: nAl, label: dfT("mob.alert"), tone: "att" },
      opDev.length && { a: "items", v: "open", icon: nOp ? "mdi:door-open" : "mdi:door-closed", txt: nOp ? dfT("mob.open_n", { n: nOp }) : dfT("mob.all_closed"), label: dfT("mob.openings"), tone: nOpA ? "att" : "" },
      covs.length && { a: "items", v: "cover", icon: nCv ? "mdi:roller-shade" : "mdi:roller-shade-closed", txt: nCv ? dfT("mob.open_n", { n: nCv }) : dfT("mob.all_closed"), label: dfT("mob.shutters"), tone: nCv ? "act" : "" },
      ast && { a: "more", v: acp[0], icon: ast.state.startsWith("armed") || ast.state === "triggered" ? "mdi:shield-lock" : "mdi:shield-off-outline", txt: this._fmtE(acp[0]), label: dfT("mob.alarm_panel"), tone: aTone },
    ], "below");
    const rooms = this._sortRooms(m.rooms.filter((r) => r.floor === f.id));
    const cams = this._cams(m);
    const appls = m.items.filter((x) => x.ap);
    // #75: a floor with one room shows that room's groups here (no room level).
    const one = rooms.length === 1 ? rooms[0] : null;
    const see = (a, v = "") => `<button class="seeall" data-a="${a}" data-v="${cesc(v)}">${dfT("mob.see_all")}<ha-icon icon="mdi:chevron-right"></ha-icon></button>`;
    const avatar = me && me.pic ? `<span class="me"><img src="${cesc(me.pic)}" alt=""></span>` : "";
    // #96: the sections in the order (and only those) chosen in the editor.
    const sec = {
      rooms: one ? `<section class="oneroom"><h2 class="sh1"><span class="rtile"><ha-icon icon="${cesc(one.icon)}"></ha-icon></span>${cesc([one.name, this._vals(one)].filter(Boolean).join(" · "))}</h2>${this._roomGroups(one)}</section>`
        : `<section>${this._secHead("rooms", "mdi:floor-plan", multi ? `${dfT("mob.rooms")} · ${cesc(f.name)}` : dfT("mob.rooms"), see("nav"))}${this._secBody("rooms", rooms.map((r) => this._tile(m, r)).join(""))}</section>`,
      control: `<section>${this._secHead("ctl", "mdi:view-dashboard-outline", `${dfT("mob.home_control")}<small class="scope">${dfT("mob.whole_home")}</small>`, see("tab", "control"))}${this._secBody("ctl", this._ovTiles(m))}</section>`,
      appliances: appls.length ? `<section>${this._secHead("appl", "mdi:washing-machine", dfT("mob.appliances"))}${this._secBody("appl", appls.map((x) => this._applTile(x)).join(""))}</section>` : "",
      cameras: cams.length ? `<section>${this._secHead("cams", "mdi:cctv", dfT("mob.cameras"))}${this._secBody("cams", cams.map((c) => this._camTile(m, c)).join(""))}</section>` : "",
    };
    // 0.14.9.41: Activity left, the personal settings right; no count badge.
    const btns = `<div class="hdbtns"><button class="hbtn" data-a="activity" aria-label="${dfT("act.title")}" title="${dfT("act.title")}"><ha-icon icon="dfp:activity"></ha-icon></button><button class="hbtn" data-a="psettings" aria-label="${dfT("ps.title")}" title="${dfT("ps.title")}"><ha-icon icon="mdi:cog-outline"></ha-icon></button></div>`;
    return `<header class="hd top">${avatar}<div class="grow"><div class="h1">${cesc(greet)}</div><div class="sub">${sumLine}</div></div>${btns}</header>
      ${clim}${top}
      <div class="mini" data-swipe="floor">${this._slot(f.id, "live", "", "mini")}${this._planNav(m, f)}${rooms.length > 1 && !lsGet("dfm_hint_p") ? `<div class="phint">${dfT("mob.hint_port")}</div>` : ""}</div>
      ${bottom}
      ${this._secOrder().map((k) => sec[k] || "").join("")}`;
  },

  /** #48: the floor's name and ‹ › on the plan itself (no row); swipe does the same. */
  _planNav(m, f) {
    const multi = m.floors.length > 1;
    return `<span class="flabel">${cesc(f.name)}</span>${multi ? `<button class="nav l" data-a="fstep" data-v="1" aria-label="${dfT("mob.floor_up")}"><ha-icon icon="mdi:chevron-left"></ha-icon></button><button class="nav r" data-a="fstep" data-v="-1" aria-label="${dfT("mob.floor_down")}"><ha-icon icon="mdi:chevron-right"></ha-icon></button>` : ""}`;
  },

  /** #50: every placed device with a camera (its camera entity), robots' maps excepted. */
  _cams(m) {
    const out = [];
    for (const x of m.items) {
      if (x.ents.some((e) => domainOf(e) === "vacuum" || domainOf(e) === "lawn_mower")) continue;
      // #90 (as Dwains): hidden, unknown and unavailable cameras are left out.
      const cam = x.ents.find((e) => domainOf(e) === "camera" && live(this._hass.states[e]) && !dfcHidden(e));
      if (cam) out.push({ x, cam });
    }
    return out;
  },

  _camTile(m, c) {
    const st = this._hass.states[c.cam];
    // #90: the still picture, renewed whenever the camera updates; a tap opens HA's own camera window.
    const pic0 = st && st.state !== "unavailable" && st.attributes.entity_picture;
    const pic = pic0 ? `${pic0}${pic0.includes("?") ? "&" : "?"}dfm=${Date.parse(st.last_updated || st.last_changed) || 0}` : "";
    const nm = c.x.name || (st && st.attributes.friendly_name) || c.cam;
    return `<button class="cam" data-a="more" data-v="${cesc(c.cam)}">${pic ? `<img src="${cesc(pic)}" alt="">` : `<span class="noimg"><ha-icon icon="mdi:cctv-off"></ha-icon></span>`}<b>${cesc(nm)}</b><small>${cesc([this._roomName(c.x), this._fmtE(c.cam)].filter(Boolean).join(" · "))}</small></button>`;
  },

  /** 0.13.9.18 Appliances: what it is doing, in one line (running: word · time left; idle: when it last ran). */
  _applLine(x, st) {
    this._lr = this._lr || {};
    const id = x.item.id;
    if (st.active) {
      this._lr[id] = { run: true };
      return [st.word, st.time].filter(Boolean).join(" · ");
    }
    if (st.phase === "idle") {
      const t = this._lastRun(x);
      return t ? dfT("mob.last_run", { t: this._ago(new Date(t).toISOString()) }) : st.word;
    }
    return st.word;
  },

  /** 0.14.2: when the appliance last finished, from Home Assistant's history (survives restarts; the entities'
   *  last_changed is reset by every restart). Asked once per appliance, then kept; seen stopping → now.
   *  Nothing found (not recorded, no run in 7 days, only a power reading) → null: the tile just says Idle. */
  _lastRun(x) {
    const ap = x.ap;
    const id = x.item.id;
    const c = this._lr[id];
    if (c && c.run) return (this._lr[id] = { t: Date.now() }).t; // it was running while we watched
    if (c) return c.t || null;
    const src = ap.running ? [ap.running, (v) => v === "on"]
      : ap.status ? [ap.status, (v) => ["water", "spin", "heat", "run", "attention"].includes(applPhase(v))]
      : ap.plug || x.item.main_entity ? [ap.plug || x.item.main_entity, (v) => ["on", "running", "printing", "heating", "cleaning", "brewing", "mowing", "drying", "washing"].includes(v)]
      : null;
    this._lr[id] = { t: null };
    if (!src || !this._hass) return null;
    const [eid, isOn] = src;
    this._hass
      .callWS({ type: "history/history_during_period", start_time: new Date(Date.now() - 7 * 86400000).toISOString(), entity_ids: [eid], minimal_response: true, no_attributes: true, significant_changes_only: false })
      .then((r) => {
        let on = false;
        let t = null;
        for (const h of (r && r[eid]) || []) {
          const v = h.s ?? h.state;
          const at = h.lu != null ? h.lu * 1000 : Date.parse(h.last_updated || h.last_changed);
          if (v === "unavailable" || v === "unknown" || dfInRestart(this._hass, at)) continue; // a restart in between is not a stop
          const now = isOn(v);
          if (on && !now && Number.isFinite(at)) t = at;
          on = now;
        }
        const cur = this._lr[id];
        if (cur && !cur.run && cur.t == null && t) {
          this._lr[id] = { t };
          this._kick(true);
        }
      })
      .catch(() => {});
    return null;
  },

  _applPct(x, st) {
    const pr = x.ap.progress && this._hass.states[x.ap.progress];
    return st.active && pr && num(pr.state) ? Math.max(0, Math.min(100, Number(pr.state))) : null;
  },

  /** 0.15 #13: the appliance's picture on the phone: its own photo, else its plan picture, else none (its icon).
   *  No type gets a default picture (FEEDBACK 0.14.9.1 #1). */
  _applPic(x) {
    // 0.15 #9: the Editor's "Picture on the Mobile card" choice wins (plan picture / icon / photo).
    const it = x.item;
    const plan = it.pic && it.pic.src;
    const src = it.mobile_pic === "icon" ? null : it.mobile_pic === "plan" ? plan || null : it.mobile_pic === "photo" ? it.photo || null : it.photo || plan;
    return src ? x.h._picUrl(src) : null;
  },

  /** 0.14.9.16: the picture as the plan shows it: with the plan picture's tint (an own picture has none). */
  _applPicHtml(x) {
    const url = this._applPic(x);
    if (!url) return "";
    const it = x.item;
    const usesPlan = it.mobile_pic === "plan" || (!it.mobile_pic && !it.photo);
    const tint = usesPlan && it.pic && it.pic.tint;
    return tint ? `<span class="mpic"><img src="${cesc(url)}" alt=""><i style="background:${cesc(tint)};-webkit-mask-image:url('${cesc(url)}');mask-image:url('${cesc(url)}')"></i></span>` : `<img src="${cesc(url)}" alt="">`;
  },

  /** The appliance's icon: the icon of its type; an unknown ("other") appliance keeps the device's own HA icon,
   *  never a borrowed one (no washing machine for something that isn't one). */
  _applIco(x) {
    const t = x.ap && x.ap.type;
    if (t && t !== "other" && APPL_ICON[t]) return `<ha-icon icon="${APPL_ICON[t]}"></ha-icon>`;
    if (x.item.icon) return `<ha-icon icon="${cesc(x.item.icon)}"></ha-icon>`;
    const eid = x.item.main_entity;
    return eid && this._hass.states[eid] ? `<ha-state-icon data-ent="${cesc(eid)}"></ha-state-icon>` : `<ha-icon icon="mdi:power-plug-outline"></ha-icon>`;
  },

  _applTile(x) {
    const st = x.h._applState(x.ap);
    const pic = this._applPic(x);
    const pct = this._applPct(x, st);
    const tone = ["done"].includes(st.phase) ? "done" : ["attention", "error"].includes(st.phase) ? "att" : st.active ? "run" : "";
    // CD29 section 3 (John 23 Dec): Compact the status only; Balanced with its progress and time left; Detailed with
    // the programme, the power, the last cycle and its room.
    const dn = (this._ps || {}).density || "balanced";
    const ring = dn !== "compact" && pct != null;
    const line = dn === "compact" ? st.word : this._applLine(x, st);
    let more = "";
    if (dn === "detailed") {
      const S = this._hass.states;
      const prog = x.ap.program && live(S[x.ap.program]) ? this._fmtE(x.ap.program) : "";
      const last = this._lastRun(x);
      more = [prog, st.w, st.active || !last ? "" : dfT("mob.last_run", { t: this._ago(new Date(last).toISOString()) }), this._roomName(x)].filter(Boolean).map((v) => `<small>${cesc(v)}</small>`).join("");
    }
    return `<button class="apt ${tone} ${dn === "detailed" ? "dt" : ""}" data-a="appl" data-v="${cesc(`${x.floor}|${x.item.id}`)}"${ring ? ` style="--p:${pct}"` : ""}><span class="api ${ring ? "ring" : ""}">${pic ? this._applPicHtml(x) : this._applIco(x)}</span><b>${cesc(x.name)}</b><small>${cesc(line)}</small>${more}</button>`;
  },

  /** The place's name: the property's, else the home's. */
  _placeName(m) {
    return (m && m.prop && m.prop.name) || this._homeName();
  },

  /** The floors as a building, for the navigation: the house's levels (top first; plans on
   * one level together), the site plan under them, then each other building and the plans outside the property
   * (each after a divider: sep). Without a property: one group, the card's floors in their order. */
  _navGroups(m) {
    if (!m.prop) return [{ key: "", sep: false, name: "", levels: m.floors.map((q) => [q]) }];
    const keys = ["house", "site"];
    for (const q of m.floors) if (!keys.includes(q.grp) && q.grp !== "view") keys.push(q.grp);
    if (m.floors.some((q) => q.grp === "view")) keys.push("view"); // Views last
    return keys.map((key) => {
      const levels = [];
      for (const q of m.floors.filter((x) => x.grp === key)) {
        const same = Number.isFinite(q.level) ? levels.find((l) => l[0].level === q.level) : null;
        if (same) same.push(q);
        else levels.push([q]);
      }
      return { key, sep: key !== "house" && key !== "site", name: key.startsWith("b:") ? key.slice(2) : key === "view" ? dfT("floor.views") : "", levels };
    }).filter((g) => g.levels.length);
  },

  /** #77: the home's own name (HA → Settings → General), else "Home". */
  _homeName() {
    const n = String((this._hass.config && this._hass.config.location_name) || "").trim();
    return n && n.toLowerCase() !== "home" ? n : dfT("mob.home");
  },

  /** #85: Control: every overlay as a rich tile (the same tiles as Home control), all devices, a 2-column grid. */
  _ctlPage(m) {
    const all = `<button class="ot" data-a="tab" data-v="devices" style="--c:#8a8f98"><span class="oti"><ha-icon icon="mdi:devices"></ha-icon></span><b>${dfT("mob.all_devices")}</b><small>${cesc(dfT("mob.n_devices", { n: m.items.length }))}</small></button>`;
    const appls = m.items.filter((x) => x.ap);
    const ap = appls.length ? `<button class="ot" data-a="ovs" data-v="appl" style="--c:#26a69a"><span class="oti"><ha-icon icon="mdi:washing-machine"></ha-icon></span><b>${dfT("mob.appliances")}</b><small>${cesc(appls.filter((x) => x.h._applState(x.ap).active).length ? dfT("mob.n_on", { n: appls.filter((x) => x.h._applState(x.ap).active).length }) : dfT("mob.quiet"))}</small></button>` : "";
    return `<header class="hd"><div class="grow"><div class="h1">${dfT("mob.control")}</div><div class="sub">${cesc(this._homeName())}</div></div></header><div class="ctlgrid">${this._ovTiles(m)}${ap}${all}</div>`;
  },

  /** CD29 (John 23 Dec 12:04): a room tile by the personal density, each built around a need. Compact "What needs
   *  my attention?" (warnings, who is there as a count); Balanced "What is happening?" (warnings, lights on, open
   *  doors and windows; readings and who is there in one row under the name); Detailed "What exactly is happening?"
   *  (John's picture: one wide tile with everything). Warnings are never hidden; counts are the same in each. */
  _tile(m, r) {
    const dn = (this._ps || {}).density || "balanced";
    const fx = this._roomFacts(m, r);
    const open = `<button class="rt ${dn === "detailed" ? "dt" : ""}" data-a="room" data-v="${cesc(`${r.floor}|${r.id}`)}">`;
    const icon = `<span class="rti"><ha-icon icon="${cesc(r.icon)}"></ha-icon></span>`;
    if (dn === "detailed") return `${open}${this._tileDetailed(r, fx, icon)}</button>`;
    const bd = this._badgeCols(fx.badges.filter((x) => x.warn || dn !== "compact"), dn === "compact" ? 2 : 3);
    const ppl = fx.people;
    let line = "";
    if (dn === "compact") line = ppl.length ? `<span class="pcnt"><ha-icon icon="mdi:account-group-outline"></ha-icon>${ppl.length}</span>` : "";
    else {
      const vals = [r.temp != null ? `${r.temp}°` : "", r.hum != null ? `${Math.round(r.hum)}%` : ""].filter(Boolean).join(" · ");
      line = `${cesc(vals)}${ppl.length ? `<span class="avs">${this._avs(ppl, 3)}</span>` : ""}`;
    }
    return `${open}${icon}${bd}<b>${cesc(r.name)}</b>${line ? `<small>${line}</small>` : ""}</button>`;
  },

  /** What a room has to say, for its tile in every density (CD29). Warnings first: an opening set to alert and the
   *  alarm (red), offline, a low battery or a device problem, air not good (amber). Then lights on and the open doors
   *  and windows that are not an alert. */
  _roomFacts(m, r) {
    const f = m.floors.find((q) => q.id === r.floor);
    const S = this._hass.states;
    const alertSet = new Set(r.items.flatMap((x) => x.alertOpen));
    const opens = [...new Set(r.items.flatMap((x) => x.open))];
    const alarm = r.items.reduce((t, x) => t + x.alarm.length, 0);
    const lights = this._overlayList(f).includes("lights") ? this._members("lights", r.items).filter((x) => x.on).length : r.lightsOn;
    const kind = (e) => {
      const dc = ((S[e] || {}).attributes || {}).device_class || "";
      return /window/.test(dc) ? "win" : /door|garage|gate/.test(dc) ? "door" : "other";
    };
    const C = DFM_OVC;
    const red = "var(--dfm-red)";
    const amber = "var(--dfm-amber)";
    const badges = [];
    const nAl = opens.filter((e) => alertSet.has(e)).length;
    if (alarm) badges.push({ warn: true, c: red, icon: "mdi:alarm-light", v: alarm });
    if (nAl) badges.push({ warn: true, c: red, icon: "mdi:door-open", v: nAl });
    if (r.offline) badges.push({ warn: true, c: amber, icon: "mdi:lan-disconnect", v: r.offline });
    if (r.low + r.warns) badges.push({ warn: true, c: amber, icon: r.low ? "mdi:battery-alert-variant-outline" : "mdi:alert-outline", v: r.low + r.warns });
    if (r.airR) badges.push({ warn: true, c: r.airR > 1 ? red : amber, icon: "mdi:air-filter", v: "" });
    if (lights) badges.push({ c: C.lights, icon: "mdi:lightbulb-outline", v: lights });
    if (opens.length - nAl) badges.push({ c: C.security, icon: "mdi:door-open", v: opens.length - nAl });
    // the Detailed tile's words for the same things
    const chips = [];
    for (const k of ["win", "door", "other"]) {
      const list = opens.filter((e) => kind(e) === k);
      if (!list.length) continue;
      const key = { win: "mob.n_win_open", door: "mob.n_door_open", other: "mob.open_n" }[k];
      chips.push({ c: list.some((e) => alertSet.has(e)) ? red : C.security, icon: k === "win" ? "mdi:window-open-variant" : "mdi:door-open", t: dfT(key, { n: list.length }) });
    }
    if (alarm) chips.unshift({ c: red, icon: "mdi:alarm-light", t: dfT("mob.alert") });
    if (r.offline) chips.push({ c: amber, icon: "mdi:lan-disconnect", t: dfT("mob.n_offline", { n: r.offline }) });
    if (r.low) chips.push({ c: amber, icon: "mdi:battery-alert-variant-outline", t: dfT("mob.n_low", { n: r.low }) });
    if (r.warns) chips.push({ c: amber, icon: "mdi:alert-outline", t: dfT("mob.n_warn", { n: r.warns }) });
    if (lights) chips.push({ c: C.lights, icon: "mdi:lightbulb-outline", t: dfT("mob.lights_on", { n: lights }) });
    const people = r.people.map((p) => m.people.find((q) => q.entity === p.entity) || p);
    return { badges, chips, people, appl: r.items.filter((x) => x.ap && x.on) };
  },

  /** Badges in columns from the right, `per` to a column (John 12:12: "right column up to 2-3 icons and if more move
   *  to a second column to the left"); never over the room's icon (CD24). */
  _badgeCols(list, per) {
    if (!list.length) return "";
    const cols = [];
    for (let i = 0; i < list.length; i += per) cols.push(`<span class="bcol">${list.slice(i, i + per).map((x) => this._badge1(x)).join("")}</span>`);
    return `<span class="bds">${cols.join("")}</span>`;
  },

  _badge1(x) {
    return `<b class="tb2" style="--c:${x.c}"><ha-icon icon="${x.icon}"></ha-icon>${x.v !== "" ? cesc(String(x.v)) : ""}</b>`;
  },

  /** People as small round pictures (or their first letter), at most `max` and "+n". */
  _avs(ppl, max) {
    const hue = (p) => [...String(p.entity || p.name || "")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
    const one = (p) => `<i class="av1" style="background:hsl(${hue(p)} 55% 52%)">${p.pic ? `<img src="${cesc(p.pic)}" alt="">` : cesc(String(p.name || p.entity || "?").replace(/^person\./, "").slice(0, 1).toUpperCase())}</i>`;
    return ppl.slice(0, max).map(one).join("") + (ppl.length > max ? `<i class="av1 more">+${ppl.length - max}</i>` : "");
  },

  /** CD29 Detailed (John's picture): name with the devices and the area; the readings, the air and the power; the
   *  openings, warnings and lights in words; who is there, by name, and the appliances running. */
  _tileDetailed(r, fx, icon) {
    const meta = [dfT("mob.n_devices", { n: r.items.length }), r.ar && r.ar.area_m2 ? `${r.ar.area_m2} m²` : ""].filter(Boolean).join(" · ");
    const rd = [];
    if (r.temp != null) rd.push(`<span><ha-icon icon="mdi:thermometer"></ha-icon>${r.temp}°</span>`);
    if (r.hum != null) rd.push(`<span><ha-icon icon="mdi:water-percent"></ha-icon>${Math.round(r.hum)}%</span>`);
    if (r.airR != null) rd.push(`<span class="chp" style="--c:${["#2e9d5b", "var(--dfm-amber)", "var(--dfm-red)"][r.airR]}"><ha-icon icon="mdi:air-filter"></ha-icon>${cesc(this._airTxt(r.airR))}</span>`);
    if (r.power >= 1) rd.push(`<span><ha-icon icon="mdi:lightning-bolt"></ha-icon>${cesc(fmtW(r.power))}</span>`);
    const chips = fx.chips.map((x) => `<span class="chp" style="--c:${x.c}"><ha-icon icon="${x.icon}"></ha-icon>${cesc(x.t)}</span>`).join("");
    // John 12:54: no names on any tile, the avatars say who (the name on a long press)
    const ppl = fx.people.map((p) => `<span class="pn" title="${cesc(p.name || "")}">${this._avs([p], 1)}</span>`).join("");
    const ap = fx.appl.map((x) => `<span class="pn"><ha-icon icon="mdi:play-circle-outline"></ha-icon>${cesc(x.name)} · ${cesc(dfT("appl.running").toLowerCase())}</span>`).join("");
    return `<span class="dth">${icon}<b>${cesc(r.name)}</b><small>${cesc(meta)}</small></span>${rd.length ? `<span class="dtr">${rd.join("")}</span>` : ""}${chips ? `<span class="dtc">${chips}</span>` : ""}${ppl || ap ? `<span class="dtp">${ppl}${ppl && ap ? '<i class="vsep"></i>' : ""}${ap}</span>` : ""}`;
  },

  /** #60: "Home control": one big tile per overlay; a tap opens its sheet. */
  _ovTiles(m) {
    const f = m.floors.find((q) => q.id === this._s.floor);
    const ovs = this._overlayList(f).filter((o) => o !== "live" && o !== "plan");
    if (m.people.length && !ovs.includes("people")) ovs.unshift("people");
    const dn = (this._ps || {}).density || "balanced";
    const tiles = ovs.map((o) => {
      // CD29 (John 23 Dec 12:04, section 2): the tile's line by the personal density
      const dt = this._ovDense(o, m, dn);
      const t = dt ? dt.t : o === "people" ? dfT("mob.k_of_n_home", { k: m.people.filter((p) => p.home).length, n: m.people.length }) : this._sum(o, m.items, true);
      let body = dt ? dt.body || "" : "";
      if (!dt && o === "people") body = `<span class="pchips">${m.people.slice(0, 4).map((p) => `<span class="pc ${p.home ? "home" : ""}"><span class="av">${p.pic ? `<img src="${cesc(p.pic)}" alt="">` : cesc(p.name.slice(0, 1))}</span>${cesc(p.name.split(" ")[0])}</span>`).join("")}${m.people.length > 4 ? `<span class="pc">+${m.people.length - 4}</span>` : ""}</span>`;
      if (o === "energy" && dn === "detailed") {
        const rs = m.rooms.filter((r) => r.power >= 1).sort((a, b) => b.power - a.power).slice(0, 3);
        const max = rs.length ? rs[0].power : 1;
        body += `<span class="bars">${rs.map((r) => `<span class="bar1"><span>${cesc(r.name)}</span><small>${cesc(fmtW(r.power))}</small><i style="width:${Math.max(4, (r.power / max) * 100).toFixed(0)}%"></i></span>`).join("")}</span>`;
      }
      const quiet = !t || [dfT("mob.all_off"), dfT("mob.all_closed"), dfT("mob.all_online"), dfT("mob.all_fine"), dfT("mob.quiet")].includes(t);
      const att = o === "security" && /\d/.test(t);
      return `<button class="ot ${quiet ? "quiet" : ""} ${att ? "att" : ""}" data-a="ovs" data-v="${cesc(o)}" style="--c:${DFM_OVC[o] || "#8a8f98"}"><span class="oti"><ha-icon icon="${cesc(o === "people" ? OVERLAYS.people.icon : this._ovIcon(o, f))}"></ha-icon></span><b>${cesc(o === "people" ? OVERLAYS.people.label : this._ovLabel(o, f))}</b><small>${cesc(t || "")}</small>${body}</button>`;
    });
    return tiles.sort((a, b) => Number(a.includes(" quiet ")) - Number(b.includes(" quiet "))).join("");
  },

  /** CD29 section 2 (John 23 Dec): what a Home control tile says in each density. Compact: the one number;
   *  Balanced: the number and the next fact; Detailed: the breakdown. null: the tile as before (overlays of one's own). */
  _ovDense(o, m, dn) {
    const C = dn === "compact";
    const D = dn === "detailed";
    const mem = this._members(o, m.items);
    const n = (f) => mem.filter(f).length;
    const join = (...a) => a.filter(Boolean).join(" · ");
    const lines = (a) => (a.length ? `<span class="otl">${a.map((x) => `<span>${cesc(x)}</span>`).join("")}</span>` : "");
    if (o === "people") {
      const home = m.people.filter((p) => p.home);
      const t = dfT("mob.n_home", { n: home.length });
      if (C) return { t };
      // John 12:27 / 12:28: Balanced: the avatars top right, one under the other like a room tile's badges; more
      // than 3 start a second column to the left (at most 6, then "+n" in the last place)
      if (!D) {
        if (!home.length) return { t };
        const shown = home.length > 6 ? home.slice(0, 5) : home;
        const cells = shown.map((p) => this._avs([p], 1));
        if (home.length > 6) cells.push(`<i class="av1 more">+${home.length - 5}</i>`);
        const cols = [];
        for (let i = 0; i < cells.length; i += 3) cols.push(`<span class="acol">${cells.slice(i, i + 3).join("")}</span>`);
        return { t, body: `<span class="avs tr">${cols.join("")}</span>` };
      }
      return { t, body: `<span class="otl">${m.people.map((p) => `<span class="pn" title="${cesc(p.name)}">${this._avs([p], 1)}${cesc(p.room ? p.room.name : p.home ? dfT("mob.home") : dfT("mob.away"))}</span>`).join("")}</span>` };
    }
    if (o === "lights") {
      const k = n((x) => x.on);
      if (!mem.length) return null;
      if (C) return { t: k ? dfT("mob.n_on", { n: k }) : dfT("mob.all_off") };
      const t = dfT("mob.k_of_n_on", { k, n: mem.length });
      if (!D) return { t };
      const rs = m.rooms.map((r) => [r.name, this._members("lights", r.items).filter((x) => x.on).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
      return { t, body: lines(rs.slice(0, 4).map(([nm, c]) => `${nm} · ${c}`)) };
    }
    if (o === "comfort") {
      const ts = mem.flatMap((x) => x.temps);
      const hs = mem.flatMap((x) => x.hums);
      const t0 = dfmAvg(ts);
      const h0 = dfmAvg(hs);
      if (t0 == null && h0 == null) return null;
      if (C) return { t: t0 != null ? `${t0}°` : `${Math.round(h0)}%` };
      if (!D) return { t: join(t0 != null ? `${t0}°` : "", h0 != null ? `${Math.round(h0)}%` : "") };
      const rng = (a, u, r) => (a.length ? (Math.min(...a) === Math.max(...a) ? `${r(a[0])}${u}` : `${r(Math.min(...a))}–${r(Math.max(...a))}${u}`) : "");
      const one = (v) => Math.round(v * 10) / 10;
      const ex = [...mem.filter((x) => x.lk === "climate" && x.on).map((x) => `${x.name} · ${this._stateTxt(x)}`), ...m.rooms.filter((r) => r.airR).map((r) => `${r.name} · ${this._airTxt(r.airR)}`)];
      return { t: join(rng(ts, "°", one), rng(hs, "%", Math.round)), body: lines(ex.slice(0, 3)) };
    }
    if (o === "security") {
      const opens = [...new Set(mem.flatMap((x) => x.open))];
      const al = n((x) => x.alarm.length);
      const acp = Object.keys(this._hass.states).find((e) => e.startsWith("alarm_control_panel.") && live(this._hass.states[e]));
      const panel = acp ? this._fmtE(acp) : "";
      const main = al ? dfT("mob.alert") : opens.length ? dfT("mob.open_n", { n: opens.length }) : dfT("mob.all_closed");
      if (C) return { t: main };
      if (!D) return { t: join(main, panel) };
      const S = this._hass.states;
      const dc = (e) => ((S[e] || {}).attributes || {}).device_class || "";
      const w = opens.filter((e) => /window/.test(dc(e))).length;
      const d = opens.filter((e) => /door|garage|gate/.test(dc(e))).length;
      const by = [w ? dfT("mob.n_win_open", { n: w }) : "", d ? dfT("mob.n_door_open", { n: d }) : "", opens.length - w - d ? dfT("mob.open_n", { n: opens.length - w - d }) : ""].filter(Boolean);
      return { t: al ? dfT("mob.alert") : by.length ? by.join(" · ") : dfT("mob.all_closed"), body: panel ? lines([`${dfT("mob.alarm_panel")} · ${panel}`]) : "" };
    }
    if (o === "health") {
      const off = n((x) => x.offline);
      const low = n((x) => x.battery != null && x.battery <= 15);
      const wr = n((x) => x.warn.length);
      const all = off + low + wr;
      if (C) return { t: all ? dfT("mob.n_issues", { n: all }) : dfT("mob.all_fine") };
      const parts = [off ? dfT("mob.n_offline", { n: off }) : "", low ? dfT("mob.n_low", { n: low }) : "", wr ? dfT("mob.n_warn", { n: wr }) : ""].filter(Boolean);
      if (!D) return { t: parts.length ? parts.join(" · ") : dfT("mob.all_fine") };
      return { t: all ? dfT("mob.n_issues", { n: all }) : dfT("mob.all_fine"), body: lines(parts) };
    }
    if (o === "network") {
      if (!mem.length) return null;
      const off = n((x) => x.offline);
      if (C) return { t: off ? dfT("mob.n_offline", { n: off }) : dfT("mob.all_online") };
      const t = dfT("mob.k_of_n_online", { k: mem.length - off, n: mem.length });
      if (!D) return { t };
      return { t, body: lines(mem.filter((x) => x.offline).slice(0, 3).map((x) => `${x.name} · ${dfT("mob.offline")}`)) };
    }
    if (o === "cleaning") {
      const r = mem.find((x) => x.on) || mem[0];
      if (!r) return null;
      const st = this._stateTxt(r);
      if (C) return { t: st };
      const bat = r.battery != null ? dfT("mob.battery", { n: Math.round(r.battery) }) : "";
      const at = r.st && r.st.attributes ? r.st.attributes.current_room || r.st.attributes.room || "" : "";
      if (!D) return { t: join(st, r.on ? "" : bat) };
      return { t: join(r.name, st), body: lines([at ? String(at) : "", bat].filter(Boolean)) };
    }
    if (o === "energy") {
      // John 23 Dec 13:54 / 13:55: the tile was empty while its sheet listed readings. It now counts what the sheet
      // shows (every device with a power reading, not only the Energy overlay's own markers); Balanced adds what is
      // using power now: the two biggest, by name.
      const meas = m.items.filter((x) => x.power != null);
      if (!meas.length) return null;
      const w = meas.reduce((t, x) => t + (x.power || 0), 0);
      const S = this._hass.states;
      const day = [...new Set(meas.flatMap((x) => x.ents))].filter((e) => S[e] && /kwh/i.test(S[e].attributes.unit_of_measurement || "") && /today|daily|_day/.test(e) && num(S[e].state));
      const kwh = day.reduce((t, e) => t + Number(S[e].state), 0);
      // CD49 (John 23 Dec 15:21): with a house meter in Home Assistant's Energy settings, the first line is the house
      // ("345 W house", one line); without one, the devices on the plan, as before
      const house = this._houseW();
      if (C) return { t: fmtW(house != null ? house : w) };
      const t = house != null ? dfT("mob.w_house", { w: fmtW(house) }) : fmtW(w);
      const today = day.length ? dfT("mob.today", { v: fmtKwh(kwh) }) : "";
      const top = meas.filter((x) => x.power >= 1).sort((a, b) => b.power - a.power);
      if (D) return { t, body: lines([today, house != null ? dfT("mob.on_plan", { w: fmtW(w) }) : ""].filter(Boolean)) };
      return { t, body: lines(top.slice(0, 2).map((x) => `${x.name} · ${fmtW(x.power)}`)) };
    }
    return null;
  },

  /** CD49: the house's power now, from Home Assistant's Energy settings (the grid's live power sensor, every grid
   *  source together), as the Floorplan card's Energy overlay reads them; asked again every 5 minutes. null: none. */
  _houseW() {
    const now = Date.now();
    if (!this._ePrefsAt || now - this._ePrefsAt > 300000) {
      this._ePrefsAt = now;
      try {
        this._hass.callWS({ type: "energy/get_prefs" }).then((p) => {
          const rates = (p.energy_sources || []).filter((s) => s.type === "grid").flatMap((s) => [s.stat_rate, ...(s.flow_from || []).map((f) => f.stat_rate)]).filter((e) => e && String(e).includes("."));
          const was = (this._eRates || []).join();
          this._eRates = [...new Set(rates)];
          if (this._eRates.join() !== was) this._kick(true);
        }).catch(() => (this._eRates = []));
      } catch (_e) {
        this._eRates = [];
      }
    }
    const vals = (this._eRates || []).map((e) => powerW(this._hass.states[e])).filter((v) => v != null);
    if (this._watch) for (const e of this._eRates || []) this._watch.add(e);
    return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
  },

  /** #41 / #76: a room's devices by kind: one card per group (header inside, flat rows), each folds; Lights has
   *  the room's master switch like the Lights sheet. */
  _roomGroups(r) {
    const gfold = lsGet("dfm_gfold") || {};
    return DFM_GROUPS.map((g) => {
      // 0.15.8 / 0.15.9: Security shows every live camera of the room, whatever its device's type (a tablet stays in
      // Other, its camera shows here), as the same picture tiles as the Cameras section; read from the camera entity.
      const camOf = (x) => !x.ents.some((e) => ["vacuum", "lawn_mower"].includes(domainOf(e))) && x.ents.find((e) => domainOf(e) === "camera" && live(this._hass.states[e]) && !dfcHidden(e));
      const cams = g !== "security" ? [] : r.items.map((x) => ({ x, cam: camOf(x) })).filter((c) => c.cam);
      const list = r.items.filter((x) => x.g === g && !(g === "security" && domainOf(x.lead) === "camera" && camOf(x))).sort((a, b) => b.attention - a.attention || Number(b.on) - Number(a.on) || a.name.localeCompare(b.name, dfLocale()));
      const tiles = cams.length ? `<div class="gridw rcams">${cams.map((c) => this._camTile(null, c)).join("")}</div>` : "";
      if (!list.length && !tiles) return "";
      const sum = g === "lights" ? "" : this._sum(DFM_GOV[g] === "live" ? "live" : DFM_GOV[g], list) || "";
      const tg = g === "lights" ? list.filter((x) => x.st && DFM_TOGGLE.has(domainOf(x.lead)) && !x.offline) : [];
      const onN = tg.filter((x) => x.on).length;
      const master = tg.length ? `<button class="rmaster ${onN ? "on" : ""}" data-a="rmaster" data-v="${cesc(tg.map((x) => x.lead).join(","))}" data-on="${onN ? 1 : 0}">${onN}/${tg.length}<i></i></button>` : "";
      const fo = !!gfold[g];
      return `<section class="rcard gcard ${fo ? "folded" : ""}"><div class="rch" data-a="gfold" data-v="${g}"><span class="rtile gi g-${g}"><ha-icon icon="${DFM_GICON[g]}"></ha-icon></span><b>${dfmGroupLabel(g)}</b><span class="gs">${cesc(sum)}</span>${master}<span class="go"><ha-icon icon="mdi:chevron-${fo ? "right" : "down"}"></ha-icon></span></div>${fo ? "" : tiles + list.map((x) => this._row(x)).join("") + (g === "comfort" ? this._tbRow(r) : "")}</section>`;
    }).join("");
  },

  /** TB18: under a room's thermometers: its thermal behaviour in short, opening the room profile. Not in rooms
   *  that can have no results (no thermometer, or no heating, AC or door to go by). */
  _tbRow(r) {
    const f = this._m.floors.find((q) => q.id === r.floor);
    if (!f) return "";
    const C = (this._tbC = this._tbC || {}), c = C[f.id] || (C[f.id] = { t: 0, d: null });
    if (!c.busy && Date.now() - c.t > 600000) {
      c.busy = true;
      this._hass.callWS({ type: "device_floorplan/thermal", plan_id: f.id }).then((d) => (c.d = d.busy ? null : d)).catch(() => {}).finally(() => { c.busy = false; c.t = Date.now() - (c.d ? 0 : 590000); this._kick(true); });
    }
    if (!c.d) return "";
    const d = c.d, res = d.rooms[r.id] || {}, o = d.outside.value;
    if (!res.can) return "";
    const cool = dfTbSeasons([res], o, d.unit).first === "cool";
    // of the outside range nearest to now that has a number
    const near = (k) => { const q = (res[k] || []).filter((x) => x.v != null); return q.sort((x, y) => Math.abs(x.key + d.step / 2 - (o ?? 0)) - Math.abs(y.key + d.step / 2 - (o ?? 0)))[0]; };
    const dn = cool ? dfTbPick(res, "c") : near("d"), up = cool ? near("u") : dfTbPick(res, "w");
    const n = (x) => `${dfTbNum(Math.abs(x.v), { coarse: res.coarse })}°`;
    const txt = [dn && dn.v != null ? dfT("tb.row_cools", { v: n(dn) }) : "", up && up.v != null ? dfT("tb.row_warms", { v: n(up) }) : ""].filter(Boolean).join(" · ") || dfT("tb.not_yet");
    return `<div class="row" data-a="tb" data-v="${cesc(r.id)}" data-n="${cesc(r.name)}"><span class="tile"><ha-icon icon="mdi:home-thermometer-outline"></ha-icon></span><span class="txt"><span class="nm"><span class="t">${dfT("tb.thermal")}</span></span><span class="sub">${cesc(txt)}</span></span><ha-icon class="chev" icon="mdi:chevron-right"></ha-icon></div>`;
  },

  _roomPage(m) {
    const s = this._s;
    const f = m.floors.find((q) => q.id === s.floor);
    const r = m.rooms.find((q) => q.id === s.room && q.floor === f.id);
    const folded = !!lsGet("dfm_fold");
    const groups = this._roomGroups(r);
    // #33 / #42: one plan band (a third of the screen), the room centred, controls floating on it.
    const foldBtn = `<button class="fold ${folded ? "off" : ""}" data-a="fold" aria-label="${folded ? dfT("mob.show_plan") : dfT("mob.hide")}"><ha-icon icon="mdi:chevron-${folded ? "down" : "up"}"></ha-icon></button>`;
    const band = folded ? "" : `<div class="cut" data-swipe="room">${this._slot(f.id, "live", r.id, "room")}
        <button class="nav l" data-a="step" data-z="room" data-v="-1" aria-label="${dfT("mob.prev_room")}"><ha-icon icon="mdi:chevron-left"></ha-icon></button>
        <button class="nav r" data-a="step" data-z="room" data-v="1" aria-label="${dfT("mob.next_room")}"><ha-icon icon="mdi:chevron-right"></ha-icon></button>${foldBtn}</div>`;
    return `<header class="hd room"><div class="grow"><div class="h1">${cesc(r.name)}</div><div class="sub">${r.airR != null ? this._airDot(r.airR) : ""}${cesc([this._vals(r), r.airR != null ? this._airTxt(r.airR) : "", r.ar && r.ar.area_m2 ? `${r.ar.area_m2}\u00a0m²` : ""].filter(Boolean).join(" · "))}</div></div>${this._thumb(f, r.id)}${folded ? foldBtn : ""}</header>
      ${band}
      ${groups || `<div class="none">${dfT("mob.nothing")}</div>`}`;
  },

  _devPage(m) {
    const q = String(this._q || "").trim().toLowerCase();
    const list = m.items.filter((x) => !q || x.name.toLowerCase().includes(q) || this._roomName(x).toLowerCase().includes(q));
    const by = new Map();
    for (const x of list) {
      const k = x.room ? `${x.floor}|${x.room}` : `${x.floor}|`;
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(x);
    }
    const sec = [...by.entries()].map(([k, xs]) => {
      const [fid, rid] = k.split("|");
      const f = m.floors.find((z) => z.id === fid);
      const r = rid && m.rooms.find((z) => z.id === rid && z.floor === fid);
      const title = r ? `${r.name}${m.floors.length > 1 ? ` · ${f.name}` : ""}` : `${dfT("mob.no_room")}${m.floors.length > 1 ? ` · ${f.name}` : ""}`;
      return `<section><h2>${cesc(title)}<span class="gs">${xs.length}</span></h2>${xs.sort((a, b) => a.name.localeCompare(b.name, dfLocale())).map((x) => this._row(x)).join("")}</section>`;
    }).join("");
    return `<header class="hd"><div class="grow"><div class="h1">${dfT("mob.devices")}</div><div class="sub">${dfT("mob.n_devices", { n: m.items.length })}</div></div></header>
      <div class="search"><ha-icon icon="mdi:magnify"></ha-icon><input data-a="q" type="search" value="${cesc(this._q || "")}" placeholder="${dfT("mob.search")}"></div>${sec || `<div class="none">${dfT("mob.nothing")}</div>`}`;
  },

  _pplPage(m) {
    return `<header class="hd"><div class="grow"><div class="h1">${dfT("mob.people")}</div><div class="sub">${dfT("mob.n_home", { n: m.people.filter((p) => p.home).length })}</div></div></header><div class="list">${this._peopleHtml(m.people)}</div>`;
  },
});
