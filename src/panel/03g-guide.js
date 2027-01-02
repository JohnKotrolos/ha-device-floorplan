import { dfH, dfLive, dfT } from "./../i18n/i18n.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";
import { EPTS, QG_NEWS, SVG, clamp, dfGo, dfTerms, esc, lsGet, lsSet } from "./00-head.js";
import { RESHAPE } from "../reshape/reader.js";
// 0.15.6: the guidance system of the Floorplan Editor.
// Level 1 = the guide line next to the steps: what to do now, with its action.
// Level 2 = the Quick Guide, a floating window on the Editor's top layer: every activity of the step as a row (how it
// works, why it matters, optional or not, the effort). The details of an activity open right under it (0.15.7): the
// current one is always open, one other can be opened next to it. It opens by itself on the first visit to a step,
// can be minimised to its header (which keeps the live status), stays closed once closed, and "?" opens it at the
// current activity. Both levels read the same real state of the plan, so they never contradict each other. What's
// New is the same window and the same kind of list: by itself on the first visit to Place devices after an update,
// and any time from Settings & tools.
// Statuses (0.15.7, one standard for all steps): what has been achieved first, then what can be improved. Success,
// information, refinement (optional), warning (possibly wrong), error (failed). An optional thing is never a warning.
// Texts: the doc "DF Quick Guide texts" (edited by John, 8 Dec 2026).

/** What's New is shown once per value; a first-time user never sees it. */

const QG_W = 520; // the guide's width; a minimised guide is narrower and keeps its right edge

/** Activities per step: [id, title, how it works, why it matters, labels, picture, chips [icon, word, hover],
 *  rows [picture, title, text]]. */
