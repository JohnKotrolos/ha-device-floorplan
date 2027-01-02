// FIELD RULE (John 25 Dec 13:24-13:26): every field typed into or stepped with arrows in the Floorplan Editor has an ID,
// so a redraw gives it its focus back (02-render.js). This check fails the build when one has none.
import { readFileSync, readdirSync } from "fs";
const dir = new URL("../src/panel/", import.meta.url);
const SKIP = /type="(checkbox|radio|range|file|color|hidden)"/;
let bad = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith(".js")).sort()) {
  const src = readFileSync(new URL(f, dir), "utf8");
  for (const m of src.matchAll(/<(input|textarea)\b[^>]*>/g)) {
    const tag = m[0];
    if (SKIP.test(tag)) continue;
    if (/\bid="[^"]+"/.test(tag) && !/\bid=""/.test(tag)) continue;
    const line = src.slice(0, m.index).split("\n").length;
    console.log(`${f}:${line}: a typed field without an ID: ${tag.slice(0, 90)}`);
    bad++;
  }
}
if (bad) {
  console.log(`fields-check: ${bad} field(s) without an ID`);
  process.exit(1);
}
console.log("fields-check: every typed field has an ID");
