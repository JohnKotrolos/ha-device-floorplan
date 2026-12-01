// 0.14.9.42 (FEEDBACK-0.14.9.41-RESTART): Home Assistant's restarts, from the integration (it records stop / start /
// started). A restart restores every entity, so what changed inside a restart window isn't a real change: history
// (Activity, Home Review, "x ago", appliance times) leaves it out. One copy per page (window), fetched at most once a minute.
const DF_RESTART_PAD = 120000; // after HA has started, entities still settle for a while
/** The restart windows [{a, b, stop, start, started}] (ms), oldest first; [] until loaded (then refreshed in the background). */
function dfRestartWins(hass) {
  const R = (window.__dfRestarts = window.__dfRestarts || { at: 0, list: null, busy: false });
  if (hass && hass.callWS && !R.busy && Date.now() - R.at > 60000) {
    R.busy = true;
    hass.callWS({ type: "device_floorplan/restarts" })
      .then((r) => (R.list = (r && r.restarts) || []))
      .catch(() => (R.list = R.list || []))
      .finally(() => {
        R.at = Date.now();
        R.busy = false;
      });
  }
  return (R.list || []).filter((r) => r && r.start).map((r) => ({ ...r, a: r.stop || r.start, b: (r.started || r.start) + DF_RESTART_PAD }));
}
/** The restart window holding a time (ms or an ISO string), else null. */
function dfInRestart(hass, t) {
  const v = typeof t === "number" ? t : Date.parse(t);
  if (!Number.isFinite(v)) return null;
  return dfRestartWins(hass).find((w) => v >= w.a && v <= w.b) || null;
}
/** Does a restart fall between two times? (things before and after one are never grouped) */
function dfRestartBetween(hass, t0, t1) {
  const [lo, hi] = t0 < t1 ? [t0, t1] : [t1, t0];
  return dfRestartWins(hass).some((w) => w.b >= lo && w.a <= hi);
}
/** A span's length without the restart windows in it. */
function dfSpanLive(hass, t0, t1) {
  let ms = Math.max(0, t1 - t0);
  for (const w of dfRestartWins(hass)) ms -= Math.max(0, Math.min(t1, w.b) - Math.max(t0, w.a));
  return Math.max(0, ms);
}
