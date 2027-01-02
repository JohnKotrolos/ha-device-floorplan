import { dfH, dfT } from "./../i18n/i18n.js";
import { PANEL_PATH } from "./00-head.js";
import { dfName } from "../shared/00-dfname.js";
import { BAR_SHAPES, CARD_VERSION, CONNS, CONN_ORDER, HOLD_DEFAULT, HOLD_OPTIONS, LIVE_DEFAULT, LIVE_KINDS, NEW_OVERLAYS, OVERLAYS, OVERLAY_ORDER, TAP_DEFAULT, TAP_KINDS, TAP_OPTIONS, cesc } from "./00-head.js";
import { dfLangOf } from "../i18n/i18n.js";
import { CARD_STATE, NIGHT_DEFAULT, planSensors } from "./02-night-look.js";
import { dfSextantChoices } from "./05s-sextant.js";
import { ED_CSS, stableJson } from "./18-pdon.js";

class DeviceFloorplanCardEditor extends HTMLElement {
  setConfig(config) {
    // HA hands every config we emit straight back. Redrawing then would replace the field being
    // typed in, lose its focus and send the next keys to HA's shortcuts (#69).
    if (this._built && this._sent && stableJson(config) === this._sent) {
      this._config = { ...config };
      return;
    }
    this._config = { ...config };
    // 0.11: the test builds' "electricity" is "energy" (the card does the same), so the editor lists it too.
    if (Array.isArray(this._config.overlays) && this._config.overlays.includes("electricity")) this._config.overlays = this._config.overlays.map((o) => (o === "electricity" ? "energy" : o));
    if (this._config.electricity && !this._config.energy) this._config.energy = this._config.electricity;
    delete this._config.electricity;
    this._render();
  }

  set hass(hass) {
    dfLangOf(hass); // 0.14 L1: texts in this user's language
    const first = !this._hass;
    this._hass = hass;
    if (first) this._render();
    else this.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
    // 0.12.7: the Card Editor window's card gets live states (its preview acts like the card); the settings
    // column is not redrawn (only its fields get the new hass).
    if (this._big) {
      this._big.wrap.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
      if (this._big.card) this._big.card.hass = hass;
    }
  }

  connectedCallback() {
    // 0.12.6: a tap / long press on a device in HA's preview opens its settings (in the Card Editor window, Markers).
    if (this._onPvPick) return;
    this._onPvPick = (e) => {
      if (!this.isConnected || !this._config || !e.detail || !e.detail.id) return;
      const { id, ov } = e.detail;
      const go = () => {
        if (!this._big || !this._big.card) return;
        if (ov && this._big.card._overlay !== ov) this._big.card._setOverlay(ov);
        if (this._big.card._pick) this._big.card._pick(id);
      };
      if (this._big) return go();
      this._openBig();
      setTimeout(go, 500);
    };
    window.addEventListener("dfc-preview-pick", this._onPvPick);
  }

  disconnectedCallback() {
    if (this._dnPv) this._dnPreview(null); // DN-1: the preview's Day / Night ends with the editor
    if (this._onPvPick) window.removeEventListener("dfc-preview-pick", this._onPvPick);
    this._onPvPick = null;
    if (this._big) {
      this._big.wrap.remove();
      this._big = null;
    }
    // 0.11: the large preview belongs to the editor: it closes with it.
    CARD_STATE.EDIT_OV = null;
  }

