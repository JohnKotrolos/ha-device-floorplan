// 0.14.9.42: Home Assistant's restarts, from the integration (it records stop / start /
// started). A restart restores every entity, so what changed inside a restart window isn't a real change: history
// (Activity, Home Review, "x ago", appliance times) leaves it out. One copy per page (window), fetched at most once a minute.
import { dfT } from "../i18n/i18n.js";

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

/** 0.15.2: when a running appliance really started (ms), from Home Assistant's history of its running / status
 *  entity: the last switch from not running to running, where "unavailable", "unknown" and anything inside a
 *  restart window don't count (HA restarted or the device reconnected; it kept running). Asked once per state
 *  (the entity's last_changed), so a real new start is asked again. null until the history has answered. */
function dfRunStart(hass, st, isOn) {
  const C = (window.__dfRunStart = window.__dfRunStart || {});
  const eid = st.entity_id;
  const key = `${eid}|${st.last_changed}`;
  const c = C[eid];
  if (c && c.key === key) return c.t;
  C[eid] = { key, t: null };
  if (!hass || !hass.callWS) return null;
  hass
    .callWS({ type: "history/history_during_period", start_time: new Date(Date.now() - 2 * 86400000).toISOString(), entity_ids: [eid], minimal_response: true, no_attributes: true, significant_changes_only: false })
    .then((r) => {
      let on = false;
      let t = null;
      for (const h of (r && r[eid]) || []) {
        const v = h.s ?? h.state;
        const at = h.lu != null ? h.lu * 1000 : Date.parse(h.last_updated || h.last_changed);
        if (v === "unavailable" || v === "unknown" || !Number.isFinite(at)) continue;
        const now = isOn(v);
        if (now && !on && !dfInRestart(hass, at)) t = at; // a start (a restart in between keeps the earlier one)
        if (now && !on && t == null) t = at; // on since the first record we have
        if (!now) t = null;
        on = now;
      }
      if (C[eid] && C[eid].key === key && on && t) C[eid].t = t;
    })
    .catch(() => {});
  return null;
}

/** 0.15.2: an appliance's time as the machines show it: "45 min" under an hour, else "3 h 53 min" (long) and
 *  "3:53" (tile / marker). kind: "left" (remaining) or "elapsed". Returns [long, short]. */
function dfApplDur(n, kind) {
  if (n < 60) return [dfT(kind === "left" ? "appl.min_left" : "appl.min_elapsed", { n }), dfT("unit.min", { n })];
  const h = Math.floor(n / 60);
  const m = n % 60;
  return [dfT(kind === "left" ? "appl.hm_left" : "appl.hm_elapsed", { h, m }), `${h}:${String(m).padStart(2, "0")}`];
}

export { DF_RESTART_PAD, dfApplDur, dfInRestart, dfRestartBetween, dfRestartWins, dfRunStart, dfSpanLive };
