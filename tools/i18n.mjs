// Checks the texts (src/i18n) and the code that uses them. `node tools/i18n.mjs`; GitHub runs it on every change.
//  Errors: a key the code uses that isn't in en.json; a key a language has and English hasn't; a place ({name}), mark ({b})
//  or label name ({@key}) that is in one and not in the other; HTML or a straight double quote in a translation; a
//  plural form the language doesn't have; a glossary name written otherwise (glossary.json); a name that stays
//  English translated; the sketch page's English different from en.json.
//  Listed only: texts a language has no translation for (they show in English).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = join(root, "src", "i18n");
const load = (l) => JSON.parse(readFileSync(join(dir, `${l}.json`), "utf8"));
const en = load("en");
const glossary = JSON.parse(readFileSync(join(root, "tools", "glossary.json"), "utf8"));
const errors = [];
const err = (l, key, what) => errors.push(`${l}: ${key}: ${what}`);
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const HTML = /<\/?(a|b|i|p|em|br|hr|div|span|strong|small|img|svg|script|style|button|code|kbd|ul|li)\b/i;
const CATS = new Set(["zero", "one", "two", "few", "many", "other"]);
const isPlural = (v) => isObj(v) && Object.keys(v).every((k) => CATS.has(k));
const marks = (s) => (String(s).match(/\{[^{}]*\}/g) || []).sort();
const flat = (v) => (isObj(v) ? Object.values(v).flatMap(flat) : [String(v)]);

// ---------------------------------------------------------------- the keys the code uses
const used = new Set();
const built = new Set(); // dfT(`chip.n_${x}`): its fixed beginning
for (const d of ["card", "panel", "shared"]) {
  for (const f of readdirSync(join(root, "src", d)).filter((x) => x.endsWith(".js"))) {
    const s = readFileSync(join(root, "src", d, f), "utf8");
    for (const m of s.matchAll(/\bdf[TH]\("([^"]+)"/g)) used.add(m[1]);
    for (const m of s.matchAll(/\bdf[TH]\(`([^`$]+)\$\{/g)) built.add(m[1]);
  }
}
for (const k of used) if (!(k in en)) err("en", k, "used in the code, not in en.json");
for (const [k, v] of Object.entries(en)) for (const s of flat(v)) {
  for (const m of s.matchAll(/\{@([\w.]+)\}/g)) if (!(m[1] in en)) err("en", k, `names ${m[1]}, which doesn't exist`);
  if (HTML.test(s)) err("en", k, "HTML in a text (use {b}…{/b})");
}

// ---------------------------------------------------------------- the sketch page's own English
{
  const html = readFileSync(join(root, "custom_components/device_floorplan/frontend/guide/sketch.html"), "utf8");
  const plain = (s) => s.replace(/<(\/?)(b|em)>/g, "{$1$2}").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
  for (const m of html.matchAll(/data-t="(\w+)">([\s\S]*?)<\/(?:h1|h2|p|span|figcaption|button|div)>/g)) {
    if (en[`ed.sketch.${m[1]}`] !== plain(m[2])) err("en", `ed.sketch.${m[1]}`, "guide/sketch.html says it otherwise");
  }
}

// ---------------------------------------------------------------- one language
function compare(l, key, a, b, cats) {
  if (isObj(a) && !isPlural(a)) { // one sentence per kind ({floor, plan})
    if (!isObj(b)) return err(l, key, "needs one text per kind");
    for (const k of Object.keys(a)) if (k in b) compare(l, `${key}.${k}`, a[k], b[k], cats); else err(l, `${key}.${k}`, "missing");
    for (const k of Object.keys(b)) if (!(k in a)) err(l, `${key}.${k}`, "English has no such kind");
    return;
  }
  if (isObj(b)) {
    if (!isPlural(a) && !String(a).includes("{n}")) return err(l, key, "plural forms, but English counts nothing here");
    for (const c of Object.keys(b)) if (!cats.has(c)) err(l, key, `this language has no plural form "${c}"`);
    if (!("other" in b)) err(l, key, 'plural form "other" is missing');
    for (const [c, s] of Object.entries(b)) one(l, `${key}.${c}`, isObj(a) ? a[c] ?? a.other : a, s, c === "one" && isObj(a) ? a.one : null);
    return;
  }
  if (isObj(a)) return cats.size > 1 ? err(l, key, "needs plural forms") : one(l, key, a.other, b);
  one(l, key, a, b);
}
const bare = (x) => x.normalize("NFD").replace(/[\u0300\u0301]/g, "").normalize("NFC"); // without accents (ενοποίηση, ενοποιημένη)
function one(l, key, a, b, alt = null) {
  if (typeof b !== "string" || !b.trim()) return err(l, key, "empty");
  const same = (x) => JSON.stringify(marks(x)) === JSON.stringify(marks(b));
  const noN = (x) => marks(x).filter((m) => m !== "{n}").join() === marks(b).filter((m) => m !== "{n}").join();
  if (((glossary.norefs || {})[l] || []).includes(key)) a = a.replace(/\{@[^}]*\}/g, (m) => (b.includes(m) ? m : "")); // John's wording describes the label instead of quoting it
  if (!same(a) && !(alt && same(alt)) && !(/\.(one|two|zero)$/.test(key) && noN(a))) err(l, key, `places differ: ${marks(a).join(" ") || "none"} / ${marks(b).join(" ") || "none"}`);
  if (HTML.test(b)) err(l, key, "HTML in a text");
  if (b.includes('"')) err(l, key, 'a straight " (use the language\'s own quotes)');
  for (const w of glossary.keep) if (a.includes(w) && !b.includes(w)) err(l, key, `"${w}" stays in English`);
  const plain = glossary.keep.reduce((x, w) => x.replaceAll(w, ""), a.replace(/\{@[^}]*\}/g, ""));
  for (const [term, t] of Object.entries(glossary.terms)) {
    if (!new RegExp(`(?<![\\w-])${term}(?![\\w-])`).test(plain) || (glossary.free[l] || []).includes(key)) continue;
    const want = [].concat(t[l]);
    if (!want.some((w) => new RegExp(w, "iu").test(bare(b)))) err(l, key, `"${term}" is "${want[0]}" (${b.slice(0, 70)})`);
  }
}
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json") && x !== "en.json").sort()) {
  const l = f.replace(/\.json$/, ""), t = load(l);
  const cats = new Set(new Intl.PluralRules(l).resolvedOptions().pluralCategories);
  const missing = Object.keys(en).filter((k) => !(k in t));
  for (const k of Object.keys(t)) if (!(k in en)) err(l, k, "English has no such text");
  for (const k of Object.keys(en)) if (k in t) compare(l, k, en[k], t[k], cats);
  console.log(`${l}: ${Object.keys(en).length - missing.length} of ${Object.keys(en).length} texts${missing.length ? `; shown in English: ${missing.slice(0, 20).join(", ")}${missing.length > 20 ? " …" : ""}` : ""}`);
}
const named = new Set(Object.values(en).flatMap(flat).flatMap((s) => [...s.matchAll(/\{@([\w.]+)\}/g)].map((m) => m[1])));
const idle = Object.keys(en).filter((k) => !used.has(k) && !named.has(k) && !/^(ntf|ed\.(srv|kind|sketch))\./.test(k) && ![...built].some((b) => k.startsWith(b)));
if (idle.length) console.log(`in en.json, not found in the code: ${idle.join(", ")}`);
for (const e of errors.slice(0, 200)) console.error(`  ${e}`);
if (errors.length) console.error(`${errors.length} error(s)`);
process.exitCode = errors.length ? 1 : 0;
