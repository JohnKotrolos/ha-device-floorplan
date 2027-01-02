// UI rule 26 (PLAN H20) and the translation: every text users see is in src/i18n/en.json.
//  - writes tools/texts.txt (not shipped): the English texts, sorted, so "what does DF already say about this?" is one search;
//  - fails when the code holds a text of its own (it would stay English in every language).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as espree from "espree";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const en = JSON.parse(readFileSync(join(root, "src/i18n/en.json"), "utf8"));
const flat = (v) => (typeof v === "string" ? [v] : Object.values(v).flatMap(flat));
const rows = [...new Set(Object.entries(en).flatMap(([k, v]) => flat(v).map((s) => `${s.replace(/\n/g, " ")}\t${k}`)))].sort((a, b) => a.localeCompare(b));
writeFileSync(join(root, "tools/texts.txt"), `${rows.join("\n")}\n`);

// names and technical words that are the same in every language ("Sync pressed": a reason kept with a sync, never shown)
const SAME = new Set(["Device Floorplan", "Home Assistant", "Auto-Shape", "Re-Shape", "Sextant", "GitHub", "Wi-Fi", "Zigbee", "Bluetooth", "Matter", "Thread", "Z-Wave", "English", "Deutsch", "DF", "lm", "LQI", "evice", "loorplan", "device_floorplan.",
  "Sync pressed"]);
const SHOWN = /^(title|aria-label|placeholder|alt|label|data-droptext)$/;
const found = [];
const walk = (n, f, up = []) => {
  if (!n || typeof n.type !== "string" || f(n, up) === false) return;
  for (const [k, v] of Object.entries(n)) {
    if (k === "loc" || k === "range") continue;
    for (const x of Array.isArray(v) ? v : [v]) if (x && typeof x.type === "string") walk(x, f, [...up, n]);
  }
};
for (const dir of ["panel", "card", "shared"]) {
  for (const f of readdirSync(join(root, "src", dir)).filter((x) => x.endsWith(".js")).sort()) {
    const code = readFileSync(join(root, "src", dir, f), "utf8");
    walk(espree.parse(code, { ecmaVersion: "latest", sourceType: "module", loc: true, range: true }), (n, up) => {
      const at = `${dir}/${f}:${n.loc.start.line}`, by = up[up.length - 1] || {};
      const say = (s) => {
        const t = s.replace(/&\w+;/g, " ").replace(/\s+/g, " ").trim();
        if (/\p{L}{2}/u.test(t) && !SAME.has(t)) found.push(`${at}  ${t.slice(0, 90)}`);
      };
      if (n.type === "CallExpression" && /^(df[TH]|matchAll|match|test|querySelector(All)?|closest|warn|error|info|log)$/.test(n.callee.name || (n.callee.property || {}).name || "")) return n.arguments.length > 1 && /^df/.test(n.callee.name || "") ? undefined : false;
      if (n.type === "ThrowStatement" || (n.type === "BinaryExpression" && /^[!=]==?$/.test(n.operator))) return false;
      if (n.type === "Literal" && typeof n.value === "string") {
        // a sentence or a title: a capital first and a second word, or several plain words
        if (/^[A-Z][a-z]+[ ,][\p{L}(]/u.test(n.value) && !/[{}<>=]|mdi:/.test(n.value)) say(n.value);
      } else if (n.type === "TemplateLiteral" && by.type !== "TaggedTemplateExpression") {
        const html = n.quasis.map((q) => q.value.cooked).join("\u0001"); // \u0001: a value
        if (/[<>]/.test(html) && !/\{[^{}]*:[^{}]*;/.test(html)) {
          for (const m of html.replace(/^[^<>]*>/, ">").matchAll(/>([^<>]*)</g)) if (!/=$/.test(m[1])) say(m[1].replaceAll("\u0001", " "));
          for (const m of html.matchAll(/\b([\w-]+)="([^"]*)"/g)) if (SHOWN.test(m[1])) say(m[2].replaceAll("\u0001", " "));
        } else if (/^[A-Z][a-z]+ [\p{L}(]/u.test(html) && !/[{};=]/.test(html)) say(html.replaceAll("\u0001", "…"));
      }
      return undefined;
    });
  }
}
console.log(`tools/texts.txt: ${rows.length} texts`);
if (found.length) {
  console.error(`texts written in the code (put them in src/i18n/en.json):\n  ${found.join("\n  ")}`);
  process.exitCode = 1;
}