  /** Switch HA's own preview card (and ours) to the overlay being edited. */
  _previewOv(o) {
    const seen = new Set();
    const walk = (root) => {
      if (!root || seen.has(root)) return;
      seen.add(root);
      for (const el of root.querySelectorAll("*")) {
        if (el.tagName === "DEVICE-FLOORPLAN-CARD" && el.preview && el._overlay !== o && el._overlays().includes(o)) el._setOverlay(o);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    try {
      let host = this;
      while (host.getRootNode && host.getRootNode() !== document) host = host.getRootNode().host || document;
      walk(host.shadowRoot || host);
    } catch (_e) {
      /* the preview just keeps its overlay */
    }
  }

  _emit() {
    this._sent = stableJson(this._config);
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
    // 0.11.1 / 0.13.5: the Card Editor's preview follows every setting: every save comes through here.
    if (this._big && this._big.card) this._big.card.setConfig(this._config);
  }

  _set(c, { devices = true, sections = false } = {}) {
    this._config = this._prune(c);
    this._emit();
    this._engine(true);
    if (sections) this._renderSections();
    if (devices) this._renderDevices();
  }

  _planIds() {
    const c = this._config || {};
    const list = Array.isArray(c.plans) && c.plans.length ? c.plans : [c.plan];
    return [...new Set(list.filter(Boolean))];
  }

  /** B: the property's plans when one of the card's own plans is part of it (as the card
   * shows them), else []. Opt out: property: false. */
  _propIds(any = false) {
    const c = this._config || {};
    if ((c.property === false && !any) || !this._hass) return [];
    const all = planSensors(this._hass);
    for (const id of this._planIds()) {
      const st = all.find((x) => x.attributes.plan_id === id);
      const p = st && st.attributes.property;
      if (p && Array.isArray(p.plans) && p.plans.length) return p.plans.map((r) => r.id);
    }
    return [];
  }

  /** The card's floors as the card shows them. Whole property = the property's plans
   * only; Only selected plans = the card's own plans. */
  /** The house picture of the card's site plan (none for a house cut out of it). */
  _housePic() {
    const all = planSensors(this._hass);
    for (const id of this._floorIds()) {
      const s = all.find((x) => x.attributes.plan_id === id);
      if (s && s.attributes.house_plan && s.attributes.house_plan.image_url) return s.attributes.house_plan;
    }
    return null;
  }

  _floorIds() {
    const pr = this._propIds();
    return pr.length ? pr : this._planIds();
  }

  /** All floors of this card merged (devices, rooms, bonds…), for the device and room lists. */
  _plan() {
    const all = planSensors(this._hass);
    const sens = this._floorIds().map((id) => all.find((s) => s.attributes.plan_id === id)).filter(Boolean);
    if (!sens.length) return null;
    if (sens.length === 1) return sens[0];
    const a = { devices: {}, entities: {}, bonds: {}, areas: {}, phantoms: {} };
    for (const s of sens) for (const k of Object.keys(a)) Object.assign(a[k], s.attributes[k] || {});
    return { attributes: { ...sens[0].attributes, ...a } };
  }

  _setPlans(ids) {
    const c = { ...this._config };
    // #7B: the property's plans aren't stored on the card; one of its own plans in the property keeps it linked.
    const pr = this._propIds();
    if (pr.length) ids = [this._planIds().find((id) => pr.includes(id)) || pr[0], ...ids.filter((id) => !pr.includes(id))];
    ids = [...new Set(ids.filter(Boolean))];
    if (ids.length > 1) {
      c.plans = ids;
      delete c.plan;
    } else {
      c.plan = ids[0] || "";
      delete c.plans;
    }
    // The floor the card opens on stays while the card shows it (a property floor too).
    this._config = c;
    const shown = this._floorIds();
    if (c.default_floor && (shown.length < 2 || !shown.includes(c.default_floor))) delete c.default_floor;
    this._set(c, { sections: true });
    this._renderFloors();
  }

  /** Floors as tabs: 1 · 2 · + (#75). */
  _renderFloors() {
    const box = this.querySelector("#floors");
    if (!box) return;
    const all = planSensors(this._hass);
    const ids = this._floorIds();
    if (!ids.length && all[0]) ids.push(all[0].attributes.plan_id);
    if (this._ftab == null || this._ftab >= ids.length) this._ftab = 0;
    const pr = this._propIds();
    const name = (id) => {
      const s = all.find((x) => x.attributes.plan_id === id);
      return s ? s.attributes.plan_name || id : dfT("set.not_found", { id });
    };
    const free = all.filter((s) => !ids.includes(s.attributes.plan_id));
    const cur = ids[this._ftab];
    const inPr = pr.includes(cur); // #7B: a property floor: set by the property, not picked here
    // The scope, as when creating a dashboard: the whole property (it follows the property)
    // or only the plans picked here (property: false).
    const anyPr = this._propIds(true);
    const whole = !!pr.length;
    const scope = anyPr.length ? `<div class="fscope" role="group" aria-label="${dfH("set.what_the_card_includes")}"><button class="${whole ? "on" : ""}" data-fscope="prop">${dfH("set.whole_property")}</button><button class="${whole ? "" : "on"}" data-fscope="sel">${dfH("set.only_selected_plans")}</button></div>` : "";
    box.innerHTML = `${scope}<div class="ftabs" role="tablist">${ids.map((id, i) => `<button class="${i === this._ftab ? "on" : ""}" data-ft="${i}" role="tab" title="${cesc(name(id))}">${i + 1}</button>`).join("")}<button class="add" data-fadd="1" title="${whole ? dfT("set.to_add_other_plans_choose_only") : dfT("set.add_a_floor")}" ${free.length && !whole ? "" : "disabled"}>+</button></div>
      <div class="fbody"><select class="flt" data-fsel="1" aria-label="${dfH("set.plan_of_this_floor")}" ${inPr ? "disabled" : ""}>${(inPr ? all.filter((s) => s.attributes.plan_id === cur) : all).map((s) => `<option value="${cesc(s.attributes.plan_id)}" ${s.attributes.plan_id === cur ? "selected" : ""} ${ids.includes(s.attributes.plan_id) && s.attributes.plan_id !== cur ? "disabled" : ""}>${cesc(s.attributes.plan_name || s.attributes.plan_id)}</option>`).join("")}</select>
      <button data-fmv="-1" title="${dfH("set.move_left")}" ${inPr || this._ftab === 0 || pr.includes(ids[this._ftab - 1]) ? "disabled" : ""}><ha-icon icon="mdi:arrow-left"></ha-icon></button><button data-fmv="1" title="${dfH("set.move_right")}" ${inPr || this._ftab >= ids.length - 1 ? "disabled" : ""}><ha-icon icon="mdi:arrow-right"></ha-icon></button><button data-fdel="1" title="${dfH("set.remove_this_floor_from_the_card")}" ${inPr || ids.length < 2 ? "disabled" : ""}><ha-icon icon="mdi:delete-outline"></ha-icon></button></div>
      ${inPr ? `<p class="fhint">${dfH("set.part_of_your_property_the_card")}</p>` : ""}
      ${whole ? `<p class="fhint">${dfH("set.to_add_other_plans_choose_only_2")}</p>` : ""}
      <p class="fhint">${ids.length > 1 ? dfT("set.the_markers_and_rooms_below_belong") : dfT("set.add_floors_with_to_switch_between")}</p>`;
    box.querySelectorAll("[data-fscope]").forEach((b) => b.addEventListener("click", () => {
      const c = { ...this._config };
      if (b.dataset.fscope === "prop") {
        delete c.property;
        this._set(c, { sections: true });
        this._ftab = 0;
      } else if (c.property !== false) {
        const ids = this._floorIds(); // start from what the card shows now
        c.property = false;
        delete c.plan;
        c.plans = ids;
        this._set(c, { sections: true });
      }
      this._renderFloors();
    }));
    box.querySelectorAll("[data-ft]").forEach((b) => b.addEventListener("click", () => {
      this._ftab = Number(b.dataset.ft);
      this._renderFloors();
      this._renderRooms();
      this._renderActs();
      this._renderScenes();
    }));
    const bb = this.querySelector("#bigbtn span");
    if (bb) bb.textContent = dfT("set.open_the_card_editor");
    // 0.11.1: the home's one-line summary of this card.
    const ds = this.querySelector("#dsum");
    if (ds) {
      const c = this._config;
      const nOv = Array.isArray(c.overlays) && c.overlays.length ? c.overlays.length : this._engine()._overlays().length;
      const pos = (c.buttons || {}).position || "bottom";
      ds.textContent = dfT("set.overlays_overlay_bar", { join: ids.map(name).join(" + ") || dfT("set.no_plan_yet"), n: nOv, pos: dfT(`set.pos_${pos}`) });
    }
    // 0.11.1: in the Card Editor the floor tabs also switch the preview.
    if (this._big && cur && this._big.card._floor !== cur) {
      this._big.card._floor = cur;
      this._big.card._update(true);
      if (this._big.rerender) this._big.rerender();
    }
    const add = box.querySelector("[data-fadd]");
    if (add) add.addEventListener("click", () => {
      if (!free.length) return;
      const lv = (s) => (Number.isFinite(s.attributes.level) ? s.attributes.level : 99);
      const pick = free.slice().sort((x, y) => lv(x) - lv(y))[0];
      const next = [...ids, pick.attributes.plan_id];
      // Ordered by floor level by default.
      next.sort((x, y) => lv(all.find((s) => s.attributes.plan_id === x) || { attributes: {} }) - lv(all.find((s) => s.attributes.plan_id === y) || { attributes: {} }));
      this._ftab = next.indexOf(pick.attributes.plan_id);
      this._setPlans(next);
    });
    box.querySelector("[data-fsel]").addEventListener("change", (e) => {
      const next = ids.slice();
      next[this._ftab] = e.target.value;
      this._setPlans(next);
    });
    box.querySelectorAll("[data-fmv]").forEach((b) => b.addEventListener("click", () => {
      const d = Number(b.dataset.fmv);
      const next = ids.slice();
      const j = this._ftab + d;
      if (j < 0 || j >= next.length) return;
      [next[this._ftab], next[j]] = [next[j], next[this._ftab]];
      this._ftab = j;
      this._setPlans(next);
    }));
    const del = box.querySelector("[data-fdel]");
    if (del) del.addEventListener("click", () => {
      const next = ids.filter((_x, i) => i !== this._ftab);
      this._ftab = Math.max(0, this._ftab - 1);
      this._setPlans(next);
    });
    const o = this.querySelector("#fopts");
    if (o) o.innerHTML = "";
    // On a plan of a property, the card shows the whole property unless turned off.
    const prSt = this.hass && ids.map((id) => planSensors(this.hass).find((x) => x.attributes.plan_id === id || x.attributes.plan_name === id)).find((x) => x && x.attributes.property);
    if (prSt && o) {
      o.appendChild(this._form(
        [{ name: "property", selector: { boolean: {} } }],
        { property: this._config.property !== false },
        { property: dfT("set.show_the_whole_property_site_plan", { name: prSt.attributes.property.name || dfT("set.site_plan") }) },
        (v) => {
          const c = { ...this._config };
          if (v.property === false) c.property = false;
          else delete c.property;
          this._config = this._prune(c);
          this._emit();
        },
      ));
    }
    if (ids.length > 1 && o) {
      o.appendChild(this._form(
        [
          { name: "default_floor", selector: { select: { options: [{ value: "", label: dfT("set.the_last_one_shown_on_this") }, ...ids.map((id) => ({ value: id, label: name(id) }))], mode: "dropdown" } } },
        ],
        { default_floor: this._config.default_floor || "" },
        { default_floor: dfT("set.floor_when_the_card_opens") },
        (v) => {
          const c = { ...this._config };
          if (v.default_floor) {
            c.default_floor = v.default_floor;
            c.remember_floor = false;
          } else {
            delete c.default_floor;
            delete c.remember_floor;
          }
          this._config = this._prune(c);
          this._emit();
        },
      ));
    }
  }

  /** A card instance (not on screen) that answers "does this device show in that overlay?". */
  _engine(reset = false) {
    if (!this._eng || reset) {
      this._eng = document.createElement("device-floorplan-card");
      try {
        this._eng.setConfig({ ...this._config, plan: this._planIds()[0] || "-" });
      } catch (_e) {
        /* no plan yet */
      }
    }
    this._eng.hass = this._hass;
    return this._eng;
  }

  _custom() {
    return Array.isArray(this._config.custom_overlays) ? this._config.custom_overlays : [];
  }

  /** PL-1 (John 12 Dec 18:38): where people show, one list; Live is in it and ticked unless the user unticked it
   *  (people_live: false), so existing cards keep their people in Live. */
  _peopleWhere() {
    return [...(this._config.people_live === false ? [] : ["live"]), ...(this._config.people_in || []).filter((o) => o !== "live")];
  }

  _peopleSet(list) {
    const l = list || [];
    return { people_in: l.filter((o) => o !== "live"), people_live: l.includes("live") ? undefined : false };
  }

  _ovOptions() {
    return [...[...OVERLAY_ORDER, "energy", "cleaning"].map((o) => ({ value: o, label: NEW_OVERLAYS.includes(o) ? dfT("set.new", { label: OVERLAYS[o].label }) : OVERLAYS[o].label })), ...this._custom().map((c) => ({ value: c.id, label: c.name || dfT("set.custom") }))];
  }

  /** The editor's settings forms, in display order (#70). */
  _schemas() {
    const ovOpts = this._ovOptions();
    // AI-1 (John 12 Dec 14:20): the overlays that also show the alerts of doors and windows (Security always does)
    const alertOvs = ovOpts.filter((o) => !["security", "plan", "people"].includes(o.value)).map((o) => ({ value: o.value, label: (this._config.overlay_names || {})[o.value] || (OVERLAYS[o.value] ? OVERLAYS[o.value].label : o.label) }));
    const conns = [{ value: "all", label: dfT("set.all_connections") }, ...CONN_ORDER.map((c) => ({ value: c, label: CONNS[c].label }))];
    const rail = String((this._config.buttons || {}).position || "").startsWith("rail_");
    return {
      general: [
        { name: "title", selector: { text: {} } },
        { name: "card_id", selector: { text: {} } },
        { name: "hide_admin_hint", selector: { boolean: {} } },
      ],
      buttons: [
        { name: "overlays", selector: { select: { options: ovOpts, multiple: true, reorder: true, mode: "list" } } },
        { name: "default_overlay", selector: { select: { options: ovOpts, mode: "dropdown" } } },
        { name: "buttons_position", selector: { select: { options: [{ value: "bottom", label: dfT("set.below_the_plan") }, { value: "top", label: dfT("set.above_the_plan") }, { value: "left", label: dfT("set.left_of_the_plan") }, { value: "right", label: dfT("set.right_of_the_plan") }, { value: "rail_left", label: dfT("set.side_rail_left_full_height_at") }, { value: "rail_right", label: dfT("set.side_rail_right_full_height_at") }, { value: "hidden", label: dfT("set.hidden_switch_from_other_cards_see") }], mode: "dropdown" } } },
        { name: "buttons_bar", selector: { select: { options: [{ value: "contrast", label: dfT("set.contrast_dark_on_a_light_theme") }, { value: "theme", label: dfT("set.theme_colour") }, { value: "dark", label: dfT("set.dark") }, ...(rail ? [] : [{ value: "clear", label: dfT("set.transparent_the_buttons_alone") }])], mode: "dropdown" } } },
        ...(rail ? [] : [{ name: "buttons_shape", selector: { select: { options: [{ value: "pill", label: dfT("set.pill") }, { value: "tiles", label: dfT("set.tiles") }, { value: "circles", label: dfT("set.circles") }], mode: "dropdown" } } }]),
        { name: "buttons_size", selector: { select: { options: [{ value: "s", label: dfT("set.small") }, { value: "m", label: dfT("set.medium") }, { value: "l", label: dfT("set.large") }], mode: "dropdown" } } },
        { name: "buttons_auto", selector: { boolean: {} } },
        { name: "buttons_style", selector: { select: { options: [{ value: "labels", label: dfT("set.icons_and_labels") }, { value: "icons", label: dfT("set.icons_only") }], mode: "dropdown" } } },
        ...(rail ? [] : [{ name: "buttons_space", selector: { select: { options: [{ value: "reserve", label: dfT("set.reserve_space_the_plan_fits_beside") }, { value: "float", label: dfT("set.float_over_the_plan") }], mode: "dropdown" } } }]),
        { name: "layers_button", selector: { select: { options: [{ value: "auto", label: dfT("set.automatic_away_from_a_side_overlay") }, { value: "top-right", label: dfT("set.top_right_of_the_plan") }, { value: "top-left", label: dfT("set.top_left_of_the_plan") }, { value: "bottom-right", label: dfT("set.bottom_right_of_the_plan") }, { value: "bottom-left", label: dfT("set.bottom_left_of_the_plan") }, { value: "bar", label: dfT("set.in_the_overlay_buttons") }, { value: "hidden", label: dfT("set.hidden") }], mode: "dropdown" } } },
        { name: "replay_button", selector: { select: { options: [{ value: "layers", label: dfT("set.next_to_the_layers_button_round") }, { value: "bar", label: dfT("set.in_the_overlay_bar_its_last") }, { value: "hidden", label: dfT("set.hidden") }], mode: "dropdown" } } },
        { name: "release_tips", selector: { boolean: {} } },
        { type: "expandable", name: "overlay_names", title: dfT("set.overlay_names"), icon: "mdi:rename", schema: ovOpts.filter((o) => OVERLAYS[o.value]).map((o) => ({ name: o.value, selector: { text: {} } })) },
      ],
      // 0.8.2: space around the plan for this card: the plan's default, or its own (linked or per side).
      frame: (() => {
        const f = this._config.frame || {};
        const custom = f.mode === "custom";
        const num = { number: { min: -45, max: 60, step: 1, mode: "box", unit_of_measurement: "%" } };
        return [
          { name: "frame_mode", selector: { select: { options: [{ value: "plan", label: dfT("set.the_plan_s_default_set_in") }, { value: "custom", label: dfT("set.custom_for_this_card") }], mode: "dropdown" } } },
          ...(custom ? [{ name: "frame_linked", selector: { boolean: {} } }, ...(f.linked === false ? ["t", "r", "b", "l"].map((k) => ({ name: `frame_${k}`, selector: num })) : [{ name: "frame_all", selector: num }])] : []),
          { name: "plan_position", selector: { select: { options: [{ value: "top", label: dfT("set.top_space_left_below") }, { value: "centre", label: dfT("set.centred") }], mode: "dropdown" } } },
        ];
      })(),
      overlaysA: [
        {
          type: "expandable", name: "live", title: dfT("set.live_what_it_shows"), icon: OVERLAYS.live.icon,
          schema: [
            { name: "show", selector: { select: { options: Object.entries(LIVE_KINDS).map(([value, label]) => ({ value, label })), multiple: true, mode: "list" } } },
            { name: "quiet_small", selector: { boolean: {} } },
            { name: "values", selector: { boolean: {} } },
            { name: "lights_as", selector: { select: { options: [{ value: "glow", label: dfT("set.glow_only_tap_the_glow_to") }, { value: "markers", label: dfT("set.markers") }], mode: "dropdown" } } },
            { name: "openings_as", selector: { select: { options: [{ value: "classic", label: dfT("set.classic_bars_as_before") }, { value: "realistic", label: dfT("set.realistic_doors_windows_and_shutters_as") }], mode: "dropdown" } } },
            { name: "show_off", selector: { select: { options: [{ value: "hidden", label: dfT("set.hidden_live_shows_only_what_s") }, { value: "faint", label: dfT("set.faint") }], mode: "dropdown" } } },
            { name: "touch_hint", selector: { select: { options: [{ value: "flash", label: dfT("set.flash_when_you_tap_the_plan") }, { value: "outline", label: dfT("set.a_faint_outline") }, { value: "none", label: dfT("set.nothing") }], mode: "dropdown" } } },
            { name: "motion_as", selector: { select: { options: [{ value: "pulse", label: dfT("set.room_pulse_the_room_s_edges") }, { value: "icons", label: dfT("set.icons") }, { value: "both", label: dfT("set.both") }], mode: "dropdown" } } },
          ],
        },
        {
          type: "expandable", name: "cameras", title: dfT("set.cameras_live_and_security"), icon: "mdi:cctv",
          schema: [
            { name: "cam_size", selector: { select: { options: [{ value: "s", label: dfT("set.small") }, { value: "m", label: dfT("set.medium") }, { value: "l", label: dfT("set.large") }], mode: "dropdown" } } },
            { name: "cam_layout", selector: { select: { options: [{ value: "plan", label: dfT("set.on_the_plan_next_to_each") }, { value: "strip", label: dfT("set.in_a_strip_film_in_the") }], mode: "dropdown" } } },
          ],
        },
        {
          type: "expandable", name: "lights", title: dfT("set.lights"), icon: OVERLAYS.lights.icon,
          schema: [
            { name: "switches", selector: { boolean: {} } },
            { name: "brightness", selector: { boolean: {} } },
            { name: "off", selector: { select: { options: [{ value: "faint", label: dfT("set.small_and_faint") }, { value: "normal", label: dfT("set.normal") }, { value: "hidden", label: dfT("set.hidden") }], mode: "dropdown" } } },
            { name: "all_off", selector: { boolean: {} } },
            { name: "all_on", selector: { boolean: {} } },
          ],
        },
      ],
      overlaysB: [
        { type: "expandable", name: "comfort", title: dfT("set.comfort"), icon: OVERLAYS.comfort.icon, schema: [{ name: "heatmap", selector: { boolean: {} } }, { name: "heatmap_opacity", selector: { number: { min: 15, max: 90, step: 5, mode: "slider", unit_of_measurement: "%" } } }, { name: "readings", selector: { boolean: {} } }, { name: "climate_shown", selector: { boolean: {} } }, { name: "airflow", selector: { boolean: {} } }, { name: "humidity", selector: { boolean: {} } }, { name: "humidity_alone", selector: { boolean: {} } }, { name: "climate", selector: { boolean: {} } }, { name: "combine", selector: { select: { options: [{ value: "average", label: dfT("set.average") }, { value: "min", label: dfT("set.lowest") }, { value: "max", label: dfT("set.highest") }], mode: "dropdown" } } }, { type: "grid", name: "", schema: [{ name: "range_t_min", selector: { number: { min: 10, max: 30, step: 0.5, mode: "box", unit_of_measurement: "°" } } }, { name: "range_t_max", selector: { number: { min: 15, max: 35, step: 0.5, mode: "box", unit_of_measurement: "°" } } }, { name: "range_h_min", selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } }, { name: "range_h_max", selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } } }] }] },
        { type: "expandable", name: "security", title: dfT("set.security"), icon: OVERLAYS.security.icon, schema: [{ name: "open_alert", selector: { select: { mode: "dropdown", options: [{ value: "always", label: dfT("set.always") }, { value: "night", label: dfT("set.at_night_sunset_to_sunrise") }, { value: "time", label: dfT("set.during_specific_hours") }] } } }, ...(((this._config.security || {}).open_alert) === "time" ? [{ type: "grid", name: "", column_min_width: "120px", schema: [{ name: "open_from", selector: { time: { no_second: true } } }, { name: "open_to", selector: { time: { no_second: true } } }] }] : []), { name: "alert_in", selector: { select: { multiple: true, mode: "dropdown", options: alertOvs } } }, { name: "show_quiet", selector: { boolean: {} } }, { name: "quiet_small", selector: { boolean: {} } }, { name: "cameras", selector: { boolean: {} } }, { name: "openings_as", selector: { select: { options: [{ value: "same", label: dfT("set.same_as_live") }, { value: "classic", label: dfT("set.classic_bars_as_before") }, { value: "realistic", label: dfT("set.realistic_doors_windows_and_shutters_as") }], mode: "dropdown" } } }] },
        {
          type: "expandable", name: "network", title: dfT("set.network"), icon: OVERLAYS.network.icon,
          schema: [
            { name: "connections", selector: { select: { options: conns, multiple: true, mode: "list" } } },
            { name: "links", selector: { boolean: {} } },
            { name: "min_lqi", selector: { number: { min: 0, max: 250, step: 5, mode: "slider" } } },
            { name: "hub_links", selector: { boolean: {} } },
            { name: "wifi_links", selector: { boolean: {} } },
            { name: "legend", selector: { boolean: {} } },
            { name: "labels", selector: { boolean: {} } },
            { name: "only_weak", selector: { boolean: {} } },
          ],
        },
        { type: "expandable", name: "health", title: dfT("set.health"), icon: OVERLAYS.health.icon, schema: [{ name: "low", selector: { number: { min: 5, max: 60, step: 5, mode: "slider", unit_of_measurement: "%" } } }, { name: "only_problems", selector: { boolean: {} } }] },
        { type: "expandable", name: "energy", title: dfT("set.energy"), icon: OVERLAYS.energy.icon, schema: [
          { name: "min_w", selector: { number: { min: 0, max: 200, step: "any", mode: "box", unit_of_measurement: "W" } } },
          { name: "flow", selector: { boolean: {} } },
        ] },
        { type: "expandable", name: "cleaning", title: dfT("set.cleaning"), icon: OVERLAYS.cleaning.icon, schema: [{ name: "opacity", selector: { number: { min: 15, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } }] },
      ],
      look: [
        {
          type: "expandable", name: "look", title: dfT("set.look"), icon: "mdi:palette-outline",
          schema: [
            { name: "size", selector: { number: { min: 24, max: 56, step: 2, mode: "slider", unit_of_measurement: "px" } } },
            { name: "markers", selector: { select: { options: [{ value: "icon_text", label: dfT("set.icon_and_value_e_g_45") }, { value: "icon", label: dfT("set.icon_only") }], mode: "dropdown" } } },
            { name: "names", selector: { select: { options: [{ value: "hover", label: dfT("set.on_hover") }, { value: "always", label: dfT("set.always") }, { value: "off", label: dfT("set.off") }], mode: "dropdown" } } },
            // Only when a site plan has a house picture to lay over it (Option 2 / 3;
            // a house cut out of the site plan has none); its strength only while it shows.
            ...(this._housePic() ? [{ name: "house_plan", selector: { boolean: {} } }] : []),
            ...(this._housePic() && ((this._config.look || {}).house_plan ?? !!this._housePic().on) ? [{ name: "house_opacity", selector: { number: { min: 10, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } }] : []),
          ],
        },
        {
          type: "expandable", name: "look", title: dfT("set.info_chips_temperatures_ac_battery_energy"), icon: "mdi:card-text-outline",
          schema: [
            { name: "chips", selector: { select: { options: [{ value: "dark", label: dfT("set.dark_glass_default") }, { value: "light", label: dfT("set.light") }, { value: "auto", label: dfT("set.follow_the_theme") }, { value: "custom", label: dfT("set.custom_colour") }], mode: "dropdown" } } },
            ...((this._config.look || {}).chips === "custom" ? [{ name: "chip_color", selector: { color_rgb: {} } }] : []),
            { name: "chip_bg", selector: { select: { options: [{ value: "solid", label: dfT("set.solid") }, { value: "normal", label: dfT("set.normal_default") }, { value: "light", label: dfT("set.light") }, { value: "clear", label: dfT("set.see_through") }], mode: "dropdown" } } },
            { name: "chip_size", selector: { select: { options: [{ value: "s", label: dfT("set.small") }, { value: "m", label: dfT("set.normal_default") }, { value: "l", label: dfT("set.large") }, { value: "xl", label: dfT("set.extra_large") }], mode: "dropdown" } } },
          ],
        },
      ],
      tap: [
        { type: "expandable", name: "tap", title: dfT("set.tap"), icon: "mdi:gesture-tap", schema: Object.keys(TAP_KINDS).map((name) => ({ name, selector: { select: { options: TAP_OPTIONS, mode: "dropdown" } } })) },
        { type: "expandable", name: "hold", title: dfT("set.long_press"), icon: "mdi:gesture-tap-hold", schema: Object.keys(TAP_KINDS).map((name) => ({ name, selector: { select: { options: HOLD_OPTIONS, mode: "dropdown" } } })) },
        // The other gestures next to Tap and Long press.
        { type: "expandable", flatten: true, name: "gestures", title: dfT("set.pinch_to_zoom_and_swipe"), icon: "mdi:gesture-pinch", schema: [{ name: "zoom", selector: { boolean: {} } }, { name: "floor_swipe", selector: { boolean: {} } }] },
      ],
    };
  }

  _label(s) {
    const L = {
      plan: dfT("set.plan"), title: dfT("set.title_on_the_card_optional_empty"), overlays: dfT("set.which_buttons_in_which_order_drag"), default_overlay: dfT("set.overlay_when_the_card_opens"),
      buttons_position: dfT("set.where_the_overlay_bar_is"), buttons_style: dfT("set.labels"), buttons_bar: dfT("set.overlay_bar_background"), buttons_shape: dfT("set.buttons"), buttons_size: dfT("set.size"), buttons_auto: dfT("set.automatic_status_on_the_card_s"), plan_position: dfT("set.plan_position_in_a_fixed_height"), buttons_space: dfT("set.space_for_the_overlay_bar"), frame_mode: dfT("set.space_around_the_plan"), frame_linked: dfT("set.same_on_all_four_sides"), frame_all: dfT("set.all_sides_space_trim"), frame_t: dfT("set.top"), frame_r: dfT("set.right"), frame_b: dfT("set.bottom"), frame_l: dfT("set.left"), layers_button: dfT("set.layers_button_viewers_switch_room_names"), replay_button: dfT("set.home_replay_button"), release_tips: dfT("set.show_release_tips_admins_only_one"),
      cam_size: dfT("set.size_of_the_camera_pictures"), cam_layout: dfT("set.where_the_camera_pictures_are"), lights_as: dfT("set.lights_show_as"), openings_as: dfT("set.doors_and_windows_show_as"), motion_as: dfT("set.motion_and_presence_show_as"), show_off: dfT("set.things_that_are_off"), touch_hint: dfT("set.touch_areas_devices_drawn_in_your"), show: dfT("set.show"), quiet_small: dfT("set.closed_doors_and_idle_sensors_small"), values: dfT("set.values_next_to_icons_thermostat_temperature"),
      switches: dfT("set.include_switches_and_plugs_that_run"), brightness: dfT("set.show_brightness_of_lights_that_are"), off: dfT("set.lights_that_are_off"), all_off: dfT("set.all_off_button"), all_on: dfT("set.all_on_button"),
      heatmap: dfT("set.heatmap_shown_by_default_viewers_can"), heatmap_opacity: dfT("set.heatmap_strength_viewers_can_change_it"), opacity: dfT("set.strength_of_the_last_cleaned_colours"), readings: dfT("set.temperature_labels_shown_by_default"), climate_shown: dfT("set.climate_devices_acs_thermostats_shown_by"), airflow: dfT("set.ac_air_flow_shown_by_default"),
      range_t_min: dfT("set.comfortable_temperature_from_empty_19"), range_t_max: dfT("set.up_to_empty_25"), range_h_min: dfT("set.comfortable_humidity_from_empty_30"), range_h_max: dfT("set.up_to_empty_60"), humidity: dfT("set.show_humidity"), humidity_alone: dfT("set.also_devices_with_humidity_only"), combine: dfT("set.bonds_and_phantoms_with_several_sensors"), climate: dfT("set.acs_and_thermostats_as_climate_chips"),
      chip_bg: dfT("set.background"),
      house_plan: dfT("set.house_picture_over_the_site_plan"),
      house_opacity: dfT("set.house_picture_strength"),
      zoom: dfT("set.pinch_to_zoom_two_fingers_ctrl"),
      floor_swipe: dfT("set.swipe_up_down_on_the_plan"),
      chip_size: dfT("set.size_separate_from_the_marker_size"),
      chip_color: dfT("set.colour"),
      min_w: dfT("set.now_show_devices_from_w"),
      flow: dfT("set.flow_lines_shown_by_default_viewers"),
      open_alert: dfT("set.alert_me_when_doors_or_windows"), open_from: dfT("set.from"), open_to: dfT("set.until"), alert_in: dfT("set.also_show_alerts_in"),
      show_quiet: dfT("set.show_all_sensors_when_security_opens"), cameras: dfT("set.show_cameras"),
      connections: dfT("set.connections_shown_by_default"), layers: dfT("set.layers_button_next_to_the_overlay"), links: dfT("set.draw_zigbee_links"), min_lqi: dfT("set.hide_zigbee_links_below_this_lqi"), hub_links: dfT("set.draw_hub_bridge_links_matter_bridges"), wifi_links: dfT("set.draw_wi_fi_lan_links_to"), legend: dfT("set.legend_under_the_plan"), labels: dfT("set.connection_names_next_to_icons"), only_weak: dfT("set.only_weak_and_fair_signals"),
      low: dfT("set.battery_is_low_below"), only_problems: dfT("set.only_low_batteries_and_offline_devices"),
      size: dfT("set.marker_size_icons_in_every"), markers: dfT("set.values_next_to_marker_icons_overlays"), chips: dfT("set.style"), names: dfT("set.device_names"), card_id: dfT("set.card_id_lets_other_cards_switch"),
      hide_admin_hint: dfT("set.hide_the_n_new_place_them"),
      ...TAP_KINDS,
    };
    if (OVERLAYS[s.name] && !L[s.name]) return OVERLAYS[s.name].label;
    return L[s.name] || s.name;
  }

  _data() {
    const c = this._config;
    const look = c.look || {};
    const b = c.buttons || {};
    return {
      overlays: [...OVERLAY_ORDER, ...this._custom().map((x) => x.id)],
      default_overlay: "live",
      ...c,
      ...(Array.isArray(c.overlays) ? { overlays: c.overlays.filter((o) => o !== "plan") } : {}),
      ...(c.default_overlay === "plan" ? { default_overlay: "live" } : {}),
      buttons_position: b.position || (look.dock === "hidden" ? "hidden" : "bottom"),
      buttons_style: b.style || (look.dock === "icons" ? "icons" : "labels"),
      buttons_space: b.space === "float_icons" ? "float" : b.space || "reserve",
      buttons_shape: BAR_SHAPES.includes(b.shape) ? b.shape : "pill",
      buttons_bar: String(b.position || "").startsWith("rail_") ? (["theme", "dark"].includes(b.bar) ? b.bar : "contrast") : b.space === "float_icons" || b.shape === "plain" ? "clear" : b.shape === "sidebar" ? b.bar || "dark" : b.bar || "theme",
      buttons_size: b.size || "m",
      buttons_auto: b.auto_status === true,
      plan_position: c.plan_position === "centre" ? "centre" : "top",
      frame_mode: (c.frame || {}).mode === "custom" ? "custom" : "plan",
      frame_linked: (c.frame || {}).linked !== false,
      frame_all: Number((c.frame || {}).t) || 0,
      ...Object.fromEntries(["t", "r", "b", "l"].map((k) => [`frame_${k}`, Number((c.frame || {})[k]) || 0])),
      // test9: nothing saved = Automatic (the card picks the corner away from a side Overlay Bar); it is not written.
      layers_button: c.layers_button || ((c.network || {}).layers === false ? "hidden" : "auto"),
      replay_button: c.replay === false ? "hidden" : c.replay_button || "layers",
      release_tips: c.release_tips !== false,
      live: { show: LIVE_DEFAULT, quiet_small: true, values: true, lights_as: "glow", openings_as: "classic", show_off: "hidden", motion_as: "pulse", ...(c.live || {}) },
      cameras: { cam_size: "m", cam_layout: "plan", ...(c.cameras || {}) },
      lights: { switches: true, brightness: false, off: "faint", all_off: true, all_on: false, ...(c.lights || {}) },
      comfort: { heatmap: true, heatmap_opacity: 52, readings: true, climate_shown: true, airflow: true, humidity: true, humidity_alone: true, climate: true, ...(c.comfort || {}) },
      security: { open_alert: "always", show_quiet: false, quiet_small: true, cameras: true, openings_as: "same", ...(c.security || {}) },
      network: { connections: ["all"], layers: true, links: true, min_lqi: 0, hub_links: true, wifi_links: true, legend: true, labels: false, only_weak: false, ...(c.network || {}) },
      health: { low: 20, only_problems: false, ...(c.health || {}) },
      energy: { min_w: 0, flow: true, ...(c.energy || {}) }, // 0.11: the editor shows the values in use
      cleaning: { opacity: 60, ...(c.cleaning || {}) },
      tap: { ...TAP_DEFAULT, ...(c.tap || {}) },
      hold: { ...HOLD_DEFAULT, ...(c.hold || {}) },
      zoom: c.zoom === true || (c.look || {}).zoom === true, // (older cards: look.zoom)
      floor_swipe: c.floor_swipe !== false,
      look: { size: 34, chips: "dark", chip_bg: "normal", chip_size: "m", names: c.names || "hover", markers: look.markers || (look.values === false || c.show_states === false ? "icon" : "icon_text"), ...look },
      overlay_names: { ...(c.overlay_names || {}) },
      night: { ...NIGHT_DEFAULT, ...(c.night || {}) },
    };
  }

  /** Keep only what differs from the defaults, so the YAML stays short. */
  _prune(c) {
    const defaults = this._data.call({ _config: {}, _custom: () => [] });
    const out = { ...c };
    delete out.names; // moved into look.names
    delete out.show_states; // replaced by look.markers
    delete out.default_view; // replaced by default_overlay
    if (!out.hide_admin_hint) delete out.hide_admin_hint;
    if (out.layers_button === "auto") delete out.layers_button;
    // test10: one setting for the Replay button (the older "replay: false" is folded into it); the default is not written.
    if (out.replay_button) delete out.replay;
    if (out.replay_button === "layers") delete out.replay_button;
    if (out.release_tips !== false) delete out.release_tips; // shown by default: only "off" is written
    // Zoom is a gesture (top level); swipe is on unless turned off.
    if (out.look && out.look.zoom === true && out.zoom === undefined) out.zoom = true;
    if (out.zoom !== true) delete out.zoom;
    if (out.floor_swipe !== false) delete out.floor_swipe;
    if (out.look) {
      out.look = { ...out.look };
      delete out.look.zoom;
      delete out.look.show_title; // 0.11: a title shows when there is one
      delete out.look.title;
      delete out.look.dock; // moved to buttons
      delete out.look.values; // replaced by look.markers
    }
    if (Array.isArray(out.people) && !out.people.length) delete out.people;
    if (Array.isArray(out.people_in) && !out.people_in.length) delete out.people_in;
    if (out.people_live !== false) delete out.people_live;
    for (const k of ["live", "lights", "comfort", "security", "network", "health", "energy", "cleaning", "tap", "hold", "look", "overlay_names", "rooms", "buttons", "night"]) {
      if (!out[k]) continue;
      const v = {};
      const d0 = k === "rooms" ? { show_in: ["live"], style: "label", size: "m" } : k === "buttons" ? { position: "bottom", style: "labels" } : defaults[k] || {};
      for (const [kk, vv] of Object.entries(out[k])) {
        if (vv === "" || vv == null) continue;
        if (Array.isArray(vv) && !vv.length && kk !== "show" && kk !== "show_in") continue;
        if (vv && typeof vv === "object" && !Array.isArray(vv) && !Object.keys(vv).length) continue;
        if (JSON.stringify(vv) !== JSON.stringify(d0[kk])) v[kk] = vv;
      }
      if (Object.keys(v).length) out[k] = v;
      else delete out[k];
    }
    if (out.custom_overlays && !out.custom_overlays.length) delete out.custom_overlays;
    if (JSON.stringify(out.overlays) === JSON.stringify([...OVERLAY_ORDER, ...(out.custom_overlays || []).map((x) => x.id)])) delete out.overlays;
    if (out.default_overlay === "live") delete out.default_overlay;
    for (const k of ["title", "card_id", "default_floor"]) if (!out[k]) delete out[k];
    if (Array.isArray(out.plans) && out.plans.length) delete out.plan;
    if (out.devices && !Object.keys(out.devices).length) delete out.devices;
    return out;
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._built) {
      this._built = true;
      const sec = (icon, title, p, inner) => `<h4><ha-icon icon="${icon}"></ha-icon>${title}</h4>${p ? `<p>${p}</p>` : ""}${inner}`;
      // 0.11: card settings as clear sections: title + one line; one open at a time.
      const csec = (icon, title, p, inner) => `<details class="csec"><summary><h4><ha-icon icon="${icon}"></ha-icon>${title}<ha-icon class="cv" icon="mdi:chevron-down"></ha-icon></h4>${p ? `<p>${p}</p>` : ""}</summary><div class="csb">${inner}</div></details>`;
      // 0.8.1: per floor first (Markers, Rooms), then the settings for the whole card (all floors).
      // 0.11.1: a short home (header, summary, the Card Editor button, one tip); every setting folded below,
      // in two tabs: the card (whole house) and the floors. In the Card Editor the home hides and all is open.
      this.innerHTML = `<style>${ED_CSS}</style><div class="dfe">
        <div class="dhome">
          <div class="dh"><ha-icon icon="mdi:floor-plan"></ha-icon><b>${dfName()}</b><span class="dv">${CARD_VERSION}</span><a href="https://johnkotrolos.github.io/ha-device-floorplan/" target="_blank" rel="noopener">${dfH("set.guide")} ↗</a></div>
          <p class="dsum"><ha-icon icon="mdi:information-outline"></ha-icon><span id="dsum"></span></p>
          <button class="bigbtn" id="bigbtn"><ha-icon icon="mdi:cursor-default-click-outline"></ha-icon><span>${dfH("set.open_the_card_editor")}</span></button>
          <p class="dtip"><ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>${dfH("set.new_home_replay_the_round_button")}</p>
        </div>
        <details class="dall" id="dall"><summary>${dfH("set.card_settings")}</summary>
        <div class="dcol"><h3><ha-icon icon="mdi:tune-variant"></ha-icon>${dfH("set.card_settings")}</h3><p>${dfH("set.how_the_whole_card_looks_and")}</p></div>
        <div class="dtabs"><button data-dt="card" class="on">${dfH("set.card")}</button><button data-dt="floor">${dfH("set.floors")}</button></div>
        <div class="dpane" data-pane="floor" hidden>
        <div class="fpanel"><div class="floors" id="floors"></div>
        ${sec("mdi:texture-box", dfT("set.rooms_on_this_floor"), dfT("set.rooms_from_the_floorplan_editor_rename"), `<div id="rooms"></div>`)}
        ${sec("mdi:gesture-tap-button", dfT("set.buttons_on_this_floor"), dfT("set.overlay_actions_and_light_scenes_shown"), `<div class="sub"><h5><ha-icon icon="mdi:gesture-tap-button"></ha-icon>${dfH("set.overlay_actions")}</h5><div id="oacts_f"></div></div><div class="sub"><h5><ha-icon icon="mdi:palette-outline"></ha-icon>${dfH("set.light_scenes")}</h5><div id="scenes_f"></div></div>`)}</div>
        </div>
        <div class="dpane" data-pane="card">
        <div id="fopts"></div>
        <div data-form="general"></div>
        ${csec("mdi:gesture-tap-button", dfT("set.overlay_bar"), dfT("set.which_buttons_their_order_where_the"), `<div data-form="buttons"></div><div class="sub"><h5><ha-icon icon="mdi:gesture-tap-hold"></ha-icon>${dfH("set.overlay_bar_hold_status_and_shortcuts")}</h5><p>${dfH("set.each_overlay_button_can_run_an")}</p><div id="bbar"></div></div><div class="sub"><h5><ha-icon icon="mdi:gesture-tap-button"></ha-icon>${dfH("set.overlay_actions_on_every_floor")}</h5><p>${dfH("set.your_own_buttons_under_the_plan")}</p><div id="oacts"></div></div>`)}
        ${csec("mdi:layers-outline", dfT("set.overlays"), dfT("set.your_own_overlays_first_then_what"), `<div class="sub"><h5><ha-icon icon="mdi:layers-plus"></ha-icon>${dfH("set.your_own_overlays")}</h5><p>${dfH("set.overlay_buttons_of_your_own_e")}</p><div id="custom"></div></div><div data-form="overlaysA"></div>
          <div class="sub"><h5><ha-icon icon="mdi:palette-outline"></ha-icon>${dfH("set.light_scenes_on_every_floor")}</h5><p>${dfH("set.buttons_in_the_lights_overlay_scenes")}</p><div id="scenes"></div></div>
          <div data-form="overlaysB"></div>`)}
        ${csec("mdi:texture-box", dfT("set.rooms"), dfT("set.how_room_names_look_on_the"), `<div id="roomsg"></div>`)}
        ${csec("mdi:account-group-outline", dfT("set.people"), dfT("set.each_person_at_the_room_pin_of"), `<div id="people"></div>`)}
        ${csec("mdi:weather-night", dfT("set.day_and_night"), "", `<div id="night" class="dn"></div>`)}
        ${csec("mdi:tune-variant", dfT("set.look_and_tap_behaviour"), "", `<div data-form="look"></div><button class="lk" id="chipreset"><ha-icon icon="mdi:restore"></ha-icon>${dfH("set.reset_info_chips")}</button><div data-form="tap"></div>`)}
        ${csec("mdi:border-outside", dfT("set.frame"), dfT("set.space_around_the_plan_or_trimmed"), `<div data-form="frame"></div>`)}
        </div></details>
      </div>`;
      for (const b of this.querySelectorAll("[data-dt]")) b.addEventListener("click", () => {
        for (const x of this.querySelectorAll("[data-dt]")) x.classList.toggle("on", x === b);
        for (const pn of this.querySelectorAll(".dpane")) pn.hidden = pn.dataset.pane !== b.dataset.dt;
      });
      // One card-settings section open at a time; the opened one scrolls to the top.
      for (const d of this.querySelectorAll("details.csec")) d.addEventListener("toggle", () => {
        if (!d.open) return;
        for (const o of this.querySelectorAll("details.csec")) if (o !== d) o.open = false;
        d.scrollIntoView({ block: "start", behavior: "smooth" });
      });
      this._forms = {};
      for (const box of this.querySelectorAll("[data-form]")) {
        const key = box.dataset.form;
        const f = document.createElement("ha-form");
        f.computeLabel = (s) => this._label(s);
        // AS-1 (John 12 Dec 14:01): a line under a setting where its label alone can't say what off means
        f.computeHelper = (s) => ({ show_quiet: dfT("set.off_only_open_active_or_unavailable"), alert_in: dfT("set.alerts_are_always_shown_in_security") })[s.name];
        f.addEventListener("value-changed", (e) => {
          e.stopPropagation();
          this._fromForm(key, { ...e.detail.value });
        });
        box.appendChild(f);
        this._forms[key] = f;
      }
      this.querySelector("#bigbtn").addEventListener("click", () => this._openBig());
      // 0.11: chips back to the defaults in one click.
      this.querySelector("#chipreset").addEventListener("click", () => {
        const look = { ...(this._config.look || {}) };
        for (const k of ["chips", "chip_bg", "chip_size", "chip_color", "chip_opacity", "chip_text"]) delete look[k];
        this._config = { ...this._config, look };
        if (!Object.keys(look).length) delete this._config.look;
        this._emit();
        this._engine(true);
      });
    }
    this._engine(true);
    this._renderFloors();
    this._renderSections();
    this._renderDevices();
  }

