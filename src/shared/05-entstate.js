import { dfT } from "./../i18n/i18n.js";
// A sensor's state in words. Home Assistant says "Clear / Detected" for every kind, and some translations of that read
// like a fault ("not found"): for these kinds DF says what was or wasn't detected. Everything else: Home Assistant's words.
const DF_DETECT = {
  motion: ["motion.clear", "motion.detected"], occupancy: ["occ.clear", "occ.detected"],
  smoke: ["smoke.clear", "smoke.detected"], gas: ["gas.clear", "gas.detected"], carbon_monoxide: ["co.clear", "co.detected"],
  sound: ["sound.clear", "sound.detected"], vibration: ["vibration.clear", "vibration.detected"],
};
/** s = another state than the present one (history). */
function dfEntState(hass, st, s) {
  const v = s === undefined ? st.state : s;
  const w = (v === "on" || v === "off") && String(st.entity_id).startsWith("binary_sensor.") && DF_DETECT[(st.attributes || {}).device_class];
  if (w) return dfT(w[v === "on" ? 1 : 0]);
  return hass.formatEntityState ? (s === undefined ? hass.formatEntityState(st) : hass.formatEntityState(st, s)) : v;
}


export { dfEntState };
