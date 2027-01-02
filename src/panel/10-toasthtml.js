import { dfH, dfLocale, dfT } from "./../i18n/i18n.js";
import { dfTerms, dfTermsP } from "./00-head.js";
import { RESHAPE } from "../reshape/reader.js";
import { CONN, CONN_ORDER, REC_TIP, STATIC, SVG, WHAT, WHAT_HEAD_ICON, esc } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  _toastHtml() {
    const t = this.s.toast;
    if (!t) return "";
    // 0.15.14 (D-8): in Doors & windows the toast sits by the right panel, where the user is connecting
    return `<div class="toast ${this.s.tool === "doors" && !this.s.sideHidden ? "side" : ""}" id="toast" role="status"><span>${dfTerms(esc(t.text))}</span>${(t.acts || []).map(([a, l, d]) => `<button data-act="${esc(a)}"${Object.entries(d || {}).map(([k, v]) => ` ${`data-${k}="${esc(v)}"`}`).join("")}>${esc(l)}</button>`).join("")}${t.undo && t.undo.act ? `<button data-act="${esc(t.undo.act)}" data-id="${esc(t.undo.id || "")}" data-q="${t.undo.q || ""}" data-ok="1">${dfH("ed.dlg.undo")}</button>` : t.undo ? `<button data-act="toastundo">${dfH("ed.dlg.undo")}</button>` : ""}<button data-act="toastclose" aria-label="${dfH("ed.dlg.dismiss")}" style="color:#c4c8cd">✕</button></div>`;
  },

  // -------------------------------------------------------------- dialogs
  _modalHtml() {
    const dlg = this.s.dialog;
    if (!dlg) return "";
    if (dlg.type === "dwupg") return this._dwUpgHtml();
    // 0.14.9.14 (#9): one dialog shell: the footer (.acts) stays visible at the bottom, only the middle scrolls.
    // A step dialog (wiz) has a fixed frame: same height and top on every step; header, stepper and footer stay, only the body scrolls.
    // 0.15.11: three dialog sizes, one rule (John 9 Dec): small 440 for a question or a confirmation, standard 560 for
    // what you fill in or follow, wide 720 for what you read or compare in columns (and the forms); Live view keeps 1000.
    const dlgW = (w) => (w >= 900 ? w : w > 600 ? 720 : w > 480 ? 560 : 440);
    const wrap = (inner, width = 560, wiz = false) => `<div class="modal${wiz ? " wizm" : ""}" data-act="modalbg"><div class="dialog ${wiz ? "wiz" : "stickyacts"}" role="dialog" aria-modal="true" style="max-width:${dlgW(width)}px">${dfTermsP(inner)}</div></div>`; // TX-1: DF terms in its sentences
    if (dlg.type === "create" || dlg.type === "settings") return `<div class="modal" data-act="modalbg">${this._planFormHtml(dlg.type, false)}</div>`;
    if (dlg.type === "whatplan") return this._setupHtml(true);
    if (dlg.type === "sxsync") return this._sxSyncHtml(dlg, wrap); // 0.16.10: Sextant and Device Floorplan
    if (dlg.type === "mkhelp") return this._mkHelpHtml();
    if (dlg.type === "ophelp") return this._opHelpHtml(); // 0.15.16 (D-33)
    const p = this._plan();
    // 0.14.9.6 (handover pp. 19, 29): a consequential bond action asks first, naming the target and the outcome.
    if (["prop", "sitedisp", "outside"].includes(dlg.type) && dlg._snap == null) dlg._snap = this._dlgSig(dlg); // #3
    if (dlg.type === "confirm") {
      return wrap(`<h2>${esc(dlg.title)}</h2><p>${dlg.html || esc(dlg.text)}</p>${dlg.check ? `<label class="pachoice"><input type="checkbox" id="dlgck"><span><b>${esc(dlg.check.label)}</b></span></label>` : ""}
        <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="dlgx">${esc(dlg.no || dfT("ed.dlg.cancel"))}</button><button class="btn ${dlg.safe ? "primary" : "danger"}" data-act="${esc(dlg.act)}" data-id="${esc(dlg.id || "")}"${dlg.q ? ` data-q="${dlg.q}"` : ""} data-ok="1">${esc(dlg.ok)}</button></div>`, 440);
    }
    if (dlg.type === "ai") return this._aiHtml(dlg);
    // 0.15.13: leaving a step (or the plan) while the glue waits for the user's OK: nothing is kept by itself
    if (dlg.type === "glueleave") {
      return wrap(`<h2>${dfH("ed.dlg.the_glued_edges_aren_t_confirmed")}</h2><p>${dfH("ed.dlg.glue_rooms_moved_the_edges_of")}</p>
        <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="dlgx">${dfH("ed.dlg.stay")}</button><button class="btn" data-act="glueleave" data-v="undo">${dfH("ed.dlg.undo_the_glue")}</button><button class="btn primary" data-act="glueleave" data-v="ok">${dfH("ed.head.looks_good")}</button></div>`, 440);
    }
    // 0.15.12 (D7): the engine behind Auto-Shape, its credit and licence
    if (dlg.type === "reshape") {
      const R = RESHAPE;
      return wrap(`<h2><ha-icon icon="mdi:creation" style="color:var(--primary-color)"></ha-icon> Auto-Shape</h2><p class="fhelp">${dfH("ed.dlg.powered_by_by", { name: esc(R.name), by: esc(R.by) })}</p>
        <div class="rsabout"><b>${esc(R.name)} ${esc(R.version)}</b><span>${dfH("ed.dlg.walls_openings_and_rooms_read_from", { what: esc(R.what) })}</span><small>${dfH("ed.dlg.developed_by", { by: esc(R.by), year: R.year, license: esc(R.license) })}</small></div>
        <div class="acts" style="justify-content:flex-end"><button class="btn primary" data-act="dlgx">${dfH("ed.dlg.close")}</button></div>`, 440);
    }
    if (dlg.type === "ident") return this._identReviewHtml(wrap);
    if (dlg.type === "delete") {
      const n = p ? Object.keys(p.positions || {}).length : 0;
      const what = p && p.kind === "floor" ? "floor" : "plan";
      // What goes: the plan, its picture and the sensor Device Floorplan made for it; never a device of the user's.
      const sen = Object.values((this._hass && this._hass.states) || {}).find((x) => x.entity_id.startsWith("sensor.") && (x.attributes || {}).plan_id === p.id);
      return wrap(`<h2>${dfH("ed.dlg.delete", { name: esc(p.name) })}</h2><p>${dfH("ed.dlg.and_its_picture_are_removed_from", { name: esc(p.name), sel: what, v: sen ? ` (<code>${esc(sen.entity_id)}</code>)` : "" })}</p>
        ${n ? `<p>${dfH("ed.dlg.the_positions_of_placed_devices_on", { n, sel: what })}</p>` : ""}<p>${dfH("ed.dlg.your_home_assistant_devices_and_entities")}</p>
        <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button><button class="btn primary" style="background:var(--error-color,#b3261e)" data-act="dodelete">${dfH("ed.dlg.delete_sel", { sel: what })}</button></div>`);
    }
    if (dlg.type === "frame") return this._frameHtml(dlg, wrap);
    if (dlg.type === "align") return this._alignHtml(dlg, wrap);
    if (dlg.type === "prop") return this._propHtml(dlg, wrap);
    if (dlg.type === "sitedisp") return this._siteDispHtml(dlg, wrap);
    if (dlg.type === "outside") return this._outDlgHtml(dlg, wrap);
    if (dlg.type === "lightb") return this._lightBoundsHtml(dlg, wrap);
    if (dlg.type === "props") return this.property && this.property.done ? this._propsHtml(wrap) : "";
    if (dlg.type === "propadd") return this._propAddHtml(dlg, wrap);
    if (dlg.type === "dupchoice") return this._dupChoiceHtml(dlg, wrap);
    if (dlg.type === "dupreg") return this._dupRegHtml(dlg, wrap);
    if (dlg.type === "robot") return this._robotHtml(dlg, wrap);
    if (dlg.type === "rename") {
      return wrap(`<h2>${dfH("ed.dlg.rename")}</h2><label class="f">${dfH("ed.dlg.name")}<input type="text" id="rname" value="${esc(dlg.name ?? p.name)}" maxlength="60"></label><div class="err" id="formerr"></div>
        <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button><button class="btn primary" data-act="dorename">${dfH("ed.dlg.save")}</button></div>`, 420);
    }
    if (dlg.type === "hideroom") {
      const a = this.areaById.get(dlg.area);
      const n = dlg.ids.length;
      return wrap(`<h2>${dfH("ed.dlg.hide", { v: esc(a ? a.name : dfT("ed.side.this_room")) })}</h2><p>${dfH("ed.dlg.devices_from_are_already_on_the", { n, v: esc(a ? a.name : dfT("ed.side.this_room")) })}</p>
        <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button><button class="btn" data-act="hideroom" data-keep="1">${dfH("ed.dlg.keep_them", { n })}</button><button class="btn primary" data-act="hideroom" data-keep="0">${dfH("ed.dlg.remove_them", { n })}</button></div>`, 480);
    }
    if (dlg.type === "bondask") {
      const A = this.byId.get(dlg.a) || { name: dfT("ed.dev.this_device") };
      const B = this.byId.get(dlg.b) || { name: dfT("ed.dlg.the_other_device") };
      return `<div class="modal" data-act="modalbg"><div class="dialog bondask" role="dialog" aria-modal="true" style="max-width:440px"><h2>${dfH("ed.dlg.is_now_on_the_same_spot", { name: esc(A.name), name2: esc(B.name) })}</h2>
        <p>${dfH("ed.dlg.is_it_the_same_device_listed")}</p>
        <div class="acts" style="flex-wrap:wrap;flex-direction:column;align-items:stretch"><button class="btn" data-act="bondsame">${dfH("ed.dlg.same_device_one_marker")}</button><button class="btn primary" data-act="bondyes">${dfH("ed.dlg.bond_them_several_devices_one_thing")}</button><button class="btn" data-act="bondno">${dfH("ed.dlg.keep_separate_just_the_same_spot")}</button></div>
        <p style="font-size:12px;color:var(--df-sec);margin:4px 0 0">${dfH("ed.dlg.i_the_same_device_or_a")}</p></div></div>`;
    }
    if (dlg.type === "ready") return wrap(this._readyHtml(), 580);
    if (dlg.type === "added") return wrap(this._addedHtml(), 520);
    if (dlg.type === "dbedit") return wrap(this._dbEditHtml(), 560);
    if (dlg.type === "dbremove") return wrap(this._dbRemoveHtml(), 440);
    if (dlg.type === "adddash") return wrap(this._addDashHtml(), 560);
    if (dlg.type === "newdash") return wrap(this._newDashHtml(), 520);
    if (dlg.type === "dbset") return wrap(this._dashSetHtml(), 460);
    if (dlg.type === "dbsrc") return wrap(this._dashSrcHtml(), 520);
    if (dlg.type === "newdone") {
      return wrap(`<h2 class="okttl">${dfH("ed.dlg.is_ready", { okcircle: SVG.okcircle, title: esc(dlg.title) })}</h2>
        <p>${dlg.mobile ? dfH("ed.dlg.your_mobile_dashboard_is_in_the") : dfH("ed.dlg.your_new_dashboard_is_in_the")}</p>
        ${dlg.mobile ? `<p style="font-size:13px;opacity:.8">${dfH("ed.dlg.tip_in_the_home_assistant_app")}</p>` : ""}
        <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.close")}</button><button class="btn primary" data-act="opendash" data-path="${esc(dlg.path)}">${dfH("ed.dlg.open_dashboard")}</button></div>`, 520);
    }
    if (dlg.type === "preview") {
      return `<div class="modal" data-act="modalbg"><div class="dialog" role="dialog" aria-modal="true" style="max-width:1000px;width:100%"><h2 class="okttl">${dfH("ed.dlg.live_view", { name: esc(p.name) })} <span class="live">${dfH("ed.dlg.live")}</span></h2>
        <p>${dfH("ed.dlg.this_is_your_plan_live_try")}</p>
        <div class="cardprev" id="cardprev"></div>
        <div class="acts">${dlg.from ? `<button class="btn" data-act="dlgback" style="margin-right:auto">← ${dfH("ed.dlg.back")}</button>` : ""}<button class="btn" data-act="closedlg">${dfH("ed.dlg.close")}</button><button class="btn primary" data-act="toadddash">${dlg.dash ? `+ ${dfT("ed.dlg.add_to_another_dashboard")}` : dfT("ed.dlg.add_to_dashboard")}</button></div></div></div>`;
    }
    if (dlg.type === "export") {
      const n = p ? Object.keys((this.work || {}).positions || {}).length : 0;
      return wrap(`<h2>${dfH("ed.dlg.export", { name: esc(p.name) })}</h2><p>${dfH("ed.dlg.placed_devices_choose_a_format", { n })}</p>
        <button class="opt" data-act="doexport" data-fmt="csv" style="text-align:left;background:transparent"><span><b>${dfH("ed.dlg.csv_spreadsheet")}</b><span>${dfH("ed.dlg.one_row_per_device_name_area")}</span></span></button>
        <button class="opt" data-act="doexport" data-fmt="json" style="text-align:left;background:transparent"><span><b>${dfH("ed.dlg.plan_backup_json")}</b><span>${dfH("ed.dlg.the_whole_plan_picture_measurements_rooms")}</span></span></button>
        <button class="opt" data-act="doexport" data-fmt="png" style="text-align:left;background:transparent"><span><b>${dfH("ed.dlg.picture_png")}</b><span>${dfH("ed.dlg.the_plan_with_the_devices_drawn")}</span></span></button>
        ${p && p.site && this.property ? `<button class="opt" data-act="doexport" data-fmt="propjson" style="text-align:left;background:transparent"><span><b>${dfH("ed.dlg.the_complete_property_json")}</b><span>${dfH("ed.dlg.every_plan_of_as_plan_backups", { name: esc(this.property.name || dfT("ed.head.the_property")) })}</span></span></button>` : ""}
        <button class="opt" data-act="doexport" data-fmt="md" style="text-align:left;background:transparent"><span><b>${dfH("ed.dlg.ai_description_markdown")}</b><span>${dfH("ed.dlg.this_floor_in_plain_words_rooms")}</span></span></button>
        <p style="margin:2px 0 0;opacity:.75;font-size:13px">${dfH("ed.dlg.for_home_assistant_s_own_voice")}</p>
        <div class="box">${dfH("ed.dlg.these_files_show_your_home_s")}</div>
        <div class="err" id="formerr">${esc(dlg.err || "")}</div>
        <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.close")}</button></div>`, 560);
    }
    return "";
  },

  /** The property as a tree (site plan, House by level, buildings), one function for the
   * dashboards dialog and the Properties window. per: plan id → a count shown at the right (optional);
   * mains: name the main floor. */
  _propTreeHtml(sc, per = null, mains = false) {
    const pr = this.property || {};
    const row = (x, ico, sub) => `<div class="rdrow ${x.id === sc.focus ? "on" : ""}">${ico}<span class="rdn">${esc(x.name)}${sub ? `<small>${sub}</small>` : ""}</span>${per ? `<span class="rdc">${dfH("ed.dlg.placed", { get: per.get(x.id) || 0 })}</span>` : ""}</div>`;
    return `<div class="rdtree">${sc.groups.filter((g) => g.plans.length).map((g) => {
      if (!g.label) return g.plans.map((x) => row(x, `<span class="rdlv ic"><ha-icon icon="mdi:map-outline"></ha-icon></span>`)).join("");
      const ico = g.house ? "mdi:home-outline" : "mdi:office-building-outline";
      return `<div class="rdh"><ha-icon icon="${ico}"></ha-icon>${esc(g.label)}</div>${g.plans.map((x) => row(x, `<span class="rdlv">${x.level ?? "–"}</span>`, mains && x.id === pr.main_plan ? dfT("ed.head.main_floor") : "")).join("")}`;
    }).join("")}</div>`;
  },

  /** CD50: "I'm ready" / "Dashboards": the scope (a plan, or the property with its plans) and every dashboard of
   *  Home Assistant with a Device Floorplan card of it, each card with Open, Edit (its plans) and Remove; the other
   *  dashboards with Device Floorplan folded below. No device counts (the Device Explorer has them). */
  _readyHtml() {
    const p = this._plan();
    const dlg = this.s.dialog;
    const sc = this._dashScope();
    // CD51: the window is about dashboards; the plan or property is the context line under the title.
    const ico = `<span class="asi big"><ha-icon icon="mdi:view-dashboard-outline"></ha-icon></span>`;
    const title = dlg.fresh && sc.prop ? dfT("ed.dlg.your_property_is_ready") : dfT("ed.dlg.dashboards");
    let sub;
    if (sc.prop) {
      const { nb, nf } = this._propCounts();
      sub = dfT("ed.dlg.property_buildings", { v: sc.sub ? `${esc(sc.sub)} · ` : "", n: nb, count: dfT("ed.dlg.floors", { n: nf }) });
    } else sub = p.site || p.kind === "view" ? dfT("ed.dlg.site_plan") : dfT("ed.dlg.floorplan");
    sub = `<ha-icon class="rdctx" icon="${sc.icon}"></ha-icon>${esc(sc.name)} · ${sub}`;
    // Said only when something changed since the dialog was last opened.
    const df = dlg.diff;
    const parts = df ? [df.added ? dfT("ed.dlg.devices_placed", { n: df.added }) : "", df.moved ? dfT("ed.dlg.moved", { moved: df.moved }) : "", df.removed ? dfT("ed.dlg.removed", { removed: df.removed }) : ""].filter(Boolean) : [];
    const fact = parts.length ? dfT("ed.dlg.since_last_time", { join: parts.join(" · ") }) : "";
    // A plan whose sensor is missing can't be shown by any card: say so, never "all is well".
    const st = (this._hass && this._hass.states) || {};
    const missing = sc.plans.filter((x) => x.sensor_entity && !st[x.sensor_entity]);
    const err = missing.length ? `<div class="err"><ha-icon icon="mdi:alert-outline"></ha-icon> ${missing.length === 1 ? dfH("ed.dlg.the_sensor_of_is_missing_in", { name: esc(missing[0].name) }) : dfH("ed.dlg.the_sensors_of_are_missing_in", { join: missing.map((x) => esc(x.name)).join(", ") })}</div>` : "";
    const tree = sc.prop ? this._propTreeHtml(sc) : "";
    const idx = dlg.idx;
    // One block per dashboard, its cards in the order they sit on it; chips are counted on the dashboard's line.
    const blocks = (list) => {
      const by = new Map();
      for (const e of list) {
        const k = e.dash.key || "";
        if (!by.has(k)) by.set(k, { dash: e.dash, yaml: e.yaml, cards: [], chips: 0 });
        if (e.kind === "chip") by.get(k).chips++;
        else by.get(k).cards.push(e);
      }
      // CD53: names tell dashboards apart; the address only when two have the same name.
      const names = {};
      for (const b of by.values()) names[b.dash.title] = (names[b.dash.title] || 0) + 1;
      return [...by.values()].filter((b) => b.cards.length).map((b) => {
        const mob = b.cards.length === 1 && b.cards[0].kind === "mobiledash";
        const nFp = b.cards.filter((e) => e.kind === "card").length, nMob = b.cards.filter((e) => e.kind === "mobilecard").length;
        const meta = [
          mob ? dfT("ed.dlg.mobile_dashboard") : [nFp ? dfT("ed.dlg.n_floorplan_cards", { n: nFp }) : "", nMob ? dfT("ed.dlg.n_mobile_cards", { n: nMob }) : ""].filter(Boolean).join(" · "),
          b.chips ? dfT("ed.dlg.n_chips", { n: b.chips }) : "",
          names[b.dash.title] > 1 ? (b.dash.url_path ? `/${esc(b.dash.url_path)}` : dfT("ed.dlg.overview")) : "",
          b.yaml ? `<span class="rdyaml" title="${dfH("ed.dlg.managed_in_yaml_change_it_in")}">${dfH("ed.dlg.yaml")}</span>` : "",
        ].filter(Boolean).join(" · ");
        // CD53 (John 17:44 / 17:49): the title row with "In HA sidebar" / "Hidden from HA sidebar"; Open and the gear.
        const pill = b.dash.url_path ? `<span class="rdside">${b.dash.side === false ? dfT("ed.dlg.hidden_from_ha_sidebar") : dfT("ed.dlg.in_ha_sidebar")}</span>` : "";
        const gear = b.dash.id && !b.yaml ? `<button class="iconbtn rdgear" data-act="dbset" data-k="${esc(b.dash.key || "")}" title="${dfH("ed.dlg.dashboard_settings")}" aria-label="${dfH("ed.dlg.dashboard_settings")}"><ha-icon icon="mdi:cog-outline"></ha-icon></button>` : "";
        const open = `<button class="btn" data-act="opendash" data-path="${esc(b.cards[0].path)}">${dfH("ed.dlg.open")}<ha-icon icon="mdi:open-in-new"></ha-icon></button>`;
        const rows = b.cards.map((e) => {
          const at = idx.indexOf(e);
          const ic = e.kind === "card" ? "mdi:floor-plan" : e.kind === "mobiledash" ? "dfp:mobile" : "mdi:cellphone";
          const isMob = e.kind !== "card";
          // CD53: the card's ⋮: Change plans, Settings from (mobile), Remove (a mobile dashboard: the gear deletes it).
          const items = [`<button data-act="dbedit" data-i="${at}"><ha-icon icon="mdi:pencil-outline"></ha-icon>${dfH("ed.dlg.change_plans")}</button>`,
            e.kind === "mobilecard" ? `<button data-act="dbsrc" data-i="${at}"><ha-icon icon="mdi:link-variant"></ha-icon>${dfH("ed.dlg.settings_from")}</button>` : "",
            e.kind !== "mobiledash" ? `<button class="danger" data-act="dbremove" data-i="${at}"><ha-icon icon="mdi:delete-outline"></ha-icon>${dfH("ed.dlg.remove")}</button>` : ""].join("");
          const more = e.yaml ? "" : `<details class="rdmore"><summary class="iconbtn" title="${dfH("ed.dlg.more")}"><ha-icon icon="mdi:dots-vertical"></ha-icon></summary><div class="rdmenu">${items}</div></details>`;
          // John 24 Dec 16:52: a mobile card or dashboard says which Floorplan card it takes its settings from.
          let from = "";
          if (isMob && e.cfg && e.cfg.copy_settings !== false) {
            const src = this._dashSource(e, dlg.fpc);
            from = !src ? `<small>${dfH("ed.dlg.settings_from")}</small>` : src.hit
              ? `<small>${dfH("ed.dlg.settings_from_2")} <button class="link rdsrc" data-act="opendash" data-path="${esc(src.hit.path)}">${esc(src.hit.short)}</button></small>`
              : `<small>${dfH("ed.dlg.settings_from_no_floorplan_card_found")}</small>`;
          }
          return `<div class="rdcard"><ha-icon class="rdci" icon="${ic}"></ha-icon><span class="ast"><b>${esc(e.kind === "mobiledash" ? this._dashKind(e) : e.view)}</b><small>${e.kind === "mobiledash" ? "" : `${this._dashKind(e)} · `}${esc(this._dashShows(e))}</small>${from}</span><span class="rdacts">${more}</span></div>`;
        }).join("");
        return `<div class="rdgrp"><div class="rdgh"><ha-icon icon="${esc(b.dash.icon || "mdi:view-dashboard-outline")}"></ha-icon><span class="ast"><b>${esc(b.dash.title)}${pill}</b><small>${meta}</small></span><span class="rdacts">${open}${gear}</span></div>${rows}</div>`;
      }).join("");
    };
    let dashes;
    let count = "";
    if (idx === undefined) dashes = `<p class="rdfact">${dfH("ed.dlg.reading_your_dashboards")}</p>`;
    else {
      const mine = this._dashMine(idx, sc);
      const other = idx.filter((e) => !mine.includes(e));
      const onMine = blocks(mine);
      const cards = mine.filter((e) => e.kind !== "chip");
      const nd = new Set(cards.map((e) => e.dash.key || "")).size;
      count = cards.length ? dfT("ed.dlg.dashboards_2", { n: nd, count: dfT("ed.dlg.cards", { n: cards.length }) }) : "";
      const onOther = blocks(other);
      dashes = `${onMine || `<p class="rdfact">${sc.prop ? dfH("ed.dlg.the_property_isn_t_on_a") : dfH("ed.dlg.this_plan_isn_t_on_a")}</p>`}
        ${onOther ? `<details class="rdother"><summary>${dfH("ed.dlg.other_dashboards_with_device_floorplan")}</summary><div class="rddashes">${onOther}</div></details>` : ""}`;
    }
    return `<div class="ashd rdhd">${ico}<span class="ast"><b>${title}</b><small>${sub}</small></span></div>
      ${tree}${fact ? `<p class="rdfact">${fact}</p>` : ""}${err}
      <div class="ash rdcount">${dfH("ed.dlg.on_your_dashboards", { v: count ? `<span>${count}</span>` : "" })}</div>
      <div class="rddashes">${dashes}</div>
      <div class="rdbtns">${dlg.via === "manage" ? "" : `<button class="btn" data-act="dbcreate" data-m="0"><ha-icon icon="mdi:view-dashboard-outline"></ha-icon>${dfH("ed.head.new_floorplan_dashboard")}</button><button class="btn" data-act="dbcreate" data-m="1"><ha-icon icon="mdi:cellphone"></ha-icon>${dfH("ed.head.new_mobile_dashboard")}</button>`}<button class="btn" data-act="toadddash"><ha-icon icon="mdi:plus"></ha-icon>${dfH("ed.dlg.add_to_dashboard")}</button><button class="btn" data-act="preview"><ha-icon icon="mdi:eye-outline"></ha-icon>${dfH("ed.dlg.preview_live_view")}</button></div>
      <p class="rdfact">${dfH("ed.dlg.changes_in_the_editor_are_saved")}</p>
      <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.done")}</button></div>`;
  },

  /** CD50: Edit a card from the Dashboards dialog: which plans it shows. */
  _dbEditHtml() {
    const d = this.s.dialog;
    const e = d.e;
    return `<h2>${dfH("ed.dlg.which_plans_does_it_show")}</h2>
      <p style="margin-top:0">${esc(e.title)}${e.kind === "mobiledash" ? "" : ` › ${esc(e.view)}`} · ${this._dashKind(e)}</p>
      ${this._dashScopeHtml(d) || `<p>${dfH("ed.dlg.there_is_only_one_plan")}</p>`}
      ${d.err ? `<p class="err">${esc(d.err)}</p>` : ""}
      <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button><button class="btn primary" data-act="dbsave" ${d.busy ? "disabled" : ""}>${d.busy ? dfT("ed.dlg.saving") : dfT("ed.dlg.save")}</button></div>`;
  },

  /** CD50: Remove a card (or delete a mobile dashboard), asked first. */
  _dbRemoveHtml() {
    const d = this.s.dialog;
    const e = d.e;
    const md = e.kind === "mobiledash";
    const text = md
      ? `<p>${dfH("ed.dlg.the_dashboard_is_deleted_from_home", { title: esc(e.title) })}</p>`
      : `<p>${dfH("ed.dlg.the_is_removed_from_your_plans", { dashkind: this._dashKind(e), title: esc(e.title), view: esc(e.view) })}</p>${this._dashLoneView(e) ? `<p>${dfH("ed.dlg.the_view_holds_only_this_card", { view: esc(e.view) })}</p>` : ""}`;
    return `<h2>${md ? dfT("ed.dlg.delete_the_dashboard", { title: esc(e.title) }) : dfT("ed.dlg.remove_this_card")}</h2>${text}
      ${d.err ? `<p class="err">${esc(d.err)}</p>` : ""}
      <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button><button class="btn danger" data-act="dbdel" ${d.busy ? "disabled" : ""}>${d.busy ? dfT("ed.dlg.removing") : md ? dfT("ed.dlg.delete_dashboard") : dfT("ed.dlg.remove_card")}</button></div>`;
  },

  _addedHtml() {
    const d = this.s.dialog;
    return `<h2 class="okttl">${dfH("ed.dlg.added_to", { okcircle: SVG.okcircle, title: esc(d.title) })}</h2>
      <p>${d.viewNew ? (d.newDash ? dfH("ed.dlg.the_plan_is_now_on_your", { name: esc(this._plan().name), view: esc(d.view), title: esc(d.title) }) : dfH("ed.dlg.the_plan_is_now_on_your_2", { name: esc(this._plan().name), view: esc(d.view) })) : (d.newDash ? dfH("ed.dlg.the_plan_is_now_on_your_3", { name: esc(this._plan().name), view: esc(d.view), title: esc(d.title) }) : dfH("ed.dlg.the_plan_is_now_on_your_4", { name: esc(this._plan().name), view: esc(d.view) }))}</p>
      <p>${dfH("ed.dlg.it_updates_by_itself_when_you")}</p>
      <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.close")}</button><button class="btn primary" data-act="opendash" data-path="${esc(d.path)}">${dfH("ed.dlg.open_dashboard")}</button></div>`;
  },

  /** CD53: a dashboard's gear: name, icon, Show in HA sidebar, Delete dashboard. */
  _dashSetHtml() {
    const d = this.s.dialog;
    const others = d.others == null ? "" : d.others ? ` ${dfT("ed.dlg.it_also_deletes_the_other_cards", { n: d.others })}` : "";
    return `<h2>${esc(d.dash.title)}</h2>
      <label class="rdf"><span>${dfH("ed.dlg.name")}</span><input id="dbs_name" value="${esc(d.name)}"></label>
      <label class="rdf"><span>${dfH("ed.dlg.icon")} <ha-icon icon="${esc(d.icon)}"></ha-icon></span><input id="dbs_icon" value="${esc(d.icon)}"></label>
      <label class="rdf row"><input type="checkbox" id="dbs_side" ${d.side ? "checked" : ""}><span>${dfH("ed.dlg.show_in_ha_sidebar")}</span></label>
      ${d.mob ? `<label class="rdf"><span>${dfH("ed.dlg.settings_from_2")}</span>${d.cards == null ? `<span class="rdfact">${dfH("ed.dlg.looking_for_your_floorplan_cards")}</span>` : !d.cards.length ? `<span class="rdfact">${dfH("ed.dlg.no_floorplan_card_yet_each_plan")}</span>` : `<select id="dbs_src">${d.cards.map((c) => `<option value="${esc(c.key)}" ${c.key === this._dashSrcKey(d.pick, d.cards) ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select>`}</label>` : ""}
      ${d.sure ? `<div class="err">${dfH("ed.dlg.delete_this_can_t_be_undone", { title: esc(d.dash.title), others })}</div>` : ""}
      ${d.err ? `<div class="err">${esc(d.err)}</div>` : ""}
      <div class="acts"><button class="btn danger" data-act="dbsetdel" ${d.busy ? "disabled" : ""}>${d.sure ? dfT("ed.dlg.delete_dashboard") : dfT("ed.dlg.delete_dashboard_2")}</button><span style="flex:1"></span><button class="btn" data-act="dbback">${dfH("ed.dlg.cancel")}</button><button class="btn primary" data-act="dbsetsave" ${d.busy ? "disabled" : ""}>${d.busy ? dfT("ed.dlg.saving") : dfT("ed.dlg.save")}</button></div>`;
  },

  /** John 24 Dec 16:52: which Floorplan card a mobile card or dashboard takes its settings from. */
  _dashSrcHtml() {
    const d = this.s.dialog;
    const list = d.cards == null ? `<p class="rdfact">${dfH("ed.dlg.looking_for_your_floorplan_cards")}</p>`
      : !d.cards.length ? `<p class="rdfact">${dfH("ed.dlg.no_floorplan_card_yet_each_plan")}</p>`
      : d.cards.map((c) => `<label class="rdf row"><input type="radio" name="dbsrc" value="${esc(c.key)}" ${c.key === this._dashSrcKey(d.pick, d.cards) ? "checked" : ""}><span>${esc(c.label)}</span></label>`).join("");
    return `<h2>${dfH("ed.dlg.settings_from_2")}</h2>
      <p style="margin-top:0">${dfH("ed.dlg.takes_its_overlays_devices_people_and", { title: esc(d.e.title) })}</p>
      ${list}${d.err ? `<div class="err">${esc(d.err)}</div>` : ""}
      <div class="acts"><button class="btn" data-act="dbback">${dfH("ed.dlg.cancel")}</button><button class="btn primary" data-act="dbsrcsave" ${d.busy || !(d.cards && d.cards.length) ? "disabled" : ""}>${d.busy ? dfT("ed.dlg.saving") : dfT("ed.dlg.save")}</button></div>`;
  },

  /** #98: the window behind ⋮ → Create a new (mobile) dashboard: everything pre-filled. */
  _newDashHtml() {
    const d = this.s.dialog;
    const row = (lab, inner) => `<label style="display:flex;flex-direction:column;gap:4px;margin:10px 0;font-size:13px"><span style="opacity:.8">${lab}</span>${inner}</label>`;
    const inp = (id, v) => `<input id="${id}" value="${esc(v)}" style="padding:8px 10px;border-radius:8px;border:1px solid var(--df-line, #ccc);font:inherit;background:transparent;color:inherit">`;
    const src = d.cards == null
      ? `<span style="opacity:.7">${dfH("ed.dlg.looking_for_your_floorplan_cards")}</span>`
      : `<select id="nd_src" style="padding:8px 10px;border-radius:8px;font:inherit">${d.cards.length ? d.cards.map((c) => `<option value="${esc(c.key)}">${esc(c.label)}</option>`).join("") : `<option value="">${dfH("ed.dlg.the_plan_s_own_settings")}</option>`}</select>`;
    return `<h2>${d.mobile ? dfT("ed.dlg.create_a_new_mobile_dashboard") : dfT("ed.dlg.create_a_new_dashboard")}</h2>
      <p style="margin-top:0">${d.mobile ? dfT("ed.dlg.a_dashboard_made_for_the_phone") : dfT("ed.dlg.a_new_dashboard_with_one_floorplan")}</p>
      ${row(dfT("ed.dlg.name"), inp("nd_name", d.name))}
      ${row(`${dfH("ed.dlg.icon")} <ha-icon icon="${esc(d.icon)}" style="--mdc-icon-size:18px;vertical-align:middle"></ha-icon>`, inp("nd_icon", d.icon))}
      ${d.mobile ? row(`${dfT("ed.dlg.settings_from_2")} ${this._tip("setfrom", [dfT("ed.dlg.settings_from_2"), dfT("ed.dlg.the_mobile_dashboard_has_no_layer")])}`, src) : ""}
      ${this._dashScopeHtml(d)}
      <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:12px 0"><input type="checkbox" id="nd_side" checked> ${dfH("ed.dlg.show_in_sidebar")}</label>
      ${d.err ? `<p style="color:var(--df-err, #c62828)">${esc(d.err)}</p>` : ""}
      <div class="acts"><button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button><button class="btn primary" data-act="donewdash" ${d.busy || (d.mobile && d.cards == null) ? "disabled" : ""}>${d.busy ? dfT("ed.dlg.creating") : dfT("ed.dlg.create")}</button></div>`;
  },

  _addDashHtml() {
    const d = this.s.dialog;
    const p = this._plan();
    const yaml = `type: custom:device-floorplan-card\nplan: ${p.id}\nlive:\n  openings_as: realistic`; // ST-1: new cards Realistic
    if (!d.dashboards) return `<h2>${dfH("ed.dlg.add_to_dashboard")}</h2><p>${dfH("ed.dlg.loading_your_dashboards")}</p>`;
    const opts = d.dashboards.map((x) => `<option value="${esc(x.key)}" ${x.key === d.key ? "selected" : ""} ${x.mode === "yaml" ? "disabled" : ""}>${esc(x.title)}${x.mode === "yaml" ? ` (${dfT("ed.dlg.yaml_mode")})` : ""}</option>`).join("");
    let body = "";
    if (d.cfgError) {
      body = `<div class="box">${dfH("ed.dlg.add_the_card_by_hand_instead", { cfgError: esc(d.cfgError) })}</div><div class="yaml">${esc(yaml)}</div><button class="btn" data-act="copyyaml">${dfH("ed.dlg.copy")}</button>`;
    } else if (!d.config) body = `<p>${dfH("ed.dlg.loading")}</p>`;
    else {
      const views = d.config.views || [];
      const vopts = views.map((v, i) => `<option value="${i}" ${String(i) === String(d.view) ? "selected" : ""} ${v.type === "panel" ? "disabled" : ""}>${esc(v.title || v.path || dfT("ed.dlg.view", { v: i + 1 }))}${v.type === "panel" ? ` (${dfT("ed.dlg.full_width_has_a_card")})` : ""}</option>`).join("");
      const isNew = (d.dashboards.find((x) => x.key === d.key) || {}).mode === "new";
      body = `${d.note ? `<div class="box">${esc(d.note)}</div>` : ""}<label class="opt ${d.where !== "view" ? "on" : ""}"><input type="radio" name="dw" value="new" data-act="dashwhere" ${d.where !== "view" ? "checked" : ""}><span><b>${dfH("ed.dlg.new_full_width_view_recommended", { v: esc(d.plans.length === 1 ? (this.plans.find((x) => x.id === d.plans[0]) || p).name : d.name || p.name) })}</b><span>${dfH("ed.dlg.the_plan_gets_the_whole_screen")}</span></span></label>
        <label class="opt ${d.where === "view" ? "on" : ""}"><input type="radio" name="dw" value="view" data-act="dashwhere" ${d.where === "view" ? "checked" : ""} ${views.length && !isNew ? "" : "disabled"}><span><b>${dfH("ed.dlg.add_to_an_existing_view")}</b><span>${dfH("ed.dlg.the_card_is_added_at_the")}</span></span></label>
        ${d.where === "view" ? `<label class="f">${dfH("ed.dlg.view_2")}<select id="dview" data-act="dashview">${vopts}</select></label>` : ""}`;
    }
    // 0.15 #8: the plans on the card, and a new dashboard's name / icon / sidebar.
    const plansBox = this._dashScopeHtml(d);
    const isNewDash = (d.dashboards.find((x) => x.key === d.key) || {}).mode === "new";
    const newBox = isNewDash ? `<label class="f">${dfH("ed.dlg.name")}<input id="dash_name" data-act="dashname" value="${esc(d.name || "")}"></label>
      <div class="f"><span>${dfH("ed.dlg.icon")}</span>${customElements.get("ha-icon-picker") ? `<ha-icon-picker data-dlgicon="1" style="display:block;margin-top:4px"></ha-icon-picker>` : `<input id="dash_icon" data-act="dashicon" value="${esc(d.icon)}">`}</div>
      <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0"><input type="checkbox" data-act="dashside" ${d.sidebar !== false ? "checked" : ""}> ${dfH("ed.dlg.show_in_sidebar")}</label>` : "";
    const srcBox = `<label class="f"><span>${dfH("ed.g.look_and_settings_from")} ${this._tip("dashsrc")}</span><select data-act="dashsrc"><option value="">${d.srcCards ? dfT("ed.dlg.default_settings") : dfT("ed.dlg.loading_your_floorplan_cards")}</option>${(d.srcCards || []).map((c) => `<option value="${esc(c.key)}" ${d.src === c.key ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select><span style="font-size:12px;color:var(--df-sec)">${dfH("ed.dlg.copies_its_overlays_look_rooms_and")}</span></label>`;
    return `<h2>${d.from ? dfT("ed.dlg.add_to_dashboard") : dfT("ed.dlg.create_a_dashboard")}</h2><label class="f">${dfH("ed.dlg.dashboard")}<select id="dkey" data-act="dashkey">${opts}</select></label>${newBox}${plansBox}${srcBox}${body}
      <div class="err" id="formerr">${esc(d.err || "")}</div>
      <div class="acts">${d.from ? `<button class="btn" data-act="dlgback" style="margin-right:auto">← ${dfH("ed.dlg.back")}</button>` : ""}<button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button>${d.cfgError ? "" : `<button class="btn primary" data-act="doadddash" ${d.config && !d.busy ? "" : "disabled"}>${d.busy ? dfT("ed.dlg.adding") : isNewDash ? dfT("ed.dlg.create") : dfT("ed.dlg.add_card")}</button>`}</div>`;
  },

  _planFormHtml(mode, inline) {
    const p = mode === "settings" ? this._plan() : null;
    const f = this.s.form || (this.s.form = {});
    const name = f.name ?? (p ? p.name : this.floors[0] && !this.plans.length ? this.floors[0].name : dfT("ed.dlg.ground_floor"));
    const freeFloor = this.floors.find((fl) => !this.plans.some((pl) => pl.floor_id === fl.floor_id));
    const where = f.where ?? (p ? (p.kind === "view" ? "view" : p.floor_id ? `floor:${p.floor_id}` : "level") : freeFloor ? `floor:${freeFloor.floor_id}` : "level");
    const level = f.level ?? (p && p.level != null ? p.level : 0);
    const img = f.img ?? (p ? p.image_type || "top" : "top");
    const used = (fid) => this.plans.some((pl) => pl.floor_id === fid && (!p || pl.id !== p.id));
    const floorOpts = this.floors.slice().sort((x, y) => (y.level ?? 0) - (x.level ?? 0)).map((fl) => `<option value="floor:${esc(fl.floor_id)}" ${where === `floor:${fl.floor_id}` ? "selected" : ""} >${esc(fl.name)}${fl.level != null ? ` · ${dfT("ed.dlg.level", { level: fl.level })}` : ""}${used(fl.floor_id) ? ` · ${dfT("ed.dlg.has_a_plan")}` : ""}</option>`).join("");
    // 0.14.9.10: picture cards for the perspective, a compass for north, the image advice in an ⓘ.
    const TOPSVG = '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="22" y="8" width="76" height="56" rx="3" class="pw"/><line x1="60" y1="8" x2="60" y2="36" class="pl"/><line x1="22" y1="36" x2="98" y2="36" class="pl"/><rect x="28" y="13" width="12" height="16" rx="2" class="pa"/><rect x="66" y="14" width="24" height="16" rx="2" class="pb"/><circle cx="46" cy="50" r="8" class="pc"/><path d="M22 72h76M22 69v6M98 69v6" class="pm"/></svg>';
    const ANGSVG = '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M14 46 L60 24 L106 46 L60 70 Z" class="pf"/><path d="M14 46 L14 30 L60 8 L60 24 Z" class="pw2"/><path d="M60 8 L60 24 L106 46 L106 30 Z" class="pw3"/><path d="M42 38 L60 30 L74 38 L56 46 Z" class="pa"/><ellipse cx="78" cy="52" rx="10" ry="5" class="pc"/></svg>';
    const opt = (val, title, desc, pic) => `<label class="pcard ${img === val ? "on" : ""}"><input type="radio" name="img" value="${val}" data-act="formimg" ${img === val ? "checked" : ""}><span class="pradio" aria-hidden="true">${img === val ? SVG.check : ""}</span>${pic}<span class="pct"><b>${title}</b><small>${desc}</small></span></label>`;
    const hasImage = !!f.image || !!(p && p.image_url);
    const title = p ? (p.kind === "view" ? dfT("ed.head.plan_settings") : dfT("ed.head.floor_settings")) : inline ? dfT("ed.dlg.create_your_first_plan") : dfT("ed.head.new_plan");
    const intro = !p ? `<p>${inline ? dfH("ed.dlg.a_plan_is_one_floor_of") : `${dfH("ed.dlg.a_plan_is_one_floor_of_2")} `}</p>` : "";
    let imageBlock;
    // A plan that already has its picture: the picture and the perspective as one-line rows (14 Dec, John): the
    // thumbnail with Replace, and the chosen perspective that opens to change it
    const compact = !!(p && p.image_url && !f.changeImage && !f.image);
    if (compact) {
      const src = this._imgSrc(p);
      imageBlock = `${src ? `<img class="fthumb" src="${esc(src)}" alt="" title="${esc(p.image_source === "ha" ? dfT("ed.dlg.linked_to_a_backup_copy_is", { imageurl: p.image_url }) : dfT("ed.dlg.stored_by_device_floorplan"))}">` : ""}<button class="btn" data-act="changeimg">${dfH("ed.dlg.replace")}</button>`;
    } else if (p && p.image_url && !f.changeImage && !f.image) {
      const src = this._imgSrc(p);
      imageBlock = `<div class="chosen">${src ? `<img src="${esc(src)}" alt="">` : ""}<div class="t">${p.image_source === "ha" ? dfH("ed.dlg.floorplan_preview_linked_to_a_backup", { imageurl: esc(p.image_url) }) : dfH("ed.dlg.floorplan_preview_stored_by_device_floorplan")}</div><button class="btn" data-act="changeimg">${dfH("ed.dlg.replace")}</button></div>`;
    } else imageBlock = this._imageChooserHtml("form", p && p.image_url ? p : null);
    const refsN = p && this.work && p.id === this.s.planId ? (this.work.refs || []).length : 0;
    const perspOpen = !compact || f.perspOpen || (p && img !== (p.image_type || "top"));
    const perspTip = this._tip("persp", [dfT("ed.dlg.plan_perspective"), dfT("ed.dlg.top_down_a_plan_seen_from_above")]);
    const perspHead = compact ? `<div class="fsrow"><div class="fsh"><ha-icon icon="mdi:axis-arrow"></ha-icon>${dfH("ed.dlg.plan_perspective_2", { perspTip })}</div><button class="fsval" data-act="perspopen" aria-expanded="${!!perspOpen}">${img === "angled" ? dfT("ed.dlg.angled_view") : dfT("ed.dlg.top_down_plan")}<ha-icon icon="mdi:chevron-${perspOpen ? "up" : "down"}"></ha-icon></button></div>` : "";
    const typeBlock = hasImage && compact
      ? `<div class="fsec">${perspHead}${perspOpen ? `<div class="pcards">
        ${opt("top", dfT("ed.dlg.top_down_plan"), dfT("ed.dlg.measurements_and_distances"), TOPSVG)}
        ${opt("angled", dfT("ed.dlg.angled_view"), dfT("ed.dlg.perspective_no_measurements"), ANGSVG)}</div>
        ${p.image_type !== "angled" && img === "angled" && refsN ? `<div class="fnote">${dfH("ed.dlg.your_measurements_are_kept_but_not")}</div>` : ""}` : ""}</div>`
      : hasImage
      ? `<div class="fsec"><div class="fsh"><ha-icon icon="mdi:axis-arrow"></ha-icon><b>${dfH("ed.dlg.plan_perspective")}</b>${this._tip("persp", [dfT("ed.dlg.plan_perspective"), dfT("ed.dlg.top_down_a_plan_seen_from_above")])}</div><div class="pcards">
        ${opt("top", dfT("ed.dlg.top_down_plan"), dfT("ed.dlg.measurements_and_distances"), TOPSVG)}
        ${opt("angled", dfT("ed.dlg.angled_view"), dfT("ed.dlg.perspective_no_measurements"), ANGSVG)}</div>
        ${p && p.image_type !== "angled" && img === "angled" && refsN ? `<div class="fnote">${dfH("ed.dlg.your_measurements_are_kept_but_not")}</div>` : ""}</div>`
      : "";
    // 0.13.9.5: where north is on the picture, for compass words (AI assistants, actions). Optional.
    // Property orientation v1: one north for the site and the house; a building follows the site or has its own.
    const northBlock = p ? this._northBlock(p, f, compact) : "";
    // The Realistic doors and windows always cover the picture's own drawing; Classic shows it (14 Dec: no setting)
    const importLink = !p ? `<div style="font-size:13px;color:var(--df-sec)">${dfH("ed.dlg.have_a_backup")} <button class="link" data-act="importplan">${dfH("ed.dlg.import_a_plan_from_a_file")}</button><input type="file" id="importfile" accept="application/json,.json" hidden></div>` : "";
    const fl = p && p.floor_id && this.floors.find((x) => x.floor_id === p.floor_id);
    const sub = p ? `${esc(p.name)}${fl && fl.level != null ? ` · ${dfT("ed.dlg.level", { level: fl.level })}` : p.site ? ` · ${dfT("ed.head.the_site_plan")}` : p.kind === "view" ? ` · ${dfT("ed.dlg.a_view")}` : ""}` : "";
    const imgTip = dfT("ed.dlg.a_plan_with_a_transparent_background");
    return `<div class="dialog stickyacts fdlg" role="dialog" aria-modal="${inline ? "false" : "true"}" data-form="${mode}" style="max-width:720px">${f.fromIntro ? `<button class="link backlink" data-act="backintro">← ${dfH("ed.dlg.back_to_the_intro")}</button>` : ""}
      <div class="inchd"><span class="asi big"><ha-icon icon="${p && p.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline"}"></ha-icon></span><span class="ast"><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ""}</span>${inline ? "" : `<button class="small" data-act="closedlg" aria-label="${dfH("ed.dlg.close")}">✕</button>`}</div>${intro}
      <div class="fsec"><div class="fsh"><ha-icon icon="mdi:cog-outline"></ha-icon><b>${dfH("ed.dlg.general")}</b></div>
      <div class="fgrid ${where === "level" ? "three" : ""} ${p ? "ceil" : ""}"><label class="f">${dfH("ed.dlg.floorplan_name")}<input type="text" id="fname" value="${esc(name)}" maxlength="60"></label>
      <label class="f">${dfH("ed.dlg.associated_ha_floor")}<select id="fwhere">${floorOpts}<option value="level" ${where === "level" ? "selected" : ""}>${dfH("ed.dlg.a_floor_by_level_number")}</option><option value="view" ${where === "view" ? "selected" : ""}>${dfH("ed.dlg.not_a_floor_a_view_garden")}</option></select></label>
      ${where === "level" ? `<label class="f" title="${dfH("ed.dlg.0_ground_floor_1_first_floor")}">${dfH("ed.dlg.level_2")}<input type="number" id="flevel" value="${esc(level)}" step="1"></label>` : ""}
      ${p ? `<label class="f" title="${dfH("ed.dlg.devices_set_to_ceiling_follow_it")}">${dfH("ed.dlg.ceiling_height_m")}<input type="number" id="fceiling" value="${esc(f.ceiling ?? (p.ceiling || 2.6))}" min="1.8" max="8" step="0.05"></label>` : ""}</div>
      ${where === "level" ? `<small class="fhelp">${dfH("ed.dlg.level_0_ground_floor_1_first")}</small>` : ""}</div>
      <div class="fsec ${compact ? "fline" : ""}"><div class="fsh"><ha-icon icon="mdi:image-outline"></ha-icon><b>${dfH("ed.dlg.floorplan_image")}</b>${this._tip("imgbg", [dfT("ed.dlg.floorplan_image"), imgTip])}</div>${imageBlock}
      ${f.opaque ? `<div class="imgtip warn">${dfH("ed.dlg.this_image_has_a_solid_background", { imgTip })}</div>` : ""}</div>
      ${typeBlock}${northBlock}${p ? this._outBlock(p, f) : ""}${p ? this._basemapBlock(p, f) : ""}${importLink}<div class="err" id="formerr">${esc(f.err || "")}</div>
      <div class="acts">${inline ? "" : `<button class="btn" data-act="closedlg">${dfH("ed.dlg.cancel")}</button>`}<button class="btn primary" data-act="saveform" ${f.busy ? "disabled" : ""}>${f.busy ? dfT("ed.dlg.saving") : p ? (f.image ? dfT("ed.dlg.save_with_new_image") : dfT("ed.dlg.save")) : dfT("ed.dlg.create_plan")}</button></div></div>`;
  },

  /**
   * Choose an image: drop zone / browse, an image already in HA, or a sample plan.
   * where = "form" (inside the plan dialog) or "canvas" (plan without image).
   */
  _imageChooserHtml(where, cur = null) {
    const f = this.s.form || (this.s.form = {});
    // 0.14.9.12: replacing a plan's image (cur): the current one stays in view with a way back, a compact drop zone,
    // the sample plans folded away; a chosen image shows as "New image" with Undo.
    const curSrc = cur && this._imgSrc(cur);
    const curRow = cur ? `<div class="chosen cur">${curSrc ? `<img src="${esc(curSrc)}" alt="">` : ""}<div class="t">${f.image ? dfH("ed.dlg.current_image_replaced_when_you_save") : dfH("ed.dlg.current_image_kept_unless_you_choose")}</div><button class="link" data-act="keepimg">${f.image ? dfT("ed.dlg.undo") : `← ${dfT("ed.dlg.keep_the_current_image")}`}</button></div>` : "";
    if (f.image) {
      const im = f.image;
      const label = im.kind === "file" ? im.file.name : im.kind === "template" ? dfT("ed.dlg.sample_plan", { name: (this.templates.find((t) => t.id === im.id) || {}).name || im.id }) : im.url;
      const sub = im.kind === "file" ? dfT("ed.dlg.kb_will_be_stored_by_device", { v: Math.round(im.file.size / 1024) }) : im.kind === "template" ? dfT("ed.dlg.a_sample_to_try_things_out") : dfT("ed.dlg.stays_linked_to_this_file_in_home");
      const go = where === "canvas" ? `<button class="btn primary" data-act="applyimg" ${f.busy ? "disabled" : ""}>${f.busy ? dfT("ed.dlg.saving") : dfT("ed.dlg.use_this_image")}</button>` : "";
      if (cur) return `<div class="chosen"><img src="${esc(im.preview)}" alt=""><div class="t">${dfH("ed.dlg.new_image", { label: esc(label) })}</div><button class="link" data-act="keepimg">${dfH("ed.dlg.undo")}</button></div>`;
      return `<div class="chosen"><img src="${esc(im.preview)}" alt=""><div class="t"><b>${esc(label)}</b>${esc(sub)}</div><button class="link" data-act="clearimg">${dfH("ed.dlg.change")}</button></div>${go}
        ${where === "canvas" ? `<div class="err">${esc(f.err || "")}</div>` : ""}`;
    }
    const tpls = this.templates.length
      ? `<div class="secttl" style="margin-top:4px">${dfH("ed.dlg.or_try_one_of_our_sample")}</div><div class="tpls">${this.templates.map((t) => `<button class="tpl" data-act="picktpl" data-id="${esc(t.id)}" title="${esc(t.name)}"><img src="${STATIC}/${esc(t.thumbnail)}" alt="" loading="lazy">${esc(t.name)}</button>`).join("")}</div>`
      : "";
    let ha = `<button class="btn" data-act="halist">${dfH("ed.dlg.use_an_image_from_home_assistant", { ha: SVG.ha })}</button>`;
    if (f.haOpen) {
      const list = f.haList;
      ha = !list
        ? `<div class="box">${dfH("ed.dlg.looking_for_images_in_your")}</div>`
        : !list.length
          ? `<div class="box">${dfH("ed.dlg.no_images_found_in_your")} <button class="link" data-act="halistclose">${dfH("ed.dlg.close")}</button></div>`
          : `<div class="secttl">${dfH("ed.dlg.images_in_home_assistant")} <button class="link" data-act="halistclose">${dfH("ed.dlg.close")}</button></div><div class="tpls" style="max-height:260px;overflow:auto">${list.map((i) => `<button class="tpl" data-act="pickha" data-url="${esc(i.url)}" title="${esc(i.name)}"><img src="${esc(i.url)}" alt="" loading="lazy">${esc(i.name.split("/").pop())}</button>`).join("")}</div>`;
    }
    const drop = cur
      ? `<div class="drop compact" data-drop tabindex="0" role="button" data-act="browse" aria-label="${dfH("ed.dlg.choose_a_new_floorplan_image")}">${SVG.upload}<span>${dfH("ed.dlg.drop_a_new_image_here_or")}</span></div>
      <input type="file" id="pickfile" accept="image/png,image/jpeg,image/webp" hidden>
      <div class="srcrow">${ha}${tpls ? `<button class="link" data-act="samplestog">${dfH("ed.dlg.sample_plans", { v: f.samplesOpen ? "⌄" : "›" })}</button>` : ""}</div>`
      : `<div class="drop" data-drop tabindex="0" role="button" data-act="browse" aria-label="${dfH("ed.dlg.choose_a_floorplan_image")}">${dfH("ed.dlg.drop_your_floorplan_image_here", { upload: SVG.upload })}<span>${dfH("ed.dlg.or_click_to_browse_png_jpg")}</span></div>
      <input type="file" id="pickfile" accept="image/png,image/jpeg,image/webp" hidden>
      <div class="srcrow">${ha}</div>`;
    if (cur) return `${curRow}${drop}${f.samplesOpen ? tpls.replace(dfH("ed.dlg.or_try_one_of_our_sample"), dfH("ed.dlg.sample_plans")) : ""}`;
    const err = where === "canvas" ? `<div class="err">${esc(f.err || "")}</div>` : "";
    if (f.samplesFirst && this.templates.length) {
      const first = tpls.replace(dfH("ed.dlg.or_try_one_of_our_sample"), dfH("ed.dlg.pick_a_sample_plan"));
      return `${first}<div class="secttl" style="margin-top:6px">${dfH("ed.dlg.or_use_your_own_image")}</div>${drop}${err}`;
    }
    return `${drop}${tpls}${err}`;
  },

  /** Device inclusion's totals, as its "Your device selection": devices (not loose entities) and how many are included. */
  _inclCounts() {
    const devs = this.devices.filter((d) => !d.loose || d.physical);
    return { all: devs.length, inc: devs.filter((d) => !this.skipped.has(d.id)).length };
  },

  /** First run (and 0.14.9.6: again later from the list's ⋯ menu): what goes on the plan. */
  /** 0.14.9.9: Device inclusion. One screen for the first run (Continue) and
   * later (Settings → Device inclusion: Apply selection). Categories are the "What is it?" headings with live
   * counts; connections; automatic exclusions; integrations (collapsed); a live summary. Later, devices on a plan are
   * never skipped, and skipped devices that match again come back only when asked ("restore"). */
  _setupHtml(again = false) {
    const s = this.s;
    const f = s.setup || (s.setup = this._setupDefaults());
    const devs = this.devices.filter((d) => !d.loose || d.physical);
    const physical = devs.filter((d) => !d.virtual);
    const conns = CONN_ORDER.filter((c) => physical.some((d) => (d.conns.length ? d.conns : ["other"]).includes(c)));
    this._headCache = null;
    const nHead = new Map();
    for (const d of physical) nHead.set(this._whatHead(d), (nHead.get(this._whatHead(d)) || 0) + 1);
    const groups = WHAT.map(([h]) => h).filter((h) => nHead.has(h));
    const ints = [...new Set(physical.map((d) => d.integration).filter(Boolean))].map((i) => [i, physical.filter((d) => d.integration === i).length]).sort((x, y) => y[1] - x[1] || this._intName(x[0]).localeCompare(this._intName(y[0]), dfLocale()));
    if (!f.ints) f.ints = ints.map(([i]) => i).filter((i) => !(f.intsOff || []).includes(i));
    this._setupOpts = { groups: WHAT.map(([h]) => h), conns, ints: ints.map(([i]) => i) }; // 0.15.7: Select all / Clear per list
    const keepSet = new Set(devs.filter((d) => this._setupKeep(d, f)).map((d) => d.id));
    // What Apply does (later): skip more; with "restore", skipped devices that match again come back.
    const placed = again ? this._placedAnywhere() : null;
    const willSkip = again ? devs.filter((d) => !keepSet.has(d.id) && !placed.has(d.id) && !this.skipped.has(d.id)).length : 0;
    const back = again ? devs.filter((d) => keepSet.has(d.id) && this.skipped.has(d.id)).length : 0;
    const restore = !!f.restore && back > 0;
    const changed = again && JSON.stringify(this._ruleOf(f)) !== JSON.stringify(this.inclusion); // 0.15.9: the choices themselves are saved
    const skippedAfter = again ? devs.filter((d) => (this.skipped.has(d.id) && !(restore && keepSet.has(d.id))) || (!keepSet.has(d.id) && !placed.has(d.id))).length : devs.length - keepSet.size;
    const included = devs.length - skippedAfter;
    const CICON = { zigbee: "mdi:zigbee", network: "mdi:wifi", bluetooth: "mdi:bluetooth", matter: "mdi:sitemap-outline", zwave: "mdi:z-wave", other: "mdi:cloud-outline" };
    const tile = (h) => {
      const on = f.groups.includes(h);
      return `<label class="inctile ${on ? "on" : ""}"><input type="checkbox" data-act="setupchk" data-key="groups" data-val="${esc(h)}" ${on ? "checked" : ""}><ha-icon icon="${WHAT_HEAD_ICON[h] || "mdi:shape-outline"}"></ha-icon><span class="itn">${esc(h)}</span><span class="itc">${nHead.get(h)}</span><span class="itk">${on ? SVG.check : ""}</span></label>`;
    };
    const cchip = (c) => {
      const on = f.conns.includes(c);
      return `<label class="incchip ${on ? "on" : ""}"><input type="checkbox" data-act="setupchk" data-key="conns" data-val="${c}" ${on ? "checked" : ""}><ha-icon icon="${CICON[c]}" style="color:${CONN[c].color}"></ha-icon>${esc(CONN[c].label)}${on ? `<span class="itk">${SVG.check}</span>` : ""}</label>`;
    };
    const ichip = ([i, n]) => {
      const on = f.ints.includes(i);
      return `<label class="incchip ${on ? "on" : ""}"><input type="checkbox" data-act="setupchk" data-key="ints" data-val="${esc(i)}" ${on ? "checked" : ""}>${esc(this._intName(i))} · ${n}${on ? `<span class="itk">${SVG.check}</span>` : ""}</label>`;
    };
    const sw = (key, title, sub) => `<label class="incsw"><span class="ist"><b>${title}</b><small>${sub}</small></span><input type="checkbox" role="switch" data-act="setupauto" data-key="${key}" ${f[key] ? "checked" : ""}><span class="swt" aria-hidden="true"></span></label>`;
    const secHead = (icon, name, right, tip) => `<div class="inch"><ha-icon icon="${icon}"></ha-icon><h3>${name}</h3>${tip || ""}<span style="flex:1"></span>${right}</div>`;
    const intsOpen = !!s.setupInts;
    const pct = devs.length ? Math.round((included / devs.length) * 100) : 0;
    const what = again
      ? (restore ? dfH("ed.dlg.come_back_more_will_be_skipped", { back, willSkip }) : dfH("ed.dlg.more_will_be_skipped_placed_devices", { willSkip }))
      : dfT("ed.dlg.skipped_devices_can_be_included_later");
    const inner = `<div class="inchd"><span class="asi big"><ha-icon icon="mdi:filter-outline"></ha-icon></span><span class="ast"><h2>${dfH("ed.g.device_inclusion")}</h2><small>${dfH("ed.dlg.choose_which_devices_are_included_in")}</small></span>${this._tip("inclusion")}</div>
      <div class="incsec">${secHead("mdi:shape-outline", dfT("ed.dlg.device_categories"), this._selTools(f.groups.filter((g) => groups.includes(g)).length, groups.length, "setupall", "setupnone", `data-key="groups"`))}
        <div class="incgrid">${groups.map(tile).join("")}</div></div>
      <div class="incsec">${secHead("mdi:access-point-network", dfT("ed.dlg.connection_types"), this._selTools(f.conns.filter((c) => conns.includes(c)).length, conns.length, "setupall", "setupnone", `data-key="conns"`))}<div class="incchips">${conns.map(cchip).join("")}</div></div>
      <div class="incsec">${secHead("mdi:filter-remove-outline", dfT("ed.dlg.skipped_automatically"), "", this._tip("autoskip", [dfT("ed.dlg.skipped_automatically"), dfT("ed.dlg.devices_that_rarely_belong_on_a")]))}
        ${sw("skipVirtual", dfT("ed.dlg.virtual_and_software_devices"), dfT("ed.dlg.browser_sessions_cloud_services_and_helpers"))}
        ${sw("skipClients", dfT("ed.dlg.phones_laptops_and_network_clients"), dfT("ed.dlg.seen_by_your_router_not_installed"))}
        ${sw("skipNoArea", dfT("ed.dlg.devices_without_an_area"), dfT("ed.dlg.no_home_assistant_area_assigned"))}
        ${sw("skipUnavailable", dfT("ed.dlg.unavailable_devices"), dfT("ed.dlg.devices_that_are_currently_unavailable"))}
        ${sw("skipHidden", dfT("ed.dlg.hidden_devices"), dfT("ed.dlg.all_associated_entities_are_hidden_in"))}</div>
      ${ints.length ? `<div class="incsec"><div class="inch"><button class="inch tog intog" data-act="setupints" aria-expanded="${intsOpen}"><ha-icon icon="mdi:puzzle-outline"></ha-icon><h3>${dfH("ed.dlg.integrations")}</h3></button>${this._selTools(f.ints.filter((i) => ints.some(([x]) => x === i)).length, ints.length, "setupall", "setupnone", `data-key="ints"`)}<button class="small inchev" data-act="setupints" aria-expanded="${intsOpen}" aria-label="${intsOpen ? dfH("ed.dlg.hide_integrations") : dfH("ed.dlg.show_integrations")}">${SVG.down}</button></div>
        ${intsOpen ? `<div class="incchips">${ints.map(ichip).join("")}</div>` : ""}</div>` : ""}
      <div class="incsec">${secHead("mdi:counter", dfT("ed.dlg.your_device_selection"), `<span class="incn">${dfH("ed.dlg.devices", { n: devs.length })}</span>`)}
        <div class="incsum" aria-live="polite"><div class="inct ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon><b>${included}</b><small>${dfH("ed.dlg.included_devices")}</small></div><div class="inct"><ha-icon icon="mdi:eye-off-outline"></ha-icon><b>${skippedAfter}</b><small>${dfH("ed.side.skipped_devices")}</small></div></div>
        <div class="incbar"><i style="width:${pct}%"></i></div>
        ${again && back ? sw("restore", dfT("ed.dlg.also_bring_back_skipped_devices_that", { back }), dfT("ed.dlg.off_only_more_devices_are_skipped")) : ""}
        <p class="incwhat">${what}</p></div>
      <div class="acts incacts">${this._isRecommended(f) ? `<span class="recok" title="${esc(REC_TIP())}">${dfH("ed.dlg.recommended_settings")}</span>` : `<button class="link" data-act="setupdef" title="${esc(REC_TIP())}">${dfH("ed.dlg.use_recommended_settings")}</button>`}<span style="flex:1"></span>${again ? `<button class="btn" data-act="dlgx">${dfH("ed.dlg.cancel")}</button><button class="btn primary" data-act="setupapply" ${willSkip || restore || changed ? "" : "disabled"}>${dfH("ed.dlg.apply_selection")}</button>` : `<button class="btn primary" data-act="setupdone">${dfH("ed.dlg.continue")}</button>`}</div>`;
    return again
      ? `<div class="modal" data-act="modalbg"><div class="dialog stickyacts incdlg" role="dialog" aria-modal="true" aria-label="${dfH("ed.g.device_inclusion")}">${inner}</div></div>`
      : `<div class="welcome"><div class="dialog stickyacts incdlg">${inner}</div></div>`;
  },

  /** Ids placed on any plan (this one as edited, the others as saved). */
  _placedAnywhere() {
    const ids = new Set(Object.keys((this.work && this.work.positions) || {}));
    for (const p of this.plans) for (const k of Object.keys(p.positions || {})) ids.add(k);
    return ids;
  },

  /** 0.14.9.10: does the screen show the recommended choice? (then "✓ Recommended settings", no button) */
  _isRecommended(f) {
    const d = this._setupDefaults();
    const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
    const allInts = [...new Set(this.devices.map((x) => x.integration).filter(Boolean))];
    return same(f.groups, d.groups) && CONN_ORDER.every((c) => f.conns.includes(c)) && (!f.ints || allInts.every((i) => f.ints.includes(i)))
      && ["skipVirtual", "skipClients", "skipNoArea", "skipUnavailable", "skipHidden"].every((k) => !!f[k]) && !f.restore;
  },

  /** 0.15.9: Device inclusion is a rule that lasts (rule 13). What is saved is what is unticked, so a category, a
   *  connection type or an integration that appears later counts as ticked. "cats" says the same categories in the
   *  backend's names, for the notification about new devices. */
  _ruleOf(f) {
    const heads = WHAT.map(([h]) => h);
    const catHead = (c) => (WHAT.find(([, o]) => o.some(([k]) => k === `${c}:`)) || WHAT.find(([, o]) => o.some(([k]) => k.startsWith(`${c}:`))) || WHAT[WHAT.length - 1])[0];
    const groups = heads.filter((h) => !f.groups.includes(h));
    const auto = {};
    for (const k of ["skipVirtual", "skipClients", "skipNoArea", "skipUnavailable", "skipHidden"]) auto[k] = !!f[k];
    return {
      groups,
      conns: CONN_ORDER.filter((c) => !f.conns.includes(c)),
      ints: f.ints ? ((this._setupOpts || {}).ints || []).filter((i) => !f.ints.includes(i)) : f.intsOff || [],
      cats: [...new Set(WHAT.flatMap(([, o]) => o.map(([k]) => k.split(":")[0])))].filter((c) => groups.includes(catHead(c))),
      auto,
    };
  },

  /** The dialog's choices from the saved rule: as they were left. */
  _setupFromRule(r) {
    return { conns: CONN_ORDER.filter((c) => !(r.conns || []).includes(c)), groups: WHAT.map(([h]) => h).filter((h) => !(r.groups || []).includes(h)), ints: null, intsOff: r.ints || [], ...this._setupAuto(), ...(r.auto || {}) };
  },

  _setupAuto() {
    return { skipVirtual: true, skipClients: true, skipNoArea: true, skipUnavailable: true, skipHidden: true };
  },

  async _saveRule(rule) {
    try {
      this.inclusion = (await this._ws("setup/rule", { rule })).inclusion || rule;
    } catch (err) {
      this._saveError(err);
    }
  },

  /** A device of a kind that is unticked in Device inclusion (category, connection type or integration). */
  _ruleOff(d) {
    const r = this.inclusion;
    if (!r || d.virtual || (d.loose && !d.physical)) return false;
    if (!d.loose && (d.conns.length ? d.conns : ["other"]).every((c) => (r.conns || []).includes(c))) return true;
    return (!!d.integration && (r.ints || []).includes(d.integration)) || (r.groups || []).includes(this._whatHead(d));
  },

  /** Devices added to Home Assistant later: one of an unticked kind is skipped by itself, without a "New" mark.
   *  Never a device on a plan, and never one the Editor has listed before (so Restore lasts). */
  _ruleSkipNew() {
    if (!this.setupDone || !this.inclusion) return;
    this._headCache = null;
    const placed = this._placedAnywhere();
    const ids = this.devices.filter((d) => !this.seen.has(d.id) && !this.skipped.has(d.id) && !placed.has(d.id) && !d.split && this._ruleOff(d)).map((d) => d.id);
    if (!ids.length) return;
    for (const id of ids) { this.skipped.add(id); this.seen.add(id); }
    this._ws("devices/skip", { device_ids: ids, skipped: true }).catch((e) => this._saveError(e));
  },

  _setupDefaults() {
    const conns = CONN_ORDER.slice();
    const groups = WHAT.map(([h]) => h).filter((h) => ![dfT("ed.dlg.media"), dfT("ed.dlg.other")].includes(h));
    return { conns, groups, ints: null, ...this._setupAuto() };
  },

  _setupKeep(d, f) {
    if (d.loose && !d.physical) return false;
    if (d.virtual && f.skipVirtual) return false;
    if (d.net_client && f.skipClients) return false;
    if (f.ints && d.integration && !d.virtual && !f.ints.includes(d.integration)) return false;
    if (!d.area_id && f.skipNoArea) return false;
    if (d.unavailable && f.skipUnavailable) return false;
    if (d.all_hidden && f.skipHidden) return false;
    if (!d.virtual && !d.loose && !(d.conns.length ? d.conns : ["other"]).some((c) => f.conns.includes(c))) return false;
    if (!f.groups.includes(this._whatHead(d))) return false;
    return true;
  },
});
