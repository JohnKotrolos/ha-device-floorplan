import { domainOf, live, num } from "./00-head.js";
import { DeviceFloorplanCard } from "./03-devicefloorplancard.js";
import { bulbRgb } from "./02-night-look.js";
// CD58 / CD59 (jan-tdy's idea, discussion #41): a dimmable lamp's marker shows its brightness on its border, and hold, then
// sweep right or left, changes it. A tap and a long press do what they did.
const DIM_PX = 1.6; // px of sweep for 1 %
const _dimLast = new Map(); // entity -> { v: its last brightness above 0 (%), lc: the switch-off it was read for }
const _dimQ = [];
let _dimBusy = false;
const dimmable = (st) => !!st && ((st.attributes || {}).supported_color_modes || []).some((m) => !["onoff", "unknown"].includes(m));
const briPct = (st) => { const b = st && st.attributes && st.attributes.brightness; return st && st.state === "on" && num(b) && Number(b) > 0 ? Math.max(1, Math.round((Number(b) / 255) * 100)) : null; };

/** The last brightness of lamps that are off, from Home Assistant's history (it reports none while a lamp is off): what the
 *  lamp was just before it went off, else (a restart in between) the last one of the past 3 days. One lamp at a time. */
async function dimRead(hass) {
  if (_dimBusy) return;
  _dimBusy = true;
  let any = false;
  const ask = async (e, from, to) => {
    const r = await hass.callWS({ type: "history/history_during_period", start_time: new Date(from).toISOString(), end_time: new Date(to).toISOString(), entity_ids: [e], minimal_response: false, no_attributes: false, significant_changes_only: false, include_start_time_state: true }).catch(() => null);
    let v = null;
    for (const h of (r && r[e]) || []) v = briPct({ state: h.s, attributes: h.a || {} }) ?? v;
    return v;
  };
  while (_dimQ.length) {
    const { e, lc } = _dimQ.shift(), at = Date.parse(lc) || Date.now(), had = _dimLast.get(e);
    let v = await ask(e, at - 1000, at);
    if (v == null && had.v == null) v = await ask(e, Date.now() - 3 * 86400000, Date.now());
    if (v != null && v !== had.v) {
      _dimLast.set(e, { v, lc });
      any = true;
    }
  }
  _dimBusy = false;
  if (any) window.dispatchEvent(new CustomEvent("dfc-dim"));
}