  /** Top-level config keys a form owns (so a form never writes back stale values of another one). */
  _keysOf(schema) {
    const out = [];
    for (const s of schema) {
      if (s.type === "expandable" && s.flatten) out.push(...this._keysOf(s.schema));
      else out.push(s.name);
    }
    return out;
  }

  _fromForm(key, v) {
    // 0.11: the large preview shows the overlay you are changing (chips: Comfort has the most).
    const follow = { look: "comfort", live: "live", lights: "lights", comfort: "comfort", security: "security", network: "network", health: "health", energy: "energy", cleaning: "cleaning" }[key];
    if (follow) {
      CARD_STATE.EDIT_OV = follow;
      this._previewOv(follow);
    }
    const schema = this._schemas()[key] || [];
    const c = { ...this._config };
    for (const k of this._keysOf(schema)) if (k in v) c[k] = v[k];
    if (key === "frame") {
      for (const k of this._keysOf(schema)) delete c[k];
      if (v.plan_position === "centre") c.plan_position = "centre";
      else delete c.plan_position;
      if (v.frame_mode !== "custom") delete c.frame;
      else {
        const linked = v.frame_linked !== false;
        const old = this._config.frame || {};
        const all = Number(v.frame_all) || 0;
        // Unlinking starts from the linked value; linking takes the top value.
        const side = (k) => (linked ? all : old.linked === false ? Number(v[`frame_${k}`]) || 0 : Number(old.t) || 0);
        c.frame = { mode: "custom", ...(linked ? {} : { linked: false }), t: side("t"), r: side("r"), b: side("b"), l: side("l") };
      }
      this._set(c, { sections: false });
      this._refreshForms(key);
      return;
    }
    if (key === "buttons") {
      const { space: _s, shape: _h, size: _z, bar: _b, auto_status: _a, ...keep } = this._config.buttons || {};
      const space = v.buttons_space === "float_icons" ? "float" : v.buttons_space; // "buttons only" = a transparent bar now
      const rail = String(v.buttons_position || "").startsWith("rail_");
      const wasRail = String((this._config.buttons || {}).position || "").startsWith("rail_");
      // Switching to / from the Side Rail: each keeps its own default background (rail dark, bar theme).
      let bar = v.buttons_space === "float_icons" ? "clear" : rail !== wasRail ? (rail ? "contrast" : _b && _b !== "contrast" && _b !== "dark" ? _b : "theme") : v.buttons_bar;
      if (rail && bar === "clear") bar = "contrast";
      const keepShape = rail ? _h : v.buttons_shape;
      const keepSpace = rail ? _s : space;
      c.buttons = { ...keep, position: v.buttons_position, style: v.buttons_style, ...(keepSpace && keepSpace !== "reserve" ? { space: keepSpace } : {}), ...(BAR_SHAPES.includes(keepShape) && keepShape !== "pill" ? { shape: keepShape } : {}), ...(rail ? (bar === "theme" || bar === "dark" ? { bar } : {}) : bar && bar !== "theme" ? { bar } : {}), ...(v.buttons_size && v.buttons_size !== "m" ? { size: v.buttons_size } : {}), ...(v.buttons_auto ? { auto_status: true } : {}) };
      for (const k of ["buttons_position", "buttons_style", "buttons_space", "buttons_shape", "buttons_bar", "buttons_size", "buttons_auto"]) delete c[k];
    }
    // Only what depends on the changed form is redrawn; the form you type in is left alone.
    this._set(c, { sections: false });
    this._refreshForms(key);
    if (key === "buttons" || key === "general") {
      this._renderRooms();
      if (key === "buttons") {
        this._renderBar();
        this._renderActs();
      }
    }
  }

