import { dfClock, dfH12, dfLocale, dfT } from "./../i18n/i18n.js";
import { cesc, entName } from "./00-head.js";
import { DeviceFloorplanCard } from "./03-devicefloorplancard.js";
import { kindOf } from "./02-night-look.js";
/* Thermal behaviour (claude/DECISIONS-DF-THERMAL.md, TB1-TB24; design claude/DESIGN-DF-THERMAL-BEHAVIOUR-V1.md): Comfort →
 * Layers → Thermal behaviour. Each room coloured by how much it cools without heating, warms with heating, cools with AC or
 * warms up without it, and the room profile (one day and the results). Every number comes from the server (thermal.py);
 * here it is only shown. The Mobile card shows the same room profile in a sheet (never the coloured plan, TB18). */
const TB_KINDS = {
  d: { season: "heat", col: "61,155,247", label: "tb.cools_down", what: "tb.what_d", title: "tb.t_d" },
  w: { season: "heat", col: "255,126,62", label: "tb.warms_up", what: "tb.what_w", title: "tb.t_w" },
  c: { season: "cool", col: "61,155,247", label: "tb.cools_ac", what: "tb.what_c", title: "tb.t_c" },
  u: { season: "cool", col: "255,126,62", label: "tb.warms_no_ac", what: "tb.what_u", title: "tb.t_u" },
};
const TB_RANGED = { d: 1, u: 1 }; // by the outside temperature; the others by what heats or cools

