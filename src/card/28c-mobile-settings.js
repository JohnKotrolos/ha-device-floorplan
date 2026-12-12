// Mobile card: personal display settings. Saved per Home Assistant
// user with HA's own user data, never in the dashboard: no admin needed, each phone of the family can differ. The
// dashboard's settings stay the default; "Reset to the dashboard's settings" removes the personal choice.
import { dfT } from "../i18n/i18n.js";
import { DFM_SECTIONS, DeviceFloorplanMobile } from "./26-mobile-model.js";

const DFM_PS_KEY = "device_floorplan_mobile";
// The theme colours a forced Light / Dark look sets on the card (HA's own variables, so the plans follow too).
const DFM_LOOK = {
  light: { "primary-background-color": "#f3f5f9", "secondary-background-color": "#eceff4", "card-background-color": "#ffffff", "ha-card-background": "#ffffff", "primary-text-color": "#1f2329", "secondary-text-color": "#5f6670", "divider-color": "rgba(0,0,0,.1)" },
  dark: { "primary-background-color": "#111418", "secondary-background-color": "#1c1f24", "card-background-color": "#1c1f24", "ha-card-background": "#1c1f24", "primary-text-color": "#e8eaed", "secondary-text-color": "#9aa0a6", "divider-color": "rgba(255,255,255,.12)" },
};

Object.assign(DeviceFloorplanMobile.prototype, {
  /** Read this user's choice once. */
  _psLoad() {
    if (this._psAsked || !this._hass) return;
    this._psAsked = true;
    Promise.resolve(this._hass.callWS({ type: "frontend/get_user_data", key: DFM_PS_KEY }))
      .then((r) => {
        this._ps = (r && r.value) || {};
        this._psApply();
        this._kick(true);
      })
      .catch(() => (this._ps = {}));
  },

  _psSave() {
    Promise.resolve(this._hass.callWS({ type: "frontend/set_user_data", key: DFM_PS_KEY, value: this._ps || {} })).catch(() => {});
    this._psApply();
    this._frozen = null;
    this._kick(true);
  },

  /** Density and look on the card itself (classes and theme variables). */
  _psApply() {
    const ps = this._ps || {};
    // The card and its page layer (the bar and the sheets live there on a dashboard) get the same density and look.
    const roots = [[this, this.shadowRoot && this.shadowRoot.querySelector("div.dfm")]];
    if (this._lay) roots.push([this._lay, this._lay.shadowRoot && this._lay.shadowRoot.querySelector("div.lay")]);
    const L = DFM_LOOK[ps.look];
    for (const [el, host] of roots) {
      if (!host) continue;
      host.classList.toggle("d-compact", ps.density === "compact");
      host.classList.toggle("d-detailed", ps.density === "detailed");
      for (const k of Object.keys(DFM_LOOK.light)) el.style.removeProperty(`--${k}`);
      if (L) for (const [k, v] of Object.entries(L)) el.style.setProperty(`--${k}`, v);
    }
  },

  /** The Home sections: this user's order and choice, else the dashboard's. */
  _psSections() {
    const ps = (this._ps || {}).sections;
    if (!Array.isArray(ps)) return null;
    return ps.filter((s) => s && DFM_SECTIONS.includes(s.k));
  },

  _psSheet() {
    const ps = this._ps || {};
    const seg = (key, vals, cur) => `<div class="atabs pss">${vals.map((v) => `<button class="${v === cur ? "on" : ""}" data-a="psset" data-v="${key}|${v}">${dfT(`ps.${key}_${v}`)}</button>`).join("")}</div>`;
    const base = this._secOrderBase();
    const list = this._psSections() || DFM_SECTIONS.map((k) => ({ k, on: base.includes(k) })).sort((a, b) => (base.indexOf(a.k) + 99 * !a.on) - (base.indexOf(b.k) + 99 * !b.on));
    const secs = list.map((s, i) => `<div class="psrow"><span class="nm">${dfT(`mob.sec_${s.k}`)}</span><button class="ib" data-a="psmove" data-v="${i}|-1" ${i ? "" : "disabled"} aria-label="${dfT("ps.up")}"><ha-icon icon="mdi:chevron-up"></ha-icon></button><button class="ib" data-a="psmove" data-v="${i}|1" ${i < list.length - 1 ? "" : "disabled"} aria-label="${dfT("ps.down")}"><ha-icon icon="mdi:chevron-down"></ha-icon></button><button class="ib ${s.on ? "on" : ""}" data-a="pseye" data-v="${i}" aria-label="${dfT(s.on ? "ps.hide" : "ps.show")}"><ha-icon icon="${s.on ? "mdi:eye-outline" : "mdi:eye-off-outline"}"></ha-icon></button></div>`).join("");
    const mine = Object.keys(ps).length > 0;
    return `<h3 class="sh"><ha-icon icon="mdi:cog-outline"></ha-icon>${dfT("ps.title")}<button class="x" data-a="close" aria-label="${dfT("mob.close")}"><ha-icon icon="mdi:close"></ha-icon></button></h3>
      <p class="fhint">${dfT("ps.lead")}</p>
      <div class="acth">${dfT("ps.density")}</div>${seg("density", ["compact", "balanced", "detailed"], ps.density || "balanced")}
      <div class="acth">${dfT("ps.look")}</div>${seg("look", ["light", "dark", "auto"], ps.look || "auto")}
      <div class="acth">${dfT("ps.sections")}</div>${secs}
      ${mine ? `<button class="actmore plain" data-a="psreset">${dfT("ps.reset")}</button>` : ""}`;
  },

  /** The dashboard's own order (the card editor's `sections`). */
  _secOrderBase() {
    const v = this._config.sections;
    return Array.isArray(v) && v.length ? v.filter((x) => DFM_SECTIONS.includes(x)) : DFM_SECTIONS;
  },

  /** Actions of the sheet; true when handled. */
  _psAct(a, v) {
    if (!["psset", "psmove", "pseye", "psreset"].includes(a)) return false;
    const ps = { ...(this._ps || {}) };
    if (a === "psreset") {
      this._ps = {};
      this._psSave();
      return true;
    }
    if (a === "psset") {
      const [k, val] = v.split("|");
      if ((k === "density" && val === "balanced") || (k === "look" && val === "auto")) delete ps[k];
      else ps[k] = val;
    } else {
      const base = this._secOrderBase();
      const list = (this._psSections() || DFM_SECTIONS.map((k) => ({ k, on: base.includes(k) })).sort((x, y) => (base.indexOf(x.k) + 99 * !x.on) - (base.indexOf(y.k) + 99 * !y.on))).map((s) => ({ ...s }));
      if (a === "psmove") {
        const [i, d] = v.split("|").map(Number);
        const j = i + d;
        if (list[j]) [list[i], list[j]] = [list[j], list[i]];
      } else list[Number(v)].on = !list[Number(v)].on;
      ps.sections = list;
    }
    this._ps = ps;
    this._psSave();
    return true;
  },
});

export { DFM_LOOK, DFM_PS_KEY };