  /** Give every form the current data; schemas only when they changed (keeps focus and open panels). */
  _refreshForms(skip) {
    const schemas = this._schemas();
    const data = this._data();
    for (const [key, f] of Object.entries(this._forms || {})) {
      f.hass = this._hass;
      const sj = JSON.stringify(schemas[key]);
      if (f._sj !== sj) {
        f._sj = sj;
        f.schema = schemas[key];
      }
      if (key !== skip) f.data = data;
      else f.data = { ...data }; // same values: ha-form keeps the field and its focus
    }
  }

  _renderSections() {
    this._refreshForms();
    this._renderCustom();
    this._renderBar();
    this._renderActs();
    this._renderScenes();
    this._renderRooms();
    this._renderPeople();
    this._renderNight();
  }

  // ---- people (#67)
  _renderPeople() {
    const box = this.querySelector("#people");
    if (!box) return;
    box.innerHTML = "";
    // Always read the current list: edits are saved without a redraw, so a list captured at draw time goes stale.
    const cur = () => (Array.isArray(this._config.people) ? this._config.people : []);
    const list = cur();
    const save = (next, redraw) => {
      const c = { ...this._config, people: next };
      this._config = this._prune(c);
      this._emit();
      if (redraw) this._renderPeople();
    };
    list.forEach((pp, i) => {
      const row = document.createElement("div");
      row.className = "prow-ed";
      const sxo = dfSextantChoices(this._hass); // 0.14.9.43: Sextant, the person's first source (only when installed)
      row.appendChild(this._form(
        [
          { name: "entity", selector: { entity: { domain: "person" } } },
          ...(sxo.length || pp.sextant ? [{ name: "sextant", selector: { select: { options: [{ value: "", label: dfT("set.off") }, ...sxo], mode: "dropdown" } } }] : []),
          { name: "room", selector: { entity: {} } },
          { name: "room2", selector: { entity: {} } },
          { name: "distance", selector: { entity: { domain: "sensor", device_class: "distance" } } },
        ],
        { ...pp },
        { entity: dfT("set.person"), sextant: dfT("set.position_from_sextant_first_then"), room: dfT("set.room_sensor_1"), room2: dfT("set.room_sensor_2_fallback"), distance: dfT("set.distance_sensor_bermuda_test") },
        (v) => {
          const next = cur().slice();
          next[i] = Object.fromEntries(Object.entries(v).filter(([, x]) => x));
          save(next, false);
        },
      ));
      const del = document.createElement("button");
      del.className = "del";
      del.innerHTML = `<ha-icon icon="mdi:delete-outline"></ha-icon>${dfH("set.remove")}`;
      del.addEventListener("click", () => save(cur().filter((_x, j) => j !== i), true));
      row.appendChild(del);
      box.appendChild(row);
    });
    const add = document.createElement("button");
    add.className = "add";
    add.innerHTML = `<ha-icon icon="mdi:plus"></ha-icon>${dfH("set.add_person")}`;
    add.addEventListener("click", () => {
      const now = cur();
      const used = new Set(now.map((x) => x.entity));
      const next = Object.keys(this._hass.states).find((e) => e.startsWith("person.") && !used.has(e));
      save([...now, next ? { entity: next } : {}], true);
    });
    box.appendChild(add);
    if (list.length) {
      box.appendChild(this._form(
        [{ name: "people_in", selector: { select: { options: this._ovOptions().filter((o) => o.value !== "people"), multiple: true, mode: "dropdown" } } }], // DN-1: chips, like every "which overlays"
        { people_in: this._peopleWhere() },
        { people_in: dfT("set.show_people_in_these_overlays") },
        (v) => {
          this._config = this._prune({ ...this._config, ...this._peopleSet(v.people_in) });
          this._emit();
        },
      ));
    }
  }