const QG = dfLive(() => ({
  measure: {
    icon: "mdi:ruler", title: dfT("ed.guide.measure_your_home"), step: 1, opt: true,
    foot: dfT("ed.guide.this_step_is_optional_without_a"),
    acts: [
      { id: "one", t: dfT("ed.guide.measure_one_length"), how: dfT("ed.guide.set_the_scale_using_a_known"),
        why: dfT("ed.guide.accurate_room_sizes_device_coverage_indoor"),
        lab: [dfT("ed.guide.a_few_seconds")], pic: "m1",
        chips: [["mdi:cursor-default-click-outline", dfT("ed.guide.click_start"), dfT("ed.guide.click_where_the_thing_you_know")], ["mdi:cursor-default-click-outline", dfT("ed.guide.click_end"), dfT("ed.guide.click_where_it_ends")], ["mdi:form-textbox", dfT("ed.guide.type_length"), dfT("ed.guide.type_its_real_length_in_the")], ["mdi:keyboard-esc", dfT("ed.guide.esc_cancel"), dfT("ed.guide.esc_or_cancels_a_line_you")]],
        rows: [["m1a", dfT("ed.guide.pick_something_you_know"), dfT("ed.guide.click_both_ends_of_a_wall")], ["m1", dfT("ed.guide.enter_its_real_length"), dfT("ed.guide.type_the_distance_in_the_label")]] },
      { id: "two", t: dfT("ed.guide.measure_the_other_direction"), how: dfT("ed.guide.add_a_second_measurement_in_the"),
        why: dfT("ed.guide.improves_accuracy_when_your_floorplan_is"),
        lab: [dfT("ed.guide.optional"), dfT("ed.guide.a_few_seconds")], pic: "m2",
        chips: [["mdi:arrow-all", dfT("ed.guide.drag_an_end"), dfT("ed.guide.drag_the_ends_of_a_line")], ["mdi:form-textbox", dfT("ed.guide.click_the_label"), dfT("ed.guide.click_a_line_s_label_to")], ["mdi:swap-horizontal", dfT("ed.guide.draw_again_replace"), dfT("ed.guide.a_new_line_in_the_same")]],
        rows: [["m2", dfT("ed.guide.one_across_one_down"), dfT("ed.guide.draw_the_second_line_in_the")], ["m2a", dfT("ed.guide.adjust_any_time"), dfT("ed.guide.drag_the_ends_of_a_line_2")]] },
    ],
  },
  rooms: {
    icon: "mdi:view-grid-outline", title: dfT("ed.guide.give_your_rooms_shape"), step: 2, foot: dfH("ed.guide.auto_shape_powered_by", { engine: `<button class="link qgabout" data-act="reshapeabout" title="${dfH("ed.guide.about", { name: RESHAPE.name })}">${RESHAPE.name}</button>`, by: RESHAPE.by }),
    acts: [
      { id: "place", t: dfT("ed.guide.place_room_pins"), how: dfT("ed.guide.drag_each_room_s_pin_to"),
        why: dfT("ed.guide.helps_df_locate_your_rooms_and"), lab: [dfT("ed.guide.a_few_seconds_per_room")], pic: "r1",
        chips: [["mdi:cursor-move", dfT("ed.guide.drag_and_drop"), dfT("ed.guide.drag_a_room_from_the_list")], ["mdi:crosshairs", dfT("ed.guide.centre"), dfT("ed.guide.the_crosshair_turns_green_when_the")], ["mdi:arrow-expand-vertical", dfT("ed.guide.alignment"), dfT("ed.guide.the_pin_stays_level_with_a")], ["mdi:keyboard-outline", dfT("ed.guide.alt_free_placement"), dfT("ed.guide.hold_alt_to_place_freely")]],
        rows: [["r1", dfT("ed.guide.find_the_centre"), dfT("ed.guide.drag_the_pin_until_the_crosshair")], ["r1b", dfT("ed.guide.keep_your_alignment"), dfT("ed.guide.a_blue_line_keeps_the_pin")]] },
      { id: "shape", t: dfT("ed.guide.watch_them_take_shape"), how: dfT("ed.guide.press_auto_shape_to_find_your"),
        why: dfT("ed.guide.gives_your_rooms_comfort_overlays_realistic"), lab: [dfT("ed.guide.a_few_seconds")], pic: "r2",
        chips: [["mdi:eye-check-outline", dfT("ed.guide.review"), dfT("ed.guide.tap_a_room_to_see_its")], ["mdi:vector-polygon", dfT("ed.guide.edit_shape"), dfT("ed.guide.the_shape_button_on_a_room")], ["mdi:creation", dfT("ed.guide.auto_shape_again"), dfT("ed.guide.after_you_add_or_move_a")]],
        rows: [["r2", dfT("ed.guide.review_your_rooms"), dfT("ed.guide.check_that_each_coloured_area_follows")], ["r2b", dfT("ed.guide.a_room_takes_too_much_space"), dfT("ed.guide.a_room_next_to_it_has")], ["r2c", dfT("ed.guide.no_shape_found"), dfT("ed.guide.the_picture_gave_no_shape_for")]] },
      { id: "yours", t: dfT("ed.guide.make_it_yours"), how: dfT("ed.guide.review_and_adjust_room_shapes_where"),
        why: dfT("ed.guide.makes_lighting_effects_comfort_overlays_and"), lab: [dfT("ed.guide.optional"), dfT("ed.guide.less_than_a_minute_where_needed")], pic: "r3", conn: true,
        chips: [["mdi:arrow-all", dfT("ed.guide.corner"), dfT("ed.guide.drag_a_corner_to_move_it")], ["mdi:arrow-expand-vertical", dfT("ed.guide.wall"), dfT("ed.guide.drag_a_wall_to_move_it")], ["mdi:plus-circle-outline", dfT("ed.guide.add"), dfT("ed.guide.click_on_a_wall_to_add")], ["mdi:vector-curve", dfT("ed.guide.bend"), dfT("ed.guide.drag_sideways_to_bend_a_wall_into")], ["mdi:minus-circle-outline", dfT("ed.guide.double_click"), dfT("ed.guide.double_click_a_corner_to_remove")], ["mdi:angle-acute", dfT("ed.guide.alt_free_angle"), dfT("ed.guide.edges_snap_straight_hold_alt_for")]],
        rows: [["r3", dfT("ed.guide.adjust_if_needed"), dfT("ed.guide.only_where_auto_shape_missed_open")]] },
      { id: "focus", t: dfT("ed.guide.focus_on_this_plan"), how: dfT("ed.guide.hide_rooms_that_don_t_belong"),
        why: dfT("ed.guide.keeps_your_room_and_device_lists"), lab: [dfT("ed.guide.optional")], pic: "i:mdi:eye-off-outline",
        chips: [],
        rows: [["i:mdi:eye-off-outline", dfT("ed.guide.hide_a_room"), dfT("ed.guide.the_eye_on_a_room_s")], ["i:mdi:eye-outline", dfT("ed.guide.bring_it_back"), dfT("ed.guide.hidden_rooms_are_at_the_end")]] },
    ],
  },
  doors: {
    icon: "mdi:door", title: dfT("ed.g.doors_and_windows"), step: 3, opt: true,
    foot: dfT("ed.guide.this_step_is_optional_set_up"),
    acts: [
      { id: "connect", t: dfT("ed.guide.assign_your_devices"), how: dfT("ed.guide.drag_a_door_or_window_sensor"),
        why: dfT("ed.guide.your_doors_and_windows_come_alive"), lab: [dfT("ed.guide.optional"), dfT("ed.guide.seconds_per_device")], pic: "i:mdi:gesture-tap-hold",
        chips: [["mdi:cursor-move", dfT("ed.guide.drag_and_drop"), dfT("ed.guide.drag_a_device_from_the_list")], ["mdi:gesture-tap", dfT("ed.guide.or_click"), dfT("ed.guide.under_a_device_click_its_door")], ["mdi:link-variant", dfT("ed.guide.suggested"), dfT("ed.guide.where_df_is_sure_it_suggests")], ["mdi:eye-off-outline", dfT("ed.g.not_on_an_opening"), dfT("ed.guide.a_gate_or_a_mailbox_sensor")]],
        rows: [["i:mdi:gesture-tap-hold", dfT("ed.guide.drop_it_on_its_door_or"), dfT("ed.guide.no_door_or_window_there_df")], ["i:mdi:check-circle-outline", dfT("ed.guide.one_device_after_another"), dfT("ed.guide.a_door_or_window_can_take")]] },
      { id: "check", t: dfT("ed.guide.check_your_openings"), how: dfT("ed.guide.open_a_door_or_window_to"),
        why: dfT("ed.guide.the_doors_and_windows_df_found"), lab: [dfT("ed.guide.optional")], pic: "i:mdi:window-closed-variant",
        chips: [["mdi:arrow-expand-horizontal", dfT("ed.guide.ends"), dfT("ed.guide.drag_the_round_ends_of_a")], ["mdi:pencil-outline", dfT("ed.guide.rename"), dfT("ed.guide.click_the_pen_next_to_its")], ["mdi:door", `+ ${dfT("ed.guide.opening")}`, dfT("ed.guide.click_where_a_door_or_window")], ["mdi:trash-can-outline", dfT("ed.guide.remove"), dfT("ed.guide.not_a_door_or_window_remove")]],
        rows: [["i:mdi:door", dfT("ed.guide.door_window_or_passage"), dfT("ed.guide.a_passage_is_open_floor_between")], ["i:mdi:help-circle-outline", dfT("ed.guide.not_a_real_door_or_window"), dfT("ed.guide.leave_it_it_changes_nothing_or")]] },
    ],
  },
  place: {
    icon: "mdi:map-marker-outline", title: dfT("ed.guide.bring_your_home_to_life"), step: 4,
    acts: [
      { id: "place", t: dfT("ed.guide.place_your_devices"), how: dfT("ed.guide.put_your_devices_where_they_really"),
        why: dfT("ed.guide.your_devices_show_on_the_dashboard"), lab: [dfT("ed.guide.one_click_with_auto_place")], pic: "p1",
        chips: [["mdi:cursor-default-click-outline", dfT("ed.guide.click_to_place"), dfT("ed.guide.click_a_device_in_the_device")], ["mdi:auto-fix", dfT("ed.guide.auto_place"), dfT("ed.guide.auto_place_puts_all_devices_near")], ["mdi:magic-staff", dfT("ed.guide.room_wand"), dfT("ed.guide.a_room_s_wand_auto_places")], ["mdi:magnify", dfT("ed.guide.search"), dfT("ed.guide.type_a_name_or_an_entity")]],
        rows: [["p1a", dfT("ed.guide.one_by_one"), dfT("ed.guide.click_a_device_in_the_list")], ["p1", dfT("ed.guide.all_at_once"), dfT("ed.guide.auto_place_puts_every_device_near")]] },
      { id: "spots", t: dfT("ed.guide.get_the_spots_right"), how: dfT("ed.guide.move_approximate_devices_to_their_exact"),
        why: dfT("ed.guide.light_and_effects_come_from_the"),
        lab: [dfT("ed.guide.optional"), dfT("ed.guide.seconds_per_device_2")], pic: "p2",
        chips: [["mdi:arrow-all", dfT("ed.guide.drag"), dfT("ed.guide.drag_a_device_to_its_exact")], ["mdi:check-circle-outline", dfT("ed.guide.confirm"), dfT("ed.guide.confirm_an_approximate_spot_as_it")], ["mdi:eye-off-outline", dfT("ed.guide.skip"), dfT("ed.guide.skip_a_device_that_should_not")]],
        rows: [["p2", dfT("ed.guide.dashed_amber_rings_are_approximate"), dfT("ed.guide.drag_them_to_the_exact_spot")], ["i:mdi:close-circle-outline", dfT("ed.guide.not_for_the_plan"), dfT("ed.guide.skip_a_device_you_find_it")]] },
      { id: "dash", t: dfT("ed.guide.put_it_on_a_dashboard"), how: dfT("ed.guide.show_your_plan_on_a_dashboard"), why: dfT("ed.guide.your_floorplan_becomes_a_live_card"), lab: [dfT("ed.guide.one_click")], pic: "p3",
        chips: [],
        rows: [["p3", dfT("ed.guide.i_m_ready"), dfT("ed.guide.everything_is_saved_automatically_press_i")], ["i:mdi:new-box", dfT("ed.guide.come_back_any_time"), dfT("ed.guide.new_devices_you_add_to_home")]] },
    ],
  },
}));

