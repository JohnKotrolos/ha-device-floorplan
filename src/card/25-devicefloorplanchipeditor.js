import { dfT } from "./../i18n/i18n.js";
import { CARD_VERSION, OVERLAYS, OVERLAY_ORDER, bondName } from "./00-head.js";
import { dfLangOf } from "../i18n/i18n.js";
import { planSensors } from "./02-night-look.js";
import { DeviceFloorplanChip } from "./24-devicefloorplanchip.js";

class DeviceFloorplanChipEditor extends HTMLElement {
  setConfig(c) {
    this._config = { ...(c || {}) };
    this._render();
  }

  set hass(h) {
    dfLangOf(h); // 0.14 L1: texts in this user's language
    this._hass = h;
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    const phOpts = [{ value: "", label: dfT("set.none") }];
    const bdOpts = [{ value: "", label: dfT("set.none") }];
    for (const s of planSensors(this._hass)) for (const [pid, ph] of Object.entries(s.attributes.phantoms || {})) phOpts.push({ value: `${s.attributes.plan_id}:${pid}`, label: `${ph.name} (${s.attributes.plan_name || s.attributes.plan_id})` });
    for (const s of planSensors(this._hass)) for (const [bid, b] of Object.entries(s.attributes.bonds || {})) bdOpts.push({ value: `${s.attributes.plan_id}:${bid}`, label: `${bondName(b)} (${s.attributes.plan_name || s.attributes.plan_id})` });
    const schema = [
      { name: "overlay", selector: { select: { options: OVERLAY_ORDER.map((o) => ({ value: o, label: OVERLAYS[o].label })), mode: "dropdown", custom_value: true } } },
      { name: "card_id", selector: { text: {} } },
      { name: "label", selector: { text: {} } },
      { name: "icon", selector: { icon: {} } },
      { name: "entity", selector: { entity: {} } },
      { name: "phantom", selector: { select: { options: phOpts, mode: "dropdown" } } },
      { name: "bond", selector: { select: { options: bdOpts, mode: "dropdown" } } },
      { name: "value_first", selector: { boolean: {} } },
      { name: "value_style", selector: { select: { options: [{ value: "full", label: dfT("set.full_3_of_8_on") }, { value: "short", label: dfT("set.short_3_on_all_off") }], mode: "dropdown" } } },
      { name: "glow", selector: { select: { options: [{ value: "off", label: dfT("set.off") }, { value: "standard", label: dfT("set.standard_while_something_is_on_amber") }, { value: "custom", label: dfT("set.custom_a_template_returns_the_colour") }], mode: "dropdown" } } },
      ...(this._config.glow === "standard" ? [{ name: "glow_color", selector: { text: {} } }] : []),
      ...(this._config.glow === "custom" ? [{ name: "glow_template", selector: { template: {} } }] : []),
      { name: "toggle", selector: { boolean: {} } },
      { name: "hold_action", selector: { ui_action: {} } },
      { name: "tap", selector: { select: { options: [{ value: "overlay", label: dfT("set.switch_the_floorplan_to_this_overlay") }, { value: "more-info", label: dfT("set.open_the_value_s_details") }, { value: "bond", label: dfT("set.switch_the_bond_all_together") }, { value: "none", label: dfT("set.nothing") }], mode: "dropdown" } } },
    ];
    const labels = { overlay: dfT("set.overlay_it_opens_and_glows_for"), card_id: dfT("set.card_id_of_the_floorplan_card"), label: dfT("set.label"), icon: dfT("set.icon"), entity: dfT("set.value_from_an_entity_optional"), phantom: dfT("set.or_from_a_phantom_optional"), bond: dfT("set.or_from_a_bond_optional"), tap: dfT("set.tap"), value_first: dfT("set.value_big_label_small"), value_style: dfT("set.value_style"), glow: dfT("set.icon_glow"), glow_color: dfT("set.glow_colour_optional_e_g_f2b84b"), glow_template: dfT("set.template_returns_a_colour_e_g"), toggle: dfT("set.tap_again_goes_back_to_the"), hold_action: dfT("set.hold_long_press") };
    if (!this._f) {
      this._f = document.createElement("ha-form");
      this._f.computeLabel = (s) => labels[s.name] || s.name;
      this._f.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        const v = { ...e.detail.value };
        for (const k of Object.keys(v)) if (v[k] === "" || v[k] == null) delete v[k];
        if (v.tap === "overlay") delete v.tap;
        if (v.toggle === true) delete v.toggle;
        if (v.value_first === false) delete v.value_first;
        if (v.value_style === "full") delete v.value_style;
        if (v.glow === "off") delete v.glow;
        this._config = { type: "custom:device-floorplan-chip", ...v };
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
        this._render();
      });
      this.appendChild(this._f);
    }
    this._f.hass = this._hass;
    this._f.schema = schema;
    this._f.data = { tap: "overlay", toggle: true, value_style: "full", glow: "off", ...this._config };
  }
}

if (!customElements.get("device-floorplan-chip")) customElements.define("device-floorplan-chip", DeviceFloorplanChip);
if (!customElements.get("device-floorplan-chip-editor")) customElements.define("device-floorplan-chip-editor", DeviceFloorplanChipEditor);
if (!window.customCards.some((c) => c.type === "device-floorplan-chip")) {
  window.customCards.push({
    type: "device-floorplan-chip",
    name: dfT("chip.card_name"),
    description: dfT("chip.card_desc"),
    preview: true,
    documentationURL: "https://johnkotrolos.github.io/ha-device-floorplan/reference/chip",
  });
}
console.info(`%c DEVICE-FLOORPLAN-CARD %c ${CARD_VERSION} `, "background:#03a9f4;color:#fff;border-radius:3px 0 0 3px", "background:#555;color:#fff;border-radius:0 3px 3px 0");

export { DeviceFloorplanChipEditor };
