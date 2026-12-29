// Joins the frontend source parts (src/card, src/panel) into the two files Home Assistant loads.
// `node tools/build.mjs` writes them; `node tools/build.mjs --check` fails if a joined file is out of date.
// Both start with the texts (src/i18n: i18n.js and <lang>.json); the other languages of the Editor go to frontend/lang.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as espree from "espree";

const root = new URL("..", import.meta.url).pathname;
const out = join(root, "custom_components/device_floorplan/frontend");
const targets = { card: "device-floorplan-card.js", panel: "device-floorplan-panel.js" };
const check = process.argv.includes("--check");

const i18nDir = join(root, "src", "i18n");
const langs = readdirSync(i18nDir).filter((f) => f.endsWith(".json")).sort();
const table = Object.fromEntries(langs.map((f) => [f.replace(/\.json$/, ""), JSON.parse(readFileSync(join(i18nDir, f), "utf8"))]));
// The Editor's texts have keys "ed.", the card settings' "set.", the rest are the dashboards'. English is always inside:
// all of it in the Editor, the dashboards' and the settings' in the card. The card also holds the dashboards' texts in every
// language; the rest is loaded from frontend/lang/<language>.json, only the language in use.
const pick = (t, ok) => Object.fromEntries(Object.entries(t).filter(([k]) => ok(k)));
const inside = {
  card: Object.fromEntries(Object.entries(table).map(([l, t]) => [l, pick(t, (k) => !k.startsWith("ed.") && !k.startsWith("ntf.") && (l === "en" || !k.startsWith("set.")))])),
  panel: { en: table.en },
};
// a card's text that names something of the Editor ({@ed.…}) takes that name with it
const withNames = (t, own) => {
  for (let more = true; more; ) {
    more = false;
    for (const m of JSON.stringify(t).matchAll(/\{@([\w.]+)\}/g)) if (!(m[1] in t)) {
      if (!(m[1] in table.en)) throw new Error(`the texts name ${m[1]}, which doesn't exist`);
      t[m[1]] = own[m[1]] ?? table.en[m[1]];
      more = true;
    }
  }
};
for (const [l, t] of Object.entries(inside.card)) withNames(t, table[l]);
withNames(inside.panel.en, table.en);
const i18nOf = (dir) => `\n// ---- translations (joined from src/i18n by tools/build.mjs: edit those files) ----\nconst DF_LANGS = ${JSON.stringify(Object.fromEntries(Object.keys(table).map((l) => [l, 1])))};\nconst DF_I18N = ${JSON.stringify(inside[dir])};\n${readFileSync(join(i18nDir, "i18n.js"), "utf8")}// ---- end of translations ----\n`;

// 0.15: src/shared parts go into both bundles, after their first part.
const sharedDir = join(root, "src", "shared");
const shared = readdirSync(sharedDir).filter((f) => f.endsWith(".js")).sort().map((f) => readFileSync(join(sharedDir, f), "utf8")).join("");

// 0.15.12: Re-Shape, the floorplan geometry engine (src/reshape, Apache-2.0), goes into the Editor's bundle (0.16.1: and the card's), with
// its licence line kept as code (RESHAPE) since comments are dropped.
const reshapeDir = join(root, "src", "reshape");
const reshape = readdirSync(reshapeDir).filter((f) => f.endsWith(".js")).sort().map((f) => readFileSync(join(reshapeDir, f), "utf8")).join("");

// The shipped files carry no comments: the sources keep every note for development; what users download is
// only code (smaller, nothing internal). Strings (CSS and HTML in templates) are left exactly as they are.
function stripComments(code) {
  const { comments } = espree.tokenize(code, { comment: true, range: true, ecmaVersion: "latest", sourceType: "script" });
  let out = "";
  let at = 0;
  for (const c of comments) {
    let [a, b] = c.range;
    // A comment alone on its line takes the whole line with it.
    const ls = code.lastIndexOf("\n", a - 1) + 1;
    const le = code.indexOf("\n", b);
    if (/^[ \t]*$/.test(code.slice(ls, a)) && /^[ \t]*$/.test(code.slice(b, le < 0 ? code.length : le))) {
      a = ls;
      b = le < 0 ? code.length : le + 1;
    } else if (/^[ \t]*$/.test(code.slice(b, le < 0 ? code.length : le))) {
      while (a > at && /[ \t]/.test(code[a - 1])) a--; // a comment at the end of a line: drop it and its spaces
    }
    out += code.slice(at, a);
    at = Math.max(at, b);
  }
  return (out + code.slice(at)).replace(/\n{3,}/g, "\n\n");
}

