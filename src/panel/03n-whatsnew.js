import { dfH, dfLive, dfT } from "./../i18n/i18n.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";
import { DOCS, SVG, QG_NEWS, esc } from "./00-head.js";
import { dfName } from "../shared/00-dfname.js";
// WN-1 (John 12 Dec 16:52): What's New, one content in two looks.
// First open after the update: an announcement in the middle of the screen, the version at the top (it stays while
// the list scrolls under it), with pictures, "Got it" at the bottom. From Settings & tools: DF's floating window, compact,
// every item folding. In both, New is open and the other sections are folded (John 29 Dec 11:35).
// Each item can end with a small arrow to its page in the guide (a new tab).

/** The 0.17 content. News and since (what came after the last What's New): [picture, menu icon, title, text, what to do,
 *  link {t, tool} or null, guide page or ""]. Improved: [title, text, guide page or ""]. Fixed: one line each. */
const WN = dfLive(() => ({
  tag: dfT("ed.news.v17_tag"),
  sub: dfT("ed.news.v17_sub"),
  news: [
    ["lang", "mdi:translate", dfT("ed.news.v17_lang_t"), dfT("ed.news.v17_lang_d"), dfT("ed.news.v17_lang_a"), null, "using/editor#language"],
    ["dim", "mdi:brightness-6", dfT("ed.news.v17_dim_t"), dfT("ed.news.v17_dim_d"), dfT("ed.news.v17_dim_a"), null, "reference/card#tapping"],
  ],
  since: [
    ["light", "mdi:weather-sunny", dfT("ed.news.v17_sun_t"), dfT("ed.news.v17_sun_d"), dfT("ed.news.v17_sun_a"), null, "reference/card#day-night"],
    ["thermal", "mdi:home-thermometer-outline", dfT("tb.thermal"), dfT("ed.news.v17_th_d"), dfT("ed.news.v17_th_a"), null, "using/heating#thermal-behaviour"],
    ["heat", "mdi:radiator", dfT("ed.news.v17_he_t"), dfT("ed.news.v17_he_d"), dfT("ed.news.v17_he_a"), null, "using/heating#radiators-and-underfloor-heating"],
    ["levels", "mdi:crop-free", dfT("lay.levels"), dfT("ed.news.v17_ll_d"), dfT("ed.news.v17_ll_a"), null, "reference/card#light-levels"],
  ],
  improved: [
    [dfT("ed.news.v17_i1_t"), dfT("ed.news.v17_i1_d"), ""],
    [dfT("rp.name"), dfT("ed.news.v17_i2_d"), ""],
    [dfT("ed.news.v17_i3_t"), dfT("ed.news.v17_i3_d"), ""],
    [dfT("ed.news.v17_i4_t"), dfT("ed.news.v17_i4_d"), "using/floors#connect-a-floor-with-sextant"],
  ],
  fixed: [dfT("ed.news.v17_f1"), dfT("ed.news.v17_f2"), dfT("ed.news.v17_f3"), dfT("ed.news.v17_f4")],
  notes: "help/changelog",
}));

const WN_BULB = "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z";