/** SN-1 (John 15 Dec 17:26-18:39, DESIGN-DF-SOMETHING-NOT-RIGHT-V1): "Something not right?" at the very end of every
 *  Quick Guide. The user's thought as the title, a friendly answer under it (paragraphs). No links to actions: it
 *  explains and points to where things are. The three usual cases stay in their activities (r2b, r2c, "Not a real
 *  door or window?"), so they are not repeated here. */
const QG_HELP = dfLive(() => ({
  measure: [
    [dfT("ed.guide.my_measurements_don_t_look_right"), [dfT("ed.guide.a_single_wrong_end_point_or"), dfT("ed.guide.select_the_measurement_s_label_to")]],
    [dfT("ed.guide.my_floorplan_looks_stretched"), [dfT("ed.guide.many_floorplan_images_aren_t_drawn"), dfT("ed.guide.measure_the_other_direction_too_when"), dfT("ed.guide.select_reset_proportions_at_any_time")]],
    [dfT("ed.guide.i_don_t_know_any_real"), [dfT("ed.guide.doors_are_a_good_reference_most"), dfT("ed.guide.you_can_also_continue_without_measuring")]],
  ],
  rooms: [
    [dfT("ed.guide.auto_shape_didn_t_get_my"), [dfT("ed.guide.move_the_room_pin_towards_the"), dfT("ed.guide.you_can_also_use_the_room")]],
    [dfT("ed.guide.some_walls_are_missing_or_incorrectly"), [dfT("ed.guide.open_plan_spaces_gaps_in_walls"), dfT("ed.guide.you_can_draw_or_adjust_the")]],
    [dfT("ed.guide.my_room_shapes_overlap_or_leave"), [dfT("ed.guide.use_glue_rooms_to_bring_overlapping"), dfT("ed.guide.you_can_also_fine_tune_the")]],
    [dfT("ed.guide.i_can_t_get_my_room"), [dfT("ed.guide.don_t_worry_room_shapes_are"), dfT("ed.guide.without_a_room_shape_df_uses")]],
    [dfT("ed.guide.lighting_doesn_t_follow_my_room"), [dfT("ed.guide.the_walls_detected_from_your_floorplan"), dfT("ed.guide.open_the_floor_s_menu_general")]],
    [dfT("ed.guide.i_can_t_find_one_of"), [dfT("ed.guide.df_uses_the_areas_assigned_to"), dfT("ed.guide.previously_hidden_rooms_appear_at_the")]],
  ],
  doors: [
    [dfT("ed.guide.i_can_t_find_one_of_2"), [dfT("ed.guide.df_automatically_detects_doors_and_windows"), dfH("ed.guide.select_opening_and_click_where")]],
    [dfT("ed.guide.my_door_or_window_is_in"), [dfT("ed.guide.drag_the_round_handles_at_either"), dfT("ed.guide.if_you_see_not_on_a")]],
    [dfT("ed.guide.df_suggested_the_wrong_device"), [dfT("ed.guide.device_suggestions_are_there_to_help"), dfT("ed.guide.open_the_suggested_opening_and_select")]],
    [dfT("ed.guide.my_shutter_appears_on_the_wrong"), [dfT("ed.guide.df_uses_the_detected_walls_to"), dfT("ed.guide.if_the_shutter_appears_on_the")]],
    [dfT("ed.guide.my_door_opens_the_wrong_way"), [dfT("ed.guide.df_tries_to_recognise_the_opening"), dfT("ed.guide.you_can_correct_it_in_the")]],
    [dfT("ed.guide.my_device_is_assigned_to_the"), [dfT("ed.guide.an_opening_can_have_several_connected"), dfT("ed.guide.drag_the_device_to_the_correct")]],
    [dfT("ed.guide.my_door_or_window_doesn_t"), [dfT("ed.guide.df_shows_an_opening_on_your"), dfT("ed.guide.open_its_card_and_choose_its")]],
    [dfT("ed.guide.light_passes_through_my_closed_door"), [dfT("ed.guide.df_needs_a_contact_sensor_to"), dfT("ed.guide.a_closed_solid_door_blocks_light")]],
  ],
  place: [
    [dfT("ed.guide.my_device_is_in_the_wrong"), [dfT("ed.guide.drag_the_device_to_its_actual"), dfT("ed.guide.devices_positioned_using_auto_place_appear"), dfH("ed.guide.for_wall_mounted_devices_select")]],
    [dfT("ed.guide.i_can_t_find_one_of_3"), [dfT("ed.guide.search_the_device_explorer_by_device"), dfT("ed.guide.df_normally_shows_devices_belonging_to"), dfT("ed.guide.new_devices_added_to_home_assistant")]],
    [dfT("ed.guide.df_hasn_t_identified_my_device"), [dfT("ed.guide.df_uses_information_from_home_assistant"), dfT("ed.guide.select_the_device_and_change_what")]],
    [dfT("ed.guide.i_have_several_devices_that_represent"), [dfT("ed.guide.a_lamp_and_its_smart_plug"), dfT("ed.guide.when_df_identifies_devices_that_may"), dfH("ed.guide.you_can_also_position_the_devices"), dfT("ed.guide.your_devices_remain_independent_and_continue")]],
    [dfT("ed.guide.one_of_my_devices_controls_several"), [dfT("ed.guide.a_two_gang_switch_or_a"), dfT("ed.guide.open_device_parts_in_the_device")]],
    [dfT("ed.guide.i_don_t_want_a_particular"), [dfT("ed.guide.select_skip_to_exclude_the_device"), dfT("ed.guide.you_can_bring_it_back_at")]],
  ],
}));
const QG_GH = "https://github.com/JohnKotrolos/ha-device-floorplan";

