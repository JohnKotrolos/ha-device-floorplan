import { dfT } from "./../i18n/i18n.js";
// 0.14.9.43: a person's position from Sextant, chosen per person in
// People ("Position from Sextant") as their first source. The integration asks Sextant and maps its metres onto
// our plans (device_floorplan/sextant); one fetch for every card on the page, every few seconds while needed.
import { DeviceFloorplanCard } from "./03-devicefloorplancard.js";

const DF_SX_EVERY = 5000;
const DF_SX_FRESH = 120000; // a thing not heard for 2 min is no longer placed by Sextant

/** The latest Sextant answer ({things, people}) or null; registers the card for the next update. */
function dfSextant(hass, card) {
  const S = (window.__dfSextant = window.__dfSextant || { at: 0, data: null, busy: false, cards: new Set(), timer: null });
  if (card) S.cards.add(card);
  const tick = () => {
    S.timer = null;
    for (const c of S.cards) if (!c.isConnected) S.cards.delete(c);
    if (!S.cards.size || S.busy || !hass || !hass.callWS) return;
    S.busy = true;
    hass.callWS({ type: "device_floorplan/sextant" })
      .then((r) => (S.data = r && r.available ? r : null))
      .catch(() => (S.data = null))
      .finally(() => {
        S.busy = false;
        S.at = Date.now();
        for (const c of S.cards) if (c.isConnected && c._update) c._update(true);
        if (!S.timer && S.cards.size) S.timer = setTimeout(tick, DF_SX_EVERY);
      });
  };
  if (!S.timer && !S.busy && Date.now() - S.at > DF_SX_EVERY - 200) tick();
  else if (!S.timer && !S.busy) S.timer = setTimeout(tick, DF_SX_EVERY);
  return S.data;
}

/** Sextant's choices for the People editor: each person Sextant places (owner set), then each thing. */
function dfSextantChoices(hass) {
  const st = (hass && hass.states) || {};
  const out = [];
  for (const e of Object.keys(st)) {
    const m = e.match(/^sensor\.(.+)_sextant_person_location$/);
    if (m && st[`person.${m[1]}`]) out.push({ value: `person.${m[1]}`, label: dfT("sx.person", { name: (st[`person.${m[1]}`].attributes || {}).friendly_name || m[1] }) });
  }
  for (const e of Object.keys(st)) {
    const m = e.match(/^sensor\.(.+)_sextant_location$/);
    if (m && !m[1].endsWith("_sextant_person")) out.push({ value: m[1], label: m[1].replace(/_/g, " ") });
  }
  return out;
}

Object.assign(DeviceFloorplanCard.prototype, {
  /** Where Sextant has this person: {plan, x, y, area, conf} (fresh and at home), else null. */
  _sxOf(p) {
    if (!p.sextant) return null;
    const D = dfSextant(this._hass, this);
    if (!D || !D.things) return null;
    const key = String(p.sextant).startsWith("person.") ? (D.people || {})[p.sextant] : p.sextant;
    const t = key && D.things[key];
    if (!t || t.presence === "away") return null;
    const heard = Date.parse(t.heard || "");
    if (Number.isFinite(heard) && Date.now() - heard > DF_SX_FRESH) return null;
    return t;
  },

  /** A point kept inside a room's shape: pulled towards the room's pin until it is in (shapes in % of the plan). */
  _sxInside(x, y, ar) {
    const sh = Array.isArray(ar.shape) && ar.shape.length >= 3 ? ar.shape : null;
    if (!sh) return { x, y };
    const inside = (px, py) => {
      let c = false;
      for (let i = 0, j = sh.length - 1; i < sh.length; j = i++) {
        const [xi, yi] = sh[i];
        const [xj, yj] = sh[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi) c = !c;
      }
      return c;
    };
    if (inside(x, y)) return { x, y };
    for (let k = 1; k <= 10; k++) {
      const f = k / 10;
      const qx = x + (ar.x - x) * f;
      const qy = y + (ar.y - y) * f;
      if (inside(qx, qy)) return { x: qx, y: qy };
    }
    return { x: ar.x, y: ar.y };
  },
});

export { DF_SX_EVERY, DF_SX_FRESH, dfSextant, dfSextantChoices };
