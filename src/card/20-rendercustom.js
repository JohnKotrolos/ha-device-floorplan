import { dfH, dfT } from "./../i18n/i18n.js";
import { CUSTOM_KINDS, OVERLAYS, OVERLAY_ORDER, cesc, num } from "./00-head.js";
import { planSensors } from "./02-night-look.js";
import { DeviceFloorplanCardEditor } from "./19-devicefloorplancardeditor.js";

Object.assign(DeviceFloorplanCardEditor.prototype, {

  // ---- custom overlays (#55)
  _renderCustom() {
    const box = this.querySelector("#custom");
    if (!box) return;
    const curList = () => this._custom(); // read fresh: edits save without a redraw
    box.innerHTML = curList().map((o, i) => `<div class="row" data-i="${i}"><button class="hd" data-copen="${i}"><ha-icon icon="${cesc(o.icon || "mdi:layers-outline")}"></ha-icon>${cesc(o.name || dfT("set.custom"))}<small style="margin-left:auto">${cesc(o.mode === "manual" ? dfT("set.devices_you_add") : dfT("set.kinds", { n: (o.kinds || []).length }))}</small><ha-icon class="cv ${this._copen === i ? "up" : ""}" icon="mdi:chevron-down"></ha-icon></button>${this._copen === i ? `<div class="body"></div>` : ""}</div>`).join("") + `<button class="add" data-cadd="1"><ha-icon icon="mdi:plus"></ha-icon>${dfH("set.add_overlay")}</button>`;
    box.querySelector("[data-cadd]").addEventListener("click", () => {
      const used = new Set([...curList().map((o) => o.id), ...OVERLAY_ORDER]);
      let n = 1;
      while (used.has(`custom${n}`)) n++;
      const next = [...curList(), { id: `custom${n}`, name: dfT("set.custom_2", { n }), icon: "mdi:layers-outline", kinds: [] }];
      const c = { ...this._config, custom_overlays: next };
      if (Array.isArray(c.overlays)) c.overlays = [...c.overlays, `custom${n}`];
      this._copen = next.length - 1;
      this._set(c, { sections: true });
    });
    for (const b of box.querySelectorAll("[data-copen]")) b.addEventListener("click", () => {
      const i = Number(b.dataset.copen);
      this._copen = this._copen === i ? null : i;
      this._renderCustom();
    });
    const body = this._copen != null && box.querySelector(`.row[data-i="${this._copen}"] .body`);
    if (!body) return;
    const i = this._copen;
    const o = curList()[i];
    body.appendChild(this._form(
      [
        { name: "name", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "mode", selector: { select: { options: [{ value: "kinds", label: dfT("set.by_kinds_new_devices_join_automatically") }, { value: "manual", label: dfT("set.only_devices_i_add_in_edit") }], mode: "dropdown" } } },
        ...(o.mode === "manual" ? [] : [{ name: "kinds", selector: { select: { options: Object.entries(CUSTOM_KINDS).map(([value, label]) => ({ value, label })), multiple: true, mode: "list" } } }]),
        { name: "lights_as", selector: { select: { options: [{ value: "markers", label: dfT("set.markers") }, { value: "glow", label: dfT("set.glow_only") }], mode: "dropdown" } } },
      ],
      { kinds: [], mode: "kinds", lights_as: "markers", ...o },
      { name: dfT("set.button_name"), icon: dfT("set.icon"), mode: dfT("set.which_devices"), kinds: dfT("set.shows_these_kinds_the_order_below"), lights_as: dfT("set.lights_show_as") },
      (v) => {
        const prev = curList()[i] || {};
        // Keep the user's order for kinds that stay; new ones go to the end (#109).
        if (Array.isArray(v.kinds)) v.kinds = [...(prev.kinds || []).filter((k) => v.kinds.includes(k)), ...v.kinds.filter((k) => !(prev.kinds || []).includes(k))];
        if (v.mode === "kinds") delete v.mode;
        if (v.lights_as === "markers") delete v.lights_as;
        const next = curList().map((x, j) => (j === i ? { ...x, ...v, id: x.id } : x));
        if (v.mode === undefined) delete next[i].mode;
        if (v.lights_as === undefined) delete next[i].lights_as;
        this._config = this._prune({ ...this._config, custom_overlays: next });
        if ((v.mode || "kinds") !== (prev.mode || "kinds") || JSON.stringify(v.kinds) !== JSON.stringify(prev.kinds)) setTimeout(() => this._renderCustom(), 0);
        this._emit();
        this._engine(true);
        this._refreshForms();
        this._renderDevices();
        const hd = box.querySelector(`.row[data-i="${i}"] .hd`);
        if (hd) hd.innerHTML = `<ha-icon icon="${cesc(v.icon || "mdi:layers-outline")}"></ha-icon>${cesc(v.name || dfT("set.custom"))}<small style="margin-left:auto">${cesc(o.id)}</small>`;
      },
    ));
    // Order of kinds (#109): the first one a device matches leads, the others become extra lines.
    if (o.mode !== "manual" && (o.kinds || []).length > 1) {
      const ord = document.createElement("div");
      ord.className = "kord";
      ord.innerHTML = `<h5>${dfH("set.what_leads_first_match_the_rest")}</h5>${o.kinds.map((k, n) => `<div class="kr"><span>${n + 1}. ${cesc(CUSTOM_KINDS[k] || k)}</span>${n ? `<button data-up="${n}" title="${dfH("set.move_up")}">▲</button>` : ""}</div>`).join("")}`;
      for (const b of ord.querySelectorAll("[data-up]")) b.addEventListener("click", () => {
        const n = Number(b.dataset.up);
        const ks = [...o.kinds];
        [ks[n - 1], ks[n]] = [ks[n], ks[n - 1]];
        const next = curList().map((x, j) => (j === i ? { ...x, kinds: ks } : x));
        this._set({ ...this._config, custom_overlays: next }, { devices: false });
        this._renderCustom();
      });
      body.appendChild(ord);
    }
    const btns = document.createElement("div");
    btns.className = "btns";
    btns.innerHTML = `<button class="del"><ha-icon icon="mdi:delete-outline"></ha-icon>${dfH("set.remove_this_overlay")}</button>`;
    btns.querySelector(".del").addEventListener("click", () => {
      const next = curList().filter((_x, j) => j !== i);
      const c = { ...this._config, custom_overlays: next };
      if (Array.isArray(c.overlays)) c.overlays = c.overlays.filter((x) => x !== o.id);
      if (c.default_overlay === o.id) delete c.default_overlay;
      if (c.devices) {
        const devs = {};
        for (const [id, d] of Object.entries(c.devices)) {
          const dd = { ...d };
          for (const k of ["hide_in", "add_to"]) if (Array.isArray(dd[k])) dd[k] = dd[k].filter((x) => x !== o.id);
          for (const k of ["hide_in", "add_to"]) if (Array.isArray(dd[k]) && !dd[k].length) delete dd[k];
          if (Object.keys(dd).length) devs[id] = dd;
        }
        c.devices = devs;
      }
      this._copen = null;
      this._set(c, { sections: true });
    });
    body.appendChild(btns);
  },

  // ---- light scenes (#54)
  // ---- 0.8.2 Overlay Bar Reloaded: hold, status, shortcuts
  _statusSchema(st, allowAuto) {
    const mode = st.mode || (allowAuto ? "auto" : st.entity ? "custom" : "off");
    const show = st.show === "icon" ? "color" : st.show || "dot";
    const badge = show === "count" || show === "value";
    return [
      { name: "st_mode", selector: { select: { options: [...(allowAuto ? [{ value: "auto", label: dfT("set.automatic") }] : []), { value: "off", label: dfT("set.none") }, { value: "custom", label: dfT("set.from_entities_i_pick") }], mode: "dropdown" } } },
      ...(mode === "custom" ? [
        { name: "st_entity", selector: { entity: { multiple: true } } },
        { name: "st_show", selector: { select: { options: [{ value: "color", label: dfT("set.icon_colour") }, { value: "dot", label: dfT("set.dot") }, { value: "count", label: dfT("set.badge_how_many_are_active") }, { value: "value", label: dfT("set.badge_short_value_e_g_62") }], mode: "dropdown" } } },
        ...(badge
          ? [{ name: "st_when_1", selector: { text: {} } }, { name: "st_color_1", selector: { text: {} } }]
          : [1, 2, 3].flatMap((n) => [{ name: `st_when_${n}`, selector: { text: {} } }, { name: `st_color_${n}`, selector: { text: {} } }])),
      ] : []),
    ];
  },

  _statusData(st, allowAuto) {
    const rules = Array.isArray(st.rules) && st.rules.length ? st.rules : [{ when: st.when, color: st.color }];
    const d = { st_mode: st.mode || (allowAuto ? "auto" : st.entity ? "custom" : "off"), st_entity: Array.isArray(st.entity) ? st.entity : st.entity ? [st.entity] : [], st_show: st.show === "icon" ? "color" : st.show || "dot" };
    for (const n of [1, 2, 3]) {
      d[`st_when_${n}`] = (rules[n - 1] || {}).when || "";
      d[`st_color_${n}`] = (rules[n - 1] || {}).color || "";
    }
    return d;
  },

  _statusFrom(v, allowAuto) {
    const mode = v.st_mode || (allowAuto ? "auto" : "off");
    if (mode === "auto" && allowAuto) return null;
    if (mode === "off") return allowAuto ? { mode: "off" } : null;
    const st = { mode: "custom", entity: v.st_entity || [], show: v.st_show || "dot" };
    if (st.show === "count" || st.show === "value") {
      if (v.st_when_1) st.when = v.st_when_1;
      if (v.st_color_1) st.color = v.st_color_1;
    } else {
      const rules = [1, 2, 3].map((n) => ({ when: v[`st_when_${n}`] || "", color: v[`st_color_${n}`] || "" })).filter((r) => r.when || r.color);
      if (rules.length) st.rules = rules.map((r) => ({ ...(r.when ? { when: r.when } : {}), ...(r.color ? { color: r.color } : {}) }));
    }
    return st;
  },

  /** 0.10: Overlay actions (buttons under the plan), per overlay and per floor. */
  /** The floor picked in the tabs (its plan id). */
  _curFloor() {
    const ids = this._floorIds();
    return ids[Math.min(this._ftab || 0, Math.max(0, ids.length - 1))] || null;
  },

  /** Is a per-floor list (actions, scenes: items with plans) in scope: this floor, or every floor (no plans)? */
  _inScope(x, scope) {
    const pl = Array.isArray(x.plans) ? x.plans : [];
    return scope ? pl.includes(scope) : !pl.length;
  },

  /** 0.10: overlay actions on this floor (in the floor menu) and on every floor (card settings). */
  _renderActs() {
    this._actsIn("#oacts", null);
    this._actsIn("#oacts_f", this._curFloor());
  },

  _actsIn(sel, scope) {
    const box = this.querySelector(sel);
    if (!box) return;
    const curList = () => Array.isArray(this._config.overlay_actions) ? this._config.overlay_actions : []; // read fresh: edits save without a redraw
    const idx = curList().map((_x, i) => i).filter((i) => this._inScope(curList()[i], scope));
    const plans = planSensors(this._hass).map((x) => ({ value: x.attributes.plan_id, label: x.attributes.plan_name || x.attributes.plan_id }));
    const ovName = (o) => (this._ovOptions().find((x) => x.value === o) || {}).label || o;
    const save = (next, redraw = true) => {
      const c = { ...this._config, overlay_actions: next };
      if (!next.length) delete c.overlay_actions;
      this._config = this._prune(c);
      this._emit();
      if (redraw) this._renderActs();
    };
    const rb = (this._config.cleaning || {}).robot_buttons !== false;
    box.innerHTML = (scope ? "" : `<div class="oaopt"></div>`) + idx.map((i) => [curList()[i], i]).map(([x, i]) => `<div class="row" data-i="${i}"><button class="hd" data-aopen="${i}"><ha-icon icon="${cesc(x.icon || "mdi:gesture-tap")}"></ha-icon>${cesc(x.name || dfT("set.action", { v: i + 1 }))}<small style="margin-left:auto">${cesc(ovName(x.overlay || "cleaning"))} · ${cesc(Array.isArray(x.plans) && x.plans.length ? x.plans.map((id) => (plans.find((q) => q.value === id) || {}).label || id).join(", ") : dfT("set.every_floor"))}</small></button>${this._aopen === i ? `<div class="body"></div>` : ""}</div>`).join("") + `<button class="add" data-aadd="1"><ha-icon icon="mdi:plus"></ha-icon>${dfH("set.add_action")}</button>`;
    if (!scope) box.querySelector(".oaopt").appendChild(this._form([{ name: "rb", selector: { boolean: {} } }], { rb }, { rb: dfT("set.cleaning_the_robot_s_start_pause") }, (v) => {
      const c = { ...(this._config.cleaning || {}) };
      if (v.rb) delete c.robot_buttons;
      else c.robot_buttons = false;
      const nc = { ...this._config, cleaning: c };
      if (!Object.keys(c).length) delete nc.cleaning;
      this._config = this._prune(nc);
      this._emit();
    }));
    box.querySelector("[data-aadd]").addEventListener("click", () => {
      this._aopen = curList().length;
      save([...curList(), { name: dfT("set.action_2"), icon: "mdi:gesture-tap", overlay: "cleaning", ...(scope ? { plans: [scope] } : {}) }]);
    });
    for (const el of box.querySelectorAll("[data-aopen]")) el.addEventListener("click", () => {
      const i = Number(el.dataset.aopen);
      this._aopen = this._aopen === i ? null : i;
      this._renderActs();
    });
    const body = this._aopen != null && box.querySelector(`.row[data-i="${this._aopen}"] .body`);
    if (!body) return;
    const i = this._aopen;
    const x = curList()[i] || {};
    const tk = (x.tap_action || {}).action;
    const bm = tk === "fire-dom-event" && x.tap_action.browser_mod && x.tap_action.browser_mod.service === "browser_mod.popup" ? x.tap_action.browser_mod.data || {} : null;
    const data = {
      name: x.name || "", icon: x.icon || "", overlay: x.overlay || "cleaning", plans: Array.isArray(x.plans) ? x.plans : [],
      tap_kind: bm ? "popup" : x.tap_action ? "action" : "details",
      tap_action: !bm && tk ? x.tap_action : undefined,
      popup_title: bm ? bm.title || "" : "", popup_card: bm ? bm.content : undefined,
      hold_kind: x.hold_action ? "action" : "details",
      hold_action: x.hold_action || undefined,
      ...this._statusData(x.status || {}, false),
    };
    const LBL = { name: dfT("set.name"), icon: dfT("set.icon"), overlay: dfT("set.shown_in"), plans: dfT("set.floors_none_ticked_every_floor"), tap_kind: dfT("set.tap"), tap_action: dfT("set.tap_action"), popup_title: dfT("set.popup_title"), popup_card: dfT("set.card_in_the_popup_yaml_like"), hold_kind: dfT("set.hold"), hold_action: dfT("set.hold_action"), st_mode: dfT("set.status_on_the_button"), st_entity: dfT("set.entities"), st_show: dfT("set.shows"), st_when_1: dfT("set.when_states_like_cleaning_on_or_a"), st_color_1: dfT("set.colour_e_g_green_e5534b"), st_when_2: dfT("set.else_when"), st_color_2: dfT("set.colour"), st_when_3: dfT("set.else_when"), st_color_3: dfT("set.colour") };
    const schema = [
      { name: "name", selector: { text: {} } },
      { name: "icon", selector: { icon: {} } },
      { name: "overlay", selector: { select: { options: this._ovOptions(), mode: "dropdown" } } },
      { name: "plans", selector: { select: { options: plans, multiple: true, mode: "list" } } },
      { name: "tap_kind", selector: { select: { options: [{ value: "details", label: dfT("set.details_of_the_status_entity") }, { value: "action", label: dfT("set.a_home_assistant_action_script_scene") }, { value: "popup", label: dfT("set.popup_on_this_browser_only_browser") }], mode: "dropdown" } } },
      ...(data.tap_kind === "action" ? [{ name: "tap_action", selector: { ui_action: {} } }] : []),
      ...(data.tap_kind === "popup" ? [{ name: "popup_title", selector: { text: {} } }, { name: "popup_card", selector: { object: {} } }] : []),
      { name: "hold_kind", selector: { select: { options: [{ value: "details", label: dfT("set.details_of_the_status_entity") }, { value: "action", label: dfT("set.a_home_assistant_action") }], mode: "dropdown" } } },
      ...(data.hold_kind === "action" ? [{ name: "hold_action", selector: { ui_action: {} } }] : []),
      ...this._statusSchema(x.status || {}, false),
    ];
    body.appendChild(this._form(schema, data, LBL, (v) => {
      const nx = { name: v.name || "", icon: v.icon || "", overlay: v.overlay || "cleaning" };
      if (Array.isArray(v.plans) && v.plans.length) nx.plans = v.plans;
      if (v.tap_kind === "action") nx.tap_action = v.tap_action && v.tap_action.action ? v.tap_action : { action: "perform-action" };
      else if (v.tap_kind === "popup") nx.tap_action = { action: "fire-dom-event", browser_mod: { service: "browser_mod.popup", data: { ...(v.popup_title ? { title: v.popup_title } : {}), content: v.popup_card || { type: "markdown", content: dfT("set.pick_a_card") } } } };
      if (v.hold_kind === "action") nx.hold_action = v.hold_action && v.hold_action.action ? v.hold_action : { action: "perform-action" };
      const st = this._statusFrom(v, false);
      if (st) nx.status = st;
      const redraw = v.tap_kind !== data.tap_kind || v.hold_kind !== data.hold_kind || v.st_mode !== data.st_mode || (v.st_show === "count" || v.st_show === "value") !== (data.st_show === "count" || data.st_show === "value");
      save(curList().map((y, j) => (j === i ? nx : y)), redraw);
    }));
    const at = idx.indexOf(i);
    body.insertAdjacentHTML("beforeend", `<div class="btns"><button data-amv="-1" ${at <= 0 ? "disabled" : ""}><ha-icon icon="mdi:arrow-up"></ha-icon>${dfH("set.up")}</button><button data-amv="1" ${at >= idx.length - 1 ? "disabled" : ""}><ha-icon icon="mdi:arrow-down"></ha-icon>${dfH("set.down")}</button><button class="del" data-adel="1"><ha-icon icon="mdi:delete-outline"></ha-icon>${dfH("set.remove")}</button></div>`);
    for (const el of body.querySelectorAll("[data-amv]")) el.addEventListener("click", () => {
      const j = idx[at + Number(el.dataset.amv)];
      const next = [...curList()];
      [next[i], next[j]] = [next[j], next[i]];
      this._aopen = j;
      save(next);
    });
    body.querySelector("[data-adel]").addEventListener("click", () => {
      this._aopen = null;
      save(curList().filter((_y, j) => j !== i));
    });
  },

  _renderBar() {
    const box = this.querySelector("#bbar");
    if (!box) return;
    const b = this._config.buttons || {};
    const actions = b.actions || {};
    const shortcuts = Array.isArray(b.shortcuts) ? b.shortcuts : [];
    const ovs = (Array.isArray(this._config.overlays) && this._config.overlays.length ? this._config.overlays : [...OVERLAY_ORDER, ...this._custom().map((x) => x.id)]).filter((o) => o !== "plan" && o !== "people");
    const def = (o) => OVERLAYS[o] || (this._custom().find((x) => x.id === o) ? { label: this._custom().find((x) => x.id === o).name || dfT("set.custom"), icon: this._custom().find((x) => x.id === o).icon || "mdi:layers-outline" } : null);
    const AUTO = { lights: dfT("set.badge_with_how_many_of_the"), security: dfT("set.red_dot_when_a_door_or"), health: dfT("set.amber_dot_when_a_battery_is"), network: dfT("set.red_dot_when_a_device_is"), cleaning: dfT("set.red_dot_when_a_robot_reports") };
    const actTxt = (a) => (!a ? "" : { reload: dfT("set.reload_page"), back: dfT("set.act_back"), navigate: dfT("set.open_a_page"), url: dfT("set.open_a_link"), "more-info": dfT("set.act_details"), "perform-action": dfT("set.act_action"), "call-service": dfT("set.act_action"), toggle: dfT("set.act_toggle"), "fire-dom-event": dfT("set.act_popup"), assist: dfT("set.assist"), none: "" }[a.action] || a.action);
    const stTxt = (st, o) => (st && st.mode === "off" ? dfT("set.no_status") : st && st.mode === "auto" ? dfT("set.auto_status") : st && st.mode === "custom" ? dfT("set.status_is", { what: { color: dfT("set.icon_colour_2"), icon: dfT("set.icon_colour_2"), dot: dfT("set.show_dot"), count: dfT("set.show_badge"), value: dfT("set.show_badge") }[st.show || "dot"] }) : o && AUTO[o] && b.auto_status ? dfT("set.auto_status") : "");
    const save = (nb, redraw = true) => {
      const next = { ...nb };
      if (next.actions && !Object.keys(next.actions).length) delete next.actions;
      if (next.shortcuts && !next.shortcuts.length) delete next.shortcuts;
      this._config = this._prune({ ...this._config, buttons: next });
      this._emit();
      if (redraw) this._renderBar();
    };
    const rows = [
      ...ovs.filter(def).map((o) => ({ key: `o:${o}`, icon: def(o).icon, name: (this._config.overlay_names || {})[o] || def(o).label, small: [actions[o] && actions[o].hold_action ? dfT("set.hold_is", { what: actTxt(actions[o].hold_action) }) : "", stTxt((actions[o] || {}).status, o)].filter(Boolean).join(" · ") || dfT("set.overlay_low") })),
      ...shortcuts.map((sc, i) => ({ key: `s:${i}`, icon: sc.icon || "mdi:gesture-tap", name: sc.name || dfT("set.shortcut", { v: i + 1 }), small: [sc.hidden ? dfT("set.hidden_shortcut") : dfT("set.shortcut_low"), sc.tap_action ? dfT("set.tap_is", { what: actTxt(sc.tap_action) }) : "", sc.hold_action ? dfT("set.hold_is", { what: actTxt(sc.hold_action) }) : "", stTxt(sc.status)].filter(Boolean).join(" · ") })),
    ];
    box.innerHTML = rows.map((r) => `<div class="row" data-bk="${cesc(r.key)}"><button class="hd" data-bopen="${cesc(r.key)}"><ha-icon icon="${cesc(r.icon)}"></ha-icon>${cesc(r.name)}<small style="margin-left:auto">${cesc(r.small)}</small></button>${this._bopen === r.key ? `<div class="body"></div>` : ""}</div>`).join("") + `<button class="add" data-badd="1"><ha-icon icon="mdi:plus"></ha-icon>${dfH("set.add_shortcut")}</button>`;
    box.querySelector("[data-badd]").addEventListener("click", () => {
      this._bopen = `s:${shortcuts.length}`;
      save({ ...b, shortcuts: [...shortcuts, { name: dfT("set.shortcut_2"), icon: "mdi:gesture-tap" }] });
    });
    for (const el of box.querySelectorAll("[data-bopen]")) el.addEventListener("click", () => {
      this._bopen = this._bopen === el.dataset.bopen ? null : el.dataset.bopen;
      this._renderBar();
    });
    const body = this._bopen && box.querySelector(`.row[data-bk="${CSS.escape(this._bopen)}"] .body`);
    if (!body) return;
    const [kind, id] = [this._bopen.slice(0, 1), this._bopen.slice(2)];
    const LBL = { hold_action: dfT("set.hold_action"), st_mode: dfT("set.status_on_the_button"), st_entity: dfT("set.entities"), st_show: dfT("set.shows"), st_when_1: dfT("set.when_states_like_running_prepare"), st_color_1: dfT("set.colour_e_g_green_e5534b"), st_when_2: dfT("set.else_when"), st_color_2: dfT("set.colour"), st_when_3: dfT("set.else_when"), st_color_3: dfT("set.colour"), name: dfT("set.name"), icon: dfT("set.icon"), shown: dfT("set.show_in_the_overlay_bar_off"), tap_kind: dfT("set.tap"), tap_action: dfT("set.tap_action"), popup_title: dfT("set.popup_title"), popup_card: dfT("set.card_in_the_popup_yaml_like"), hold_kind: dfT("set.hold") };
    if (kind === "o") {
      const cur = actions[id] || {};
      const hk = (cur.hold_action || {}).action;
      const canAuto = !!AUTO[id];
      const stData = this._statusData(cur.status || {}, canAuto);
      if (canAuto && !cur.status) stData.st_mode = b.auto_status ? "auto" : "off"; // 0.13.1: unset follows the switch above
      const data = { hold_kind: hk === "reload" || hk === "back" ? hk : cur.hold_action ? "action" : "none", hold_action: hk && hk !== "reload" && hk !== "back" ? cur.hold_action : undefined, ...stData };
      const schema = [
        { name: "hold_kind", selector: { select: { options: [{ value: "none", label: dfT("set.nothing") }, { value: "action", label: dfT("set.a_home_assistant_action") }, { value: "reload", label: dfT("set.reload_this_page") }, { value: "back", label: dfT("set.back_to_where_you_were") }], mode: "dropdown" } } },
        ...(data.hold_kind === "action" ? [{ name: "hold_action", selector: { ui_action: {} } }] : []),
        ...this._statusSchema(cur.status || { mode: stData.st_mode }, canAuto),
      ];
      const f = this._form(schema, data, LBL, (v) => {
        const nx = {};
        if (v.hold_kind === "reload" || v.hold_kind === "back") nx.hold_action = { action: v.hold_kind };
        else if (v.hold_kind === "action") nx.hold_action = v.hold_action && v.hold_action.action ? v.hold_action : { action: "navigate", navigation_path: "/" };
        // 0.13.1: the status is written only once you change it; "Automatic" chosen here is kept for this button.
        const touched = !!cur.status || v.st_mode !== data.st_mode;
        const st = !touched ? null : v.st_mode === "auto" && canAuto ? { mode: "auto" } : this._statusFrom(v, canAuto);
        if (st) nx.status = st;
        const na = { ...actions };
        if (Object.keys(nx).length) na[id] = nx;
        else delete na[id];
        const redraw = v.hold_kind !== data.hold_kind || v.st_mode !== data.st_mode || (v.st_show === "count" || v.st_show === "value") !== (data.st_show === "count" || data.st_show === "value");
        save({ ...b, actions: na }, redraw);
      });
      body.appendChild(f);
      if (AUTO[id]) body.insertAdjacentHTML("beforeend", `<p class="note">${dfH("set.automatic_for_the_floor_shown_a", { v: cesc(AUTO[id]) })}</p>`);
      return;
    }
    const i = Number(id);
    const sc = shortcuts[i] || {};
    const tk = (sc.tap_action || {}).action;
    const bm = tk === "fire-dom-event" && sc.tap_action.browser_mod && sc.tap_action.browser_mod.service === "browser_mod.popup" ? sc.tap_action.browser_mod.data || {} : null;
    const hk = (sc.hold_action || {}).action;
    const data = {
      name: sc.name || "", icon: sc.icon || "", shown: sc.hidden !== true,
      tap_kind: bm ? "popup" : tk === "reload" || tk === "back" ? tk : sc.tap_action ? "action" : "details",
      tap_action: !bm && tk && tk !== "reload" && tk !== "back" ? sc.tap_action : undefined,
      popup_title: bm ? bm.title || "" : "", popup_card: bm ? bm.content : undefined,
      hold_kind: hk === "reload" || hk === "back" ? hk : sc.hold_action ? "action" : "details",
      hold_action: hk && hk !== "reload" && hk !== "back" ? sc.hold_action : undefined,
      ...this._statusData(sc.status || {}, false),
    };
    const kinds = (withPopup) => [{ value: "details", label: dfT("set.details_of_the_status_entity") }, { value: "action", label: dfT("set.a_home_assistant_action_page_link") }, ...(withPopup ? [{ value: "popup", label: dfT("set.popup_on_this_browser_only_browser") }] : []), { value: "reload", label: dfT("set.reload_this_page") }, { value: "back", label: dfT("set.back_to_where_you_were") }];
    const schema = [
      { name: "name", selector: { text: {} } },
      { name: "icon", selector: { icon: {} } },
      { name: "shown", selector: { boolean: {} } },
      { name: "tap_kind", selector: { select: { options: kinds(true), mode: "dropdown" } } },
      ...(data.tap_kind === "action" ? [{ name: "tap_action", selector: { ui_action: {} } }] : []),
      ...(data.tap_kind === "popup" ? [{ name: "popup_title", selector: { text: {} } }, { name: "popup_card", selector: { object: {} } }] : []),
      { name: "hold_kind", selector: { select: { options: kinds(false), mode: "dropdown" } } },
      ...(data.hold_kind === "action" ? [{ name: "hold_action", selector: { ui_action: {} } }] : []),
      ...this._statusSchema(sc.status || {}, false),
    ];
    body.appendChild(this._form(schema, data, LBL, (v) => {
      const nx = { name: v.name || "", icon: v.icon || "" };
      if (v.shown === false) nx.hidden = true; // test10: kept with all its settings, not drawn in the Overlay Bar
      if (v.tap_kind === "reload" || v.tap_kind === "back") nx.tap_action = { action: v.tap_kind };
      else if (v.tap_kind === "action") nx.tap_action = v.tap_action && v.tap_action.action ? v.tap_action : { action: "navigate", navigation_path: "/" };
      else if (v.tap_kind === "popup") nx.tap_action = { action: "fire-dom-event", browser_mod: { service: "browser_mod.popup", data: { ...(v.popup_title ? { title: v.popup_title } : {}), content: v.popup_card || { type: "markdown", content: dfT("set.pick_a_card") } } } };
      if (v.hold_kind === "reload" || v.hold_kind === "back") nx.hold_action = { action: v.hold_kind };
      else if (v.hold_kind === "action") nx.hold_action = v.hold_action && v.hold_action.action ? v.hold_action : { action: "navigate", navigation_path: "/" };
      const st = this._statusFrom(v, false);
      if (st) nx.status = st;
      const redraw = (v.shown !== false) !== data.shown || v.tap_kind !== data.tap_kind || v.hold_kind !== data.hold_kind || v.st_mode !== data.st_mode || (v.st_show === "count" || v.st_show === "value") !== (data.st_show === "count" || data.st_show === "value");
      save({ ...b, shortcuts: shortcuts.map((x, j) => (j === i ? nx : x)) }, redraw);
    }));
    body.insertAdjacentHTML("beforeend", `<div class="btns"><button data-bmv="-1" ${i === 0 ? "disabled" : ""}><ha-icon icon="mdi:arrow-up"></ha-icon>${dfH("set.up")}</button><button data-bmv="1" ${i === shortcuts.length - 1 ? "disabled" : ""}><ha-icon icon="mdi:arrow-down"></ha-icon>${dfH("set.down")}</button><button class="del" data-bdel="1"><ha-icon icon="mdi:delete-outline"></ha-icon>${dfH("set.remove")}</button></div>`);
    for (const el of body.querySelectorAll("[data-bmv]")) el.addEventListener("click", () => {
      const j = i + Number(el.dataset.bmv);
      const next = [...shortcuts];
      [next[i], next[j]] = [next[j], next[i]];
      this._bopen = `s:${j}`;
      save({ ...b, shortcuts: next });
    });
    body.querySelector("[data-bdel]").addEventListener("click", () => {
      this._bopen = null;
      save({ ...b, shortcuts: shortcuts.filter((x, j) => j !== i) });
    });
  },

  /** Light scenes on this floor (floor menu) and on every floor (card settings). */
  _renderScenes() {
    this._scenesIn("#scenes", null);
    this._scenesIn("#scenes_f", this._curFloor());
  },

  _scenesIn(sel, scope) {
    const box = this.querySelector(sel);
    if (!box) return;
    const curList = () => { const l = (this._config.lights || {}).scenes; return Array.isArray(l) ? l : []; }; // read fresh: edits save without a redraw
    const idx = curList().map((_x, i) => i).filter((i) => this._inScope(curList()[i], scope));
    const setList = (next, sections = true) => {
      const lights = { ...(this._config.lights || {}), scenes: next };
      if (!next.length) delete lights.scenes;
      if (sections) {
        this._set({ ...this._config, lights }, { devices: false, sections: true });
      } else {
        this._config = this._prune({ ...this._config, lights });
        this._emit();
      }
    };
    box.innerHTML = idx.map((i) => [curList()[i], i]).map(([s, i]) => `<div class="row" data-i="${i}"><button class="hd" data-sopen="${i}"><ha-icon icon="${cesc(s.icon || "mdi:palette-outline")}"></ha-icon>${cesc(s.name || dfT("set.scene", { v: i + 1 }))}<small style="margin-left:auto">${s.entity ? cesc(s.entity) : (s.states ? dfT("set.lights_saved_state", { n: (s.lights || []).length }) : dfT("set.lights_2", { n: (s.lights || []).length }))}</small></button>${this._sopen === i ? `<div class="body"></div>` : ""}</div>`).join("") + `<button class="add" data-sadd="1"><ha-icon icon="mdi:plus"></ha-icon>${dfH("set.add_scene")}</button>`;
    box.querySelector("[data-sadd]").addEventListener("click", () => {
      this._sopen = curList().length;
      setList([...curList(), { name: curList().length ? dfT("set.scene", { v: curList().length + 1 }) : dfT("set.movie_night"), icon: "mdi:movie-open-outline", lights: [], brightness: 30, ...(scope ? { plans: [scope] } : {}) }]);
    });
    for (const b of box.querySelectorAll("[data-sopen]")) b.addEventListener("click", () => {
      const i = Number(b.dataset.sopen);
      this._sopen = this._sopen === i ? null : i;
      this._renderScenes();
    });
    const body = this._sopen != null && box.querySelector(`.row[data-i="${this._sopen}"] .body`);
    if (!body) return;
    const i = this._sopen;
    const s = curList()[i];
    body.appendChild(this._form(
      [
        { name: "name", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "lights", selector: { entity: { multiple: true, filter: [{ domain: "light" }, { domain: "switch" }] } } },
        { name: "brightness", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } },
        { name: "entity", selector: { entity: { filter: [{ domain: "scene" }, { domain: "script" }] } } },
        { name: "plans", selector: { select: { options: planSensors(this._hass).map((x) => ({ value: x.attributes.plan_id, label: x.attributes.plan_name || x.attributes.plan_id })), multiple: true, mode: "list" } } },
      ],
      { lights: [], brightness: 50, plans: [], ...s },
      { name: dfT("set.button_name"), icon: dfT("set.icon"), lights: dfT("set.lights_in_this_scene"), brightness: dfT("set.brightness_0_off_unless_the_state"), entity: dfT("set.or_run_a_home_assistant_scene"), plans: dfT("set.floors_none_ticked_every_floor") },
      (v) => {
        const next = curList().map((x, j) => (j === i ? { ...v, ...(x.states ? { states: x.states } : {}) } : x));
        if (!next[i].entity) delete next[i].entity;
        if (!(next[i].plans || []).length) delete next[i].plans;
        if (JSON.stringify(next[i].plans || []) !== JSON.stringify(s.plans || [])) return setList(next);
        if (next[i].states) for (const e of Object.keys(next[i].states)) if (!(next[i].lights || []).includes(e)) delete next[i].states[e];
        setList(next, false);
        const hd = box.querySelector(`.row[data-i="${i}"] .hd`);
        if (hd) hd.innerHTML = `<ha-icon icon="${cesc(v.icon || "mdi:palette-outline")}"></ha-icon>${cesc(v.name || dfT("set.scene", { v: i + 1 }))}`;
      },
    ));
    const btns = document.createElement("div");
    btns.className = "btns";
    btns.innerHTML = `<button class="cap"><ha-icon icon="mdi:camera-outline"></ha-icon>${dfH("set.save_the_lights_current_state")}</button>${s.states ? `<button class="clr"><ha-icon icon="mdi:close"></ha-icon>${dfH("set.forget_saved_state")}</button>` : ""}<button class="del"><ha-icon icon="mdi:delete-outline"></ha-icon>${dfH("set.remove_scene")}</button>`;
    const note = document.createElement("div");
    note.className = "note";
    note.textContent = s.states ? dfT("set.saved_on_off_brightness_and_colour", { n: Object.keys(s.states).length }) : dfT("set.tip_set_the_lights_the_way");
    btns.querySelector(".cap").addEventListener("click", () => {
      const cur = (this._config.lights && this._config.lights.scenes) || curList();
      const sc = { ...cur[i] };
      const states = {};
      for (const e of sc.lights || []) {
        const st = this._hass.states[e];
        if (!st) continue;
        if (st.state !== "on") {
          states[e] = { state: "off" };
          continue;
        }
        const a = st.attributes || {};
        const w = { state: "on" };
        if (num(a.brightness)) w.brightness_pct = Math.round((a.brightness / 255) * 100);
        if (a.color_mode === "color_temp" && a.color_temp_kelvin) w.color_temp_kelvin = a.color_temp_kelvin;
        else if (Array.isArray(a.rgb_color) && a.color_mode && a.color_mode !== "brightness" && a.color_mode !== "onoff") w.rgb_color = a.rgb_color;
        states[e] = w;
      }
      sc.states = states;
      setList(cur.map((x, j) => (j === i ? sc : x)));
    });
    const clr = btns.querySelector(".clr");
    if (clr) clr.addEventListener("click", () => {
      const cur = (this._config.lights && this._config.lights.scenes) || curList();
      setList(cur.map((x, j) => {
        if (j !== i) return x;
        const y = { ...x };
        delete y.states;
        return y;
      }));
    });
    btns.querySelector(".del").addEventListener("click", () => {
      this._sopen = null;
      const cur = (this._config.lights && this._config.lights.scenes) || curList();
      setList(cur.filter((_x, j) => j !== i));
    });
    body.appendChild(btns);
    body.appendChild(note);
  },

  // ---- rooms (#53)
  /** The areas of the floor picked in the tabs (0.8.1: Rooms are set per floor). */
  _floorAreas() {
    const ids = this._floorIds();
    const id = ids[Math.min(this._ftab || 0, Math.max(0, ids.length - 1))];
    const sen = planSensors(this._hass).find((x) => x.attributes.plan_id === id);
    return sen ? sen.attributes.areas || {} : {};
  },

  _renderRooms() {
    const r0 = this._config.rooms || {};
    const r = { style: "label", size: "m", hidden: [], names: {}, ...r0, show_in: Array.isArray(r0.show_in) ? r0.show_in.map((o) => (o === "plan" ? "live" : o)) : ["live"] };
    const save = (patch) => {
      this._config = this._prune({ ...this._config, rooms: { ...r, ...(this._config.rooms || {}), ...patch } });
      this._emit();
    };
    // Whole card: how names look and where they show.
    const g = this.querySelector("#roomsg");
    if (g) {
      g.innerHTML = "";
      g.appendChild(this._form(
        [
          { name: "show_in", selector: { select: { options: this._ovOptions(), multiple: true, mode: "list" } } },
          { name: "style", selector: { select: { options: [{ value: "label", label: dfT("set.text_only") }, { value: "pill", label: dfT("set.text_on_a_chip") }, { value: "pill_icon", label: dfT("set.chip_with_the_room_s_icon") }], mode: "dropdown" } } },
          { name: "size", selector: { select: { options: [{ value: "s", label: dfT("set.small") }, { value: "m", label: dfT("set.medium") }, { value: "l", label: dfT("set.large") }], mode: "dropdown" } } },
        ],
        { show_in: r.show_in, style: r.style, size: r.size },
        { show_in: dfT("set.room_names_shown_by_default_in"), style: dfT("set.style"), size: dfT("set.size") },
        (v) => save({ show_in: v.show_in, style: v.style, size: v.size }),
      ));
    }
    // This floor: custom names and hidden Rooms (other floors' choices are kept).
    const box = this.querySelector("#rooms");
    if (!box) return;
    box.innerHTML = "";
    const areas = this._floorAreas();
    if (!Object.keys(areas).length) {
      box.innerHTML = `<p>${dfH("set.no_rooms_on_this_floor_yet")}</p>`;
      return;
    }
    const here = Object.keys(areas);
    const roomOpts = Object.entries(areas).map(([value, a]) => ({ value, label: a.name }));
    const labels = { hidden: dfT("set.hide_these_rooms_on_the_card") };
    for (const [id, a] of Object.entries(areas)) labels[id] = dfT("set.name_on_the_card", { name: a.name });
    const names0 = r.names || {};
    box.appendChild(this._form(
      [
        { name: "hidden", selector: { select: { options: roomOpts, multiple: true, mode: "dropdown" } } },
        { type: "expandable", name: "names", title: dfT("set.custom_room_names"), schema: here.map((id) => ({ name: id, selector: { text: {} } })) },
      ],
      { hidden: (r.hidden || []).filter((h) => here.includes(h)), names: Object.fromEntries(here.filter((k) => names0[k]).map((k) => [k, names0[k]])) },
      labels,
      (v) => {
        const cur = this._config.rooms || {};
        const names = Object.fromEntries(Object.entries(cur.names || {}).filter(([k]) => !here.includes(k)));
        for (const [k, n] of Object.entries(v.names || {})) if (n) names[k] = n;
        const hidden = [...(cur.hidden || []).filter((h) => !here.includes(h)), ...(v.hidden || [])];
        save({ names, hidden });
      },
    ));
  },
});