/** "17.3" / "−0.5" in the user's number format. sign: always + or −; coarse: whole degrees (TB21). */
function dfTbNum(v, { sign = false, coarse = false, dec = null } = {}) {
  const n = coarse ? Math.round(v) : Math.round(v * 10) / 10;
  const o = { minimumFractionDigits: dec ?? (coarse ? 0 : 1), maximumFractionDigits: dec ?? (coarse ? 0 : 1) };
  let t = String(Math.abs(n));
  try {
    t = Math.abs(n).toLocaleString(dfLocale(), o);
  } catch (_e) {
    /* as it is */
  }
  return `${n < 0 ? "−" : sign && n > 0 ? "+" : ""}${t}`;
}
/** "3 h 41 min" */
function dfTbDur(sec) {
  const m = Math.round(sec / 60), h = Math.floor(m / 60);
  return h ? (m % 60 ? dfT("tb.h_min", { h, m: m % 60 }) : dfT("unit.h", { n: h })) : dfT("unit.min", { n: m });
}
const dfTbRange = (k, step) => `${dfTbNum(k, { dec: 0 })}–${dfTbNum(k + step, { dec: 0 })}`;
/** What heats or cools, in words: Central heating, AC, both, or a heater's own name. */
const dfTbSrc = (s) => s.split("+").sort((a, b) => (a === "ac") - (b === "ac")).map((x) => (x === "ac" ? dfT("tb.ac") : x === "central" ? dfT("tb.central") : x.replace(/^n:/, "").replace(/#\w+$/, ""))).join(" + ");
/** An open door or window in words: its own name; in its own room by its kind. the = inside a sentence. */
function dfTbOp(o, area, the) {
  if (o.nm) return o.nm;
  const kind = o.k === "window" ? "window" : o.k === "door" ? (o.mo === "sliding" ? "sliding" : "door") : null;
  return kind && o.room === area ? dfT(`tb.${the ? "the_" : ""}${kind}`) : o.name || dfT("tb.door");
}
/** The one number the plan and the lists show for a kind: of the range (d, u), else of what was used most (w, c). */
function dfTbPick(res, k, range) {
  const rows = (res && res[k]) || [];
  if (TB_RANGED[k]) return rows.find((x) => x.key === range) || null;
  return rows.filter((x) => x.v != null).sort((a, b) => b.n - a.n)[0] || rows[0] || null;
}
/** Which kinds of history there are, and the one to start on (TB22): by the outside temperature when there are both. */
function dfTbSeasons(rooms, outside, unit) {
  const has = (ks, least) => rooms.some((r) => ks.some((k) => (r[k] || []).some((x) => (least ? x.v != null : x.n))));
  const cool = has(["c"], true), heat = has(["d", "w"], false) || !cool;
  const warm = outside != null && outside >= (/F/.test(unit) ? 72 : 22);
  return { heat, cool, first: heat && cool ? (warm ? "cool" : "heat") : cool ? "cool" : "heat" };
}

/** The room profile's content (TB11, TB12; pictures room-profile-master-bedroom.png, room-profile-outside.png). */
function dfTbProfile(d) {
  if (!d) return `<div class="tbwait">${dfT("tb.reading")}</div>`;
  if (d.err) return `<div class="tbwait">${dfT("tb.no_answer")}</div>`;
  const u = d.unit, out = d.outside || {};
  const big = (v, cls, sub) => `<div class="tbnow ${cls}"><i></i><span><b>${v == null ? "—" : `${dfTbNum(v)} ${cesc(u)}`}</b><small>${cesc(sub)}</small></span></div>`;
  const head = `<div class="tbtop">${big(d.now, "r", dfT("tb.room"))}${big(out.value, "o", [dfT("tb.outside"), out.name].filter(Boolean).join(" · "))}</div>`;
  let day = d.day;
  try {
    day = new Date(`${d.day}T12:00:00`).toLocaleDateString(dfLocale(), { day: "numeric", month: "long" });
  } catch (_e) {
    /* the date as it came */
  }
  const nav = `<div class="tbday"><button data-tbday="-1" ${d.day <= d.oldest ? "disabled" : ""} aria-label="${dfT("tb.prev_day")}">‹</button><b>${cesc(day)}</b><button data-tbday="1" ${d.day >= d.today ? "disabled" : ""} aria-label="${dfT("tb.next_day")}">›</button></div>`;
  const noT = !d.room.length && d.now == null;
  const bad = noT && d.bad.length ? `<div class="tbbad"><p>${dfT("tb.no_temp")}</p>${d.bad.map((b) => `<div class="tbr"><span>${cesc(b.name)}</span><b>${b.stuck ? cesc(dfT("tb.stuck_at", { v: `${dfTbNum(b.stuck.v)}°` })) : dfT("offline")}</b></div>`).join("")}<button class="more" data-tbhealth="1">${dfT("tb.show_health")} ›</button></div>` : "";
  const chart = dfTbChart(d);
  const ins = d.insight && dfTbInsight(d);
  const tip = ins ? `<div class="tbins"><ha-icon icon="mdi:lightbulb"></ha-icon><span>${cesc(ins)}</span></div>` : "";
  const res = dfTbResults(d);
  return `${head}${bad}${chart ? nav + chart : ""}${tip && (d.insight.min ? tip : "")}<hr><h4 class="tbh">${dfT("tb.last_days", { n: d.days })}</h4>${tip && !d.insight.min ? tip : ""}${res}`;
}

/** TB10: fixed sentences only. */
function dfTbInsight(d) {
  const i = d.insight;
  if (i.min) return dfT(i.k === "cool_open" ? "tb.i_cool_open" : "tb.i_heat_open", { n: i.min, o: dfTbOp(i.op, d.area, true) });
  return dfT(i.k === "fast" ? "tb.i_fast" : "tb.i_slow");
}

function dfTbChart(d) {
  const all = [...d.room, ...d.out].map((p) => p[1]);
  if (all.length < 2) return "";
  const L = 40, R = 356, X = (s) => L + (Math.max(0, Math.min(d.len, s)) / d.len) * (R - L);
  const hi = Math.max(...all) + 0.9, lo = Math.min(...all) - 0.9, T = 6, H = 123, Y = (v) => T + ((hi - v) / (hi - lo)) * H;
  let s = "", y = T + H;
  const f = (v) => v.toFixed(1);
  for (const v of [hi, (hi + lo) / 2, lo]) s += `<line class="g" x1="${L}" x2="${R}" y1="${f(Y(v))}" y2="${f(Y(v))}"/><text x="${L - 5}" y="${f(Y(v) + 4)}" text-anchor="end">${dfTbNum(v)}°</text>`;
  for (const [a, b] of d.open) s += `<rect class="op" x="${f(X(a))}" y="${T}" width="${f(Math.max(1, X(b) - X(a)))}" height="${H}"/>`;
  // a line breaks where there was no data for an hour
  const runs = (pts) => pts.reduce((o, p) => { const r = o[o.length - 1]; if (r && p[0] - r[r.length - 1][0] <= 3600) r.push(p); else o.push([p]); return o; }, []);
  const path = (r) => r.map((p, i) => `${i ? "L" : "M"}${f(X(p[0]))},${f(Y(p[1]))}`).join("");
  for (const r of runs(d.room)) s += `<path fill="url(#tbg)" d="${path(r)}L${f(X(r[r.length - 1][0]))},${T + H}L${f(X(r[0][0]))},${T + H}Z"/><path class="lr" d="${path(r)}"/>`;
  for (const r of runs(d.out)) s += `<path class="lo" d="${path(r)}"/>`;
  // the bands, on the same time axis, each with its total
  const sum = (sp) => sp.reduce((t, [a, b]) => t + b - a, 0);
  const band = (name, spans, col, right, gaps = []) => {
    y += 26;
    s += `<text x="${L}" y="${y}">${cesc(name)}</text><text x="${R}" y="${y}" text-anchor="end">${cesc(right)}</text><rect class="tk" x="${L}" y="${y + 5}" width="${R - L}" height="9" rx="4.5"/>`;
    for (const [a, b] of gaps) if (b - a > 1200) s += `<rect class="nd" x="${f(X(a))}" y="${y + 5}" width="${f(X(b) - X(a))}" height="9" rx="3"><title>${dfT("tb.no_data")}</title></rect>`;
    for (const [a, b] of spans) s += `<rect x="${f(X(a))}" y="${y + 5}" width="${f(Math.max(1.5, X(b) - X(a)))}" height="9" rx="${Math.min(3, Math.max(0.7, (X(b) - X(a)) / 2)).toFixed(1)}" fill="${col}"/>`;
    y += 8;
  };
  const tot = (h) => (sum(h.on) >= 60 ? dfTbDur(sum(h.on)) : sum(h.gap) > d.len / 2 ? dfT("tb.no_data") : dfT("tb.not_on"));
  for (const h of d.heat) band(d.heat.length > 1 ? dfTbSrc(h.src) : dfT("tb.heating"), h.on, "#ff7e3e", tot(h), h.gap);
  for (const h of d.cool) band(d.cool.length > 1 ? dfTbSrc(h.src) : dfT("tb.cooling"), h.on, "#3d9bf7", tot(h), h.gap);
  if (d.sun.length) band(dfT("tb.sunlight"), d.sun, "#f2c14b", dfTbDur(sum(d.sun)));
  if (d.has_openings) {
    const n = d.opened.length;
    band(dfT("tb.doors"), d.open, "#4fc3f7", !n ? dfT("tb.closed") : `${n === 1 ? dfTbOp(d.opened[0], d.area) : dfT("tb.n_opened", { n })} · ${dfTbDur(sum(d.open))}`);
  }
  let ax = "";
  y += 24;
  for (let h = 0; h <= 24; h += 6) {
    const x = L + (h / 24) * (R - L);
    if (h && h < 24) ax += `<line class="g v" x1="${f(x)}" x2="${f(x)}" y1="${T}" y2="${y - 12}"/>`;
    ax += `<text class="ax" x="${f(x)}" y="${y}" text-anchor="${h ? (h === 24 ? "end" : "middle") : "start"}">${dfH12() ? dfClock(new Date(2026, 0, 1, h), { hour: "numeric", minute: undefined }) : `${String(h).padStart(2, "0")}:00`}</text>`;
  }
  return `<svg class="tbc" viewBox="0 0 364 ${y + 4}" role="img" aria-label="${dfT("tb.room")}"><defs><linearGradient id="tbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f58b3c" stop-opacity=".34"/><stop offset="1" stop-color="#f58b3c" stop-opacity="0"/></linearGradient></defs>${ax}${s}</svg>`;
}

/** The groups of bars; the same scale in every room; a row without enough measurements says so (TB9). */
function dfTbResults(d) {
  const row = (name, n, v, k, max) => {
    const mid = v == null ? `<span class="few">${dfT("tb.only_n", { n })}</span>` : `<span class="tr"><i style="width:${Math.min(100, Math.max(3, (Math.abs(v) / max) * 100)).toFixed(0)}%;background:rgb(${TB_KINDS[k].col})"></i></span>`;
    return `<div class="tbr"><span>${cesc(name)}${v != null && n ? ` <small>${n}×</small>` : ""}</span>${mid}<b>${v == null ? "" : `${dfTbNum(v, { sign: true, coarse: d.coarse })}°`}</b></div>`;
  };
  const S = dfTbSeasons([d.res], d.outside && d.outside.value, d.unit);
  const order = S.first === "cool" ? ["c", "u", "d", "w"] : ["d", "w", "c", "u"];
  let h = "";
  for (const k of order) {
    const rows = d.res[k] || [];
    if (!rows.length || (k === "u" && !S.cool)) continue;
    h += `<div class="tbg"><h5>${dfT(TB_KINDS[k].title)}</h5>${rows.map((x) => row(TB_RANGED[k] ? dfT("tb.n_outside", { r: `${dfTbRange(x.key, d.step)}°` }) : dfTbSrc(x.key), x.n, x.v, k, d.scale[k])).join("")}</div>`;
  }
  if (d.opens.length) {
    const day = (t) => { try { return new Date(t * 1000).toLocaleDateString(dfLocale(), { day: "numeric", month: "short" }); } catch (_e) { return ""; } };
    h += `<div class="tbg"><h5>${dfT("tb.t_o")}</h5>${d.opens.map((o) => row(`${day(o.t)} · ${dfTbDur(o.e - o.t)}`, 0, o.v, "d", d.scale.d)).join("")}</div>`;
  }
  return h || `<div class="tbwait">${dfT("tb.not_yet")}</div>`;
}

const TB_CSS = `
.tbtop { display:flex; gap:18px; } .tbnow { display:flex; gap:6px; align-items:baseline; min-width:0; } .tbnow i { width:8px; height:8px; border-radius:50%; background:#f58b3c; flex:none; transform:translateY(-6px); } .tbnow.o i { background:#9aa5b1; }
.tbnow span { display:flex; flex-direction:column; min-width:0; } .tbnow b { font-size:25px; font-weight:500; line-height:1.15; white-space:nowrap; } .tbnow small { font-size:12px; color: var(--secondary-text-color); }
.tbday { display:flex; justify-content:center; align-items:center; gap:10px; margin-bottom:-6px; } .tbday b { font-size:14px; font-weight:500; min-width:110px; text-align:center; } .tbday button { border:0; background:transparent; color: var(--primary-text-color); font-size:20px; line-height:1; padding:4px 10px; cursor:pointer; } .tbday button:disabled { opacity:.3; cursor:default; }
svg.tbc { width:100%; height:auto; display:block; flex:none; } .tbc text { font-size:11.5px; fill: var(--secondary-text-color); } .tbc .g { stroke: var(--divider-color, rgba(127,127,127,.25)); stroke-width:1; } .tbc .g.v { opacity:.6; } .tbc .lr { fill:none; stroke:#f58b3c; stroke-width:2.2; stroke-linejoin:round; } .tbc .lo { fill:none; stroke:#9aa5b1; stroke-width:2; stroke-linejoin:round; }
.tbc .tk { fill: color-mix(in srgb, var(--primary-text-color) 9%, transparent); } .tbc .nd { fill: color-mix(in srgb, var(--primary-text-color) 22%, transparent); } .tbc .op { fill: rgba(61,155,247,.2); }
.tbins { display:flex; gap:12px; align-items:flex-start; padding:10px 14px; border-radius:12px; background: color-mix(in srgb, var(--primary-text-color) 7%, transparent); font-size:14px; line-height:1.4; } .tbins ha-icon { --mdc-icon-size:19px; color: var(--secondary-text-color); flex:none; margin-top:1px; }
.tbprof { display:flex; flex-direction:column; gap:14px; } .tbprof hr { width:100%; border:0; border-top:1px solid var(--divider-color, rgba(127,127,127,.3)); margin:2px 0 0; } .tbprof h4.tbh { margin:0; font-size:15px; font-weight:500; color: var(--primary-text-color); }
.tbg { display:flex; flex-direction:column; gap:9px; margin-bottom:4px; } .tbg h5 { margin:0; font-size:13px; font-weight:500; color: var(--secondary-text-color); }
.tbr { display:grid; grid-template-columns: minmax(0, 46%) 1fr 46px; gap:0 10px; align-items:center; font-size:14px; } .tbr > span:first-child { color: var(--primary-text-color); opacity:.85; } .tbr small { font-size:12px; color: var(--secondary-text-color); margin-left:4px; } .tbr b { font-weight:500; text-align:right; white-space:nowrap; font-variant-numeric: tabular-nums; }
.tbr .tr { height:8px; border-radius:4px; background: color-mix(in srgb, var(--primary-text-color) 9%, transparent); overflow:hidden; } .tbr .tr i { display:block; height:100%; border-radius:4px; } .tbr .few { grid-column: 2 / 4; font-size:12px; color: var(--secondary-text-color); }
.tbbad p { margin:0 0 8px; font-size:14px; } .tbbad .tbr { grid-template-columns: 1fr auto; } .tbbad .tbr b { color:#b8730a; } .tbbad .more { margin-top:8px; border:0; background:transparent; color: var(--dfc-accent, var(--primary-color)); font:inherit; font-size:13px; padding:0; cursor:pointer; } .tbwait { padding:14px 0; font-size:13.5px; color: var(--secondary-text-color); }
`;

/** A climate device that is running now: what it reports (idle = not running), else its mode; one rule for every card. */
function dfClimOn(st) {
  if (!st || ["off", "unavailable", "unknown"].includes(st.state)) return false;
  const act = (st.attributes || {}).hvac_action;
  return act ? !["idle", "off"].includes(act) : true;
}

/* ---- stuck readings (TB4, TB5, TB16): known by the server, sent with each plan (a.stuck) ---- */
/** "Temperature · Stuck at 17.4°": a stuck reading's kind and value in words. */
function dfStuckTxt(hass, e, k) {
  const st = hass.states[e], dc = (st && st.attributes.device_class) || "", u = (st && st.attributes.unit_of_measurement) || "";
  const v = Number(k.v);
  let t = String(v);
  try { t = v.toLocaleString(dfLocale(), { maximumFractionDigits: 2 }); } catch (_e) { /* as it is */ }
  const label = dc === "temperature" ? dfT("temperature") : dc === "humidity" ? dfT("humidity") : entName(hass, e);
  return { label, at: dfT("tb.stuck_at", { v: `${t}${dc === "temperature" ? "°" : u === "%" ? "%" : u ? ` ${u}` : ""}` }) };
}

Object.assign(DeviceFloorplanCard.prototype, {
  /** The layer is on here (Comfort, live; never in the Mobile card's plans). */
  _tbOn() {
    return this._overlay === "comfort" && this._tbCan() && this._layerOn("comfort", "thermal", false) && !this._rpOn();
  },

  /** A plan with rooms, in the Floorplan card (TB18). */
  _tbCan() {
    return !this._dfmMode && Object.values((this._a && this._a.areas) || {}).some((r) => Array.isArray(r.shape) && r.shape.length >= 3);
  },

  /** The rooms' results from the server; asked again every 10 minutes; every few seconds while it reads Home
   *  Assistant's history (TB25: right after the update, or after something new was set up). */
  _tbData(a) {
    const C = (this._tbC = this._tbC || {}), pid = a.plan_id, c = C[pid] || (C[pid] = { t: 0, d: null });
    if (this._live && !c.busy && Date.now() - c.t > 600000) {
      c.busy = true;
      this._live.callWS({ type: "device_floorplan/thermal", plan_id: pid })
        .then((d) => { c.d = d.busy ? null : d; c.err = false; if (d.busy) setTimeout(() => { c.t = 0; this._update(true); }, 4000); })
        .catch(() => { c.err = true; })
        .finally(() => { c.busy = false; c.t = Date.now(); this._update(true); });
    }
    return c;
  },

  /** What is shown now: the kind, the outside range and what can be chosen. */
  _tbView(a) {
    const c = this._tbData(a), d = c.d;
    if (!d) return { c, d: null };
    const V = (this._tbV = this._tbV || {}), rooms = Object.values(d.rooms), o = d.outside.value;
    const S = dfTbSeasons(rooms, o, d.unit), season = V.season && S[V.season] ? V.season : S.first;
    const kinds = season === "cool" ? ["c", "u"] : ["d", "w"], k = kinds.includes(V.k) ? V.k : kinds[0];
    let ranges = [], range = null;
    if (TB_RANGED[k]) {
      const keys = (f) => [...new Set(rooms.flatMap((r) => (r[k] || []).filter(f).map((x) => x.key)))].sort((x, y) => x - y);
      ranges = keys((x) => x.v != null);
      if (!ranges.length) ranges = keys(() => true);
      const now = o == null ? null : Math.floor(o / d.step) * d.step;
      range = ranges.includes(V.range) ? V.range : now == null ? ranges[0] ?? null : ranges.slice().sort((x, y) => Math.abs(x - now) - Math.abs(y - now))[0] ?? null;
      V.now = now;
    }
    return { c, d, S, season, kinds, k, ranges, range, now: V.now, open: !!V.open && ranges.length > 0 };
  },

  /** TB13: each room filled with one colour, stronger = changes more, its name and one number; no result: no colour, "—". */
  _tbHtml(a) {
    if (!this._tbOn()) return "";
    const v = this._tbView(a);
    if (!v.d) return "";
    const max = v.d.scale[v.k], col = TB_KINDS[v.k].col, names = (this._rooms() || {}).names || {};
    let fill = "", lab = "";
    for (const [id, r] of Object.entries(a.areas || {})) {
      const res = v.d.rooms[id], hit = dfTbPick(res, v.k, v.range), x = hit && hit.v;
      if (Array.isArray(r.shape) && r.shape.length >= 3) fill += `<polygon data-tbroom="${cesc(id)}" points="${r.shape.map((p) => p.join(",")).join(" ")}" fill="rgb(${col})" fill-opacity="${x == null ? 0 : (0.1 + 0.62 * Math.min(1, Math.abs(x) / max)).toFixed(2)}"/>`;
      lab += `<button class="tbl" data-tbroom="${cesc(id)}" style="left:${r.x}%;top:${r.y}%"><small>${cesc(names[id] || r.name)}</small><b>${x == null ? "—" : `${dfTbNum(x, { sign: true, coarse: res.coarse })}°`}</b></button>`;
    }
    return `<svg class="tbf" viewBox="0 0 100 100" preserveAspectRatio="none">${fill}</svg>${lab}`;
  },

  /** The bar under the plan (TB13, TB14, TB22, TB24). */
  _tbBarHtml() {
    if (!this._tbOn() || !this._a) return "";
    const v = this._tbView(this._a);
    if (!v.d) return `<div class="tbbar"><span class="wh">${dfT(v.c.err ? "tb.no_answer" : "tb.reading")}</span></div>`;
    const { d, k } = v, K = TB_KINDS[k], u = cesc(d.unit), max = d.scale[k], neg = k === "d" || k === "c";
    const seg = (on, attr, html, label = "") => `<button class="${on ? "on" : ""}" ${attr} aria-pressed="${on}" ${label ? `title="${label}" aria-label="${label}"` : ""}>${html}</button>`;
    const both = v.S.heat && v.S.cool ? `<span class="sg ic">${seg(v.season === "heat", 'data-tbs="heat"', '<ha-icon icon="mdi:fire"></ha-icon>', dfT("tb.heating"))}${seg(v.season === "cool", 'data-tbs="cool"', '<ha-icon icon="mdi:snowflake"></ha-icon>', dfT("tb.cooling"))}</span>` : "";
    const kinds = `<span class="sg">${v.kinds.map((x) => seg(x === k, `data-tbk="${x}"`, dfT(TB_KINDS[x].label))).join("")}</span>`;
    const rg = (x) => dfT("tb.n_outside", { r: `${dfTbRange(x, d.step)}${u}` });
    const menu = v.open ? `<span class="rm" role="menu">${v.ranges.map((x) => `<button class="${x === v.range ? "on" : ""}" data-tbr="${x}">${rg(x)}${x === v.now ? `<small>${dfT("tb.now_v", { v: `${dfTbNum(d.outside.value)}${u}` })}</small>` : ""}</button>`).join("")}</span>` : "";
    const range = v.range == null ? "" : `<span class="rw"><button class="rg" data-tbrm="1" aria-expanded="${v.open}">${rg(v.range)} <i>▾</i></button>${menu}</span>`;
    const scale = `<span class="sc"><span>0${u}</span><i style="background:linear-gradient(90deg, rgba(${K.col},.12), rgba(${K.col},.85))"></i><span>${neg ? "−" : "+"}${max}${u}</span></span>`;
    const any = Object.values(d.rooms).some((r) => (r[k] || []).some((x) => x.v != null));
    return `<div class="tbbar">${both}${kinds}<span class="wh">${dfT(K.what)}</span>${range}<span class="sp"></span>${any ? scale : ""}<span class="dy">${any ? dfT("tb.last_days", { n: d.days }) : dfT("tb.not_yet")}</span></div>`;
  },

  /** A tap on the view or the profile; true when it was for it. */
  _tbClick(t) {
    const V = (this._tbV = this._tbV || {}), q = (n) => t.closest(`[data-${n}]`);
    let e;
    if ((e = q("tbs"))) Object.assign(V, { season: e.dataset.tbs, k: null, range: null, open: false });
    else if ((e = q("tbk"))) Object.assign(V, { k: e.dataset.tbk, open: false });
    else if ((e = q("tbr"))) Object.assign(V, { range: Number(e.dataset.tbr), open: false });
    else if (q("tbrm")) V.open = !V.open;
    else if ((e = q("tbday")) && this._popup) this._tbOpen(this._popup.area, Number(e.dataset.tbday));
    else if (q("tbhealth")) { this._popup = null; this._setOverlay("health"); return true; }
    else if (!this._popup && (e = q("tbroom"))) {
      if (V.open) V.open = false;
      else this._tbOpen(e.dataset.tbroom, 0);
    } else {
      if (V.open) { V.open = false; this._update(true); }
      return false;
    }
    this._update(true);
    return true;
  },

  _tbOpen(area, step) {
    dfTbLoad(this, this._live, area, step, () => this._popup && this._popup.type === "thermal", () => this._update(true));
    this._popup = { type: "thermal", area };
  },

  _tbPop(p, close) {
    const r = this._tbR || {}, name = (r.d && r.d.name) || (((this._a || {}).areas || {})[p.area] || {}).name || "";
    return `<div class="pop"><div class="popin tbpop" role="dialog" aria-label="${cesc(name)}"><h3>${cesc(name)}${close}</h3><div class="tbprof">${dfTbProfile(r.d)}</div></div></div>`;
  },

  /** TB16: the popup of a device with a stuck reading: each reading, the stuck one with how long, and what to do. */
  _stuckPop(p, close) {
    const hass = this._hass, item = this._items(this._a || {}).find((x) => x.id === p.id);
    if (!item) return "";
    const stuck = (this._a && this._a.stuck) || {}, name = this._dev(item.id).name || item.name;
    const ents = [...new Set([...(item.entities || [])])].filter((e) => stuck[e] || ["temperature", "humidity", "battery"].includes(kindOf(e, hass.states[e])) || STUCK_AIR.test(((hass.states[e] || {}).attributes || {}).device_class || ""));
    const rows = ents.map((e) => {
      const k = stuck[e], x = dfStuckTxt(hass, e, k || { v: 0 });
      if (!k) return `<span>${cesc(kindOf(e, hass.states[e]) === "battery" ? dfT("battery") : x.label)}</span><span>${cesc(this._fmt(e))}</span>`;
      const days = Math.floor((Date.now() / 1000 - k.since) / 86400);
      return `<span>${cesc(x.label)}</span><span class="stk">${cesc(x.at)}<small>${days >= 10 ? dfT("tb.more_10") : days >= 1 ? dfT("tb.for_days", { n: days }) : dfT("tb.for_day")}</small></span>`;
    }).join("");
    const dev = (hass.entities || {})[ents.find((e) => stuck[e])], admin = hass.user && hass.user.is_admin && dev && dev.device_id;
    return `<div class="pop"><div class="popin" role="dialog" aria-label="${cesc(name)}"><h3>${cesc(name)}${close}</h3><div class="kv">${rows}</div><div>${dfT("tb.stuck_what")}</div>${admin ? `<button class="more" data-tbdev="${cesc(dev.device_id)}">${dfT("tb.device_page")} ›</button>` : ""}</div></div>`;
  },
});

const STUCK_AIR = /^(carbon_dioxide|carbon_monoxide|pm1|pm25|pm4|pm10|volatile_organic_compounds(_parts)?|nitrogen_dioxide|ozone|aqi)$/;

/** Loads a room's profile into host._tbR ({area, day, d}); step: 0 = the day shown first (today), ±1 a day on. */
function dfTbLoad(host, hass, area, step, open, redraw) {
  const was = host._tbR, same = was && was.area === area && was.d;
  let day = null;
  if (step && same && was.d.day) {
    const x = new Date(`${was.d.day}T12:00:00Z`);
    x.setUTCDate(x.getUTCDate() + step);
    day = x.toISOString().slice(0, 10);
    if (day < was.d.oldest || day > was.d.today) return;
  }
  const r = (host._tbR = { area, d: step && same ? was.d : null });
  if (!hass) return;
  hass.callWS({ type: "device_floorplan/thermal/room", area_id: area, ...(day ? { day } : {}) })
    .then((d) => (r.d = d))
    .catch(() => (r.d = { err: true }))
    .finally(() => host._tbR === r && open() && redraw());
}

export { TB_CSS, dfClimOn, dfStuckTxt, dfTbLoad, dfTbNum, dfTbPick, dfTbProfile, dfTbSeasons };