Object.assign(DeviceFloorplanCard.prototype, {
  /** The dimmable lamps of a marker ([]: a plain marker). */
  _dimEnts(s) {
    if (!s || s.type !== "marker" || s.kind !== "light" || s.unavail) return [];
    return (s.ents || []).filter((e) => domainOf(e) === "light" && live(this._hass.states[e]) && dimmable(this._hass.states[e]));
  },

  /** { v: brightness now, or the last known one while off (null: not known), on }, or null for a lamp that can't be dimmed. */
  _dimOf(s) {
    const ents = this._dimEnts(s);
    if (!ents.length) return null;
    const avg = (l) => (l.length ? Math.round(l.reduce((x, y) => x + y, 0) / l.length) : null);
    const sts = ents.map((e) => this._hass.states[e]), now = avg(sts.map(briPct).filter((v) => v != null));
    const real = this._rpT() == null && !this._dimO;
    if (real) for (const st of sts) if (briPct(st) != null) _dimLast.set(st.entity_id, { v: briPct(st), lc: null });
    if (now != null) return { v: now, on: true };
    if (this._rpT() != null) return { v: null, on: false };
    for (const st of sts) {
      const c = _dimLast.get(st.entity_id);
      if (!real || (c && c.lc === st.last_changed)) continue;
      _dimLast.set(st.entity_id, { v: c ? c.v : null, lc: st.last_changed });
      _dimQ.push({ e: st.entity_id, lc: st.last_changed });
    }
    if (_dimQ.length) setTimeout(() => dimRead(this._live || this._hass), 0);
    return { v: avg(ents.map((e) => (_dimLast.get(e) || {}).v).filter((v) => v != null)), on: false };
  },

  /** The border: filled as far as the brightness (nothing in the Night simulation: there every lamp is simply on). */
  _dimRing(s) {
    if (this._overlay !== "live" && this._overlay !== "lights") return "";
    const d = this._llSimNow() ? null : this._dimOf(s);
    return d ? `<i class="bri ${d.on ? "" : d.v ? "off" : "off none"}" style="--p:${d.v || 0}"></i>` : "";
  },

  /** While sweeping (and until Home Assistant answers) the card sees the lamp at the chosen brightness. */
  _dimHass(h) {
    const o = this._dimO;
    if (!o || !h) return h;
    const off = o.till && o.ents.some((e) => h.states[e] && h.states[e].state === "off" && h.states[e].last_updated !== o.lu[e]); // switched off meanwhile
    if (o.till && (off || Date.now() > o.till || o.ents.every((e) => Math.abs((briPct(h.states[e]) ?? -9) - o.v) <= 1))) {
      this._dimO = null;
      return h;
    }
    const states = { ...h.states };
    for (const e of o.ents) if (states[e]) states[e] = { ...states[e], state: "on", attributes: { ...states[e].attributes, brightness: Math.round((o.v * 255) / 100) } };
    const r = Object.create(Object.getPrototypeOf(h), Object.getOwnPropertyDescriptors(h));
    Object.defineProperty(r, "states", { value: states, enumerable: true, configurable: true, writable: true });
    return r;
  },

  /** The lamp under the finger, when it can be dimmed here and now: { el, s, ents }. Not in Replay, the Night simulation,
   *  the card's settings, or the plan inside the mobile card. */
  _dimAt(e, t) {
    if (!t || !t.dataset || !t.dataset.k || this._config.embedded || this._pick || this._llSimNow() || this._rpT() != null || this._rpIn() || !["live", "lights"].includes(this._overlay) || this._isPreview()) return null;
    const el = this._nearK(e, t), s = el && this._specs && this._specs.get(el.dataset.k), ents = this._dimEnts(s);
    return ents.length ? { el, s, ents } : null;
  },

  _dimWaits() {
    return !!(this._dm || (this._pd && this._pd.dim && this._pd.touch));
  },

  /** Held: the arc opens around the lamp. Its brightness follows the sweep; lifting sets it, and closes the arc. */
  _dimOpen() {
    const pd = this._pd, d = pd && pd.dim;
    if (!d || pd.moved || this._dm) return;
    const el = this.shadowRoot.querySelector(`.m[data-k="${CSS.escape(d.s.key)}"]`);
    const box = el && el.closest(".box");
    if (!box) return;
    const cur = this._dimOf(d.s) || {}, v0 = cur.v || 1;
    const all = d.s.ents.filter((e) => domainOf(e) === "light" && live(this._hass.states[e]));
    const r = this.getBoundingClientRect(), b = el.getBoundingClientRect(), fr = (box.closest(".fr") || box).getBoundingClientRect();
    // a lamp near the edge: the sweep still reaches 1 and 100 %
    const right = Math.max(0.35, Math.min(DIM_PX, (Math.min(r.right, window.innerWidth) - pd.x - 12) / Math.max(1, 100 - v0)));
    const left = Math.max(0.35, Math.min(DIM_PX, (pd.x - Math.max(r.left, 0) - 12) / Math.max(1, v0 - 1)));
    const dm = (this._dm = { ents: all, v0, v: v0, x0: pd.x, swept: false, el, right, left });
    this._hideTip();
    clearTimeout(this._armT);
    const arc = document.createElement("i");
    const cy = b.top + b.height / 2, cx = b.left + b.width / 2, R = Math.max(52, (parseFloat(getComputedStyle(el).getPropertyValue("--dfc-size")) || 34) * 1.65);
    arc.className = `darc ${cy - fr.top < R + 38 ? "dn" : ""}`;
    // 15 strokes on the same 240 degree scale as the marker's border
    const tick = (i) => { const w = ((-210 + (240 * i) / 14) * Math.PI) / 180, c = Math.cos(w), s = Math.sin(w); return `<line x1="${(c * 38).toFixed(1)}" y1="${(s * 38).toFixed(1)}" x2="${(c * 51).toFixed(1)}" y2="${(s * 51).toFixed(1)}"/>`; };
    arc.innerHTML = `<svg viewBox="-56 -56 112 112" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => tick(i)).join("")}</svg><b></b>`;
    // the lamp in the middle looks lit while it is held; the markers under the arc fade
    const cls0 = el.className, near = [...box.querySelectorAll(".m, .chip")].filter((m) => { if (m === el) return false; const q = m.getBoundingClientRect(); return Math.hypot(q.left + q.width / 2 - cx, q.top + q.height / 2 - cy) < R + b.width / 2; });
    near.forEach((m) => m.classList.add("dmf"));
    el.classList.remove("off", "dim");
    el.classList.add("on", "dm");
    const sic = el.querySelector("ha-state-icon[data-ent]"), so = sic && this._hass.states[sic.dataset.ent];
    if (so) sic.stateObj = { ...so, state: "on" };
    el.appendChild(arc);
    this._dimShow();
    const mv = (ev) => {
      if (ev.pointerId !== pd.id) return;
      ev.stopPropagation(); // neither a pan, nor exploring
      const dx = ev.clientX - dm.x0;
      if (!dm.swept && Math.abs(dx) < 6) return;
      dm.swept = true;
      const v = Math.max(1, Math.min(100, Math.round(dm.v0 + dx / (dx > 0 ? dm.right : dm.left))));
      if (v === dm.v && this._dimO) return;
      dm.v = v;
      if (!dm.raf) dm.raf = requestAnimationFrame(() => {
        dm.raf = 0;
        if (this._dm !== dm) return;
        this._dimO = { ents: dm.ents, v: dm.v };
        this._hass = this._dimHass(this._live);
        this._dimShow();
        if (this._a) {
          this._lightHtml(this._a);
          this._lcPaint();
        }
      });
    };
    const tm = (ev) => ev.cancelable && ev.preventDefault(); // the dashboard doesn't scroll
    const end = (ev, drop) => {
      if (ev && ev.pointerId !== undefined && ev.pointerId !== pd.id) return;
      window.removeEventListener("pointermove", mv, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", no, true);
      window.removeEventListener("touchmove", tm, { capture: true });
      window.removeEventListener("keydown", esc, true);
      this._dm = null;
      cancelAnimationFrame(dm.raf);
      arc.remove();
      dm.el.className = cls0;
      near.forEach((m) => m.classList.remove("dmf"));
      if (so) sic.stateObj = so;
      if (!dm.swept && !drop) return this._update(true); // held without sweeping: the long press, as always
      this._held = true; // the click that follows is not a tap
      this._pd = null;
      this._dimO = null;
      this._hass = this._live;
      if (!drop && dm.swept) {
        this._dimO = { ents: dm.ents, v: dm.v, till: Date.now() + 4000, lu: Object.fromEntries(dm.ents.map((e) => [e, (this._live.states[e] || {}).last_updated])) };
        this._hass = this._dimHass(this._live);
        this._hass.callService("light", "turn_on", { entity_id: dm.ents, brightness_pct: dm.v });
        const own = this._dimO, clear = () => {
          if (this._dimO !== own) return;
          if (this._dimWaits()) return setTimeout(clear, 500); // a finger is on a lamp: its marker stays
          this._dimO = null;
          if (this._rpT() == null) this._hass = this._live;
          this._update(true);
        };
        setTimeout(clear, 4100);
      }
      this._update(true);
    };
    const up = (ev) => end(ev, false), no = (ev) => end(ev, true);
    const esc = (ev) => { if (ev.key === "Escape") { ev.stopPropagation(); end(null, true); } };
    window.addEventListener("pointermove", mv, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", no, true);
    window.addEventListener("touchmove", tm, { capture: true, passive: false });
    window.addEventListener("keydown", esc, true);
  },

  /** The arc, its number and the marker's border at the brightness of the sweep. */
  _dimShow() {
    const dm = this._dm;
    if (!dm) return;
    const st = this._hass.states[dm.ents.find((e) => (this._hass.states[e] || {}).state === "on") || dm.ents[0]];
    const s = this._specs.get(dm.el.dataset.k), rgb = bulbRgb(st ? st.attributes : {}, s && s.item.light && s.item.light.color);
    dm.el.style.setProperty("--dfc-lc", `rgb(${rgb})`);
    const arc = dm.el.querySelector(".darc"), lit = Math.round((dm.v / 100) * 15);
    arc.querySelectorAll("line").forEach((l, i) => l.classList.toggle("on", i < lit || i === 0));
    arc.querySelector("b").textContent = `${dm.v}%`;
  },
});