/** The small pictures, drawn in code so they follow the theme (one style for all: see .qgp in the styles). */
const QG_ROOM = '<rect x="4" y="6" width="66" height="32" class="qw"/>';
const QG_PICS = {
  m1a: `${QG_ROOM}<path d="M14 14H54" class="qa qd"/><circle cx="14" cy="14" r="2.6" class="qaf"/><circle cx="54" cy="14" r="2.6" class="qaf"/>`,
  m1: `${QG_ROOM}<path d="M12 13H62" class="qa"/><circle cx="12" cy="13" r="2.2" class="qaf"/><circle cx="62" cy="13" r="2.2" class="qaf"/><rect x="16" y="18" width="42" height="16" rx="8" class="qpill"/><text x="37" y="30" class="qt">3.2 m</text>`,
  m2: `${QG_ROOM}<path d="M14 14H54M61 11V33" class="qa"/><circle cx="14" cy="14" r="2.2" class="qaf"/><circle cx="54" cy="14" r="2.2" class="qaf"/><circle cx="61" cy="11" r="2.2" class="qaf"/><circle cx="61" cy="33" r="2.2" class="qaf"/>`,
  m2a: `${QG_ROOM}<path d="M14 22H48" class="qa"/><circle cx="14" cy="22" r="2.2" class="qaf"/><circle cx="48" cy="22" r="4" class="qh"/><path d="M54 22h8M59 19l3 3-3 3" class="qa"/>`,
  r1: `${QG_ROOM}<path d="M5 22H69M37 7V37" class="qok"/><circle cx="37" cy="22" r="5.5" class="qokc"/><path d="M34 22h6M37 19v6" class="qok"/>`,
  r1b: `${QG_ROOM}<path d="M37 7V37" class="qa"/><path d="M5 27H69" class="qno"/><rect x="24" y="22.5" width="26" height="9" rx="4.5" class="qpill"/>`,
  r2: '<rect x="4" y="6" width="32" height="15" class="q1"/><rect x="38" y="6" width="32" height="15" class="q2"/><rect x="4" y="23" width="32" height="15" class="q3"/><rect x="38" y="23" width="32" height="15" class="q4"/><circle cx="20" cy="13.5" r="2" class="qaf"/><circle cx="54" cy="13.5" r="2" class="qaf"/><circle cx="20" cy="30.5" r="2" class="qaf"/><circle cx="54" cy="30.5" r="2" class="qaf"/>',
  r2b: '<path d="M4 6H70V21H36V38H4Z" class="q1"/><rect x="38" y="23" width="32" height="15" class="q2"/><path d="M38 6V21" class="qno"/><circle cx="20" cy="22" r="2" class="qaf"/><circle cx="54" cy="30.5" r="2" class="qaf"/>',
  r2c: '<rect x="4" y="6" width="44" height="32" class="qw"/><rect x="51" y="17.5" width="20" height="9" rx="4.5" class="qpill"/><circle cx="56" cy="22" r="1.6" class="qaf"/>',
  r3: '<path d="M8 8H50V22H66V36H8Z" class="q1"/><circle cx="8" cy="8" r="2.6" class="qh"/><circle cx="50" cy="8" r="2.6" class="qh"/><circle cx="50" cy="22" r="2.6" class="qh"/><circle cx="66" cy="22" r="2.6" class="qh"/><circle cx="66" cy="36" r="2.6" class="qh"/><circle cx="8" cy="36" r="2.6" class="qh"/>',
  p1a: `${QG_ROOM}<circle cx="37" cy="26" r="4.5" class="qokc"/><circle cx="37" cy="26" r="1.6" class="qokf"/><path d="M37 9v9M34 15l3 3 3-3" class="qa"/>`,
  p1: `${QG_ROOM}<path d="M37 6V38" class="qno"/><circle cx="18" cy="18" r="3.5" class="qokc"/><circle cx="26" cy="29" r="3.5" class="qokc"/><circle cx="52" cy="16" r="3.5" class="qokc"/><circle cx="58" cy="28" r="3.5" class="qokc"/>`,
  p2: '<circle cx="20" cy="22" r="9" class="qam"/><path d="M33 22h8M38 19l3 3-3 3" class="qa"/><circle cx="54" cy="22" r="9" class="qokc"/><circle cx="54" cy="22" r="2.2" class="qokf"/>',
  p3: '<rect x="9" y="5" width="56" height="34" rx="5" class="qcard"/><rect x="15" y="11" width="20" height="10" class="q1"/><rect x="37" y="11" width="22" height="10" class="q2"/><rect x="15" y="23" width="44" height="10" class="q3"/><circle cx="25" cy="16" r="1.6" class="qaf"/><circle cx="48" cy="16" r="1.6" class="qaf"/><circle cx="37" cy="28" r="1.6" class="qaf"/>',
  px: '<rect x="11" y="13" width="52" height="18" rx="9" class="qpill qsel"/><circle cx="20" cy="22" r="2.2" class="qaf"/><path d="M26 22h18" class="qa"/><path d="M50 18.5l7 7M57 18.5l-7 7" class="qa"/>',
};

export { QG };