Object.assign(DeviceFloorplanPanel.prototype, {
  /** The pictures of the New items, one look for all, 108 × 72. The Editor's icon style outlines every shape, so: no stroke. */
  _wnPic(k) {
    if (k === "dim") return this._wnDim();
    const C = { sky: "#e9e3d8", wall: "#3a4044", floor: "#d8c6a5" };
    let s = "";
    if (k === "lang") {
      const T = [["Ω", 20, 24, "#2f7de1"], ["Ä", 54, 24, "#c9742e"], ["Ї", 88, 24, "#8a6fc0"], ["A", 37, 52, "#5b6368"], ["中", 71, 52, "#2e9b4f"]];
      s = `<rect width="108" height="72" fill="${C.sky}"/>${T.map(([t, x, y, c]) => `<rect x="${x - 13}" y="${y - 12}" width="26" height="24" rx="6" fill="${c}"/><text x="${x}" y="${y + 6}" font-size="17" font-weight="700" text-anchor="middle" fill="#fff" font-family="Roboto,Noto Sans CJK SC,Noto Sans,sans-serif">${t}</text>`).join("")}`;
    } else if (k === "light") {
      s = `<defs><linearGradient id="wnS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#ffe9a8" stop-opacity=".15"/></linearGradient></defs><rect width="108" height="72" fill="#b39f7f"/><path d="M34 13H70L98 62H62Z" fill="url(#wnS)"/><rect width="108" height="13" fill="${C.wall}"/><rect x="34" y="3" width="36" height="7" fill="#dff0fb"/><path d="M52 3v7" stroke="${C.wall}" stroke-width="1.5"/><path d="M52 13L80 62" stroke="#b39f7f" stroke-width="2.5"/><circle cx="17" cy="32" r="6.5" fill="#ffc93d"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((g) => `<path d="M17 21.5v-3" transform="rotate(${g} 17 32)" stroke="#ffc93d" stroke-width="2" stroke-linecap="round"/>`).join("")}`;
    } else if (k === "thermal") {
      const R = [[0, 0, 56, 38, "#6fa3e0", "−3.4°"], [56, 0, 52, 38, "#c3d8f2", "−0.8°"], [0, 38, 40, 34, "#dfe9f6", "−0.5°"], [40, 38, 68, 34, "#93bbe9", "−2.1°"]];
      s = `<rect width="108" height="72" fill="${C.wall}"/>${R.map(([x, y, w, h, c, t]) => `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" fill="${c}"/><rect x="${x + w / 2 - 15}" y="${y + h / 2 - 7}" width="30" height="14" rx="5" fill="#1f2430" opacity=".85"/><text x="${x + w / 2}" y="${y + h / 2 + 3.6}" font-size="10" font-weight="600" text-anchor="middle" fill="#fff">${t}</text>`).join("")}`;
    } else if (k === "heat") {
      s = `<defs><radialGradient id="wnH" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#ff5a2e" stop-opacity=".75"/><stop offset="1" stop-color="#ff5a2e" stop-opacity="0"/></radialGradient></defs><rect width="108" height="72" fill="${C.floor}"/><rect x="14" y="17" width="80" height="48" fill="url(#wnH)"/><rect width="108" height="12" fill="${C.wall}"/><rect x="28" y="13" width="52" height="7" rx="1.5" fill="#f4f4f2" stroke="#9aa0a4" stroke-width=".8"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${33 + i * 5.2} 13.5v6" stroke="#b9bec2" stroke-width=".8"/>`).join("")}${[30, 40, 50].map((y, i) => `<path d="M30 ${y - 3}Q54 ${y + 7} 78 ${y - 3}" fill="none" stroke="#e8431c" stroke-width="2" stroke-linecap="round" opacity="${0.8 - i * 0.22}"/>`).join("")}`;
    } else if (k === "levels") {
      s = `<defs><radialGradient id="wnV"><stop offset="0" stop-color="#e6d98a"/><stop offset=".45" stop-color="#7db9a8"/><stop offset="1" stop-color="#3d4a8f"/></radialGradient></defs><rect width="108" height="72" fill="#3d4a8f"/><circle cx="36" cy="40" r="46" fill="url(#wnV)"/><path d="M3 3H105V69H3ZM70 3V28M70 48V69" fill="none" stroke="${C.wall}" stroke-width="5"/><circle cx="88" cy="38" r="9" fill="#1f2430" fill-opacity=".7" stroke="#f2a93b" stroke-width="1.8" stroke-dasharray="4 2.6"/><path transform="translate(82.5 32.5) scale(.46)" fill="#f2a93b" d="${WN_BULB}"/>`;
    }
    return `<svg viewBox="0 0 108 72" aria-hidden="true"><g stroke="none">${s}</g></svg>`;
  },

  /** Dimming: the arc while sweeping, and a lamp's outline on and off (two pictures, one under the other). */
  _wnDim() {
    const at = (r, g) => { const w = (g * Math.PI) / 180; return `${(Math.cos(w) * r).toFixed(2)} ${(Math.sin(w) * r).toFixed(2)}`; };
    const arc = (v, c) => `<path d="M${at(14.6, 150)}A14.6 14.6 0 ${v > 0.75 ? 1 : 0} 1 ${at(14.6, 150 + 240 * v)}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`;
    const lamp = (x, y, k, v, on) => `<g transform="translate(${x} ${y}) scale(${k})">${on ? `<circle r="38" fill="url(#wnG)"/>` : ""}<circle r="17" fill="#fff"/>${arc(1, on ? "#ffe0ad" : "#b4b5b9")}${arc(v, on ? "#f59a1b" : "#5f6168")}<path transform="translate(-8.6 -9) scale(.72)" fill="${on ? "#e8871a" : "#5f6168"}" d="${WN_BULB}"/></g>`;
    const pic = (b) => `<svg viewBox="0 0 108 72" aria-hidden="true"><g stroke="none"><defs><radialGradient id="wnG"><stop offset="0" stop-color="#ffc15a" stop-opacity=".6"/><stop offset="1" stop-color="#ffc15a" stop-opacity="0"/></radialGradient></defs><rect width="108" height="72" fill="#2b2f33"/>${b}</g></svg>`;
    const ticks = Array.from({ length: 15 }, (_, i) => `<path transform="translate(54 45)" d="M${at(21, 150 + (240 * i) / 14)}L${at(27, 150 + (240 * i) / 14)}" stroke="${i < 10 ? "#ffb648" : "#fff"}" stroke-opacity="${i < 10 ? 1 : 0.7}" stroke-width="2.6" stroke-linecap="round"/>`).join("");
    const pct = `<rect x="40" y="2" width="28" height="13" rx="6.5" fill="#0c0e10"/><text x="54" y="11.6" font-size="8.6" font-weight="700" text-anchor="middle" fill="#fff">68%</text>`;
    const arrows = `<path d="M89 45h12m-4-4 4 4-4 4M19 45H7m4-4-4 4 4 4" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    return pic(ticks + lamp(54, 45, 0.86, 0.68, true) + pct + arrows) + pic(lamp(29, 36, 1.05, 0.3, true) + lamp(79, 36, 1.05, 0.3, false));
  },

  /** A small arrow to the item's page in the guide (a new tab, rule 34); nothing while the page is not there yet. */
  _wnGuide(page) {
    return page ? `<a class="wngd" href="${DOCS}${page}" target="_blank" rel="noopener" title="${dfH("ed.news.read_more_in_the_guide")}" aria-label="${dfH("ed.news.read_more_in_the_guide")}"><ha-icon icon="mdi:arrow-right"></ha-icon></a>` : "";
  },

  /** One New item, open: its text, what to do (with the person icon), its link and the guide arrow. */
  _wnBody(it) {
    const link = it[5] ? `<button class="link wnlk" data-act="wngo" data-tool="${it[5].tool}">${it[5].t} →</button>` : "";
    return `<p>${esc(it[3])}</p><p class="wnact"><ha-icon icon="mdi:account-check-outline"></ha-icon><span>${esc(it[4])}</span></p>${link}${this._wnGuide(it[6])}`;
  },

  _wnHtml() {
    const s = this.s;
    if (!s.wn) return "";
    const hero = (cls) => `<div class="wnhero ${cls}"><div class="wnname">${dfName()}</div><div class="wnver">${QG_NEWS}</div><div class="wntag">${esc(WN.tag)}</div>${cls === "wnbig" ? `<div class="wnsub">${esc(WN.sub)}</div>` : ""}</div>`;
    const notes = `<a class="wnnotes" href="${DOCS}${WN.notes}" target="_blank" rel="noopener">${dfH("ed.news.view_full_release_notes")}</a>`;
    const imp = (it) => `<div class="wnimp"><b>${esc(it[0])}</b><span>${esc(it[1])}</span>${this._wnGuide(it[2])}</div>`;
    const fix = (t) => `<div class="wnfix"><ha-icon icon="mdi:check"></ha-icon><span>${esc(t)}</span></div>`;
    // the sections, the same in both looks: [key, title, what stands beside it, its items]
    const sec = s.wnSec || { n: true };
    const secs = (item, list) => [
      ["n", dfT("ed.news.new"), dfT("ed.news.features", { n: WN.news.length }), () => WN.news.map((it, i) => item(it, `n${i}`))],
      ["m", dfT("ed.news.v17_missed"), dfT("ed.news.v17_range"), () => WN.since.map((it, i) => item(it, `m${i}`))],
      ["i", dfT("ed.news.improved"), dfT("ed.news.items", { n: WN.improved.length }), () => WN.improved.map(imp)],
      ["f", dfT("ed.news.fixed"), dfT("ed.news.items", { n: WN.fixed.length }), () => WN.fixed.map(fix)],
    ].map(([k, t, n, get]) => `<button class="wnsh" data-act="wnsec" data-k="${k}" aria-expanded="${!!sec[k]}"><b>${t}</b><small>${n}</small><span class="${sec[k] ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>${sec[k] ? list(get().join("")) : ""}`).join("");
    if (s.wn === "first") {
      const item = (it) => `<div class="wnit"><div class="wnpic">${this._wnPic(it[0])}</div><div class="wnbd"><b>${esc(it[2])}</b>${this._wnBody(it)}</div></div>`;
      return `<div class="modal wnm"><div class="wnbox" role="dialog" aria-modal="true" aria-label="${dfH("ed.head.what_s_new")}">
        <div class="wntop"><span>${dfH("ed.head.what_s_new")}</span><button class="iconbtn" data-act="wnx" aria-label="${dfH("ed.news.close")}" title="${dfH("ed.news.close")}">${SVG.close}</button></div>
        ${hero("wnbig")}
        <div class="wnscroll" id="wnscroll">${secs(item, (h) => h)}</div>
        <button class="wnmore" data-act="wnmore" aria-label="${dfH("ed.news.scroll_down")}" title="${dfH("ed.news.more_below")}"><ha-icon icon="mdi:arrow-down"></ha-icon></button>
        <div class="wnfoot"><span class="wnfl">${notes}<small>${dfH("ed.news.you_can_open_what_s_new")}</small></span><button class="btn primary" data-act="wnx">${dfH("ed.news.got_it")}</button></div>
      </div></div>`;
    }
    // From Settings & tools: the floating window, compact; the New items open, each folds
    const card = (it, id) => {
      const o = this._wnIsOpen(id);
      return `<div class="wncard"><button class="wnrow" data-act="wnitem" data-i="${id}" aria-expanded="${o}"><span class="wnico"><ha-icon icon="${it[1]}"></ha-icon></span><b>${esc(it[2])}</b><span class="${o ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>${o ? `<div class="wncb">${this._wnBody(it)}</div>` : ""}</div>`;
    };
    return `<div class="shbox qg qgnews" id="qgbox"><div class="shhd" data-shgrip="1" title="${dfH("ed.guide.drag_to_move_this_window")}"><span class="shgr" aria-hidden="true">⋮⋮</span><span class="asi"><ha-icon icon="mdi:creation"></ha-icon></span><span class="ast"><b>${dfH("ed.head.what_s_new")}</b><small>${dfName()} ${QG_NEWS}</small></span><button class="iconbtn qgx" data-act="wnx" aria-label="${dfH("ed.news.close")}" title="${dfH("ed.news.close")}">${SVG.close}</button></div>
      ${hero("wnmini")}
      ${secs(card, (h) => `<div class="wnlist">${h}</div>`)}
      <div class="wnfoot wnfm">${notes}</div></div>`;
  },

  /** An item of the small window: the New ones start open, the others folded. */
  _wnIsOpen(id) {
    return (this.s.wnOpen || {})[id] ?? id[0] === "n";
  },

  /** The announcement's arrow shows while there is more below; called after every draw. */
  _wnBind() {
    const sc = this.shadowRoot && this.shadowRoot.getElementById("wnscroll");
    if (!sc) return;
    const box = sc.closest(".wnbox");
    const upd = () => box.classList.toggle("end", sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 8);
    sc.onscroll = upd;
    upd();
  },
});