  // ---- day & night (#74; DN-1, John 18 Dec 00:20-00:27: three groups, only what applies, a preview on the card)
  /** True North of the card's plans (from their sensors), or null. */
  _planNorth() {
    const all = planSensors(this._hass);
    for (const id of this._planIds()) {
      const st = all.find((x) => x.attributes.plan_id === id), v = st && st.attributes.north;
      if (v != null && Number.isFinite(Number(v))) return Number(v);
    }
    return null;
  }

  /** The preview's moment on the card (Day / Live / Night): HA's preview and the editor's large preview. */
  _dnPreview(mode) {
    this._dnPv = mode;
    window.dispatchEvent(new CustomEvent("dfc-dn-preview", { detail: { mode } }));
    if (this._big && this._big.card && this._big.card._dnPreviewSet) this._big.card._dnPreviewSet(mode);
  }

  _renderNight() {
    const box = this.querySelector("#night");
    if (!box) return;
    const cur = () => ({ ...NIGHT_DEFAULT, ...(this._config.night || {}) });
    const set = (patch) => {
      const nv = { ...cur(), ...patch };
      for (const k of Object.keys(nv)) if (nv[k] === undefined) delete nv[k];
      this._config = this._prune({ ...this._config, night: nv });
      this._emit();
      sync();
    };
    const sw = (k, label, icon = "") => `<div class="dnrow" data-row="${k}">${icon ? `<ha-icon icon="${icon}"></ha-icon>` : ""}<span class="dnl">${label}</span><ha-switch data-sw="${k}"></ha-switch></div>`;
    if (!box._built) {
      box._built = true;
      const weathers = Object.keys(this._hass.states).filter((e) => e.startsWith("weather.")).sort();
      box.innerHTML = `
        <p class="dnlead">${dfH("set.let_your_home_follow_the_natural")}</p>
        <div class="dnpv" data-grp="on"><span>${dfH("set.preview")}</span><div class="dnseg">${["day", "live", "night"].map((m) => `<button type="button" data-pv="${m}">${{ day: dfT("set.day"), live: dfT("set.live"), night: dfT("set.night") }[m]}</button>`).join("")}</div></div>
        <h6 data-grp="on">${dfH("set.appearance")}</h6>
        <div class="dnrow" data-grp="on"><ha-icon icon="mdi:weather-sunset-down"></ha-icon><span class="dnl">${dfH("set.night_begins")}</span><select class="dnsel" data-k="mode">${[["sun", dfT("set.follow_the_sun")], ["times", dfT("set.scheduled")], ["dark", dfT("set.match_ha_theme")], ["always", dfT("set.always_night")]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></div>
        <div class="dntimes" data-row="times"><label>${dfH("set.night_starts")}<input type="time" data-k="start"></label><label>${dfH("set.night_ends")}<input type="time" data-k="end"></label></div>
        <div class="dnrow" data-grp="on"><ha-icon icon="mdi:circle-half-full"></ha-icon><span class="dnl">${dfH("set.darkness")}</span><span class="dnv" data-v="strength"></span></div>
        <input class="dnrange" data-grp="on" type="range" min="20" max="100" step="5" data-k="strength" aria-label="${dfH("set.darkness")}">
        <div class="dnrow" data-grp="on"><span class="dnl">${dfH("set.night_tone")}</span><div class="dnseg">${[["moon", dfT("set.cool_blue")], ["dim", dfT("set.neutral")]].map(([v, l]) => `<button type="button" data-tone="${v}">${l}</button>`).join("")}</div></div>
        <div data-grp="on">${sw("dim_quiet", dfT("set.dim_inactive_devices"))}</div>
        ${sw("warm_dusk", dfT("set.sunrise_and_sunset_colours"))}
        <h6>${dfH("set.natural_light")}</h6>
        <div data-grp="on">${sw("daylight", dfT("set.sunlight_and_moonlight"), "mdi:weather-night-partly-cloudy")}
          <p class="dnhelp">${dfH("set.natural_light_enters_through_your_windows")}</p>
          <div class="dnnorth" data-row="nonorth"><ha-icon icon="mdi:compass-outline"></ha-icon><div><b>${dfH("set.set_your_home_s_orientation")}</b><span>${dfH("set.df_uses_true_north_to_calculate")}</span><a href="#" data-act="north">${dfH("set.set_true_north_in_floorplan_editor")}</a></div></div>
          <div class="dnrow" data-row="weather"><ha-icon icon="mdi:weather-partly-cloudy"></ha-icon><span class="dnl">${dfH("set.weather")}</span><select class="dnsel" data-k="weather"><option value="">${dfH("set.automatic")}</option>${weathers.map((e) => `<option value="${cesc(e)}">${cesc((this._hass.states[e].attributes || {}).friendly_name || e)}</option>`).join("")}</select></div></div>
        ${sw("shutters", dfT("set.doors_and_windows"), "mdi:window-open-variant")}
        <p class="dnhelp">${dfH("set.daylight_comes_in_through_your_doors")}</p>
        <div class="dnov" data-grp="on"></div>`;
      // Apply to overlays: the chips and their add field, as everywhere in the editor
      const ov = box.querySelector(".dnov");
      ov._f = this._form([{ name: "overlays", selector: { select: { options: this._ovOptions(), multiple: true, mode: "dropdown" } } }], { overlays: cur().overlays }, { overlays: dfT("set.apply_to_overlays") }, (v) => set({ overlays: v.overlays || [] }));
      ov.appendChild(ov._f);
      box.addEventListener("change", (e) => {
        const t = e.target, k = t.dataset && t.dataset.k;
        if (k === "mode") set({ mode: t.value });
        else if (k === "start" || k === "end") set({ [k]: String(t.value || "").slice(0, 5) || undefined });
        else if (k === "weather") set({ weather: t.value || undefined });
        else if (t.dataset && t.dataset.sw) set({ [t.dataset.sw]: !!t.checked });
      });
      box.addEventListener("input", (e) => {
        if (e.target.dataset && e.target.dataset.k === "strength") {
          // read now: once the event is over, its target is no longer the slider (Home Assistant's shadow roots)
          const v = Math.max(20, Math.min(100, Number(e.target.value) || 70));
          box.querySelector('[data-v="strength"]').textContent = `${v}%`;
          clearTimeout(box._st);
          box._st = setTimeout(() => set({ strength: v }), 150);
        }
      });
      box.addEventListener("click", (e) => {
        const b = e.target.closest("[data-pv],[data-tone],[data-act]");
        if (!b) return;
        if (b.dataset.pv) { this._dnPreview(b.dataset.pv === "live" ? null : b.dataset.pv); sync(); }
        else if (b.dataset.tone) set({ style: b.dataset.tone });
        else if (b.dataset.act === "north") {
          e.preventDefault();
          window.open(`${PANEL_PATH}?north=${encodeURIComponent(this._planIds()[0] || "")}`, "_self");
        }
      });
      // the main switch, next to the section's title: Day & night on or off (off: only Natural light → Doors & windows remains)
      const h4 = box.closest("details") && box.closest("details").querySelector("summary h4");
      if (h4 && !h4.querySelector("ha-switch")) {
        const m = document.createElement("ha-switch");
        m.className = "dnmain";
        m.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const n = cur();
          if (n.mode === "off") set({ mode: n.on_mode || "sun", on_mode: undefined });
          else set({ mode: "off", on_mode: n.mode });
        });
        h4.insertBefore(m, h4.querySelector(".cv"));
        box._main = m;
      }
    }
    const sync = () => {
      const n = cur(), on = n.mode !== "off", north = this._planNorth() != null;
      if (box._main) box._main.checked = on;
      box.classList.toggle("off", !on);
      for (const el of box.querySelectorAll("[data-grp=on]")) el.hidden = !on;
      const row = (k, show) => { const el = box.querySelector(`[data-row="${k}"]`); if (el) el.hidden = !show; };
      row("times", on && n.mode === "times");
      row("warm_dusk", on && n.mode === "sun");
      row("nonorth", on && !north);
      row("weather", on && north && n.daylight !== false);
      row("shutters", true);
      const val = (k, v) => { const el = box.querySelector(`[data-k="${k}"]`); if (el && el !== document.activeElement && el.value !== String(v ?? "")) el.value = v ?? ""; };
      val("mode", on ? n.mode : n.on_mode || "sun");
      val("start", n.start);
      val("end", n.end);
      const str = Number.isFinite(Number(n.strength)) && n.strength !== null ? Number(n.strength) : NIGHT_DEFAULT.strength; // a broken value (0.16.3) reads as the default
      val("strength", str);
      val("weather", n.weather || "");
      const sv = box.querySelector('[data-v="strength"]');
      if (sv) sv.textContent = `${str}%`;
      for (const b of box.querySelectorAll("[data-tone]")) b.classList.toggle("on", b.dataset.tone === (n.style || "moon"));
      for (const b of box.querySelectorAll("[data-pv]")) b.classList.toggle("on", b.dataset.pv === (this._dnPv || "live"));
      for (const s2 of box.querySelectorAll("[data-sw]")) {
        const k = s2.dataset.sw;
        s2.checked = k === "daylight" ? north && n.daylight !== false : n[k] !== false && !(k === "warm_dusk" && !n.warm_dusk);
        s2.disabled = k === "daylight" && !north;
      }
      const ov = box.querySelector(".dnov");
      if (ov && ov._f) ov._f.data = { overlays: n.overlays };
    };
    sync();
  }

  _form(schema, data, labels, onChange) {
    const f = document.createElement("ha-form");
    f.hass = this._hass;
    f.computeLabel = (s) => labels[s.name] || s.name;
    f.schema = schema;
    f.data = data;
    f.addEventListener("value-changed", (e) => {
      e.stopPropagation();
      onChange({ ...e.detail.value });
    });
    return f;
  }
}

export { DeviceFloorplanCardEditor };
