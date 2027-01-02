import { dfT } from "./../i18n/i18n.js";
// ---- Heating on the plan (DESIGN-DF-HEATING-V1, John 25 Dec): when a heater heats, and the underfloor loops ----
/** HT6: "heating now" for a heater: { on: true|false, assumed: bool, why: text }.
 *  heat = the heater's settings ({src, ent}); main = its own entity (a climate, or a switch / relay made a heater). */
function dfHeatNow(hass, main, heat) {
  const st = (hass && hass.states) || {};
  const h = heat || {};
  const w = (k, v) => dfT(`ed.heat.w_${k}`, v);
  const live = (s) => s && !["unavailable", "unknown"].includes(s.state);
  const fromClimate = (s, reportedOnly) => {
    if (!live(s)) return { on: false, assumed: false, why: w("unavailable") };
    const a = s.attributes || {};
    // 1. hvac_action decides, whatever the mode (John's Legrand runs in "auto")
    if (a.hvac_action) {
      const on = a.hvac_action === "heating" || a.hvac_action === "preheating";
      return { on, assumed: false, why: on ? w("heating") : a.hvac_action === "idle" ? w("idle") : a.hvac_action === "off" ? w("off") : a.hvac_action };
    }
    if (reportedOnly) return { on: false, assumed: false, why: w("not_reported") };
    // 2. no hvac_action: heat mode, or auto on a heat-only device = assumed heating
    const modes = a.hvac_modes || [];
    const heatOnly = !modes.some((m) => ["cool", "heat_cool", "dry", "fan_only"].includes(m));
    const on = s.state === "heat" || (s.state === "auto" && heatOnly);
    return { on, assumed: on, why: on ? w("assumed", { mode: s.state }) : s.state === "off" ? w("off") : w("not_heating") };
  };
  const onOff = (s) => (!live(s) ? { on: false, assumed: false, why: w("unavailable") } : { on: s.state === "on", assumed: false, why: s.state === "on" ? w("heating") : w("off") });
  if (h.src === "entity" && h.ent) {
    const s = st[h.ent];
    return h.ent.startsWith("climate.") ? fromClimate(s, true) : onOff(s);
  }
  const s = main && st[main];
  if (!main) return { on: false, assumed: false, why: w("no_entity") };
  if (main.startsWith("climate.")) return fromClimate(s, h.src === "reported");
  return onOff(s);
}

/** Approved picture (John 25 Dec 02:04, "Radiator outline + glow"): the radiator drawn as a radiator: a box along its
 *  length, standing in the room against the wall, with fine ribs across it; neutral, not a device marker. r = its back
 *  edge on the wall (x1..y2, % of the picture), nx / ny = the unit normal into the room in width units (y / ar),
 *  depth / rib = its depth and rib spacing in % of the width. Returns {poly, ribs} in % of the picture. */
function dfRadOutline(r, nx, ny, ar, depth, rib) {
  const ax = r.x1, ay = r.y1 / ar, bx = r.x2, by = r.y2 / ar;
  const len = Math.hypot(bx - ax, by - ay) || 0.01, ux = (bx - ax) / len, uy = (by - ay) / len;
  // the picture's proportions: about a tenth of its length deep, ribs about a sixteenth apart (never thinner than real)
  depth = Math.max(depth, len / 10);
  rib = Math.max(rib, len / 16);
  const P = (x, y) => [x, y * ar];
  const poly = [P(ax, ay), P(bx, by), P(bx + nx * depth, by + ny * depth), P(ax + nx * depth, ay + ny * depth)];
  const n = Math.max(3, Math.min(60, Math.round(len / rib)));
  const ribs = [];
  for (let i = 1; i < n; i++) {
    const px = ax + ux * (len * i) / n, py = ay + uy * (len * i) / n;
    ribs.push([...P(px + nx * depth * 0.2, py + ny * depth * 0.2), ...P(px + nx * depth * 0.8, py + ny * depth * 0.8)]);
  }
  return { poly, ribs };
}

/** The side of a radiator its glow, waves and outline go to: into its room (one rule for the card and the Editor). A
 *  room shape often reaches the middle of the wall, so both sides are tried at a few distances until only one side is
 *  in a room; Flip turns it round. inside(x, y) in % of the picture. Returns the radiator in width units (y / ar). */
function dfRadSide(r, ar, inside) {
  const ax = r.x1, ay = r.y1 / ar, bx = r.x2, by = r.y2 / ar;
  const len = Math.hypot(bx - ax, by - ay) || 0.01, ux = (bx - ax) / len, uy = (by - ay) / len;
  const cx = (ax + bx) / 2, cy = (ay + by) / 2;
  let nx = -uy, ny = ux;
  for (const k of [0.5, 1.5, 3]) {
    const f = inside(cx + nx * k, (cy + ny * k) * ar), b = inside(cx - nx * k, (cy - ny * k) * ar);
    if (f !== b) {
      if (b) { nx = -nx; ny = -ny; }
      break;
    }
  }
  if (r.flip) { nx = -nx; ny = -ny; }
  return { ax, ay, bx, by, len, ux, uy, cx, cy, nx, ny };
}

export { dfHeatNow, dfRadOutline, dfRadSide };