Object.assign(DeviceFloorplanPanel.prototype, {
  _qgPic(k) {
    if (k.startsWith("i:")) return `<span class="qgp qgi"><ha-icon icon="${k.slice(2)}"></ha-icon></span>`;
    return `<svg class="qgp" viewBox="0 0 74 44" aria-hidden="true">${QG_PICS[k] || ""}</svg>`;
  },

  /** Where the current step stands, read from the plan itself: which activities are really done, which one is the
   *  current one, and the one-line status. The guide line and the Quick Guide both use it. */
  _qgInfo() {
    const s = this.s, plan = this._plan(), tool = s.tool;
    const def = QG[tool];
    if (!def || !plan || !this.work || !plan.image_url) return null;
    const o = { tool, def, done: {}, cur: null, status: "", x: {} };
    if (tool === "measure") {
      if (plan.image_type === "angled") return null;
      const sc = this._scale(), n = (sc.h ? 1 : 0) + (sc.v ? 1 : 0);
      // the two scales may differ: that is information, and reshaping the picture is an optional refinement
      const diff = sc.h && sc.v ? Math.abs(sc.h - sc.v) / ((sc.h + sc.v) / 2) : 0;
      o.x = { n, skipped: !n && this._stepsDone()[0], diff: Math.round(diff * 100), stretched: diff > 0.05 };
      o.done = { one: n > 0, two: n > 1 };
      o.cur = !n ? "one" : n < 2 ? "two" : null;
      o.status = n > 1 ? dfT("ed.guide.your_plan_is_measured") : n ? dfT("ed.guide.1_of_2_measured") : dfT("ed.guide.ready_to_measure");
    } else if (tool === "rooms") {
      const st = this._rdStand(), rooms = this._roomsForPlan(true).filter((r) => r.count && !r.ignored);
      const left = rooms.filter((r) => !r.pos && !r.mate).length, floor = !!(plan.kind === "floor" && plan.floor_id);
      const shapes = this.work.shapes || {}, shaped = this._rdIds().filter((k) => shapes[k]).length;
      const sh = s.shaped, just = !!(sh && sh.plan === plan.id && this._undo[this._undo.length - 1] === sh.top && !st.stale);
      const again = !!((st.read || st.none) && (st.pend || st.stale));
      // 0.15.8: "all placed" is the list having nothing left to place, on a floor and on a View alike; unsure =
      // shapes the reader itself marked as a guess and the user has not looked at yet
      const unsure = this._rdUnsure().length, chk = unsure ? ` · ${dfT("ed.guide.to_check", { unsure })}` : "";
      o.x = { st, left, floor, shaped, just, again, unsure, norooms: !this._roomsForPlan().length };
      o.done = { place: st.pins > 0 && (!left || !st.pend), shape: st.pins > 0 && !st.pend && !st.stale };
      o.cur = s.shapeEdit ? "yours" : !st.pins ? "place" : just || again ? "shape" : st.pend ? (!left ? "shape" : "place") : null;
      o.status = s.shapeEdit
        ? dfT("ed.guide.refining", { areaname: this._areaName(s.shapeEdit) })
        : !st.pend && st.pins && !st.stale
          ? st.none ? dfT("ed.guide.room_shape_generated_without_a_shape", { n: shaped, none: st.none, chk }) : just || unsure ? dfT("ed.guide.room_shape_generated", { n: shaped, chk }) : dfT("ed.guide.your_rooms_are_ready")
          : floor ? dfT("ed.guide.of_rooms_placed", { pins: st.pins, v: st.pins + left }) : dfT("ed.guide.room_placed", { n: st.pins });
    } else if (tool === "doors") {
      // 0.15.13: devices first; nothing is ticked before the user did it
      const rows = this._dwDevices().filter((x) => !x.skip), on = rows.filter((x) => x.on).length;
      // QG-1 (John 12 Dec 03:38): "Check your openings" is optional and never ticked: checking has no end, so a tick can't
      // mean anything (replaces D-22's own-actions tick, which an upgrade of old bars set by itself)
      o.x = { devs: rows.length, on, left: rows.length - on, shaped: this._dwShaped().length > 0, sug: this._dwSugg().length };
      o.done = { connect: rows.length > 0 && on === rows.length, check: false };
      o.cur = rows.length - on ? "connect" : null;
      o.status = !rows.length ? dfT("ed.guide.no_door_or_window_devices") : on === rows.length ? dfT("ed.guide.your_doors_and_windows_are_ready") : dfT("ed.guide.of_devices_assigned", { on, n: rows.length });
    } else {
      let left = 0, approx = 0, inScope = 0;
      for (const d of this.devices) {
        if (!this._inScope(d) || !this._counted(d)) continue;
        const t = this._status(d);
        if (t !== "skipped" && t !== "hiddenroom") inScope++;
        if (t === "unplaced") left++;
        else if (t === "approx") approx++;
      }
      o.x = { left, approx, inScope };
      o.done = { place: inScope > 0 && !left, spots: inScope > 0 && !left && !approx };
      o.cur = left ? "place" : approx ? "spots" : "dash";
      o.status = !inScope ? dfT("ed.guide.no_devices_on_this_plan_yet") : !left && !approx ? dfT("ed.guide.all_devices_are_on_the_plan") : dfT("ed.guide.to_place_approximate", { left, approx });
    }
    return o;
  },

  /** Level 1: the line next to the steps. Plain words: what to do now, and information only when it applies; no
   *  promise about the result. Its buttons are the step's actions (Shape, Undo, the shape's Reset / Remove / Done). */
  _guideLineHtml() {
    const s = this.s, q = this._qgInfo();
    if (!q) return "";
    const x = q.x;
    let ico = q.def.icon, b = "", sm = "", btn = "", cnt = "";
    const pd = s.placing && this.byId.get(s.placing);
    if (pd || s.placingRoom) {
      // 0.15.8: something is being carried onto the plan. One calm line instead of the blue bar; after a room the
      // next one always follows, for a device the user chooses.
      const room = !pd && !EPTS[s.placingRoom];
      ico = room ? "mdi:crosshairs" : "mdi:map-marker-outline";
      b = dfT("ed.guide.placing", { v: esc(pd ? pd.name : room ? this._areaName(s.placingRoom) : EPTS[s.placingRoom][0]) });
      sm = room ? dfT("ed.guide.click_the_middle_of_its_room") : dfT("ed.guide.click_its_place_on_the_plan");
      btn = `${pd ? `<label class="rgq"><input type="checkbox" data-act="queue" ${s.queue ? "checked" : ""}>${dfH("ed.guide.then_the_next_one")}</label>${s.sel !== pd.id ? `<button class="btn" data-act="placingdetails">${dfH("ed.guide.details")}</button>` : ""}` : ""}<button class="btn" data-act="stopplace" title="${dfH("ed.guide.stop_placing_esc")}">${dfH("ed.guide.stop")}</button>`;
    } else if (q.tool === "measure") {
      const next = `<button class="btn ok" data-act="tool" data-tool="rooms" title="${dfH("ed.guide.next_mark_rooms")}"><span class="aplong">${dfH("ed.guide.next_mark_rooms")}</span><span class="stshort">${dfH("ed.guide.next_rooms_short")}</span> →</button>`;
      if (!x.n) { b = dfT("ed.guide.measure_something_you_know"); sm = dfT("ed.guide.click_its_start_and_its_end"); btn = x.skipped ? "" : `<button class="btn" data-act="skip1">${dfH("ed.guide.skip_this_step")}</button>`; }
      else if (x.n < 2) { b = dfT("ed.guide.one_measurement_is_set"); sm = dfT("ed.guide.add_one_in_the_other_direction"); btn = next; }
      else { ico = "mdi:check-circle-outline"; b = dfT("ed.guide.your_plan_is_measured"); btn = next; }
    } else if (q.tool === "rooms") {
      const st = x.st, gp = this._gluePending();
      // 0.15.9: the second sentence only once it applies (a shape changed by hand, or drawn before Auto-Shape)
      const own = this._ownShapes();
      const shape = (quiet) => `<button class="btn ${quiet ? "" : "primary"} autobtn" data-act="autoshape" title="${own ? dfH("ed.guide.auto_shape_reads_the_room_shapes") : dfH("ed.guide.auto_shape_reads_the_room_shapes_2")}"><ha-icon icon="mdi:creation"></ha-icon>Auto-Shape</button>`;
      ico = "mdi:crosshairs"; b = dfT("ed.guide.drag_each_room_s_pin_to_2"); sm = dfT("ed.guide.use_the_crosshair_to_guide_your");
      if (s.shapeEdit) {
        const m2 = this._roomM2(s.shapeEdit);
        ico = "mdi:vector-polygon"; b = dfT("ed.guide.editing", { areaname: esc(this._areaName(s.shapeEdit)), v: m2 ? ` · <span id="shm2">${m2}</span>` : "" }); sm = dfT("ed.guide.drag_corners_and_walls_on_the");
        btn = `<button class="btn" data-act="shapereset" title="${dfH("ed.guide.back_to_a_rectangle_around_the")}"><ha-icon icon="mdi:restore"></ha-icon>${dfH("ed.guide.reset")}</button><button class="btn danger" data-act="shapedel" title="${dfH("ed.guide.remove_this_room_s_shape")}"><ha-icon icon="mdi:trash-can-outline"></ha-icon>${dfH("ed.guide.remove")}</button><button class="btn primary" data-act="shapedone">${dfH("ed.guide.done")}</button>`;
      } else if (x.norooms && this._plan().site && this.property && !s.allFloors) {
        // changes 1–7: the site plan holds the rooms with no floor in Home Assistant; the house's are on its floors
        ico = "mdi:information-outline"; b = dfT("ed.guide.no_rooms_to_place_on_the");
        sm = dfT("ed.guide.your_house_s_rooms_are_on_its");
        btn = `<a class="btn" href="/config/areas/dashboard" target="_blank" rel="noopener" data-ha>${dfH("ed.guide.open_areas")}</a>`;
      } else if (x.norooms) {
        const any = this._roomsForPlan(true).length > 0;
        ico = "mdi:information-outline"; b = dfT("ed.guide.no_rooms_to_place_yet");
        sm = any ? dfT("ed.guide.no_device_is_assigned_to_your") : dfT("ed.guide.none_of_your_devices_has_an");
        btn = `<a class="btn" href="/config/areas/dashboard" target="_blank" rel="noopener" data-ha>${any ? dfT("ed.guide.open_areas") : dfT("ed.guide.create_areas")}</a><button class="btn ok" data-act="tool" data-tool="place">${dfH("ed.g.place_devices")} →</button>`;
      } else if (x.just && s.shaped.n) {
        ico = "mdi:check-circle-outline"; b = dfT("ed.guide.room_shapes_drawn"); sm = x.unsure ? dfT("ed.guide.to_check_at_the_top_of", { unsure: x.unsure }) : dfT("ed.guide.review_them_and_adjust_where_needed"); btn = `<button class="btn" data-act="autoundo">${dfH("ed.guide.undo")}</button>`;
      } else if (!st.pins) {
        cnt = x.floor ? dfT("ed.guide.0_of", { left: x.left }) : "";
      } else if (x.again) {
        ico = "mdi:creation"; b = dfT("ed.guide.rooms_changed"); sm = dfT("ed.guide.press_auto_shape_to_update_the"); btn = shape(false);
      } else if (!st.pend) {
        if (st.none) { ico = "mdi:vector-polygon"; b = dfT("ed.guide.no_shape_found_for_room", { n: st.none }); sm = dfT("ed.guide.draw_it_by_hand_with_draw"); }
        else { ico = "mdi:check-circle-outline"; b = dfT("ed.guide.your_rooms_have_shapes"); sm = x.unsure ? dfT("ed.guide.to_check_at_the_top_of", { unsure: x.unsure }) : ""; }
        btn = `<button class="btn ok" data-act="tool" data-tool="doors" ${gp ? `disabled title="${dfH("ed.guide.glue_the_rooms_first")}"` : ""}>${dfH("ed.guide.next_doors_and_windows")} →</button>`;
      } else if (!x.left) {
        ico = "mdi:creation"; b = dfT("ed.guide.all_rooms_placed"); sm = dfT("ed.guide.auto_shape_draws_the_room_shapes"); btn = shape(false);
      } else {
        btn = shape(true); cnt = x.floor ? dfT("ed.guide.of", { pins: st.pins, v: st.pins + x.left }) : "";
      }
    } else if (q.tool === "doors") {
      // 0.15.14 (H7, John 10 Dec): optional; "Skip this step" (quiet) until something is connected, then "Next" quiet;
      // green only when the step is finished (every device connected or "not on an opening")
      const next = (ok) => `<button class="btn ${ok ? "ok" : ""}" data-act="tool" data-tool="place" title="${dfH("ed.guide.next_place_devices", { v: "" })}"><span class="aplong">${dfH("ed.guide.next_place_devices", { v: ok ? " ✓" : "" })}</span><span class="stshort">${dfH("ed.guide.next_place_short", { v: ok ? " ✓" : "" })}</span></button>`;
      const add = `<button class="btn" data-act="dwadd" title="${dfH("ed.guide.add_a_door_or_window_df")}"><ha-icon icon="mdi:plus"></ha-icon>${dfH("ed.guide.opening")}</button>`;
      const skip = `<button class="btn" data-act="dwskipstep" title="${dfH("ed.guide.doors_and_windows_is_optional_you")}">${dfH("ed.guide.skip_this_step")}</button>`;
      if (s.dwAdd) { ico = "mdi:plus"; b = dfT("ed.guide.click_where_the_door_or_window"); sm = dfT("ed.guide.df_proposes_the_opening_there_you"); btn = `<button class="btn" data-act="dwaddcancel">${dfH("ed.guide.cancel")}</button>`; }
      else if (s.dwNew) { ico = "mdi:plus"; b = dfT("ed.guide.check_the_new_opening"); sm = dfT("ed.guide.drag_its_round_ends_to_fit"); }
      else if (!x.devs) { ico = "mdi:information-outline"; b = dfT("ed.guide.no_door_or_window_sensors_shutters"); sm = dfT("ed.guide.this_step_is_optional"); btn = add + next(true); }
      else if (!x.on) { ico = "mdi:gesture-tap-hold"; b = dfT("ed.guide.drag_a_device_onto_its_door"); sm = (x.shaped ? dfT("ed.guide.df_finds_the_opening_for_you") : dfT("ed.guide.df_finds_the_opening_for_you_2", { dfgo: dfGo("rooms", dfT("ed.g.mark_rooms")) })); btn = add + skip; }
      else if (x.left) { ico = "mdi:gesture-tap-hold"; b = dfT("ed.guide.of_assigned", { on: x.on, devs: x.devs }); sm = dfT("ed.guide.drag_the_next_one_or_pick"); btn = add + next(false); }
      else { ico = "mdi:check-circle-outline"; b = dfT("ed.guide.your_doors_and_windows_are_ready"); btn = add + next(true); }
    } else if (!x.inScope) {
      const fl = this.floors.find((f) => f.floor_id === this._plan().floor_id);
      ico = "mdi:information-outline"; b = dfT("ed.guide.no_devices_on_this_floor_yet"); sm = dfT("ed.guide.devices_show_up_here_when_their", { v: esc(fl ? fl.name : dfT("ed.guide.this_floor")) });
    } else if (!x.left && !x.approx) {
      ico = "mdi:check-circle-outline"; b = dfT("ed.guide.all_devices_are_on_the_plan"); sm = dfT("ed.guide.press_i_m_ready_at_the");
    } else {
      b = x.left ? dfT("ed.guide.click_a_device_then_click_on") : dfT("ed.guide.drag_the_dashed_rings_to_their"); sm = dfT("ed.guide.to_place_approximate", { left: x.left, approx: x.approx });
    }
    // H7: the line takes the room left and never wraps the top row; a long text ends in "…", the whole in the tooltip
    const tip = `${b}${sm ? ` · ${sm}` : ""}`.replace(/<[^>]*>/g, "").replace(/"/g, "&quot;");
    return `<span class="rguide"><ha-icon icon="${ico}"></ha-icon><span class="rgt" title="${tip}"><b>${b}</b>${sm ? `<small>${dfTerms(sm)}</small>` : ""}</span>${cnt ? `<span class="rgc">${cnt}</span>` : ""}${btn}</span>`;
  },

  /** Opens the Quick Guide by itself on the first visit to a step (per browser), and What's New on the first visit
   *  to Place devices after an update, for a user who was here before. A minimised guide stays minimised and shows
   *  the dot instead. Called before the toolbar is drawn. */
  _qgAuto() {
    const s = this.s, tool = s.tool, plan = this._plan();
    if (!plan || !plan.image_url || !QG[tool] || s.dialog || this._qgTool === tool) return;
    this._qgTool = tool;
    s.qgShow = null;
    if (tool === "place") {
      if (lsGet("qgNews", "") !== QG_NEWS) {
        lsSet("qgNews", QG_NEWS);
        if (this._wasHere) s.wn = "first"; // WN-1: the announcement
      }
      return;
    }
    if (!lsGet(`qgSeen_${tool}`, false)) {
      lsSet(`qgSeen_${tool}`, true);
      if (s.qgOpen && s.qgMin) s.qgDot = true;
      else Object.assign(s, { qgOpen: true, qgMin: false });
    }
  },

  /** The guide is a window of the Editor, not of the plan: it starts at the top right of the plan, goes where the
   *  user drags it, stays inside the screen and scrolls inside when it is taller than the room it has. It never
   *  moves by itself. Called after every draw, on a resize and while it is dragged. */
  _qgPlace() {
    const box = this.shadowRoot && this.shadowRoot.getElementById("qgbox");
    if (!box) return;
    const W = window.innerWidth, H = window.innerHeight, w = box.offsetWidth, shift = this._qgShift(box);
    let x, y;
    if (this.s.qgBox) ({ x, y } = this.s.qgBox);
    else {
      // WP-1 (John 15 Dec 21:20): a window opens just below the step row, never further down (a banner does not push
      // it), and gets all the height below; the right edge still follows the plan
      const c = this.shadowRoot.getElementById("canvas"), r = c ? c.getBoundingClientRect() : { right: W, top: 0 };
      const tb = this.shadowRoot.querySelector(".toolbar");
      x = r.right - (w + shift) - 12;
      y = (tb ? tb.getBoundingClientRect().bottom : r.top) + 8;
    }
    x = clamp(x + shift, 4, Math.max(4, W - w - 4));
    y = clamp(y, 4, Math.max(4, H - 56));
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.maxHeight = `${Math.max(56, H - y - 8)}px`;
  },

  /** How far a minimised guide sits to the right of where the full one starts: its right edge stays, so the button
   *  that expands it is where the one that minimised it was (the stored place is always the full window's). */
  _qgShift(box) {
    return box.classList.contains("min") ? Math.max(0, Math.min(QG_W, window.innerWidth - 8) - box.offsetWidth) : 0;
  },

  /** Level 2: the Quick Guide (or What's New), a floating window in the look of DF's panels. */
  /** SN-1: "Something not right?" for a step: open the first time it is shown for that step, collapsed after that
   *  (kept as the user leaves it while the Editor is open). Each problem opens on its own; the community box last. */
  _qgHelpHtml(tool) {
    const list = QG_HELP[tool];
    if (!list) return "";
    const s = this.s, st = (s.snr = s.snr || {});
    if (!(tool in st)) {
      st[tool] = !lsGet(`qgSnr_${tool}`, false);
      lsSet(`qgSnr_${tool}`, true);
    }
    const on = (s.snrI = s.snrI || {});
    const items = list.map(([t, ps], i) => {
      const k = `${tool}:${i}`, open = !!on[k];
      return `<div class="qgsni ${open ? "open" : ""}"><button class="qgsnq" data-act="snri" data-id="${k}" aria-expanded="${open}"><span>${t}</span>${SVG.down}</button>${open ? `<div class="qgsna">${ps.map((x) => `<p>${dfTerms(x)}</p>`).join("")}</div>` : ""}</div>`;
    }).join("");
    const box = `<div class="qgcom"><b><ha-icon icon="mdi:forum-outline"></ha-icon>${dfH("ed.guide.every_home_is_different")}</b>
      <p>${dfH("ed.guide.something_not_working_as_expected_a", { discussions: `<a href="${QG_GH}/discussions" target="_blank" rel="noopener">${dfH("ed.guide.discussions")}</a>`, issues: `<a href="${QG_GH}/issues" target="_blank" rel="noopener">${dfH("ed.guide.issues")}</a>` })}</p>
      <small>${dfH("ed.guide.please_leave_private_information_out_of")}</small></div>`;
    return `<div class="qgsn ${st[tool] ? "open" : ""}"><button class="qgsnh" data-act="snr" data-id="${tool}" aria-expanded="${!!st[tool]}"><ha-icon icon="mdi:help-circle-outline"></ha-icon><span>${dfH("ed.guide.something_not_right")}</span>${SVG.down}</button>${st[tool] ? `<div class="qgsnb">${items}${box}</div>` : ""}</div>`;
  },

  _qgHtml() {
    const s = this.s;
    const head = (icon, title, sub, more = "") => `<div class="shhd" data-shgrip="1" title="${dfH("ed.guide.drag_to_move_this_window")}"><span class="shgr" aria-hidden="true">⋮⋮</span><span class="asi"><ha-icon icon="${icon}"></ha-icon>${s.qgMin && s.qgDot && !s.wn ? `<i class="qgdot" aria-hidden="true"></i>` : ""}</span><span class="ast"><b>${title}</b><small>${sub}</small></span>${more}<button class="iconbtn qgx" data-act="qgclose" aria-label="${dfH("ed.guide.close")}" title="${dfH("ed.guide.close")}">${SVG.close}</button></div>`;
    if (s.wn === "menu") return this._wnHtml(); // WN-1: What's New from the menu takes the guide's window
    if (!s.qgOpen) return "";
    const q = this._qgInfo();
    if (!q) return "";
    const minBtn = `<button class="iconbtn qgx" data-act="qgmin" aria-label="${s.qgMin ? dfT("ed.guide.expand") : dfT("ed.guide.minimise")}" title="${s.qgMin ? dfT("ed.guide.expand") : dfT("ed.guide.minimise")}"><ha-icon icon="${s.qgMin ? "mdi:window-maximize" : "mdi:window-minimize"}"></ha-icon></button>`;
    // minimised: the header only, with the live status; it never expands by itself
    if (s.qgMin) return `<div class="shbox qg min" id="qgbox">${head(q.def.icon, q.def.title, esc(q.status), minBtn)}</div>`;
    // a row the user opened stays open only until the current activity changes
    const curKey = `${q.tool}:${q.cur}`;
    if (this._qgCur !== curKey) { this._qgCur = curKey; s.qgShow = null; }
    const chip = (c) => `<span class="shchip" title="${esc(c[2])}"><ha-icon icon="${c[0]}"></ha-icon>${c[1]}</span>`;
    const det = (a) => `<div class="qgdet">${a.chips.length ? `<div class="qgtip">${dfH("ed.guide.quick_tips")}</div><div class="shgest">${a.chips.map(chip).join("")}</div>` : ""}${a.rows.map((r) => `<div class="qgrow2">${this._qgPic(r[0])}<span><b>${r[1]}</b><small>${dfTerms(r[2])}</small></span></div>`).join("")}${a.conn ? `<div class="qgconn"><b>${dfH("ed.guide.room_connections")}</b></div>${this._connGuideHtml(true)}` : ""}</div>`;
    // Every activity is a card (0.15.8). Finished: one line. Current: always open, the light blue on its top part,
    // the details under it. Any other: opens on a click, one at a time, with an arrow to close it. The top picture
    // stands in for the details: it shows only while the activity is still to do and closed.
    // 0.15.14 (H2): each card's number in a circle on its left border, level with the title: current filled,
    // to do outlined, done green with a ✓ (it replaces the tick inside the card)
    const row = (a, i) => {
      const done = !!q.done[a.id], cur = q.cur === a.id, open = cur || s.qgShow === a.id;
      const num = `<span class="qgnum ${done ? "done" : cur ? "cur" : ""}" aria-hidden="true">${done ? "✓" : i + 1}</span>`;
      if (done && !open) return `<div class="qgact">${num}<button class="qgrow done" data-act="qgshow" data-id="${a.id}" aria-expanded="false"><b>${a.t}</b><span class="qgc">${dfH("ed.guide.completed")}</span>${SVG.down}</button></div>`;
      const top = `<span class="qgl1"><span class="qgl0">${!done && !open ? this._qgPic(a.pic) : ""}<span class="qgh"><b>${a.t}</b><small>${dfTerms(a.how)}</small></span></span><span class="qgl">${a.lab.map((l) => `<i class="${l === dfT("ed.guide.optional") ? "opt" : ""}">${l}</i>`).join("")}</span></span><span class="qgw">${dfTerms(a.why)}</span>${open && !cur ? `<span class="qgup" aria-hidden="true">${SVG.down}</span>` : ""}`;
      return `<div class="qgact ${cur ? "cur" : ""} ${open ? "open" : ""}">${num}${cur ? `<div class="qgrow">${top}</div>` : `<button class="qgrow" data-act="qgshow" data-id="${a.id}" aria-expanded="${open}">${top}</button>`}${open ? det(a) : ""}</div>`;
    };
    const fin = q.cur ? "" : `<div class="qgfin"><ha-icon icon="mdi:check-circle-outline"></ha-icon><span>${q.tool === "rooms" ? dfT("ed.guide.your_rooms_are_ready_you_can", { dfgo: dfGo("doors", dfH("ed.g.doors_and_windows")) }) : q.tool === "measure" ? dfT("ed.guide.your_plan_is_measured_you_can", { dfgo: dfGo("rooms", dfT("ed.g.mark_rooms")) }) : q.tool === "doors" ? dfT("ed.guide.your_doors_and_windows_are_ready_2", { dfgo: dfGo("place", dfT("ed.g.place_devices")) }) : dfT("ed.guide.everything_is_on_the_plan")}</span></div>`;
    // a refinement: optional, said after what has been achieved
    const ref = q.tool === "rooms" ? this._lbGuideHtml() : q.tool === "measure" && q.x.stretched
      ? `<div class="qgref"><div class="qgrefh"><ha-icon icon="mdi:tune-variant"></ha-icon><span class="ast"><b>${dfH("ed.guide.adjust_proportions")}</b><small>${dfH("ed.guide.optional_refinement")}</small></span></div>
          <p>${dfH("ed.guide.your_horizontal_and_vertical_scales_differ", { diff: q.x.diff })}</p>
          <p>${dfH("ed.guide.if_your_picture_appears_stretched_you")}</p>
          <div class="qgrefa"><button class="btn" data-act="fixprop">${dfH("ed.guide.adjust_proportions")}</button></div></div>`
      : "";
    return `<div class="shbox qg" id="qgbox">${head(q.def.icon, q.def.title, (q.def.opt ? dfT("ed.guide.step_optional_quick_guide", { step: q.def.step }) : dfT("ed.guide.step_quick_guide", { step: q.def.step })), minBtn)}
      <p class="qgintro">${dfH("ed.guide.keep_this_guide_open_as_you")}</p>
      <div class="qgst"><ha-icon icon="mdi:progress-check"></ha-icon>${esc(q.status)}</div>
      <div class="qghd"><span>${dfH("ed.guide.how_it_works")}</span><span>${dfH("ed.guide.why_it_matters")}</span></div>
      <div class="qgov">${q.def.acts.map(row).join("")}</div>
      ${fin}${ref}${q.def.foot ? `<div class="qgft">${q.def.foot}</div>` : ""}${this._qgHelpHtml(q.tool)}</div>`;
  },
});
