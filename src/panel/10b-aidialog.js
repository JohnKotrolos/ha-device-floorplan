import { dfH, dfT } from "./../i18n/i18n.js";
import { CONN, SVG, esc } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  /** 0.14.9.13: AI assistants as a feature to explore. A picture of what it
   * does, the share switch, what the AI understands, example questions, privacy, a live readiness check of this floor
   * (by the same rules the AI uses: plan/readiness) And the technical details. */
  _aiHtml(d) {
    const on = d.on ?? this.aiShare;
    const p = this._plan();
    const r = d.ready;
    const card = (icon, t, s) => `<div class="aicard"><ha-icon icon="${icon}"></ha-icon><b>${t}</b><small>${s}</small></div>`;
    const asks = [
      dfT("ed.ai.which_temperature_sensor_is_nearest_to"),
      dfT("ed.ai.which_room_loses_heat_fastest"),
      dfT("ed.ai.how_many_additional_lumens_would_improve"),
    ];
    // Readiness rows: [icon, check, tip, ok, status when not ok, where to fix it]
    const angled = p && p.image_type === "angled";
    const approx = this.work ? Object.values(this.work.positions || {}).filter((x) => x && x.approx).length : 0;
    const rows = !p ? [] : [
      ["mdi:ruler", dfT("ed.ai.floorplan_scale"), angled ? dfT("ed.ai.not_used_on_an_angled_view") : dfT("ed.ai.measure_one_wall_in_measure"), angled || (r ? r.measured : !!this._scale().x), angled ? "–" : dfT("ed.g.not_measured"), angled ? "" : "measure"],
      ["mdi:vector-square", dfT("ed.head.room_shapes"), dfT("ed.ai.draw_accurate_room_shapes"), r ? !r.unshaped.length : true, r ? dfT("ed.ai.without_a_shape", { n: r.unshaped.length }) : "", "rooms"],
      ["mdi:link-variant", dfT("ed.guide.room_connections"), dfT("ed.ai.rooms_connect_through_their_openings_and"), r ? !r.unconnected.length && !this._gluePending() : true, this._gluePending() ? dfT("ed.ai.glue_pending") : r ? dfT("ed.ai.not_connected", { n: r.unconnected.length }) : "", "rooms"],
      ["mdi:compass-outline", dfT("ed.ai.compass_orientation"), dfT("ed.ai.set_north_in_floor_settings"), p.north != null, dfT("ed.side.not_set"), "settings"],
      ["mdi:map-marker-check-outline", dfT("ed.ai.device_positions"), dfT("ed.ai.confirm_physical_device_positions"), !approx, dfT("ed.ai.review_needed_approximate", { approx }), "approx"],
    ];
    const okLabel = { "mdi:ruler": angled ? dfT("ed.ai.not_used") : dfT("ed.ai.configured"), "mdi:link-variant": dfT("ed.ai.connected") };
    const bad = rows.some((x) => !x[3]);
    const prepOpen = d.prep ?? bad;
    const connOpen = d.conn ?? !(rows.find((x) => x[0] === "mdi:link-variant") || [0, 0, 0, true])[3];
    const rowHtml = (x) => `<div class="airdy ${x[3] ? "ok" : "warn"}"><ha-icon icon="${x[0]}"></ha-icon><span class="ast"><b>${x[1]}</b><small>${x[2]}${x[0] === "mdi:link-variant" ? ` · <button class="link" data-act="aisec" data-k="conn" aria-expanded="${connOpen}">${dfH("ed.ai.how")}</button>` : ""}</small></span>${x[3] ? this._stat("ok", okLabel[x[0]] || dfT("ed.ai.configured")) : `<button class="aist warn" data-act="aigo" data-go="${x[5]}" title="${dfH("ed.ai.fix_it")}">! ${esc(x[4])} ›</button>`}</div>${x[1] === "Room connections" && connOpen ? this._connGuideHtml() : ""}`;
    const acts = ["get_layout", "locate", "nearest", "between"];
    const sec = (k, icon, t, sub, open, body) => `<div class="aisec"><button class="aisech" data-act="aisec" data-k="${k}" aria-expanded="${open}"><ha-icon icon="${icon}"></ha-icon><span class="ast"><b>${t}</b><small>${sub}</small></span><span class="${open ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>${open ? `<div class="aisecb">${body}</div>` : ""}</div>`;
    return `<div class="modal" data-act="modalbg"><div class="dialog stickyacts aidlg" role="dialog" aria-modal="true" aria-label="${dfH("ed.head.ai_assistants")}">
      <div class="inchd"><span class="asi big"><ha-icon icon="mdi:robot-outline"></ha-icon></span><span class="ast"><h2>${dfH("ed.head.ai_assistants")}</h2><small>${dfH("ed.ai.give_your_ai_a_spatial_understanding")}</small></span><button class="small" data-act="closedlg" aria-label="${dfH("ed.ai.close")}">✕</button></div>
      ${this._aiPicture()}
      <label class="aishare ${on ? "on" : ""}"><span class="ast"><b>${dfH("ed.ai.share_floorplan_with_ai_assistants")}</b><small>${on ? dfH("ed.ai.spatial_information_sharing_is_enabled") : dfH("ed.ai.spatial_information_sharing_is_off")}</small></span><input type="checkbox" id="aishare" data-act="aishare" ${on ? "checked" : ""}><span class="aisw" aria-hidden="true"></span></label>
      <div class="aih">${dfH("ed.ai.what_your_ai_can_understand")}</div>
      <div class="aigrid">${card("mdi:map-marker-outline", dfT("ed.ai.device_locations"), dfT("ed.ai.where_devices_are_physically_located"))}${card("mdi:floor-plan", dfT("ed.ai.room_relationships"), dfT("ed.ai.connected_rooms_doors_and_passages"))}${card("mdi:ruler", dfT("ed.ai.spatial_proximity"), dfT("ed.ai.which_devices_are_near_each_other"))}${card("mdi:map-marker-path", dfT("ed.ai.navigation"), dfT("ed.ai.how_to_move_between_rooms"))}${card("mdi:home-thermometer-outline", dfT("ed.ai.thermal_behaviour"), dfT("ed.ai.how_rooms_keep_or_lose_their"))}${card("mdi:lightbulb-on-outline", dfT("ed.ai.light_levels"), dfT("ed.ai.which_rooms_are_dark_or_bright"))}</div>
      <div class="aih"><ha-icon icon="mdi:chat-outline"></ha-icon>${dfH("ed.ai.try_asking_your_assistant")}</div>
      <div class="aiasks">${asks.map((a) => `<div class="aiask"><ha-icon icon="mdi:chat-outline"></ha-icon>${esc(a)}</div>`).join("")}</div>
      <div class="aih aihr"><ha-icon icon="mdi:shield-check-outline"></ha-icon>${dfH("ed.ai.privacy_and_data_sharing")}</div>
      <div class="aipriv"><span class="aipi loc"><ha-icon icon="mdi:server-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.ai.local_ai")}</b><small>${dfH("ed.ai.with_a_locally_hosted_assistant_such")}</small></span></div>
      <div class="aipriv"><span class="aipi cloud"><ha-icon icon="mdi:cloud-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.ai.cloud_ai")}</b><small class="warn">${dfH("ed.ai.your_home_s_layout_thermal_behaviour")}</small></span></div>
      <div class="ainote"><ha-icon icon="mdi:lock-outline"></ha-icon>${dfH("ed.ai.only_devices_exposed_to_assist_are")}</div>
      ${p ? sec("prep", "mdi:format-list-checks", dfT("ed.ai.prepare_your_floorplan_for_ai"), dfT("ed.ai.spatial_readiness_of_improves_the_accuracy", { name: esc(p.name) }), prepOpen, r || !p ? rows.map(rowHtml).join("") : `<div class="airdy">${dfH("ed.ai.checking")}</div>`) : ""}
      ${sec("tech", "mdi:code-tags", dfT("ed.ai.technical_information"), dfT("ed.ai.assist_mcp_and_automation_actions"), !!d.tech, `<b class="aisub">${dfH("ed.ai.supported_access")}</b><p>${dfH("ed.ai.home_assistant_conversation_agents_and_ai")}</p><b class="aisub">${dfH("ed.ai.automation_actions")}</b>${acts.map((a) => `<div class="aiact"><code>device_floorplan.${a}</code><button class="small" data-act="aicopy" data-v="device_floorplan.${a}" title="${dfH("ed.ai.copy")}" aria-label="${dfH("ed.ai.copy")} device_floorplan.${a}"><ha-icon icon="mdi:content-copy"></ha-icon></button></div>`).join("")}<small>${dfH("ed.ai.automation_actions_remain_available_independ")}</small>`)}
      <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.ai.cancel")}</button><button class="btn primary" data-act="aisave">${dfH("ed.ai.save")}</button></div></div></div>`;
  },

  /** 0.14.9.15: one "Room connections" guide, used by the shape panel, the Mark rooms ⓘ
   * and the AI readiness check. Stacked = the narrow version (ⓘ box). */
  _connGuideHtml(stacked = false) {
    // 0.15.9: read rooms are connected by what the picture shows; only a shape made by hand connects by its shape
    const own = this._ownShapes(), read = Object.keys((this.work && this.work.shapes) || {}).some((k) => this._rdAsRead(k));
    return `<div class="cguide ${stacked ? "stk" : ""}">${read || !own ? `<p>${dfH("ed.ai.instead_of_overlapping_rooms_df_keeps")}</p>` : ""}${own ? `<p>${dfH("ed.ai.a_room_drawn_by_hand_connects")}</p>` : ""}
      <div class="cgnote"><ha-icon icon="mdi:information-outline"></ha-icon>${dfH("ed.ai.correct_connections_make_light_stop_at")}</div></div>`;
  },

  /** The picture: a small plan with a Zigbee coordinator and the distances to
   * the nearest Zigbee devices, and the assistant answering that question. Lines drawn to scale (1.8 : 2.4). */
  _aiPicture() {
    const zc = (CONN.zigbee || {}).color || "#e07a1f";
    const P = (x, y) => `left:${(x / 200) * 100}%;top:${(y / 130) * 100}%`;
    const mk = (x, y, icon, big) => `<span class="aimk ${big ? "big" : ""}" style="${P(x, y)};--c:${zc}"><ha-icon icon="${icon}"></ha-icon></span>`;
    const lab = (x, y, t) => `<span class="aidist" style="${P(x, y)}">${t}</span>`;
    return `<div class="aipic" aria-label="${dfH("ed.ai.device_floorplan_tells_your_ai_assistant")}"><div class="aiplanw"><svg viewBox="0 0 200 130" class="aiplan" aria-hidden="true">
        <rect x="8" y="8" width="104" height="70" class="air r1"/><rect x="116" y="8" width="76" height="52" class="air r2"/>
        <rect x="8" y="82" width="104" height="40" class="air r3"/><rect x="116" y="64" width="76" height="58" class="air r4"/>
        <text x="16" y="22" class="ait">${dfH("ed.ai.living_room")}</text><text x="124" y="22" class="ait">${dfH("ed.ai.bathroom")}</text><text x="16" y="98" class="ait">${dfH("ed.ai.entrance")}</text><text x="124" y="116" class="ait">${dfH("ed.ai.kitchen")}</text>
        <path d="M88 56 L36 40" class="airoute"/><path d="M88 56 L150 96" class="airoute"/>
      </svg>${lab(60, 47, "1.8 m")}${lab(124, 80, "2.4 m")}${mk(36, 40, "mdi:thermometer")}${mk(150, 96, "mdi:power-socket-eu")}${mk(88, 56, "mdi:router-wireless", true)}</div>
      <span class="aiarr" aria-hidden="true">→</span>
      <div class="aibot"><span class="aiboti"><ha-icon icon="mdi:robot-outline"></ha-icon></span><div class="aiq">${dfH("ed.ai.which_zigbee_devices_are_closest_to")}</div><div class="aia"><ha-icon icon="mdi:creation"></ha-icon><span>${dfH("ed.ai.the_living_room_temperature_sensor_1")}</span></div></div>
      <div class="aicap">${dfH("ed.ai.from_device_information_to_spatial_intellige")}</div></div>`;
  },
});
