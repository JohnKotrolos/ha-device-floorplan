// Bundle the frontend's ES module entry points into the files Home Assistant loads.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as espree from "espree";

const root = fileURLToPath(new URL("..", import.meta.url));
const outputDir = join(root, "custom_components/device_floorplan/frontend");
const i18nDir = join(root, "src/i18n");
const check = process.argv.includes("--check");
const localeFiles = readdirSync(i18nDir).filter((file) => file.endsWith(".json")).sort();
const translations = Object.fromEntries(localeFiles.map((file) => [
  file.replace(/\.json$/, ""),
  JSON.parse(readFileSync(join(i18nDir, file), "utf8")),
]));
const languageCodes = Object.fromEntries(Object.keys(translations).map((language) => [language, 1]));
const pick = (values, keep) => Object.fromEntries(Object.entries(values).filter(([key]) => keep(key)));
const bundles = {
  card: Object.fromEntries(Object.entries(translations).map(([language, values]) => [language, pick(values, (key) =>
    !key.startsWith("ed.") && !key.startsWith("ntf.") && (language === "en" || !key.startsWith("set."))) ])),
  panel: { en: translations.en },
};

/** Add translations referenced by dashboard settings as {@key}. */
function withNames(values, ownLanguage) {
  for (let found = true; found; ) {
    found = false;
    for (const match of JSON.stringify(values).matchAll(/\{@([\w.]+)\}/g)) {
      if (match[1] in values) continue;
      if (!(match[1] in translations.en)) throw new Error(`The texts name ${match[1]}, which doesn't exist`);
      values[match[1]] = ownLanguage[match[1]] ?? translations.en[match[1]];
      found = true;
    }
  }
}
for (const [language, values] of Object.entries(bundles.card)) withNames(values, translations[language]);
withNames(bundles.panel.en, translations.en);

const fullData = `// Generated from locale JSON files by tools/build.mjs.\nexport const DF_LANGS = ${JSON.stringify(languageCodes)};\nexport const DF_I18N = ${JSON.stringify(translations)};\n`;
const manifest = JSON.parse(readFileSync(join(root, "custom_components/device_floorplan/manifest.json"), "utf8"));
const header = `// Device Floorplan ${manifest.version}: generated from src/ by tools/build.mjs (comments are in the sources).\n`;

/** Remove source comments while preserving line breaks in the generated bundles. */
function stripComments(code) {
  const { comments } = espree.tokenize(code, { comment: true, range: true, ecmaVersion: "latest", sourceType: "module" });
  let output = "";
  let offset = 0;
  for (const comment of comments) {
    let [start, end] = comment.range;
    const lineStart = code.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = code.indexOf("\n", end);
    const nextLine = lineEnd < 0 ? code.length : lineEnd;
    if (/^[ \t]*$/.test(code.slice(lineStart, start)) && /^[ \t]*$/.test(code.slice(end, nextLine))) {
      start = lineStart;
      end = lineEnd < 0 ? code.length : lineEnd + 1;
    } else if (/^[ \t]*$/.test(code.slice(end, nextLine))) {
      while (start > offset && /[ \t]/.test(code[start - 1])) start--;
    }
    output += code.slice(offset, start);
    offset = Math.max(offset, end);
  }
  return (output + code.slice(offset)).replace(/\n{3,}/g, "\n\n");
}

/** Give each entry point its language payload without writing an intermediate file first. */
function localePlugin(values) {
  const moduleText = `export const DF_LANGS = ${JSON.stringify(languageCodes)};\nexport const DF_I18N = ${JSON.stringify(values)};\n`;
  return {
    name: "generated-i18n-data",
    setup(bundle) {
      bundle.onResolve({ filter: /^\.\/data\.js$/ }, (args) => {
        if (args.importer === join(i18nDir, "i18n.js")) return { path: "data", namespace: "generated-i18n" };
      });
      bundle.onLoad({ filter: /.*/, namespace: "generated-i18n" }, () => ({ contents: moduleText, loader: "js" }));
    },
  };
}

/** Compile one Home Assistant bundle with its own translation payload. */
function buildBundle(name, entryPoint, values) {
  return build({
    absWorkingDir: root,
    entryPoints: { [name]: join(root, entryPoint) },
    outdir: outputDir,
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    splitting: false,
    treeShaking: true,
    plugins: [localePlugin(values)],
    legalComments: "none",
    sourcemap: false,
    write: false,
  });
}

const [cardBuild, panelBuild] = await Promise.all([
  buildBundle("device-floorplan-card", "src/card/index.js", bundles.card),
  buildBundle("device-floorplan-panel", "src/panel/index.js", bundles.panel),
]);
const generated = new Map([["src/i18n/data.js", fullData]]);
for (const file of [...cardBuild.outputFiles, ...panelBuild.outputFiles]) {
  const path = relative(root, file.path);
  // Preserve the required Re-Shape attribution in the shipped Editor bundle (Apache-2.0, section 4).
  const notice = path.endsWith("device-floorplan-panel.js")
    ? "// Includes Re-Shape (src/reshape), the floorplan geometry engine, Copyright 2026 John Kotrolos, licensed under the Apache License 2.0: see LICENSE-ReShape and NOTICE in custom_components/device_floorplan.\n"
    : "";
  generated.set(path, `${header}${notice}${stripComments(file.text)}`);
}

// The Editor and settings load only the locale they need; the dashboard card has its common UI texts bundled.
for (const [language, values] of Object.entries(translations)) {
  if (language !== "en") generated.set(join("custom_components/device_floorplan/frontend/lang", `${language}.json`), JSON.stringify(values));
}
generated.set(join("demo", "version.js"), `// Written by tools/build.mjs\nexport const DF_VERSION = "${manifest.version}";\n`);
const notificationTexts = Object.fromEntries(Object.entries(translations).map(([language, values]) => [
  language,
  Object.fromEntries(Object.entries(pick(values, (key) => key.startsWith("ntf."))).map(([key, value]) => [key.slice(4), value])),
]));
generated.set(join("custom_components/device_floorplan/notify_texts.json"), `${JSON.stringify(notificationTexts, null, 1)}\n`);

let stale = 0;
for (const [path, content] of generated) {
  const destination = join(root, path);
  if (check) {
    if (!existsSync(destination) || readFileSync(destination, "utf8") !== content) {
      console.error(`${basename(destination)} is out of date: run npm run build`);
      stale++;
    }
  } else {
    mkdirSync(join(destination, ".."), { recursive: true });
    writeFileSync(destination, content);
  }
}

// Keep the upstream text inventory and editor field checks in sync on both builds and checks.
await import("./texts.mjs");
try {
  execFileSync(process.execPath, [join(root, "tools/fields-check.mjs")], { stdio: "inherit" });
} catch (_error) {
  stale++;
}
process.exit(stale ? 1 : 0);