const version = (readFileSync(join(root, "custom_components/device_floorplan/manifest.json"), "utf8").match(/"version":\s*"([^"]+)"/) || [])[1];
const header = (name) => `// Device Floorplan ${version}: ${name}. Built from src/ by tools/build.mjs (comments are in the sources).\n`;

let stale = 0;
for (const [dir, file] of Object.entries(targets)) {
  const parts = readdirSync(join(root, "src", dir)).filter((f) => f.endsWith(".js")).sort();
  const texts = parts.map((f) => readFileSync(join(root, "src", dir, f), "utf8"));
  texts.splice(1, 0, `\n// ---- shared (joined from src/shared by tools/build.mjs) ----\n${shared}// ---- end of shared ----\n`);
  // 0.16.1: the card too (John 15 Dec): it reads the clean walls of a plan nobody has opened in the Editor since
  texts.splice(2, 0, `\n// ---- Re-Shape (joined from src/reshape; Apache-2.0, see LICENSE-ReShape and NOTICE) ----\n${reshape}// ---- end of Re-Shape ----\n`);
  texts.unshift(i18nOf(dir)); // first: the lists of every part use it
  // the Re-Shape notice stays in the shipped file (comments are stripped below): Apache License 2.0, section 4
  const reNotice = dir ? "// Includes Re-Shape (src/reshape), the floorplan geometry engine, Copyright 2026 John Kotrolos, licensed under the Apache License 2.0: see LICENSE-ReShape and NOTICE in custom_components/device_floorplan.\n" : "";
  const joined = header(dir === "card" ? "the Floorplan card and the Mobile card" : "the Floorplan Editor") + reNotice + stripComments(texts.join(""));
  const dest = join(out, file);
  if (check) {
    if (readFileSync(dest, "utf8") !== joined) {
      console.error(`${file} is out of date: run node tools/build.mjs`);
      stale++;
    }
  } else writeFileSync(dest, joined);
}
// the language files the Editor and the card settings load
mkdirSync(join(out, "lang"), { recursive: true });
for (const [l, t] of Object.entries(table)) {
  if (l === "en") continue;
  const dest = join(out, "lang", `${l}.json`), text = JSON.stringify(t);
  if (!check) writeFileSync(dest, text);
  else if (!existsSync(dest) || readFileSync(dest, "utf8") !== text) {
    console.error(`lang/${l}.json is out of date: run node tools/build.mjs`);
    stale++;
  }
}
// the version the online demo shows and reports
{
  const dest = join(root, "demo/version.js"), text = `// Written by tools/build.mjs\nexport const DF_VERSION = "${version}";\n`;
  if (!check) writeFileSync(dest, text);
  else if (!existsSync(dest) || readFileSync(dest, "utf8") !== text) {
    console.error("demo/version.js is out of date: run node tools/build.mjs");
    stale++;
  }
}
// the notifications' texts, for texts.py
{
  const dest = join(root, "custom_components/device_floorplan/notify_texts.json"), text = `${JSON.stringify(Object.fromEntries(Object.entries(table).map(([l, t]) => [l, Object.fromEntries(Object.entries(pick(t, (k) => k.startsWith("ntf."))).map(([k, v]) => [k.slice(4), v]))])), null, 1)}\n`;
  if (!check) writeFileSync(dest, text);
  else if (!existsSync(dest) || readFileSync(dest, "utf8") !== text) {
    console.error("notify_texts.json is out of date: run node tools/build.mjs");
    stale++;
  }
}
// UI rule 26 (H20): the list of every text users see, made at every build and every check
await import("./texts.mjs");
// FIELD RULE (John 25 Dec 13:26): every typed field in the Floorplan Editor has an ID (keeps its focus on a redraw)
const { execFileSync } = await import("child_process");
try {
  execFileSync(process.execPath, [new URL("./fields-check.mjs", import.meta.url).pathname], { stdio: "inherit" });
} catch (_e) {
  stale++;
}
process.exit(stale ? 1 : 0);
