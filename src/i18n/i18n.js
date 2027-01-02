// The texts of the card and the Floorplan Editor in the user's language (English when a text has no translation).
// tools/build.mjs supplies locale data for each bundle; additional locale files load only when needed.
import { DF_I18N, DF_LANGS } from "./data.js";
let dfLang = "en";
let dfLoc = "en";
const DF_LIVE = [];
/** The language file for a Home Assistant language: "el", "de", "de-CH" → "de", "zh-Hans" / "zh-CN" → "zh"; else English. */
function dfPickLang(lang) {
  const low = String(lang || "en").toLowerCase(), base = low.split("-")[0];
  // #34 / #35: Simplified Chinese (zh.json, by 岳辉) for zh, zh-Hans, zh-CN, zh-SG; Traditional (zh-Hant, zh-TW, zh-HK,
  // zh-MO) has no file yet and stays English
  if (base === "zh" && /^zh-(hant|tw|hk|mo)\b/.test(low)) return "en";
  return DF_LANGS[low] ? low : DF_LANGS[base] ? base : "en";
}
function dfSetLang(lang) {
  const was = dfLang;
  dfLoc = String(lang || "en");
  dfLang = dfPickLang(lang);
  if (dfLang !== was) dfRefill();
}
/** Lists and tables with texts in them, written once in the code: filled again when the language changes. */
function dfLive(make) {
  const o = make();
  DF_LIVE.push([o, make]);
  return o;
}
function dfRefill() {
  for (const [o, make] of DF_LIVE) {
    const v = make();
    if (Array.isArray(o)) o.splice(0, o.length, ...v);
    else {
      for (const k of Object.keys(o)) if (!(k in v)) delete o[k];
      Object.assign(o, v);
    }
  }
}
/** Loads the texts of one language (the Editor, the card's settings). English needs nothing; a file that can't be
 *  loaded leaves English. */
const DF_LOADED = {};
function dfLoadLang(lang, base, version) {
  const l = dfPickLang(lang);
  if (l === "en") return Promise.resolve();
  DF_LOADED[l] = DF_LOADED[l] || fetch(`${base}/lang/${l}.json?v=${version}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((j) => {
    DF_I18N[l] = { ...DF_I18N[l], ...j };
    if (dfLang === l) dfRefill();
  }).catch(() => {
    delete DF_LOADED[l];
  });
  return DF_LOADED[l];
}
/** The language of this Home Assistant user (profile → Language). */
const dfHassLang = (hass) => (hass && ((hass.locale && hass.locale.language) || hass.language)) || "en";
/** For dates and times: the user's language, so "Mon" / "Δευ" / "Mo." follow it. */
const dfLocale = () => dfLoc;
/** Every time of day DF writes: 12 or 24 hours as the user's Home Assistant profile says (Time format), else as the
 *  language does. more: other parts to show (day, month) or a time zone. */
let dfTf = "";
const dfSetTime = (hass) => {
  dfTf = (hass && hass.locale && hass.locale.time_format) || "";
};
const dfH12 = () => ({ 12: true, 24: false })[dfTf] ?? !!new Intl.DateTimeFormat(dfTf === "system" ? undefined : dfLocale(), { hour: "numeric" }).resolvedOptions().hour12;
const dfClock = (t, more = {}) => new Date(t).toLocaleString(dfLocale(), { hour: "2-digit", minute: "2-digit", ...(dfH12() ? { hour12: true } : { hourCycle: "h23" }), ...more });
/** The text of a key in the current language: a {one, other…} text picks its plural from vars.n; a text written
 *  per kind ({floor, plan}) its kind from vars.sel; {@key} is the text of
 *  another key (the name of a button or setting, always as it is on the screen). */
function dfRaw(key, vars) {
  let s = (DF_I18N[dfLang] || {})[key], lang = dfLang;
  if (s == null) {
    s = DF_I18N.en[key];
    lang = "en";
  }
  if (s == null) return key;
  if (typeof s === "object" && vars && vars.sel != null && s[vars.sel] != null) s = s[vars.sel]; // one sentence per kind
  if (typeof s === "object") {
    let cat = "other";
    try {
      cat = new Intl.PluralRules(lang).select(Number(vars && vars.n));
    } catch (_e) {
      cat = "other";
    }
    s = s[cat] ?? s.other;
  }
  return s.includes("{@") ? s.replace(/\{@([\w.]+)\}/g, (_m, k) => dfRaw(k)) : s;
}
/** A number as the language writes it: 3.60 in English, 3,60 in Greek. d = decimals (without it: as many as it has). */
function dfNum(v, d) {
  if (dfLang === "en") return d == null ? String(v) : Number(v).toFixed(d);
  return Number(v).toLocaleString(dfLang, { useGrouping: false, minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 6 : d });
}
const dfVar = (v) => (typeof v === "number" && !Number.isInteger(v) && Number.isFinite(v) ? dfNum(v) : String(v));
const dfFill = (s, vars) => (vars ? s.replace(/\{(\/?\w+)\}/g, (m, k) => (vars[k] != null ? dfVar(vars[k]) : m)) : s);
/** A text as plain text, with {name} placeholders. */
function dfT(key, vars) {
  return dfFill(dfRaw(key, vars), vars);
}
/** A text for the page: made safe, its marks ({b}…{/b}, {i}, {em}, {strong}, {kbd}, {code}) turned into tags. The values are put in as
 *  the code gives them (names are escaped there). */
function dfH(key, vars) {
  const s = dfRaw(key, vars).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return dfFill(s.replace(/\{(\/?)(b|i|em|strong|kbd|code)\}/g, "<$1$2>"), vars);
}
function dfLangOf(hass) {
  if (!hass) return;
  dfSetLang(dfHassLang(hass));
  dfSetTime(hass);
}
dfSetLang(typeof document !== "undefined" && document.documentElement ? document.documentElement.lang : "en");

export { DF_LANGS, dfClock, dfH, dfHassLang, dfLang, dfLangOf, dfLive, dfLoadLang, dfLocale, dfNum, dfSetLang, dfSetTime, dfT };

export { dfH12, dfPickLang };
