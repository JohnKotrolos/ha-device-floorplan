/* CD6 / CD8 / CD9 (John 22 Dec): approximate light output (lumens) and the light it gives on the floor plan.
 * DF's estimate, never a measurement (P1). One model for the Floorplan Editor (lumens <-> size) and the card
 * (Light levels): each lamp lights the work plane (0.8 m) as a soft down-light (Lambertian: E = k·Φ/π · dv² / d⁴,
 * dv = its height above the work plane, d = the distance), plus what the room's walls and ceiling bounce back.
 * A lamp's radius on the plan is where its light falls to LM_EDGE, chosen so that the default bulb (1.5 m on a
 * 2.6 m ceiling) is a usual 800 lm bulb; a spot is a little more concentrated (its default 0.8 m ≈ 350 lm).
 * Panels and strips keep their own sizes: a panel gives about 2500 lm per m², a strip 600 lm per metre for each
 * 0.5 m of glow. TV glow, Christmas lights and appliances have no lumens. */
const LM_PLANE = 0.8;
const LM_CEIL = 2.6;
const LM_EDGE = (800 / Math.PI) * (1.8 * 1.8) / ((1.8 * 1.8 + 1.5 * 1.5) ** 2); // ≈ 27 lx, from the default bulb
const LM_TYPES = ["bulb", "spot", "wall", "panel", "strip"];
const lmK = (type) => (type === "spot" ? 1.15 : 1);
const lmDv = (h) => Math.max(0.5, (Number.isFinite(h) ? h : LM_CEIL) - LM_PLANE);
/** Lumens of a round lamp (bulb, spot, wall lamp) whose light reaches rM metres, mounted at h metres. */
function lmFromR(type, rM, h) {
  const d2 = lmDv(h) ** 2;
  return (Math.PI * LM_EDGE * (d2 + rM * rM) ** 2) / (lmK(type) * d2);
}
/** The reach in metres of a round lamp of lm lumens at h metres. */
function lmToR(type, lm, h) {
  const d2 = lmDv(h) ** 2, s = Math.sqrt((lmK(type) * Math.max(0, lm) * d2) / (Math.PI * LM_EDGE));
  return Math.sqrt(Math.max(0, s - d2));
}
const lmPanel = (wM, hM) => 2500 * wM * hM;
const lmStrip = (lenM, glowM) => 600 * lenM * (glowM / 0.5);
/** Shown to people: about 2 significant figures (≈ 800, 1,200, 350). */
function lmRound(lm) {
  if (!(lm > 0)) return 0;
  const st = lm < 100 ? 10 : lm < 1000 ? 50 : 100;
  return Math.max(st, Math.round(lm / st) * st);
}

export { LM_CEIL, LM_TYPES, lmDv, lmFromR, lmK, lmPanel, lmRound, lmStrip, lmToR };
