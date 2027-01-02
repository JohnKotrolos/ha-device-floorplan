import { DF_LANGS } from "../i18n/i18n.js";
import { dfH, dfHassLang, dfLocale, dfPickLang, dfT } from "./../i18n/i18n.js";
import { LANG_NAMES } from "./00-head.js";
import { LAYERS_OPT_IN, QG_NEWS, lsGet } from "./00-head.js";
import { dfName } from "../shared/00-dfname.js";
import { QG } from "./03g-guide.js";
import { DOCS, STATIC, SVG, VERSION, esc } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  _headerHtml(bare) {
    const menu = this._narrow ? `<button class="menu-btn" data-act="menu" aria-label="${dfH("ed.head.menu")}"><ha-icon icon="mdi:menu"></ha-icon></button>` : `<span style="width:8px"></span>`;
    // 0.14.9.9: app-wide settings & tools behind a gear (the floors keep their own ⋮).
    const more = `<button class="iconbtn ${this.s.menu && this.s.menu.type === "app" ? "on" : ""}" data-act="appmenu" aria-label="${dfH("ed.head.settings_and_tools")}" title="${dfH("ed.head.settings_and_tools")}">${SVG.gear}${this._sxWaitN ? `<i class="sxdot" title="${dfH("ed.head.changes_in_sextant_are_waiting")}"></i>` : ""}</button>`;
    const title = `<h1><img class="logo" src="${STATIC}/logo.png" alt="" onerror="this.remove()"><span class="dfnv">${dfName()}<small class="ver" title="${dfH("ed.head.device_floorplan_version")}">v${VERSION}</small></span></h1>`;
    if (bare) return `<header>${menu}${title}<div class="hdr-right">${more}</div></header>`;
    // 0.15: with a property, one row: [Property (the site plan)] [House · <floor> ▾] | views.
    // The house's floors sit in the House menu, by level; without a property the tabs are as before.
    const house = this._houseFloors();
    const tabOf = (p, label) => {
      const on = p.id === this.s.planId;
      return `<span class="tabwrap ${on ? "on" : ""}"><button class="tab ${on ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}">${label}</button>
          <button class="tabmenu" data-act="tabmenu" data-id="${esc(p.id)}" aria-label="${dfH("ed.head.options", { name: esc(p.name) })}" title="${dfH("ed.head.options", { name: esc(p.name) })}">${SVG.dots}</button>${this._planHasNew(p) ? `<span class="tabdot" title="${dfH("ed.head.new_devices_to_place")}"></span>` : ""}</span>`;
    };
    let lead = "";
    if (house) {
      const site = this.plans.find((p) => p.id === this.property.site_plan);
      const cur = house.find((p) => p.id === this.s.planId);
      const shown = cur || house.find((p) => p.id === this.property.main_plan) || house[0];
      const open = this.s.menu && this.s.menu.type === "house";
      const dot = house.some((p) => this._planHasNew(p)) ? `<span class="tabdot" title="${dfH("ed.head.new_devices_to_place")}"></span>` : "";
      // The property is one group: Home, House, then the other buildings.
      const bchip = (g) => {
        const bcur = g.plans.find((p) => p.id === this.s.planId);
        const bshown = bcur || g.plans[g.plans.length - 1];
        const many = g.plans.length > 1;
        const bdot = g.plans.some((p) => this._planHasNew(p)) ? `<span class="tabdot" title="${dfH("ed.head.new_devices_to_place")}"></span>` : "";
        return `<span class="tgsep" aria-hidden="true"></span><span class="tabwrap ${bcur ? "on" : ""}"><button class="tab ${bcur ? "on" : ""}" ${many ? `data-act="bldmenu" data-b="${esc(g.name)}" aria-haspopup="true"` : `data-act="plan" data-id="${esc(bshown.id)}"`} title="${esc(g.name)}"><ha-icon icon="mdi:office-building-outline"></ha-icon>${esc(g.name)}${many ? ` · ${esc(bshown.name)}${SVG.down}` : ""}</button>${bcur ? `<button class="tabmenu" data-act="tabmenu" data-id="${esc(bcur.id)}" aria-label="${dfH("ed.head.options", { name: esc(bcur.name) })}" title="${dfH("ed.head.options", { name: esc(bcur.name) })}">${SVG.dots}</button>` : ""}${bdot}</span>`;
      };
      lead = `<span class="tabgroup" role="group" aria-label="${esc(this.property.name || dfT("ed.head.property"))}">${site ? tabOf(site, `<ha-icon icon="dfp:property"></ha-icon>${esc(this.property.name || site.name)}`) : ""}<span class="tgsep" aria-hidden="true"></span>
        <span class="tabwrap house ${cur ? "on" : ""}"><button class="tab ${cur ? "on" : ""}" data-act="housemenu" aria-haspopup="true" aria-expanded="${open}" title="${dfH("ed.head.the_floors_of_your_house")}"><ha-icon icon="mdi:home-outline"></ha-icon>${esc(this._houseName())} · ${esc(shown.name)}${SVG.down}</button>${cur ? `<button class="tabmenu" data-act="tabmenu" data-id="${esc(cur.id)}" aria-label="${dfH("ed.head.floor_options", { name: esc(cur.name) })}" title="${dfH("ed.head.floor_options", { name: esc(cur.name) })}">${SVG.dots}</button>` : ""}${dot}</span>${this._buildings().map(bchip).join("")}</span><span class="tabsep" aria-hidden="true"></span>`;
    }
    const tabs = lead + this.plans
      .filter((p) => !house || (p.id !== this.property.site_plan && !house.includes(p) && !this._linkedOf(p)))
      .map((p) => {
        const on = p.id === this.s.planId;
        const lvl = p.kind === "floor" && p.level != null ? `<small title="${dfH("ed.head.level", { level: p.level })}">${p.level}</small>` : p.kind === "view" ? `<small>${p.site ? dfT("ed.head.site") : dfT("ed.head.view")}</small>` : "";
        const dot = this._planHasNew(p) ? `<span class="tabdot" title="${dfH("ed.head.new_devices_to_place")}"></span>` : "";
        return `<span class="tabwrap ${on ? "on" : ""}"><button class="tab ${on ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}">${esc(p.name)}${lvl}</button>
          <button class="tabmenu" data-act="tabmenu" data-id="${esc(p.id)}" aria-label="${dfH("ed.head.floor_options", { name: esc(p.name) })}" title="${dfH("ed.head.floor_options", { name: esc(p.name) })}">${SVG.dots}</button>${dot}</span>`;
      })
      .join("");
    const placed = this.work ? Object.keys(this.work.positions).length : 0;
    const firstReady = placed && !this._readySeen;
    if (placed) this._readySeen = true;
    // "I'm ready" until the plan (or its property) is on a dashboard, then "Dashboards".
    const onDash = this._dashHas();
    const ready = onDash ? `<button class="btn ok ready" data-act="ready" title="${this._dashScope().prop ? dfH("ed.head.your_dashboards_with_this_property") : dfH("ed.head.your_dashboards_with_this_plan")}"><ha-icon icon="mdi:view-dashboard-outline"></ha-icon>${dfH("ed.head.dashboards")}</button>`
      : placed ? `<button class="btn ok ready ${firstReady ? "anim" : ""}" data-act="ready" title="${dfH("ed.head.see_what_you_get_and_add")}">${dfH("ed.head.i_m_ready", { check: SVG.check })}</button>` : "";
    return `<header>${menu}${title}
      <nav class="tabs" aria-label="${dfH("ed.head.plans")}">${tabs}<button class="tab new" data-act="newplan">+ ${dfH("ed.head.new_plan")}</button></nav>
      <button class="iconbtn tabsall ${this.s.menu && this.s.menu.type === "plans" ? "on" : ""}" data-act="planlist" aria-label="${dfH("ed.head.all_plans")}" title="${dfH("ed.head.all_plans")}">${SVG.down}</button>
      <div class="hdr-right">
        ${this._saveHtml()}${ready}
        <button class="iconbtn" data-act="undo" aria-label="${dfH("ed.head.undo")}" title="${dfH("ed.head.undo_ctrl_cmd_z")}" ${this._undo.length ? "" : "disabled"}>${SVG.undo2}</button>
        <button class="iconbtn" data-act="redo" aria-label="${dfH("ed.head.redo")}" title="${dfH("ed.head.redo_ctrl_cmd_shift_z")}" ${this._redo.length ? "" : "disabled"}>${SVG.redo2}</button>${more}
      </div></header>`;
  },

  /** 0.15: the floors of the property's house, top level first (null without a property or a house floor). */
  _houseFloors() {
    if (!this.property || !this.property.done) return null;
    const f = this.plans.filter((p) => this._inHouse(p));
    return f.length ? f.sort((a, b) => (b.level ?? 0) - (a.level ?? 0)) : null;
  },

  /** 0.15: the House menu (and a building's): its floors by level (the open one ✓, the main floor named). */
  _houseMenuHtml(style, b) {
    const g = b ? this._buildings().find((x) => x.name === b) : null;
    const fl = g ? g.plans : this._houseFloors() || [];
    const title = g ? g.name : this._houseName();
    const rows = fl.map((p) => `<button class="asrow ${p.id === this.s.planId ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}" role="menuitem"><span class="asi lvl">${p.level ?? "–"}</span><span class="ast"><b>${esc(p.name)}</b>${p.id === this.property.main_plan ? `<small>${dfH("ed.head.main_floor")}</small>` : ""}</span><span class="ase">${p.id === this.s.planId ? SVG.check : ""}</span></button>`).join("");
    return `<div class="menu appset plansmenu" style="${style}" role="menu" aria-label="${esc(title)}"><div class="assec"><div class="ash">${dfH("ed.head.floors", { title: esc(title), n: fl.length })}</div>${rows}</div></div>`;
  },

  /** 0.14.9.9: Settings & tools. Editor settings, the two dashboards as cards, help, version. */
  _appMenuHtml(style) {
    const has = this.plans.length > 0;
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub, end = chev) => `<button class="asrow" data-act="${act}" role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${end}</span></button>`;
    // A status at the end of a row is plain coloured text (green on, grey off), no pill.
    const chip = (on, a, b) => `<span class="asst ${on ? "ok" : ""}">${on ? a : b}</span>`;
    const card = (act, icon, title, sub) => `<button class="ascard" data-act="${act}" role="menuitem"><span class="asi big"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b><small>${sub}</small></span><span class="ase plus">+</span></button>`;
    const sec = (name, body) => (body ? `<div class="assec"><div class="ash">${name}</div>${body}</div>` : "");
    const prop = this.property;
    let propRow = "";
    if (has && !prop) propRow = item("property", "dfp:property", dfT("ed.head.build_your_property"), dfT("ed.head.connect_your_buildings_and_floorplans"), '<span class="asplus">+</span>');
    else if (has && !prop.done) propRow = item("property", "dfp:property", dfT("ed.head.property"), dfT("ed.head.setup_not_finished", { name: esc(prop.name || dfT("ed.head.your_property")) }));
    else if (has) {
      const { nb, nf } = this._propCounts();
      propRow = item("property", "dfp:property", dfT("ed.head.property"), dfT("ed.head.buildings", { name: esc(prop.name || dfT("ed.head.your_property")), n: nb, count: dfT("ed.head.floors_2", { n: nf }) }));
    }
    const editor = propRow
      + (has && this.setupDone ? item("whatplan", "mdi:filter-outline", dfT("ed.g.device_inclusion"), (({ all, inc }) => dfT("ed.head.of_devices_included_skipped", { inc, n: all, v: all - inc }))(this._inclCounts())) : "")
      + (has ? item("aidlg", "mdi:robot-outline", dfT("ed.head.ai_assistants"), dfT("ed.head.spatial_information_and_ai_access"), `${chip(this.aiShare, dfT("ed.head.enabled"), dfT("ed.head.off"))}${chev}`) : "")
      // 0.16.10: connect DF's floors with Sextant's (only when the Sextant integration is installed)
      // John 24 Dec 15:12: while Sextant's changes wait, as AI assistants' row: "Review" where "Enabled" is, and DF's blue dot
      // before the texts, centred on both lines (the texts don't move)
      + (has && this._sxAvailable() ? item("sxopen", "mdi:map-marker-radius-outline", dfT("ed.head.sextant_and_device_floorplan", { v: this._sxWaitN ? '<i class="sxmdot" aria-hidden="true"></i>' : "" }), dfT("ed.head.connect_your_floors_with_sextant"), this._sxWaitN ? `<span class="asst rev">${dfH("ed.head.review")}</span>${chev}` : chev) : "")
      + this._langRowHtml();
    // CD54 (John 24 Dec 23:33 / 23:36): Dashboards: Manage dashboards (the window; green while the plan or property is on a
    // dashboard, as the green button), then the two New ones.
    const dCount = has ? this._dashCountText() : null;
    const manage = has ? `<button class="ascard${this._dashHas() ? " okc" : ""}" data-act="dbmanage" role="menuitem"><span class="asi big"><ha-icon icon="mdi:view-dashboard-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.head.manage_dashboards")}</b><small>${esc(dCount || dfT("ed.head.where_your_floorplans_are_used"))}</small></span><span class="ase">${chev}</span></button>` : "";
    const dash = has ? manage + card("newdash", "mdi:view-dashboard-outline", dfT("ed.head.new_floorplan_dashboard"), dfT("ed.head.for_desktops_and_wall_panels")) + card("newmob", "mdi:cellphone", dfT("ed.head.new_mobile_dashboard"), dfT("ed.head.for_phones_portrait_and_landscape")) : "";
    // 0.15.7: Discover & Learn. What's New first (a dot until this release's news has been seen), then the
    // introduction, the Quick Guide, the markers and the documentation.
    const newsDot = lsGet("qgNews", "") !== QG_NEWS ? '<i class="asdot" aria-label="New"></i>' : "";
    const help = (has ? item("whatsnew", "mdi:creation", dfT("ed.head.what_s_new"), dfT("ed.head.discover_the_latest_improvements"), `${newsDot}${chev}`) : "")
      + item("showintro", "mdi:play-circle-outline", dfT("ed.head.show_introduction"), "")
      + (has ? item("guide", "mdi:help-circle-outline", dfT("ed.head.quick_guide"), "", `${chip(this.s.qgOpen, this.s.qgMin ? dfT("ed.head.minimised") : dfT("ed.head.open"), dfT("ed.head.closed"))}`) : "")
      + (has ? item("mkhelp", "mdi:map-legend", dfT("ed.head.understanding_device_markers"), "") : "")
      + (has ? item("ophelp", "mdi:door", dfT("ed.head.understanding_openings"), "") : "") // 0.15.16 (D-33)
      + `<a class="asrow" href="${DOCS}" target="_blank" rel="noopener" role="menuitem"><span class="asi"><ha-icon icon="mdi:book-open-variant"></ha-icon></span><span class="ast"><b>${dfH("ed.head.documentation")}</b></span><span class="ase"><ha-icon icon="mdi:open-in-new"></ha-icon></span></a>`;
    return `<div class="menu appset" style="${style}" role="menu" aria-label="${dfH("ed.head.settings_and_tools")}">
      <div class="ashd"><span class="asi big"><ha-icon icon="mdi:cog-outline"></ha-icon></span><span class="ast"><b>${dfName()}</b><small>${dfH("ed.head.settings_and_tools")}</small></span><button class="small" data-act="menux" aria-label="${dfH("ed.head.close")}">✕</button></div>
      ${sec(dfT("ed.head.editor_settings"), editor)}${sec(dfT("ed.head.dashboards"), dash)}${sec(dfT("ed.head.discover_and_learn"), help)}
      <div class="asft"><ha-icon icon="mdi:information-outline"></ha-icon><span>${dfH("ed.head.device_floorplan_v", { VERSION })}</span><a href="https://github.com/JohnKotrolos/ha-device-floorplan" target="_blank" rel="noopener" title="GitHub" aria-label="${dfH("ed.head.device_floorplan_on_github")}"><ha-icon icon="mdi:github"></ha-icon></a></div></div>`;
  },

  /** Settings & tools, Language: automatic (the user's Home Assistant language, named) or one of DF's languages. */
  _langRowHtml() {
    const own = this._langOwn || "", auto = LANG_NAMES[dfPickLang(dfHassLang(this._hass))];
    const opt = (v, l) => `<option value="${v}" ${own === v ? "selected" : ""}>${esc(l)}</option>`;
    const list = Object.keys(DF_LANGS).sort((a, b) => (b === "en") - (a === "en") || LANG_NAMES[a].localeCompare(LANG_NAMES[b], dfLocale()));
    return `<label class="asrow aslang"><span class="asi"><ha-icon icon="mdi:translate"></ha-icon></span><span class="ast"><b>${dfH("ed.head.language")}</b></span><span class="ase"><select id="aslang" aria-label="${dfH("ed.head.language")}">${opt("", dfT("ed.head.language_auto", { name: auto }))}${list.map((l) => opt(l, LANG_NAMES[l])).join("")}</select></span></label>`;
  },

  _planHasNew(p) {
    if (!p.floor_id || !this.setupDone) return false;
    return this.devices.some((d) => d.floor_id === p.floor_id && this._isNew(d) && !this.skipped.has(d.id) && !(p.positions && p.positions[d.id]));
  },

  _menuHtml() {
    const m = this.s.menu;
    if (!m) return "";
    const style = `left:${Math.round(m.x)}px;top:${Math.round(m.y)}px`;
    if (m.type === "app") return this._appMenuHtml(style);
    if (m.type === "house") return this._houseMenuHtml(style);
    if (m.type === "bld") return this._houseMenuHtml(style, m.b);
    if (m.type === "plans") {
      // 0.14.9.13: every plan in one list (the tabs scroll when they don't fit).
      const rows = this.plans.map((p) => `<button class="asrow ${p.id === this.s.planId ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}" role="menuitem"><span class="asi"><ha-icon icon="${p.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline"}"></ha-icon></span><span class="ast"><b>${esc(p.name)}</b><small>${p.kind === "floor" && p.level != null ? dfT("ed.head.level", { level: p.level }) : p.kind === "view" ? dfT("ed.head.view") : dfT("ed.head.floor")}</small></span></button>`).join("");
      return `<div class="menu appset plansmenu" style="${style}" role="menu" aria-label="${dfH("ed.head.all_plans")}"><div class="assec"><div class="ash">${dfH("ed.head.all_plans")}</div>${rows}</div></div>`;
    }
    const p = this.plans.find((x) => x.id === m.id);
    if (!p) return "";
    const pr = this.property && this.property.done ? this.property : null;
    if (pr && p.id === pr.site_plan) return this._propMenuHtml(p, style);
    const inProp = !!(pr && (this._inHouse(p) || this._linkedOf(p)));
    const isView = p.kind !== "floor";
    const idx = this.plans.indexOf(p);
    const canL = isView && idx > 0 && this.plans[idx - 1].kind !== "floor";
    const canR = isView && idx < this.plans.length - 1;
    // 0.14.9.10: grouped General / Floorplan image / Floor tools / Floor management, the same panel
    // style as Settings & tools. Rename lives in Floor settings (name field); floors are ordered by level (no moving).
    const fl = p.floor_id && this.floors.find((x) => x.floor_id === p.floor_id);
    const lvl = fl && fl.level != null ? ` · ${dfT("ed.head.level", { level: fl.level })}` : "";
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub = "", extra = "") => `<button class="asrow" data-act="${act}" ${extra} role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${chev}</span></button>`;
    const sec = (name, body) => (body ? `<div class="assec"><div class="ash">${name}</div>${body}</div>` : "");
    const what = isView ? "plan" : "floor";
    // 0.14.9.12: the image itself is changed in Floor settings only; here only its tools.
    const isMainP = !!(this.property && this.property.done && p.id === this.property.main_plan);
    const img = p.image_url
      ? (this._laterFloor(p) && !isMainP ? item("alignplan", "mdi:layers-triple-outline", dfT("ed.head.align_with", { name: esc(this._laterFloor(p).name) }), dfT("ed.head.line_it_up_with", { name: esc(this._laterFloor(p).name) })) : item("frameplan", "mdi:crop-free", isView ? dfT("ed.head.frame_the_plan") : dfT("ed.head.frame_the_house"), dfT("ed.head.space_around_the_plan_on_the")))
        + `<div class="asbtns"><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="3" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-left-variant"></ha-icon>${dfH("ed.head.90_left")}</button><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="1" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-right-variant"></ha-icon>${dfH("ed.head.90_right")}</button></div>`
      : "";
    const tools = this._planToolsHtml(p, what);
    const mgmt = isView && !inProp ? `<div class="asbtns"><button class="btn" data-act="moveplan" data-dir="-1" ${canL ? "" : "disabled"}>← ${dfH("ed.head.move_left")}</button><button class="btn" data-act="moveplan" data-dir="1" ${canR ? "" : "disabled"}>${dfH("ed.head.move_right")} →</button></div>` : "";
    // A floor of the property gets a Property section; #5: another plan can join it.
    let propSec = "";
    let crumb = (isView ? dfT("ed.head.plan_settings_and_tools", { lvl }) : dfT("ed.head.floor_settings_and_tools", { lvl }));
    if (inProp) {
      const isMain = p.id === pr.main_plan;
      const bname = this._linkedOf(p);
      const main = this.plans.find((x) => x.id === pr.main_plan) || {};
      const aligned = isMain ? !!(p.on_site_eff || p.on_site) : null;
      const follows = !isMain && !bname && p.frame_eff && p.frame_eff.ref;
      crumb = `${esc(pr.name || dfT("ed.head.property"))} / ${esc(bname || this._houseName())}${p.level != null ? ` · ${dfT("ed.head.level", { level: p.level })}` : ""}`;
      // Shortcuts into Buildings & floors (the same draft and Save), not a second editor.
      propSec = (bname ? "" : isMain
        ? `<div class="asrow asinfo" role="menuitem" aria-disabled="true"><span class="asi"><ha-icon icon="mdi:star"></ha-icon></span><span class="ast"><b>${dfH("ed.head.main_floor")}</b><small>${dfH("ed.head.spatial_reference_for", { housename: esc(this._houseName()) })}</small></span><span class="ase"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span></div>`
        : item("stmainfloor", "mdi:star-outline", dfT("ed.head.set_as_main_floor"), dfT("ed.head.use_as_s_alignment_reference", { housename: esc(this._houseName()) }), `data-id="${esc(p.id)}"`))
        + (bname ? "" : isMain
          ? p.cut_from && p.cut_from === pr.site_plan // Cut out of the site plan: nothing to align
            ? `<div class="asrow asinfo" role="menuitem" aria-disabled="true"><span class="asi"><ha-icon icon="mdi:crop-free"></ha-icon></span><span class="ast"><b>${dfH("ed.head.spatial_alignment")}</b><small>${dfH("ed.head.cut_from_lined_up_automatically", { sitename: esc(this._siteName()) })}</small></span><span class="ase"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span></div>`
            : item("propstep", "mdi:crop-free", dfT("ed.head.spatial_alignment"), aligned ? `<span class="okt">${dfH("ed.head.aligned_to", { sitename: esc(this._siteName()) })}</span>` : dfT("ed.head.not_aligned_yet_line_it_up"), 'data-k="align"')
          : item("alignplan", "mdi:link-variant", dfT("ed.head.spatial_alignment"), p.align_check ? dfT("ed.head.check_alignment_the_main_floor_changed") : follows ? `<span class="okt">${dfH("ed.head.follows", { name: esc(main.name || dfT("ed.head.the_main_floor")) })}</span>` : dfT("ed.head.not_aligned_yet_line_it_up_2", { name: esc(main.name || dfT("ed.head.the_main_floor")) })))
        + item("propstep", "mdi:office-building-outline", dfH("ed.head.buildings_and_floors"), dfT("ed.head.manage_the_property_s_buildings_and"), 'data-k="floors"')
        + (isMain ? "" : item("propremove", "mdi:link-variant-off", dfT("ed.head.remove_from_property"), dfT("ed.head.keep_it_as_its_own", { sel: what })));
    } else if (pr) {
      propSec = item("propadd", "dfp:property", dfT("ed.head.add_to_property"), dfT("ed.head.a_floor_of_the_house_or", { name: esc(pr.name || dfT("ed.head.the_property")) }));
    }
    const head = `<span class="ast"><b>${esc(p.name)}</b><small>${crumb}</small></span>`; // the main floor says so in its Property row
    // In the property a floor's own Frame is the house's: shown on the main floor only.
    const img2 = inProp && p.id !== pr.main_plan && !this._linkedOf(p) ? img.replace(/<button class="asrow" data-act="(alignplan|frameplan)"[\s\S]*?<\/button>/, "") : img;
    return `<div class="menu appset flmenu" style="${style}" role="menu" aria-label="${isView ? dfH("ed.head.plan_options") : dfH("ed.head.floor_options_2")}">
      <div class="ashd"><span class="asi big"><ha-icon icon="${isView ? "mdi:map-outline" : "mdi:layers-outline"}"></ha-icon></span>${head}<button class="small" data-act="menux" aria-label="${dfH("ed.head.close")}">✕</button></div>
      ${inProp ? sec(dfT("ed.head.property"), propSec) : ""}
      ${sec(dfT("ed.head.house"), this._mainRefRow(p))}
      ${sec(dfT("ed.head.general"), item("settings", "mdi:cog-outline", (isView ? dfT("ed.head.plan_settings") : dfT("ed.head.floor_settings")), isView ? dfH("ed.head.name_kind_image_perspective_and", { north: `<span class="sbn">${dfH("ed.head.true_north")}</span>` }) : dfH("ed.head.name_ha_floor_image_perspective_and", { north: `<span class="sbn">${dfH("ed.head.true_north")}</span>` }))
        + (p.image_url ? item("lightb", "mdi:lightbulb-outline", dfT("ed.head.lighting_boundaries"), (p.light_bounds === "both" ? dfT("ed.head.what_stops_the_light_walls_and") : dfT("ed.head.what_stops_the_light_automatic"))) : ""))}
      ${sec(dfT("ed.head.image_tools"), img2)}${sec(isView ? dfT("ed.head.plan_tools") : dfT("ed.head.floor_tools"), tools)}${sec(dfT("ed.head.order"), mgmt)}
      ${!inProp && pr ? sec(dfT("ed.head.property"), propSec) : ""}
      <div class="assec"><button class="asrow danger" data-act="askdelete" role="menuitem"><span class="asi"><ha-icon icon="mdi:trash-can-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.head.delete", { sel: what })}</b><small>${dfH("ed.head.the_its_image_and_device_positions", { sel: what })}</small></span><span class="ase">${chev}</span></button></div></div>`;
  },

  /** Robots, Duplicate and Export: the same rows and words in every plan menu. */
  _planToolsHtml(p, what) {
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub) => `<button class="asrow" data-act="${act}" role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b><small>${sub}</small></span><span class="ase">${chev}</span></button>`;
    return (p.image_url && this._rbVacuums().length ? `<button class="ascard" data-act="robotdlg" role="menuitem"><span class="asi"><ha-icon icon="mdi:robot-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.head.robots")}</b><small>${dfH("ed.head.map_alignment_operating_areas_and_activity")}</small></span><span class="ase">${chev}</span></button>` : "")
      + (p.image_url ? item("dupchoice", "mdi:content-copy", dfT("ed.head.duplicate", { sel: what }), dfT("ed.head.copy_the_entire_or_a_selected", { sel: what })) : "")
      + (p.image_url ? item("restore", "mdi:backup-restore", dfT("ed.head.restore_from_a_backup", { sel: what }), dfT("ed.head.replace_this_with_a_plan_backup", { sel: what })) : "")
      // John 24 Dec 16:47: the plan's device in HA lives here (it was in the Dashboards window)
      + (p.device_id ? item("opendevice", "mdi:home-assistant", dfT("ed.head.plan_in_home_assistant"), dfT("ed.head.its_device_and_entities_settings_devices")).replace('data-act="opendevice"', `data-act="opendevice" data-id="${esc(p.id)}"`) : "")
      + item("export", "mdi:download-outline", dfT("ed.head.export", { sel: what }), p.site ? dfT("ed.head.site_plan_or_the_complete_property") : dfT("ed.head.image_json_csv_or_ai_description"));
  },

  /** Buildings (House + linked buildings) And floors (house floors + buildings' plans). */
  _propCounts() {
    const nb = 1 + this._buildings().length;
    const nf = (this._houseFloors() || []).length + this._buildings().reduce((t, g) => t + g.plans.length, 0);
    return { nb, nf };
  },

  /** The site plan's name (for status texts). */
  _siteName() {
    return ((this.property && this.plans.find((x) => x.id === this.property.site_plan)) || {}).name || dfT("ed.head.the_site_plan");
  },

  /** The property's four screens, one component for the Home ⋮ and the Properties window. */
  _propRowsHtml() {
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub, extra = "", val = "") => `<button class="asrow" data-act="${act}" ${extra} role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${val}${chev}</span></button>`;
    return item("propstep", "mdi:cog-outline", dfT("ed.head.property_settings"), dfT("ed.head.name_and_location"), 'data-k="name"')
      + item("propstep", "mdi:office-building-outline", dfH("ed.head.buildings_and_floors"), dfT("ed.head.manage_buildings_and_their_floorplans"), 'data-k="floors"')
      + item("propstep", "mdi:compass-outline", dfT("ed.head.property_orientation"), dfT("ed.head.true_north_shared_across_all_plans"), 'data-k="north"', (() => { const v = this._propNorthVal(); return v != null ? `<span class="asval">${v}°</span>` : ""; })())
      + this._outRowHtml(item)
      + item("propstep", "mdi:crop-free", dfT("ed.head.building_alignment"), (() => { const m = this.plans.find((x) => x.id === (this.property || {}).main_plan); return m && m.cut_from && m.cut_from === (this.property || {}).site_plan ? `<span class="okt">${dfH("ed.head.cut_from_lined_up_automatically", { sitename: esc(this._siteName()) })}</span>` : dfT("ed.head.position_and_align_the_house_on"); })(), 'data-k="align"')
      // An Option 1 house (cut from the site picture) Has no picture to lay over;
      // managed on the site plan there is nothing to set at all.
      + (this._propCut() ? (this.property.manage === "move" ? item("sitedisp", "mdi:layers-outline", dfT("ed.head.site_plan_display"), dfT("ed.head.the_house_devices_on_the_site")) : "") : item("sitedisp", "mdi:layers-outline", dfT("ed.head.site_plan_display"), dfT("ed.head.house_overlay_and_the_house_devices")));
  },

  /** The property's menu (⋮ next to Home): the property first, then the site plan's tools. */
  _propMenuHtml(p, style) {
    const pr = this.property;
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub, extra = "") => `<button class="asrow" data-act="${act}" ${extra} role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${chev}</span></button>`;
    const sec = (name, body) => (body ? `<div class="assec"><div class="ash">${name}</div>${body}</div>` : "");
    const { nb, nf } = this._propCounts();
    const turn = p.image_url ? `<div class="asbtns"><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="3" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-left-variant"></ha-icon>${dfH("ed.head.90_left")}</button><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="1" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-right-variant"></ha-icon>${dfH("ed.head.90_right")}</button></div>` : "";
    return `<div class="menu appset flmenu" style="${style}" role="menu" aria-label="${dfH("ed.head.property_options")}">
      <div class="ashd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><b>${esc(pr.name || dfT("ed.head.property"))}</b><small>${dfH("ed.head.property_buildings", { n: nb, count: dfH("ed.head.floors_2", { n: nf }) })}</small></span><button class="small" data-act="menux" aria-label="${dfH("ed.head.close")}">✕</button></div>
      ${sec(dfT("ed.head.property"), this._propRowsHtml())}
      ${sec(dfT("ed.head.site_plan_tools"), item("settings", "mdi:map-outline", dfT("ed.head.site_plan_settings"), dfT("ed.head.name_image_perspective_and_orientation"))
        + (p.image_url ? item("frameplan", "mdi:crop-free", dfT("ed.head.frame_the_plan"), dfT("ed.head.space_around_the_site_plan_on")) : "") + turn
        + this._planToolsHtml(p, "plan"))}
      <div class="assec"><button class="asrow danger" data-act="propstartover" role="menuitem"><span class="asi"><ha-icon icon="mdi:link-variant-off"></ha-icon></span><span class="ast"><b>${dfH("ed.head.dissolve_property")}</b><small>${dfH("ed.head.remove_the_property_grouping_every_floorplan")}</small></span><span class="ase">${chev}</span></button></div></div>`;
  },

  _saveHtml() {
    const s = this.s;
    // 0.13.1: "Saving…" and "✓ All changes saved" take the same room (the longer text, invisible, holds it), so the
    // header never wraps differently while saving and the plan below doesn't jump. An error may be longer: it should stand out.
    // 0.14.9.13: "✓ Saved" (the full words in its tooltip); "Saving…" takes the same room, so nothing jumps.
    const keep = `<span class="svk" aria-hidden="true">${dfH("ed.head.saved", { okring: SVG.okring })}</span>`;
    if (s.save === "busy") return `<span class="save busy" id="save" role="status"><span>${dfH("ed.head.saving")}</span>${keep}</span>`;
    if (s.save === "err") return `<button class="save err" id="save" data-act="saveretry" title="${dfH("ed.head.click_to_try_again", { saveErr: esc(s.saveErr) })}">${dfH("ed.head.not_saved_retry", { saveErr: esc(s.saveErr || dfT("ed.head.error")) })}</button>`;
    return `<span class="save" id="save" role="status" title="${dfH("ed.head.all_changes_saved")}"><span>${dfH("ed.head.saved", { okring: SVG.okring })}</span>${keep}</span>`;
  },

  /** Without a property, the house's reference floor is chosen here (as the property's
   * main floor): the reference says so, the other floors of the house offer Set as main floor. */
  _mainRefRow(p) {
    if (this.property || !p || p.kind !== "floor" || !p.frame_eff || !p.frame_eff.ref) return "";
    if (p.frame_eff.ref === p.id) return `<div class="asrow asinfo" role="menuitem" aria-disabled="true"><span class="asi"><ha-icon icon="mdi:star"></ha-icon></span><span class="ast"><b>${dfH("ed.head.main_floor")}</b><small>${dfH("ed.head.spatial_reference_for_the_house")}</small></span><span class="ase"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span></div>`;
    return `<button class="asrow" data-act="setmainref" data-id="${esc(p.id)}" role="menuitem"><span class="asi"><ha-icon icon="mdi:star-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.head.set_as_main_floor")}</b><small>${dfH("ed.head.use_as_the_house_s_alignment")}</small></span><span class="ase"><ha-icon icon="mdi:chevron-right"></ha-icon></span></button>`;
  },

  _toolbarHtml() {
    const plan = this._plan();
    if (!plan) return "";
    this._qgAuto(); // 0.15.6: the Quick Guide opens by itself on the first visit to a step
    const [d1, d2, d3] = this._stepsDone();
    const angled = plan.image_type === "angled";
    const gluePend = this._gluePending();
    // 0.15.15 (H9, John 10 Dec 16:32-16:42): blue = where I am, green = what I have completed. A finished step that
    // is not the current one: its Quick Guide icon (one source, QG) in grey with a small green ✓ badge, name in the
    // tooltip and for screen readers. The current step: its number in the blue circle and its name (finished: the
    // badge stays on the number). A step not finished: its number and name.
    const badge = `<span class="stok" aria-hidden="true">${SVG.check}</span>`;
    // TR20: a short name for a step, shown (all steps together) only where the full names don't fit (_fitHeader)
    const short = { measure: dfT("ed.head.measure_short"), rooms: dfT("ed.head.rooms_short"), place: dfT("ed.head.place_short") };
    const step = (id, n, label, done0, off) => {
      const done = done0 && !(id === "rooms" && gluePend), on = this.s.tool === id;
      const offT = off ? `disabled title="${off === "glue" ? dfT("ed.g.glue_the_rooms_first_in_mark") : dfT("ed.head.not_available_for_angled_images")}"` : "";
      if (done && !on) return `<button class="step mini" data-act="tool" data-tool="${id}" ${offT || `title="${dfT("ed.head.done", { label })}"`} aria-label="${dfH("ed.head.done", { label })}"><span class="stico"><ha-icon icon="${(QG[id] || {}).icon || "mdi:check"}"></ha-icon>${badge}</span></button>`;
      return `<button class="step ${on ? "on" : ""}" data-act="tool" data-tool="${id}" ${offT}${done || (short[id] && short[id] !== label) ? ` aria-label="${done ? dfT("ed.head.done", { label }) : label}"` : ""}><span class="num">${n}${done ? badge : ""}</span>${short[id] && short[id] !== label ? `<span class="stlong">${label}</span><span class="stshort" aria-hidden="true">${short[id]}</span>` : `<span class="stname">${label}</span>`}</button>`;
    };
    const d3w = d2 && (this._dwDone() || lsGet(`skip3_${plan.id}`, false));
    let calib = "";
    if (this.s.tool === "measure" && !angled) {
      const sc = this._scale();
      const stretched = sc.h && sc.v && Math.abs(sc.h - sc.v) / ((sc.h + sc.v) / 2) > 0.05;
      // 0.14.9.14: the status lives in the Measurements panel; here only while the panel is hidden, plus the actions.
      if (this.s.sideHidden) calib = this._scaleStat();
      // PR-1 (John 15 Dec 17:47): Adjust / Reset proportions live in the Measurements panel, under Scale difference;
      // here only while the side panel is hidden, with the status
      if (this.s.sideHidden) calib += this._propBtns(plan, stretched);
      const ref = this._laterFloor(plan);
      if (sc.x && ref) calib += `<button class="btn ${plan.align && "x" in plan.align ? "" : "primary"}" data-act="alignplan">${dfH("ed.head.align_with_2", { glue: SVG.glue, name: esc(ref.name) })}</button>`;
    }
    // 0.8.2: gluing ends step 2: its status and actions sit next to the steps, like Measure's.
    if (this.s.tool === "rooms") {
      const gs = this._glueState();
      if (this.s.glued) calib = `<span class="gluebar">${dfH("ed.head.edges_glued_check_the_plan", { n: this.s.glued })}<button class="btn" data-act="glueundo">${dfH("ed.head.undo")}</button><button class="btn primary" data-act="glueok">${dfH("ed.head.looks_good")}</button></span>`;
      else if (gs.moved) calib = `<button class="btn primary" data-act="glue" title="${dfH("ed.head.overlapping_rooms_meet_on_one_line")}">${dfH("ed.head.glue_rooms_overlaps", { glue: SVG.glue, n: gs.pairs.length })}</button>`;
      else if (this.s.sideHidden && this._ownShapes() && Object.values(this.work.shapes || {}).filter((sh) => Array.isArray(sh) && sh.length >= 3).length > 1) calib = this._stat("ok", dfT("ed.head.all_overlapping_rooms_are_glued"));
    }
    // 0.15.6: "?" opens the Quick Guide at the current activity; a dot says there is something new in it
    const qgOn = !!this.s.qgOpen && !this.s.qgMin;
    const guideLink = QG[this.s.tool] ? `<button class="iconbtn guidelink ${qgOn ? "on" : ""}" data-act="guide" aria-pressed="${qgOn}" aria-label="${qgOn ? dfH("ed.head.close_the_quick_guide") : dfH("ed.head.open_the_quick_guide")}" title="${qgOn ? dfH("ed.head.close_the_quick_guide") : dfH("ed.head.open_the_quick_guide")}"><ha-icon icon="mdi:help-circle-outline"></ha-icon>${this.s.qgDot && !qgOn ? `<i class="qgdot" aria-hidden="true"></i>` : ""}</button>` : "";
    // 0.8.2: Auto-place belongs to step 3, right next to it (only when there is something to place).
    let auto = "";
    if (this.s.tool === "place") {
      const n = this._autoTargets().length;
      if (n) auto = `<button class="btn primary autobtn" data-act="autoplace" title="${this._filtering() ? dfH("ed.head.places_the_devices_shown_in_the", { n }) : dfH("ed.head.places_the_devices_not_yet_on", { n })}"><ha-icon icon="mdi:auto-fix"></ha-icon>${this._filtering() ? `<span class="aplong">${dfH("ed.head.auto_place_shown", { n })}</span><span class="stshort">${dfH("ed.head.auto_place", { n })}</span>` : dfH("ed.head.auto_place", { n })}</button>`;
    }
    return `<div class="toolbar"><div class="steps" role="group" aria-label="${dfH("ed.head.steps")}">
      ${step("measure", 1, dfT("ed.head.measure"), d1, angled)}<span class="stepsep" aria-hidden="true">›</span>${step("rooms", 2, dfT("ed.g.mark_rooms"), d2)}<span class="stepsep" aria-hidden="true">›</span>${step("doors", 3, dfT("ed.g.doors_and_windows"), d3w, gluePend ? "glue" : false)}<span class="stepsep" aria-hidden="true">›</span>${step("place", 4, dfT("ed.g.place_devices"), d3, gluePend ? "glue" : false)}</div>
      ${this.s.glued ? "" : this._guideLineHtml()}${auto}${calib}${guideLink}${this.s.sideHidden ? `<button class="iconbtn sidebtn" data-act="sidehide" aria-pressed="false" title="${dfH("ed.head.show_the_side_panel")}" aria-label="${dfH("ed.head.show_the_side_panel")}">${SVG.panel}</button>` : ""}</div>`;
  },

  // ---------------------------------------------------------------- plan
  _planHtml() {
    const plan = this._plan();
    if (!plan) return "";
    const names = this.s.names === "always" ? "names-always" : this.s.names === "off" ? "names-off" : "";
    const cross = this.s.placing || this.s.placingRoom || this.s.placingBox || this.s.tool === "measure";
    const grab = this.s.z > 1 || (this.s.g || 1) > 1 ? "zoomed" : "";
    if (!plan.image_url) {
      // No image yet: offer the same choices as when creating a plan (no viewport,
      // so nothing can swallow the clicks; this was the 0.3 "Upload does nothing" bug).
      return `<section class="plancard" style="overflow:auto"><div style="max-width:640px;margin:0 auto;width:100%;display:flex;flex-direction:column;gap:12px;padding:8px 0">
        <h2 style="margin:0;font-size:18px;font-weight:500">${dfH("ed.head.add_the_floorplan_image_for", { name: esc(plan.name) })}</h2>
        ${this._imageChooserHtml("canvas")}</div></section>`;
    }
    const src = this._imgSrc(plan);
    const fadeRefs = this._layer("refs") === "faded" ? "fade-refs" : "";
    return `<section class="plancard" aria-label="${dfH("ed.head.floorplan")}">
      <div class="canvas" id="canvas">
        <div class="vscroll" id="vscroll"><div class="viewport ${cross ? "cross" : ""} ${grab} ${names}" data-vp>
          <div class="stage" id="stage">${src ? `<img src="${esc(src)}" alt="" draggable="false" id="planimg">` : ""}${src && (this.s.tool === "rooms" || this.s.tool === "doors") && this.s.layers.walls === true && this._layer("rooms") !== "off" && this._rdWallsPic() ? `<img class="wallsov" src="${this._rdWallsPic()}" alt="" draggable="false">` : ""}${this._houseOvHtml(plan)}
            <svg class="ov ${fadeRefs}" viewBox="0 0 1000 1000" preserveAspectRatio="none" id="ovsvg">${this._svgOverlay()}</svg></div>
          <div class="layer ${this.s.nightPrev && this.s.tool === "place" ? "nightp" : ""}" id="layer">${this._overlayHtml()}</div>
        </div></div>
        ${this._canvasCtlHtml()}
      </div>
      ${this._containerSrc(plan) ? `<div class="contbar"><ha-icon icon="mdi:information-outline"></ha-icon><span>${dfH("ed.head.the_rooms_and_devices_of_are", { name: esc(plan.name), name2: esc(this._containerSrc(plan).name) })}</span><button class="btn" data-act="plan" data-id="${esc(this._containerSrc(plan).id)}">${dfH("ed.head.open_2", { name: esc(this._containerSrc(plan).name) })}</button></div>` : ""}
      ${this.s.imgFailed === plan.image_url && plan.image_fallback_url ? `<div class="warnbox" style="margin:0">${dfH("ed.head.the_original_image_was_not_found", { imageurl: esc(plan.image_url) })} <button class="link" data-act="replaceimg">${dfH("ed.head.choose_the_image_again")}</button></div>` : ""}
      ${this._footHtml()}
    </section>`;
  },

  /** 0.15: on the site plan, the main floor faintly where it is lined up, with its devices as dots and a
   *  button to open it: those devices are placed and edited there. */
  _houseOvHtml(plan) {
    const pr = this.property;
    if (!plan.site || !pr || !pr.main_plan) return "";
    const m = this.plans.find((o) => o.id === pr.main_plan);
    const b = m && m.on_site_eff;
    const src = m && this._imgSrc(m);
    // A picture drawn on this plan is fetched when needed (it redraws when it arrives).
    if (m && !src) this._signImage(m);
    if (!b || !src) return "";
    // Every floor of the house: its points through its place on the main floor (ref_box, % of the main floor).
    const dots = this.plans.filter((o) => o === m || (this._inHouse(o) && o.ref_box)).map((o) => {
      const r = o === m ? { x: 0, y: 0, w: 100, h: 100 } : o.ref_box;
      return Object.values(o.positions || {}).filter((q) => q && q.x != null).map((q) => `<i class="${o === m ? "" : "up"}" style="left:${r.x + (q.x * r.w) / 100}%;top:${r.y + (q.y * r.h) / 100}%"></i>`).join("");
    }).join("");
    if (pr.manage === "site") return ""; // Option 1 container: the house is the site plan itself here
    return `<div class="houseov" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%;transform:translate(-50%,-50%) rotate(${b.a}deg)"><img src="${esc(src)}" alt="" draggable="false">${dots}</div>`; // No button (House ▾ goes there)
  },

  /** "full" | "faded" | "off" for a layer in the current step. */
  /** 0.15.14 (H4): each step's own layer (always shown, locked in Layers): one map for the plan and the menu. */
  _ownLayer() {
    return { measure: "refs", rooms: "rooms", place: "devices", doors: "openings" }[this.s.tool] || "devices";
  },

  _layer(name) {
    const own = this._ownLayer();
    if (name === own) return "full";
    if (name === "refs" && this._imageType() === "angled") return "off";
    // In Mark rooms the Devices layer is its own setting ("Show devices"), off by default.
    if (name === "devices" && this.s.tool === "rooms") return this.s.layers.roomdev === true ? "faded" : "off";
    return this.s.layers[name] === false ? "off" : "faded";
  },

  _canvasCtlHtml() {
    const s = this.s;
    const plan = this._plan();
    const sc = this._scale();
    let scale = "";
    if (sc.x && plan.image_type !== "angled" && this._layer("refs") !== "off") {
      const pxPerM = 1 / sc.x;
      const vpW = this._vpW || 800;
      const metres = [0.5, 1, 2, 5, 10, 20].find((m) => ((m * pxPerM) / plan.width) * vpW * s.z > 60) || 20;
      const px = ((metres * pxPerM) / plan.width) * vpW * s.z;
      scale = `<div class="ovctl scalectl" id="scalectl"><div class="scalebar" id="scalebar" style="width:${Math.round(px)}px" data-m="${metres}"><span>${metres} ${dfT("ed.g.m")}</span><span></span></div></div>`;
    }
    const own = this._ownLayer();
    // 0.14.9.6: each step shows only the layers that change something in it; sub-layers sit under their parent.
    // 0.14.9.10: layer icon left, eye right, children with ↳, a count and Reset view; View settings.
    const ICON = { devices: "mdi:map-marker-outline", roomdev: "mdi:map-marker-outline", bonds: "mdi:link-variant", phantoms: "dfp:phantom", lightshapes: "mdi:lightbulb-outline", others: "mdi:filter-outline", rooms: "mdi:view-grid-outline", roomshapes: "mdi:pentagon-outline", walls: "mdi:wall", refs: "mdi:ruler", legend: "mdi:map-legend", openings: "mdi:door", passages: "mdi:dots-horizontal" };
    const OPT_IN = LAYERS_OPT_IN; // off unless switched on
    const isOn = (key) => key === own || (OPT_IN.includes(key) ? s.layers[key] === true : s.layers[key] !== false);
    let nShown = 0;
    let nOn = 0;
    let dflt = true;
    const row = (key, label, sub = false, parentOff = false, note = "") => {
      const locked = key === own;
      const on = isOn(key);
      nShown++;
      if (on && !parentOff) nOn++;
      if (!locked && on !== !OPT_IN.includes(key)) dflt = false;
      const dis = locked || parentOff;
      return `<button class="lrow ${sub ? "sub" : ""} ${on && !parentOff ? "" : "off"} ${locked ? "locked" : ""}" data-act="layer" data-key="${key}" ${dis ? "disabled" : ""} aria-pressed="${on}">${sub ? '<span class="lcon" aria-hidden="true">↳</span>' : ""}<span class="lico"><ha-icon icon="${ICON[key]}"></ha-icon></span><span class="l">${label}${locked ? `<small>${dfH("ed.head.current_editing_step_always_shown")}</small>` : note ? `<small>${note}</small>` : ""}</span><span class="eye"><ha-icon icon="${on && !parentOff ? "mdi:eye-outline" : "mdi:eye-off-outline"}"></ha-icon></span></button>`;
    };
    const w = this.work || {};
    const hasShapes = Object.keys(w.shapes || {}).length > 0;
    const hasRefs = plan.image_type !== "angled";
    const roomsOff = s.tool !== "rooms" && s.layers.rooms === false;
    const devOff = s.tool === "rooms" ? s.layers.roomdev !== true : s.tool !== "place" && s.layers.devices === false;
    const L = [];
    const sec = (rows) => rows.length && L.push(`<div class="lpsec">${rows.join("")}</div>`);
    const refs = () => hasRefs && sec([row("refs", dfT("ed.head.measurements"))]);
    // 0.15.9: the walls read from the picture (what stops the light of a lamp in a room without a shape), in Mark rooms
    const hasWalls = (s.tool === "rooms" || s.tool === "doors") && !!((w.reader || {}).walls || {}).d; // 0.15.14 (H4): also in Doors & windows
    const rooms = (shapes) => sec([row("rooms", dfT("ed.head.rooms")), ...(shapes && hasShapes ? [row("roomshapes", dfT("ed.head.room_shapes"), true, roomsOff)] : []), ...(shapes && hasWalls ? [row("walls", dfT("ed.head.walls"), true, roomsOff)] : [])]);
    // 0.15.15 (D-13): in Doors & windows the layer holds only the step's devices, and says so
    const devices = (kids) => {
      const r = [s.tool === "doors" ? row("devices", dfH("ed.head.door_window"), false, false, dfT("ed.head.sensors_shutters_and_locks")) : row(s.tool === "rooms" ? "roomdev" : "devices", dfT("ed.head.devices"))];
      if (kids) {
        const anyBond = Object.keys(w.bonds || {}).length || this.devices.some((d) => d.parts && d.parts.length && (w.positions || {})[d.id]);
        if (anyBond) r.push(row("bonds", dfT("ed.head.bonds"), true, devOff));
        if (Object.keys(w.phantoms || {}).length) r.push(row("phantoms", dfT("ed.head.phantoms"), true, devOff));
        if (Object.keys(w.positions || {}).some((id) => this.byId.get(id) && this._isLight(id))) r.push(row("lightshapes", dfT("ed.head.light_shapes"), true, devOff));
        if (this._filtering && this._filtering()) r.push(row("others", dfT("ed.head.devices_outside_the_filter"), true, devOff));
      }
      sec(r);
    };
    if (s.tool === "measure") {
      refs();
      rooms(false);
      devices(false);
    } else if (s.tool === "rooms") {
      rooms(true);
      refs();
      devices(false);
    } else if (s.tool === "doors") {
      // PS-1 (John 12 Dec 03:25): open floor between rooms is not a door or window; shown only when switched on
      sec([row("openings", dfT("ed.g.doors_and_windows")), ...(this._dwAll().some((o) => o.k === "passage" && !(o.c || []).length) ? [row("passages", dfT("ed.head.passages_open_floor"), true)] : [])]);
      devices(false);
      rooms(true);
      refs();
      sec([row("legend", dfT("ed.head.legend"))]);
    } else {
      devices(true);
      // C-4: the doors and windows set up in step 3, drawn as on the dashboard (closed, faded); per step (H16)
      if (Object.values(w.openings || {}).some((o) => (o.c || []).length && (o.kc === 2 || o.src === "hand"))) sec([row("openings", dfT("ed.g.doors_and_windows"))]);
      rooms(true);
      refs();
      sec([row("legend", dfT("ed.head.legend"))]);
    }
    const vsel = (act, icon, label, opts, v) => `<label class="lvsel"><span><ha-icon icon="${icon}"></ha-icon>${label}</span><select data-act="${act}">${opts.map(([k, t]) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
    const view = s.tool === "place" ? `<div class="lpsec lview"><div class="lvh">${dfH("ed.head.view")}</div>${vsel("colorby", "mdi:palette-outline", dfT("ed.head.colour_by"), [["conn", dfT("ed.head.connection")], ["status", dfT("ed.head.status")], ["none", dfT("ed.head.none")]], s.colorBy)}${vsel("names", "mdi:tag-outline", dfT("ed.head.names"), [["hover", dfT("ed.head.on_hover")], ["always", dfT("ed.head.always")], ["off", dfT("ed.head.off")]], s.names)}</div>` : "";
    const pop = `<div class="layerpop" role="dialog" aria-label="${dfH("ed.head.layers")}"><div class="lpophd"><span class="asi big"><ha-icon icon="mdi:layers-outline"></ha-icon></span><span class="ast"><b>${dfH("ed.head.layers")}</b><small>${dfH("ed.head.choose_what_appears_on_the_plan")}</small></span>${this._tip("layers", [dfT("ed.head.layers"), dfT("ed.head.the_layer_of_the_step_you_are_in")])}</div>
      ${L.join("")}${view}<div class="lft"><span>${dfH("ed.head.of_layers_visible", { nOn, n: nShown })}</span>${dflt ? "" : `<button class="link" data-act="layerreset"><ha-icon icon="mdi:restore"></ha-icon>${dfH("ed.head.reset_view")}</button>`}</div></div>`;
    const phBtn = s.tool === "place" ? `<button class="ovbtn ${String(s.sel || "").startsWith("ph:") ? "on" : ""}" data-act="phnew" aria-label="${dfH("ed.head.add_phantom")}" title="${dfH("ed.head.add_phantom_one_combined_value_from")}"><ha-icon icon="dfp:phantom-plus"></ha-icon></button>` : "";
    const layers = `<div class="ovctl layerctl">${this._extraCtlHtml ? this._extraCtlHtml() : ""}${phBtn}<div class="lwrap"><button class="ovbtn ${s.layersOpen ? "open" : ""}" data-act="layers" aria-label="${dfH("ed.head.layers")}" title="${dfH("ed.head.layers_what_the_plan_shows")}" aria-expanded="${s.layersOpen}">${SVG.layers}</button>
      ${s.layersOpen ? pop : ""}</div></div>`;
    const zoom = `<div class="ovctl zoomctl"><div class="zoom"><button data-act="zoomout" aria-label="${dfH("ed.head.zoom_out")}">−</button><span id="zl">${Math.round((s.g || 1) * s.z * 100)}%</span><button data-act="zoomin" aria-label="${dfH("ed.head.zoom_in")}">+</button><button class="fit" data-act="zoomfit" title="${dfH("ed.g.fit_the_view")}">${dfH("ed.head.fit")}</button></div></div>`;
    return scale + layers + zoom;
  },
});
