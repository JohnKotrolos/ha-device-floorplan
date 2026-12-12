// Bundle the frontend's ES module entry points into the two files Home Assistant loads.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as espree from "espree";

const root = fileURLToPath(new URL("..", import.meta.url));
const outputDir = join(root, "custom_components/device_floorplan/frontend");
const check = process.argv.includes("--check");
const i18nDir = join(root, "src/i18n");
const localeFiles = readdirSync(i18nDir).filter((file) => file.endsWith(".json")).sort();
const translations = Object.fromEntries(localeFiles.map((file) => [
  file.replace(/\.json$/, ""),
  JSON.parse(readFileSync(join(i18nDir, file), "utf8")),
]));
const translationData = `// Generated from locale JSON files by tools/build.mjs.\nexport const DF_I18N = ${JSON.stringify(translations)};\n`;
const manifest = JSON.parse(readFileSync(join(root, "custom_components/device_floorplan/manifest.json"), "utf8"));
const header = `// Device Floorplan ${manifest.version}: generated from src/ by tools/build.mjs (comments are in the sources).\n`;
const entryPoints = {
  "device-floorplan-card": join(root, "src/card/index.js"),
  "device-floorplan-panel": join(root, "src/panel/index.js"),
};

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

const result = await build({
  absWorkingDir: root,
  entryPoints,
  outdir: outputDir,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  splitting: false,
  treeShaking: true,
  plugins: [{
    name: "generated-i18n-data",
    setup(bundle) {
      bundle.onResolve({ filter: /^\.\/data\.js$/ }, (args) => {
        if (args.importer === join(root, "src/i18n/i18n.js")) {
          return { path: "data", namespace: "generated-i18n" };
        }
      });
      bundle.onLoad({ filter: /.*/, namespace: "generated-i18n" }, () => ({
        contents: translationData,
        loader: "js",
      }));
    },
  }],
  legalComments: "none",
  sourcemap: false,
  write: false,
});

const generated = new Map([
  ["src/i18n/data.js", translationData],
  ...result.outputFiles.map((file) => {
    const path = relative(root, file.path);
    // Preserve the required Re-Shape attribution in the shipped Editor bundle (Apache-2.0, section 4).
    const notice = path.endsWith("device-floorplan-panel.js")
      ? "// Includes Re-Shape (src/reshape), the floorplan geometry engine, Copyright 2026 John Kotrolos, licensed under the Apache License 2.0: see LICENSE-ReShape and NOTICE in custom_components/device_floorplan.\n"
      : "";
    return [path, `${header}${notice}${stripComments(file.text)}`];
  }),
]);
let stale = 0;
for (const [path, content] of generated) {
  const destination = join(root, path);
  if (check) {
    if (!existsSync(destination) || readFileSync(destination, "utf8") !== content) {
      console.error(`${basename(destination)} is out of date: run npm run build`);
      stale++;
    }
  } else {
    writeFileSync(destination, content);
  }
}
// Keep the upstream text inventory in sync on both builds and checks.
await import("./texts.mjs");
process.exit(stale ? 1 : 0);
