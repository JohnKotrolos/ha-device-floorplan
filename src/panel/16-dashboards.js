import { dfClock, dfH, dfT } from "./../i18n/i18n.js";
import { PLAN_SETTINGS, PLAN_WORK } from "./00-head.js";
import { CONN, CONN_ORDER, GROUPS, VERSION, clone, download, errText, esc, lsSet, signUrl } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  async _dashboards() {
    let list = [];
    try {
      list = await this._hass.callWS({ type: "lovelace/dashboards/list" });
    } catch (_e) {
      list = [];
    }
    return [{ key: "", url_path: null, title: dfT("ed.dash.overview"), mode: "storage" }]
      .concat(list.map((d) => ({ key: d.url_path, url_path: d.url_path, title: d.title || d.url_path, mode: d.mode, icon: d.icon, id: d.id, side: d.show_in_sidebar !== false, admin: !!d.require_admin })))
      .concat([{ key: "__new", url_path: null, title: `+ ${dfT("ed.dash.new_dashboard")}`, mode: "new" }]);
  },

  _dashPath(dash, view, index) {
    return `/${dash.url_path || "lovelace"}/${view && view.path ? view.path : index}`;
  },

  /** What the Dashboards dialog is about. A plan of a finished property: the property
   * (named after the property on the site plan, after the floor elsewhere); any other plan: that plan alone.
   * groups: [{label, plans}] (the site plan, the House, each building), plans: all of them in that order. */
  _dashScope(p = this._plan()) {
    const pr = this.property;
    if (!p) return { key: "none", name: "", icon: "mdi:floor-plan", prop: false, plans: [], groups: [], focus: null };
    const site = pr && pr.done ? this.plans.find((x) => x.id === pr.site_plan) : null;
    if (!site || !(p.id === site.id || this._inHouse(p) || this._linkedOf(p))) {
      return { key: p.id, name: p.name, icon: p.kind === "view" ? "mdi:map-outline" : "mdi:floor-plan", prop: false, plans: [p], groups: [{ label: "", plans: [p] }], focus: p.id };
    }
    const lv = (a, b) => (b.level ?? 0) - (a.level ?? 0);
    const groups = [{ label: "", plans: [site] }, { label: this._houseName(), house: true, plans: this.plans.filter((x) => this._inHouse(x)).sort(lv) }];
    for (const g of this._buildings()) groups.push({ label: g.name, plans: g.plans });
    const plans = groups.flatMap((g) => g.plans);
    const onSite = p.id === site.id;
    return { key: `prop_${site.id}`, name: onSite ? pr.name || site.name : p.name, sub: onSite ? "" : dfT("ed.dash.in", { name: pr.name || site.name }), icon: onSite ? "dfp:property" : this._linkedOf(p) ? "mdi:office-building-outline" : "mdi:home-outline", prop: true, plans, groups, focus: p.id };
  },

  /** Every Device Floorplan card on the user's dashboards (cached a minute), one entry each:
   * {kind: "card" | "mobilecard" | "mobiledash" | "chip", mobile, dash {key, url_path, title, icon, id, mode}, title,
   *  view (its title), vi, loc (the card's place in the view), path, plans (ids or names; null = the mobile card's own
   *  choice), whole (the card follows the whole property), yaml (read only), cfg (the card as stored)}. */
  async _dashIndex(force = false) {
    if (!force && this._dIdx && Date.now() - this._dIdx.t < 60000) return this._dIdx.v;
    const KIND = { "custom:device-floorplan-card": "card", "custom:device-floorplan-mobile": "mobilecard", "custom:device-floorplan-chip": "chip" };
    const out = [];
    for (const dash of await this._dashboards()) {
      if (dash.mode === "new") continue;
      const cfg = await this._hass.callWS({ type: "lovelace/config", ...(dash.url_path ? { url_path: dash.url_path } : {}) }).catch(() => null);
      if (!cfg) continue;
      const yaml = dash.mode === "yaml";
      const base = { dash, title: dash.title, yaml };
      if (cfg.strategy && cfg.strategy.type === "custom:device-floorplan-mobile") {
        const st = cfg.strategy;
        out.push({ ...base, kind: "mobiledash", mobile: true, view: "", vi: 0, loc: null, path: `/${dash.url_path}/home`, plans: Array.isArray(st.plans) && st.plans.length ? st.plans : null, whole: st.property !== false && st.scope !== "selected", cfg: st });
        continue;
      }
      (cfg.views || []).forEach((v, i) => {
        const walk = (x, loc) => {
          if (!x || typeof x !== "object") return;
          if (Array.isArray(x)) return x.forEach((y, n) => walk(y, [...loc, n]));
          const kind = KIND[x.type];
          if (kind) {
            const mob = kind === "mobilecard";
            const plans = mob ? (Array.isArray(x.plans) && x.plans.length ? x.plans : null) : kind === "chip" ? [] : (Array.isArray(x.plans) && x.plans.length ? x.plans : [x.plan]).filter(Boolean);
            out.push({ ...base, kind, mobile: mob, view: v.title || v.path || dfT("ed.dash.view", { v: i + 1 }), vi: i, loc, path: this._dashPath(dash, v, i), plans, whole: x.property !== false && x.scope !== "selected", cfg: x });
            return;
          }
          for (const [k, y] of Object.entries(x)) if (y && typeof y === "object") walk(y, [...loc, k]);
        };
        walk(v, []);
      });
    }
    this._dIdx = { t: Date.now(), v: out };
    return out;
  },

  /** Does a dashboard entry show (part of) the scope? A property: a card with any of its plans (its buildings and
   *  floors too); else the scope's plan itself. Chips show no plan. */
  _dashCovers(e, sc) {
    if (e.kind === "chip") return false;
    if (!e.plans) return true;
    const has = (p) => e.plans.includes(p.id) || e.plans.includes(p.name);
    if (sc.prop) return sc.plans.some(has); // CD51: any plan of the property, whole or selected
    return sc.plans.some((p) => p.id === sc.focus && has(p));
  },

  /** Is the scope on a dashboard yet? (the button: I'm ready / Dashboards). Loads the index
   * in the background the first time. */
  _dashHas() {
    if (!this._dIdx && !this._dIdxBusy && this._hass) {
      this._dIdxBusy = true;
      this._dashIndex().catch(() => null).then(() => {
        this._dIdxBusy = false;
        this._render();
      });
    }
    if (!this._dIdx) return false;
    const sc = this._dashScope();
    return this._dIdx.v.some((e) => this._dashCovers(e, sc));
  },

  /** The index entries of the scope (cards that show it, and the chips on those dashboards), as the window lists them. */
  _dashMine(idx, sc = this._dashScope()) {
    return idx.filter((e) => this._dashCovers(e, sc) || (e.kind === "chip" && idx.some((x) => x.dash.key === e.dash.key && this._dashCovers(x, sc))));
  },

  /** CD54: "N dashboards · N cards" of the scope, or null while the dashboards are being read. */
  _dashCountText() {
    if (!this._dIdx) {
      this._dashHas();
      return null;
    }
    const cards = this._dashMine(this._dIdx.v).filter((e) => e.kind !== "chip");
    const nd = new Set(cards.map((e) => e.dash.key || "")).size;
    return cards.length ? dfT("ed.dlg.dashboards_2", { n: nd, count: dfT("ed.dash.cards", { n: cards.length }) }) : dfT("ed.dash.not_on_a_dashboard_yet");
  },

  // ---------------------------------------------------------------- CD53: a dashboard's gear
  /** The dashboard's settings: name, icon, Show in HA sidebar, Delete dashboard. */
  async _dashSetOpen(key) {
    const dlg = this.s.dialog;
    const e = ((dlg && dlg.idx) || []).find((x) => (x.dash.key || "") === key);
    if (!e || !e.dash.id) return;
    const dash = e.dash;
    // John 24 Dec 23:50: a mobile dashboard's Settings from is in its gear (its only card is the dashboard).
    const mob = e.kind === "mobiledash" ? e : null;
    this.s.dialog = { type: "dbset", dash, name: dash.title, icon: dash.icon || "mdi:view-dashboard-outline", side: dash.side !== false, ret: dlg, others: null, mob, pick: mob ? (mob.cfg && mob.cfg.source) || "" : "", cards: mob ? (dlg && dlg.fpc) || null : null };
    if (mob && !this.s.dialog.cards) {
      const fpc = await this._floorplanCards(await this._dashboards()).catch(() => []);
      if (dlg) dlg.fpc = fpc;
      if (this.s.dialog && this.s.dialog.type === "dbset") this.s.dialog.cards = fpc;
    }
    this._render();
    // How many cards that are not Device Floorplan's would go with the dashboard (said before deleting).
    try {
      const cfg = await this._hass.callWS({ type: "lovelace/config", url_path: dash.url_path });
      let n = 0;
      // Cards that are not Device Floorplan's; stacks, grids and sections are counted by what they hold.
      const box = (t) => /(^|-)stack$|^grid$|^conditional$/.test(t);
      const walk = (x) => {
        if (!x || typeof x !== "object") return;
        if (Array.isArray(x)) return x.forEach(walk);
        const t = typeof x.type === "string" ? x.type : "";
        if (t.startsWith("custom:device-floorplan")) return;
        if (t && !box(t)) n++;
        else for (const y of Object.values(x)) if (y && typeof y === "object") walk(y);
      };
      if (cfg && !cfg.strategy) (cfg.views || []).forEach((v) => walk(v.sections || v.cards || []));
      if (this.s.dialog && this.s.dialog.type === "dbset") this.s.dialog.others = n;
    } catch (_e) {
      if (this.s.dialog && this.s.dialog.type === "dbset") this.s.dialog.others = 0;
    }
    this._render();
  },

  async _dashSetSave() {
    const d = this.s.dialog;
    const name = String(d.name || "").trim();
    if (!name) {
      d.err = dfT("ed.dash.give_the_dashboard_a_name");
      return this._render();
    }
    Object.assign(d, { busy: true, err: null });
    this._render();
    try {
      await this._hass.callWS({ type: "lovelace/dashboards/update", dashboard_id: d.dash.id, title: name, icon: d.icon || null, show_in_sidebar: !!d.side, require_admin: !!d.dash.admin });
      // Settings from is written only when another card was picked than the one it uses now.
      const was = d.mob ? this._dashSrcKey((d.mob.cfg && d.mob.cfg.source) || "", d.cards) : "";
      if (d.mob && d.pick && d.pick !== was) {
        // Read again first: nothing is saved over a change made meanwhile (CD50).
        const cfg = await this._hass.callWS({ type: "lovelace/config", url_path: d.dash.url_path });
        if (!cfg || JSON.stringify(cfg.strategy) !== JSON.stringify(d.mob.cfg)) throw new Error(dfT("ed.dash.this_dashboard_changed_since_the_list"));
        if (d.pick) cfg.strategy.source = d.pick;
        else delete cfg.strategy.source;
        await this._hass.callWS({ type: "lovelace/config/save", url_path: d.dash.url_path, config: cfg });
      }
      return this._dashBack(dfT("ed.dash.saved", { name }));
    } catch (err) {
      Object.assign(d, { busy: false, err: errText(err) });
      return this._render();
    }
  },

  async _dashSetDelete() {
    const d = this.s.dialog;
    if (!d.sure) {
      d.sure = true;
      return this._render();
    }
    Object.assign(d, { busy: true, err: null });
    this._render();
    try {
      await this._hass.callWS({ type: "lovelace/dashboards/delete", dashboard_id: d.dash.id });
      return this._dashBack(dfT("ed.dash.deleted", { title: d.dash.title }));
    } catch (err) {
      Object.assign(d, { busy: false, err: errText(err) });
      return this._render();
    }
  },

  // ---------------------------------------------------------------- CD53: a mobile card's "Settings from"
  /** John 25 Dec 11:03: no "The first Floorplan card found" choice. The card a list starts on: the saved choice, else the
   *  card the mobile uses now (the first one, as the mobile card finds it); "" when there is no Floorplan card. */
  _dashSrcKey(want, cards) {
    if (!cards || !cards.length) return "";
    return want && cards.some((c) => c.key === want) ? want : cards[0].key;
  },

  /** The Floorplan card a mobile card or dashboard takes its settings from: its own choice, else the first found. */
  _dashSource(e, fpc) {
    if (!fpc) return null;
    const want = (e.cfg && e.cfg.source) || "";
    const hit = want ? fpc.find((c) => c.key === want) : null;
    return { want, hit: hit || fpc[0] || null, first: !hit };
  },

  async _dashSourceOpen(e) {
    const ret = this.s.dialog;
    this.s.dialog = { type: "dbsrc", e, ret, pick: (e.cfg && e.cfg.source) || "", cards: (ret && ret.fpc) || null };
    this._render();
    if (!this.s.dialog.cards) {
      const fpc = await this._floorplanCards(await this._dashboards()).catch(() => []);
      if (ret) ret.fpc = fpc;
      if (this.s.dialog && this.s.dialog.type === "dbsrc") this.s.dialog.cards = fpc;
      this._render();
    }
  },

  async _dashSourceSave() {
    const d = this.s.dialog;
    const v = d.pick || "";
    await this._dashWrite(d.e, (cfg, parent, key, cur) => {
      if (v) cur.source = v;
      else delete cur.source;
    });
  },


  /** 0.15 #8: one dialog for both ways in (I'm ready → Add to dashboard, ⋮ → Create a new dashboard): which plans
   *  the card shows, and for a new dashboard its name, icon and sidebar. */
  async _openAddDash(from = null, fresh = false, scoped = null) {
    await this._flushSave();
    this.s.menu = null;
    const p = this._plan();
    // The plan open in the Editor; a floor brings all floors along (a separate view stays on its own).
    // From the Dashboards dialog, its scope (a property: all its plans, site plan first).
    const plans = scoped || (p && p.kind !== "view" ? this.plans.filter((x) => x.kind !== "view").map((x) => x.id) : p ? [p.id] : this.plans.map((x) => x.id));
    const P = this._dashProp(); // #9: with a property the whole property is the default
    this.s.dialog = { type: "adddash", where: "new", key: "", from, plans, ordered: !!scoped, scope: P ? "prop" : "sel", icon: P || (scoped && this._dashScope().prop) ? "dfp:property" : "mdi:floor-plan", sidebar: true };
    this._render();
    const dashboards = await this._dashboards();
    if (!this.s.dialog || this.s.dialog.type !== "adddash") return;
    this.s.dialog.dashboards = dashboards;
    this.s.dialog.name = this._dashName();
    // 0.15 step 2 (Build A b): "Look and settings from" an existing Floorplan card (loaded in the background).
    this._hass.callWS({ type: "lovelace/dashboards/list" }).catch(() => []).then((list) => this._floorplanCards(list || [])).then((cards) => {
      const dd = this.s.dialog;
      if (dd && dd.type === "adddash") {
        dd.srcCards = cards;
        this._render();
      }
    }).catch(() => {});
    if (fresh) return this._loadDashCfg("__new");
    await this._loadDashCfg("");
    // Overview is often generated automatically by HA: then offer a new dashboard instead.
    const d = this.s.dialog;
    if (d && d.type === "adddash" && d.cfgError) {
      await this._loadDashCfg("__new");
      d.note = dfT("ed.dash.your_overview_is_generated_automatically_by");
      this._render();
    }
  },

  async _loadDashCfg(key) {
    const d = this.s.dialog;
    const dash = d.dashboards.find((x) => x.key === key) || d.dashboards[0];
    Object.assign(d, { key: dash.key, config: null, cfgError: null, err: null, note: null });
    this._render();
    if (dash.mode === "new") {
      Object.assign(d, { config: { views: [] }, where: "new" });
      return this._render();
    }
    if (dash.mode === "yaml") {
      d.cfgError = dfT("ed.dash.this_dashboard_is_managed_in_yaml");
      return this._render();
    }
    try {
      const cfg = await this._hass.callWS({ type: "lovelace/config", url_path: dash.url_path });
      if (!cfg || cfg.strategy) d.cfgError = dfT("ed.dash.home_assistant_generates_this_dashboard_auto");
      else d.config = cfg;
    } catch (err) {
      d.cfgError = err && err.code === "config_not_found" ? dfT("ed.dash.home_assistant_generates_this_dashboard_auto") : dfT("ed.dash.could_not_open_this_dashboard", { errtext: errText(err) });
    }
    d.view = this._firstFreeView();
    this._render();
  },

  /** A new dashboard's name: the plan's when the card shows one plan, else "Floorplan"; never one already used. */
  /** The property a dashboard can show whole (its site plan and groups), else null. */
  _dashProp() {
    const pr = this.property;
    const site = pr && pr.done ? this.plans.find((x) => x.id === pr.site_plan) : null;
    if (!site) return null;
    const sc = this._dashScope(site);
    const ids = new Set(sc.plans.map((x) => x.id));
    const floors = sc.groups.filter((g) => g.house).reduce((n, g) => n + g.plans.length, 0);
    const blds = sc.groups.filter((g) => g.label && !g.house).map((g) => g.label);
    return { name: pr.name || site.name, site, groups: sc.groups, ids, sub: [dfT("ed.dlg.site_plan"), dfT("ed.dash.floors", { housename: this._houseName(), n: floors }), ...blds].join(", ") };
  },

  /** #9: "What should the dashboard include?": the whole property (it follows the property) or only the plans ticked
   *  (grouped like the property). Without a property: the plan list as before. */
  _dashScopeHtml(d) {
    const P = this._dashProp();
    const tick = (x, icon) => `<label class="dsrow"><input type="checkbox" data-act="dashplan" value="${esc(x.id)}" ${d.plans.includes(x.id) ? "checked" : ""}><ha-icon icon="${icon}"></ha-icon>${esc(x.name)}</label>`;
    if (!P) return this.plans.length > 1 ? `<div class="f"><span>${dfH("ed.dash.plans_on_the_card")}</span><div class="dsflat">${this.plans.map((x) => tick(x, x.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline")).join("")}</div></div>` : "";
    const opt = (k, icon, title, sub, extra = "") => `<label class="pachoice dsopt ${d.scope === k ? "on" : ""}"><input type="radio" name="dscope" data-act="dashscope" value="${k}" ${d.scope === k ? "checked" : ""}><ha-icon class="dsic" icon="${icon}"></ha-icon><span><b>${title}</b><small>${sub}</small>${extra}</span></label>`;
    let list = "";
    if (d.scope === "sel") {
      const grp = (title, rows) => (rows ? `<div class="dsgrp"><span class="ash">${esc(title)}</span>${rows}</div>` : "");
      const ic = (g, x) => (x.id === P.site.id ? "mdi:map-outline" : g.house ? "mdi:home-outline" : "mdi:office-building-outline");
      const others = this.plans.filter((x) => !P.ids.has(x.id));
      list = `<div class="dslist">${grp(P.name, P.groups.map((g) => g.plans.map((x) => tick(x, ic(g, x))).join("")).join(""))}${grp(dfT("ed.dash.other_plans"), others.map((x) => tick(x, x.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline")).join(""))}</div>`;
    }
    return `<div class="f"><span class="dshd">${dfH("ed.dash.what_should_the_dashboard_include")}</span>
      ${opt("prop", "dfp:property", dfT("ed.dash.the_whole_property", { name: esc(P.name) }), esc(P.sub), `<small class="dsfollow"><ha-icon icon="mdi:sync"></ha-icon>${dfH("ed.dash.automatically_follows_changes_to_your_proper")}</small>`)}
      ${opt("sel", "mdi:format-list-checks", dfT("ed.dash.only_selected_plans"), dfT("ed.dash.choose_exactly_which_floorplans_appear_on"))}${list}</div>`;
  },

  /** #9: what the card / mobile strategy gets for the scope chosen. */
  _dashPlansCfg(d, ids) {
    const P = this._dashProp();
    if (P && d.scope === "prop") return { plan: P.site.id };
    const base = ids.length > 1 ? { plans: ids } : { plan: ids[0] };
    return P ? { ...base, property: false } : base;
  },

  _dashName() {
    const d = this.s.dialog;
    const P = d.scope === "prop" && this._dashProp();
    const one = !P && d.plans.length === 1 && this.plans.find((x) => x.id === d.plans[0]);
    const base = P ? P.name : one ? one.name : dfT("ed.dash.floorplan");
    const taken = new Set((d.dashboards || []).map((x) => String(x.title).toLowerCase()));
    let name = base;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
    return name;
  },

  _firstFreeView() {
    const d = this.s.dialog;
    const views = (d && d.config && d.config.views) || [];
    const i = views.findIndex((v) => v.type !== "panel");
    return i < 0 ? 0 : i;
  },

  async _addToDashboard() {
    const d = this.s.dialog;
    const plan = this._plan();
    const dash = d.dashboards.find((x) => x.key === d.key);
    const nameEl = this.shadowRoot.querySelector('[data-act="dashname"]');
    if (nameEl) d.name = nameEl.value;
    const iconEl = this.shadowRoot.querySelector('[data-act="dashicon"]');
    if (iconEl && iconEl.value.trim()) d.icon = iconEl.value.trim();
    const cfg = clone(d.config);
    cfg.views = cfg.views || [];
    // In the plans' own order; a scope from the Dashboards dialog keeps its order (site plan first).
    const ids = d.ordered ? d.plans.filter((id) => this.plans.some((x) => x.id === id)) : this.plans.map((x) => x.id).filter((id) => d.plans.includes(id));
    if (!ids.length && d.scope !== "prop") {
      d.err = dfT("ed.dash.tick_at_least_one_plan");
      return this._render();
    }
    // The chosen card's look and settings come along; never its plans, its id or where it sat in its view.
    const src = d.src && (d.srcCards || []).find((x) => x.key === d.src);
    const { type: _t, plan: _p, plans: _ps, card_id: _c, grid_options: _g, view_layout: _v, ...look } = (src && src.cfg) || {};
    const card = { type: "custom:device-floorplan-card", ...look, live: { openings_as: "realistic", ...(look.live || {}) }, ...this._dashPlansCfg(d, ids) }; // ST-1: new cards Realistic
    const viewName = d.scope !== "prop" && ids.length === 1 ? (this.plans.find((x) => x.id === ids[0]) || plan).name : d.name || dfT("ed.dash.floorplan");
    const title = (d.name || "").trim() || dfT("ed.dash.floorplan");
    let index;
    let urlPath = dash.url_path;
    if (dash.mode === "new") {
      const existing = new Set(d.dashboards.map((x) => x.url_path).filter(Boolean));
      const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "floorplan";
      const base = `floorplan-${slug}`.replace(/^floorplan-floorplan$/, "home-floorplan"); // HA wants a "-" in the address
      urlPath = base;
      for (let n = 2; existing.has(urlPath); n++) urlPath = `${base}-${n}`;
    }
    if (d.where === "view") {
      index = Number(d.view) || 0;
      const view = cfg.views[index];
      if (!view || view.type === "panel") {
        d.err = dfT("ed.dash.choose_a_view_that_is_not");
        return this._render();
      }
      if (view.type === "sections" || Array.isArray(view.sections)) {
        view.sections = view.sections || [];
        if (!view.sections.length) view.sections.push({ type: "grid", cards: [] });
        const sec = view.sections[view.sections.length - 1];
        sec.cards = sec.cards || [];
        sec.cards.push({ ...card, grid_options: { columns: "full" } });
      } else {
        view.cards = view.cards || [];
        view.cards.push(card);
      }
    } else {
      const used = new Set(cfg.views.map((v) => v.path));
      const pid = ids.length === 1 ? ids[0] : "plans";
      let path = `floorplan-${pid}`.replace(/_/g, "-");
      for (let n = 2; used.has(path); n++) path = `floorplan-${pid}-${n}`.replace(/_/g, "-");
      // No icon: HA then shows the title, so several floor views can be told apart.
      cfg.views.push({ title: viewName, path, type: "panel", cards: [card] });
      index = cfg.views.length - 1;
    }
    d.busy = true;
    this._render();
    try {
      if (dash.mode === "new") {
        await this._hass.callWS({ type: "lovelace/dashboards/create", url_path: urlPath, title, icon: d.icon || "mdi:floor-plan", mode: "storage", show_in_sidebar: d.sidebar !== false, require_admin: false });
      }
      await this._hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config: cfg });
      const target = { ...dash, url_path: urlPath, title: dash.mode === "new" ? title : dash.title };
      const view = cfg.views[index];
      this.s.dialog = {
        type: "added",
        title: target.title,
        path: this._dashPath(target, view, index),
        view: view.title || view.path || dfT("ed.dash.view", { v: index + 1 }),
        viewNew: d.where !== "view",
        newDash: dash.mode === "new",
      };
      lsSet(`readysnap_${this._dashScope().key}`, this._readySnap());
      this._dIdx = null; // the dashboards changed
      this._render();
    } catch (err) {
      d.busy = false;
      d.err = errText(err);
      this._render();
    }
  },

  // ---------------------------------------------------------------- Dashboards dialog: manage the cards (CD50)
  /** The words for a card's kind. */
  _dashKind(e) {
    return { card: dfT("ed.dlg.floorplan_card"), mobilecard: dfT("ed.dlg.mobile_card"), mobiledash: dfT("ed.dlg.mobile_dashboard"), chip: dfT("ed.dash.chip") }[e.kind] || dfT("ed.dash.card");
  },

  /** What an entry shows, in words. A mobile card without plans: its own choice (the property, else every floor). */
  _dashShows(e) {
    if (e.kind === "card") return this._cardShows(e.cfg);
    const P = this._dashProp();
    if (!e.plans) return P && e.whole ? dfT("ed.dash.whole_property", { name: P.name }) : dfT("ed.side.all_floors");
    const x = e.whole ? { ...e.cfg, plans: e.plans } : { ...e.cfg, plans: e.plans, property: false };
    return this._cardShows(x);
  },

  /** Edit: which plans a card shows, with the same choice as Add to dashboard. */
  _dashEditOpen(e) {
    const P = this._dashProp();
    const ids = (e.plans || this.plans.map((x) => x.id)).map((v) => (this.plans.find((q) => q.id === v || q.name === v) || {}).id).filter(Boolean);
    const inP = P && ids.some((id) => P.ids.has(id));
    this.s.dialog = { type: "dbedit", e, scope: P && e.whole && (inP || !e.plans) ? "prop" : "sel", plans: ids, ret: this.s.dialog };
    this._render();
  },

  /** Reads the dashboard again, finds the card where the list saw it (unchanged), lets fn change the config, saves.
   *  A dashboard changed meanwhile is never overwritten. */
  async _dashWrite(e, fn) {
    const d = this.s.dialog;
    Object.assign(d, { busy: true, err: null });
    this._render();
    try {
      const cfg = await this._hass.callWS({ type: "lovelace/config", ...(e.dash.url_path ? { url_path: e.dash.url_path } : {}) });
      let parent = null;
      let key = null;
      let cur;
      if (e.kind === "mobiledash") cur = cfg && cfg.strategy;
      else {
        cur = cfg && cfg.views && cfg.views[e.vi];
        for (const k of e.loc) {
          parent = cur;
          key = k;
          cur = cur && cur[k];
        }
      }
      if (!cur || JSON.stringify(cur) !== JSON.stringify(e.cfg)) throw new Error(dfT("ed.dash.this_dashboard_changed_since_the_list_2"));
      fn(cfg, parent, key, cur);
      await this._hass.callWS({ type: "lovelace/config/save", ...(e.dash.url_path ? { url_path: e.dash.url_path } : {}), config: cfg });
      await this._dashBack(e.kind === "mobiledash" ? dfT("ed.dash.saved_2", { title: e.title }) : dfT("ed.dash.saved_3", { title: e.title, view: e.view }));
    } catch (err) {
      const stale = err && /changed since/.test(err.message || "");
      Object.assign(d, { busy: false, err: errText(err) });
      if (stale) this._dIdx = null;
      this._render();
    }
  },

  /** Back to the Dashboards dialog with the list read again. */
  async _dashBack(msg) {
    this._dIdx = null;
    const ret = this.s.dialog && this.s.dialog.ret;
    this.s.dialog = ret || null;
    if (ret) ret.idx = undefined;
    this._render();
    if (msg) this._toast(msg, false);
    const idx = await this._dashIndex(true).catch(() => []);
    if (this.s.dialog && this.s.dialog.type === "ready") {
      this.s.dialog.idx = idx;
      this._render();
    }
  },

  async _dashEditSave() {
    const d = this.s.dialog;
    const e = d.e;
    const P = this._dashProp();
    const ids = this.plans.map((x) => x.id).filter((id) => d.plans.includes(id));
    if (!ids.length && d.scope !== "prop") {
      d.err = dfT("ed.dash.tick_at_least_one_plan");
      return this._render();
    }
    const strip = (c) => {
      for (const k of ["plan", "plans", "property", "scope"]) delete c[k];
    };
    await this._dashWrite(e, (cfg, parent, key, cur) => {
      strip(cur);
      if (e.kind === "card") Object.assign(cur, this._dashPlansCfg(d, ids));
      else if (d.scope !== "prop") Object.assign(cur, { plans: ids, ...(P ? { scope: "selected" } : {}) });
    });
  },

  /** Remove: a card leaves its view (a full-width view with nothing else goes with it); a mobile dashboard is deleted. */
  _dashRemoveOpen(e) {
    this.s.dialog = { type: "dbremove", e, ret: this.s.dialog };
    this._render();
  },

  /** A full-width view that holds only this card. */
  _dashLoneView(e) {
    return e.kind !== "mobiledash" && e.loc && e.loc.length === 2 && e.loc[0] === "cards";
  },

  async _dashRemove() {
    const d = this.s.dialog;
    const e = d.e;
    if (e.kind === "mobiledash") {
      Object.assign(d, { busy: true, err: null });
      this._render();
      try {
        await this._hass.callWS({ type: "lovelace/dashboards/delete", dashboard_id: e.dash.id });
        return this._dashBack(dfT("ed.dash.deleted", { title: e.title }));
      } catch (err) {
        Object.assign(d, { busy: false, err: errText(err) });
        return this._render();
      }
    }
    await this._dashWrite(e, (cfg, parent, key) => {
      parent.splice(key, 1);
      const v = cfg.views[e.vi];
      if (v.type === "panel" && !(v.cards || []).length && !(v.sections || []).length) cfg.views.splice(e.vi, 1);
    });
  },

  // ---------------------------------------------------------------- #98: ⋮ → Create a new (mobile) dashboard
  /** The Floorplan cards on the user's dashboards, keyed as the mobile card's "Settings from" (same format). */
  async _floorplanCards(dashboards) {
    const out = [];
    for (const bd of [{ url_path: null, title: dfT("ed.dash.overview") }, ...dashboards.filter((d) => d.url_path)]) {
      const cfg = await this._hass.callWS({ type: "lovelace/config", ...(bd.url_path ? { url_path: bd.url_path } : {}) }).catch(() => null);
      if (!cfg || !Array.isArray(cfg.views)) continue;
      let n = 0;
      cfg.views.forEach((v, vi) => {
        const walk = (x) => {
          if (!x || typeof x !== "object") return;
          if (Array.isArray(x)) return x.forEach(walk);
          if (x.type === "custom:device-floorplan-card") {
            const id = x.card_id ? `id:${x.card_id}` : `n:${n}`;
            n += 1;
            out.push({ key: `${bd.url_path || ""}|${id}`, label: `${bd.title || bd.url_path || dfT("ed.dash.overview")} › ${v.title || v.path || vi + 1} · ${this._cardShows(x)}`, short: `${bd.title || bd.url_path || dfT("ed.dash.overview")} › ${v.title || v.path || vi + 1}`, path: `/${bd.url_path || "lovelace"}/${v.path || vi}`, cfg: x });
            return;
          }
          for (const y of Object.values(x)) if (y && typeof y === "object") walk(y);
        };
        walk(v);
      });
    }
    // Two entries that read the same are numbered.
    const seen = {};
    for (const c of out) {
      seen[c.label] = (seen[c.label] || 0) + 1;
      if (seen[c.label] > 1) c.label += ` (${seen[c.label]})`;
    }
    return out;
  },

  /** What a Floorplan card shows, in words: "{property} (whole property)" or its plans' names. */
  _cardShows(x) {
    const ids = (Array.isArray(x.plans) && x.plans.length ? x.plans : [x.plan]).filter(Boolean);
    const pr = this.property;
    const inPr = (id) => { const p = this.plans.find((q) => q.id === id); return p && pr && (p.id === pr.site_plan || this._inHouse(p) || this._linkedOf(p)); };
    if (pr && pr.done && x.property !== false && ids.some(inPr)) return dfT("ed.dash.whole_property", { name: pr.name || this._siteName() });
    return ids.map((id) => (this.plans.find((q) => q.id === id || q.name === id) || {}).name || id).join(" + ") || dfT("ed.dash.floorplan");
  },

  async _openNewDash(mobile) {
    await this._flushSave();
    const name = mobile ? dfT("ed.dash.mobile") : dfT("ed.dash.floorplan");
    this.s.menu = null;
    const P = this._dashProp(); // #9: the same scope choice
    this.s.dialog = { type: "newdash", mobile, name: !mobile && P ? P.name : name, autoName: !mobile && P ? P.name : name, icon: mobile ? "dfp:mobile" : P ? "dfp:property" : "mdi:floor-plan", cards: null, scope: P ? "prop" : "sel", plans: this.plans.map((x) => x.id) };
    this._render();
    const list = await this._hass.callWS({ type: "lovelace/dashboards/list" }).catch(() => []);
    const d = this.s.dialog;
    if (!d || d.type !== "newdash") return;
    d.taken = new Set((list || []).map((x) => x.url_path));
    d.cards = mobile ? await this._floorplanCards(list || []) : [];
    this._render();
  },

  async _createDash() {
    const d = this.s.dialog;
    const root = this.shadowRoot;
    const val = (id) => ((root.getElementById(id) || {}).value || "").trim();
    const title = val("nd_name") || d.name;
    const icon = val("nd_icon") || d.icon;
    const source = d.mobile ? val("nd_src") : "";
    const sidebar = !!(root.getElementById("nd_side") || {}).checked;
    const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || (d.mobile ? "mobile" : "floorplan");
    let urlPath = `floorplan-${slug}`.replace(/^floorplan-floorplan$/, "home-floorplan"); // HA wants a "-" in the address
    for (let n = 2; d.taken && d.taken.has(urlPath); n++) urlPath = `floorplan-${slug}-${n}`;
    const ids = this.plans.map((p) => p.id).filter((id) => d.plans.includes(id));
    if (!ids.length && d.scope !== "prop") {
      Object.assign(d, { err: dfT("ed.dash.tick_at_least_one_plan") });
      return this._render();
    }
    const pc = this._dashPlansCfg(d, ids);
    const card = { type: "custom:device-floorplan-card", live: { openings_as: "realistic" }, ...pc }; // ST-1: new cards Realistic
    const mob = d.scope === "prop" ? {} : { plans: ids, ...(pc.property === false ? { scope: "selected" } : {}) };
    const config = d.mobile
      ? { strategy: { type: "custom:device-floorplan-mobile", ...(source ? { source } : {}), ...mob } }
      : { views: [{ title, path: "floorplan", type: "panel", cards: [card] }] };
    Object.assign(d, { busy: true, err: null });
    this._render();
    try {
      await this._hass.callWS({ type: "lovelace/dashboards/create", url_path: urlPath, title, icon, mode: "storage", show_in_sidebar: sidebar, require_admin: false });
      await this._hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config });
      this.s.dialog = { type: "newdone", mobile: d.mobile, title, path: `/${urlPath}/${d.mobile ? "home" : "floorplan"}` };
      this._dIdx = null; // the dashboards changed
    } catch (err) {
      Object.assign(d, { busy: false, err: errText(err) });
    }
    this._render();
  },

  // ---------------------------------------------------------------- export / import
  _planRows() {
    const plan = this._plan();
    const sc = this._scale();
    const rows = [];
    for (const [id, pos] of Object.entries(this.work.positions)) {
      const d = this.byId.get(id);
      rows.push({
        id,
        d,
        pos,
        xm: sc.x && plan.width ? ((pos.x / 100) * plan.width * sc.x) : null,
        ym: sc.y && plan.height ? ((pos.y / 100) * plan.height * sc.y) : null,
      });
    }
    return rows;
  },

  /** 0.14.9.10: the plan as a file (Export → JSON); also the source of Duplicate. */
  async _planJsonData() {
    const plan = this._plan();
    let image = null;
    const src = this._imgSrc(plan);
    if (src) {
      const blob = await (await fetch(src)).blob();
      image = await new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.readAsDataURL(blob);
      });
    }
    // 0.15.19 (B-1, RELEASE-RULES rule 2): the backup holds everything the plan stores: all it holds that the Editor
    // edits (PLAN_WORK, as it is now, saved or not) and its own settings (PLAN_SETTINGS), with an index of the devices
    // and rooms it names, so a restore here or on another Home Assistant can match them again
    const work = clone(Object.fromEntries(Object.keys(PLAN_WORK).map((k) => [k, this.work[k] ?? PLAN_WORK[k]])));
    // F-8 (John 14 Dec): the reading as a save sends it, so the backup holds what DF stores
    if (this.work) work.reader = clone(this._rdTidy());
    const devices = {}, areas = {};
    const note = (v) => {
      if (typeof v !== "string") return;
      const d = this.byId.get(v);
      if (d) devices[v] = { name: d.name || null, ieee: d.ieee || null, mac: d.mac || null };
      const a = this.areaById.get(v);
      if (a) areas[v] = a.name || v;
    };
    JSON.stringify(work, (k, v) => (note(k), note(v), v));
    const out = {
      format: "device_floorplan_plan",
      version: 2,
      exported: new Date().toISOString(),
      plan: { id: plan.id, name: plan.name, kind: plan.kind, floor_id: plan.floor_id, level: plan.level, width: plan.width, height: plan.height, ...Object.fromEntries(PLAN_SETTINGS.filter((k) => plan[k] !== undefined).map((k) => [k, clone(plan[k])])), work, devices, areas },
      image,
    };
    // Thermal behaviour: the kept lines of the plan's rooms (release rule 2: a backup holds everything)
    try {
      const { lines } = await this._ws("thermal/lines", { areas: Object.keys(this.work.anchors || {}) });
      if (lines && lines.length) out.thermal = lines;
    } catch (_e) { /* a backup without them */ }
    return out;
  },

  async _export(fmt) {
    const plan = this._plan();
    const slug = plan.id;
    try {
      if (fmt === "csv") {
        const q = (v) => {
          const t = v === null || v === undefined ? "" : String(v);
          return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
        };
        const head = ["name", "device_id", "area", "plan", "type", "connection", "manufacturer", "model", "x_percent", "y_percent", "x_m", "y_m", "status", "main_entity", "box_x_percent", "box_y_percent"];
        const lines = [head.join(",")];
        for (const r of this._planRows()) {
          const d = r.d || {};
          lines.push([d.name || `(${dfT("ed.dash.removed_device")})`, r.id, d.area_name, plan.name, d.category || d.group ? (GROUPS[d.category || d.group] || GROUPS.other)[0] : "", (d.conns || []).map((c) => (CONN[c] || CONN.other).label).join(" + "), d.manufacturer, d.model, r.pos.x.toFixed(2), r.pos.y.toFixed(2), r.xm != null ? r.xm.toFixed(2) : "", r.ym != null ? r.ym.toFixed(2) : "", r.pos.approx ? "approximate" : "placed", this.mainEntity[r.id] || d.main_entity || "", r.pos.box ? r.pos.box.x.toFixed(2) : "", r.pos.box ? r.pos.box.y.toFixed(2) : ""].map(q).join(","));
        }
        download(`device-floorplan-${slug}.csv`, new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" }));
      } else if (fmt === "json") {
        const out = await this._planJsonData();
        download(`device-floorplan-${slug}.json`, new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
      } else if (fmt === "propjson") {
        // 0.14.9.29: every plan of the property, each as its own plan backup, plus the property's settings.
        const ids = this.plans.filter((x) => x.id === this.property.site_plan || this._inHouse(x) || this._linkedOf(x)).map((x) => x.id);
        const back = this.s.planId;
        const plans = [];
        for (const id of ids) {
          const pl = this.plans.find((x) => x.id === id);
          if (pl && pl.image_url && !this.s.img[pl.image_url]) this.s.img[pl.image_url] = await signUrl(this._hass, pl.image_url);
          if (this.s.planId !== id) this._openPlan(id);
          plans.push(await this._planJsonData());
        }
        if (this.s.planId !== back) this._openPlan(back);
        const out = { format: "device_floorplan_property", version: 1, exported: new Date().toISOString(), property: this.property, plans };
        download(`device-floorplan-property-${slug}.json`, new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
      } else if (fmt === "png") {
        download(`device-floorplan-${slug}.png`, await this._renderPng());
      } else if (fmt === "md") {
        await this._flushSave();
        const r = await this._ws("ai_text", { plan_id: plan.id });
        download(`device-floorplan-${slug}-ai.md`, new Blob([r.text], { type: "text/markdown" }));
      }
      this.s.dialog = null;
      this._render();
      this._toast((fmt === "md" ? dfT("ed.dash.exported_ai_description") : (fmt === "propjson" ? dfT("ed.dash.exported_the_property") : dfT("ed.dash.exported", { touppercase: fmt.toUpperCase() }))), false);
    } catch (err) {
      this.s.dialog.err = dfT("ed.dash.export_failed", { errtext: errText(err) });
      this._render();
    }
  },

  async _renderPng() {
    const plan = this._plan();
    const src = this._imgSrc(plan);
    const im = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(dfT("ed.dash.could_not_load_the_plan_image")));
      i.src = src;
    });
    const W = im.naturalWidth;
    const H = im.naturalHeight;
    const r = Math.max(9, Math.round(Math.max(W, H) / 90));
    const used = CONN_ORDER.filter((c) => this._planRows().some((x) => x.d && x.d.conns.includes(c)));
    const legendH = Math.round(r * 3.2);
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H + legendH;
    const g = cv.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(im, 0, 0, W, H);
    for (const row of this._planRows()) {
      const x = (row.pos.x / 100) * W;
      const y = (row.pos.y / 100) * H;
      const c1 = row.d ? (CONN[row.d.conns[0]] || CONN.other).color : "#6b7280";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = "#ffffff";
      g.fill();
      g.lineWidth = Math.max(2, r / 4);
      g.strokeStyle = c1;
      g.setLineDash(row.pos.approx ? [r / 2, r / 3] : []);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(x, y, r / 3, 0, Math.PI * 2);
      g.fillStyle = c1;
      g.fill();
    }
    g.font = `${Math.round(r * 1.2)}px Roboto, system-ui, sans-serif`;
    g.textBaseline = "middle";
    let lx = r;
    const ly = H + legendH / 2;
    g.fillStyle = "#1c1c1c";
    g.fillText(dfT("ed.dash.devices", { name: plan.name, n: this._planRows().length }), lx, ly);
    lx += g.measureText(dfT("ed.dash.devices", { name: plan.name, n: this._planRows().length })).width + r * 2;
    for (const c of used) {
      g.beginPath();
      g.arc(lx + r / 2, ly, r / 2, 0, Math.PI * 2);
      g.strokeStyle = CONN[c].color;
      g.lineWidth = Math.max(2, r / 5);
      g.stroke();
      g.fillStyle = "#1c1c1c";
      g.fillText(CONN[c].label, lx + r * 1.4, ly);
      lx += r * 2.4 + g.measureText(CONN[c].label).width;
    }
    return await new Promise((res) => cv.toBlob(res, "image/png"));
  },

  async _importPlan(file) {
    if (!file) return;
    const f = this.s.form || (this.s.form = {});
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== "device_floorplan_plan" || !data.plan) throw new Error(dfT("ed.dash.this_is_not_a_device_floorplan"));
      f.busy = true;
      this._render();
      const r = await this._importData(data);
      this._toast((r.missing ? dfT("ed.dash.imported_devices_matched_not_found_here", { name: r.name, n: r.matched, missing: r.missing }) : dfT("ed.dash.imported_devices_matched", { name: r.name, n: r.matched })), false);
    } catch (err) {
      f.busy = false;
      f.err = dfT("ed.dash.import_failed", { errtext: errText(err) });
      this._render();
    }
  },

  /** 0.14.9.10: Duplicate: the plan's own file data, as a new plan that is not a floor. */
  async _duplicatePlan() {
    const src = this._plan();
    if (!src) return;
    try {
      await this._flushSave();
      const data = await this._planJsonData();
      Object.assign(data.plan, { kind: "view", floor_id: null, name: dfT("ed.dash.copy", { name: src.name }).slice(0, 60) });
      const r = await this._importData(data);
      this._toast(dfT("ed.dash.created_turn_it_with_90_left", { name: r.name }), false);
    } catch (err) {
      this._toast(dfT("ed.dash.duplicate_failed", { errtext: errText(err) }));
    }
  },

  /** Create a plan from file data (Import, Duplicate); returns { name, matched, missing }. */
  async _importData(data) {
    {
      const P = data.plan;
      const floorOk = P.floor_id && this.floors.some((x) => x.floor_id === P.floor_id) && !this.plans.some((x) => x.floor_id === P.floor_id);
      let name = P.name || dfT("ed.dash.imported_plan");
      const body = { name, image_type: P.image_type === "angled" ? "angled" : "top" };
      if (P.kind === "view") Object.assign(body, { kind: "view" });
      else if (floorOk) Object.assign(body, { kind: "floor", floor_id: P.floor_id });
      else {
        let lv = Number.isInteger(P.level) ? P.level : 0;
        while (this.plans.some((x) => x.kind === "floor" && x.level === lv)) lv++;
        Object.assign(body, { kind: "floor", floor_id: null, level: lv });
      }
      const plan = await this._ws("plan/create", body);
      this.plans.push(plan);
      if (data.image) {
        const blob = await (await fetch(data.image)).blob();
        const ext = blob.type || "image/png";
        await this._uploadFile(plan, new File([blob], `plan.${ext.split("/")[1] || "png"}`, { type: ext }), true);
      }
      const { body: upd, matched, missing } = this._backupBody(P);
      if (!P.light_bounds) upd.light_bounds = null; // a backup from before Lighting boundaries: no setting = Automatic (LB-2)
      const res = await this._ws("plan/update", { plan_id: plan.id, ...upd });
      Object.assign(plan, res);
      this.plans.sort((a, b) => this._planOrder(a) - this._planOrder(b));
      this.s.dialog = null;
      this.s.form = null;
      this._openPlan(plan.id);
      this.s.tool = "place";
      this._render();
      return { name, matched, missing };
    }
  },

  /** 0.15.19 (B-1): what a plan backup restores, matched to this Home Assistant: devices by id, else Zigbee IEEE, else
   *  MAC, else exact name; rooms by id, else name; an entity's own spot when the entity exists here. Version 2 (the
   *  whole plan) is mapped by one walk over everything it holds; version 1 (before 0.15.19) as it always was.
   *  Returns { body (for plan/update), matched, missing }. */
  _backupBody(P) {
    if (P.work) {
      const idMap = {};
      let matched = 0, missing = 0;
      for (const [id, dv] of Object.entries(P.devices || {})) {
        const d = this.byId.get(id) || (dv.ieee && this.devices.find((x) => x.ieee === dv.ieee)) || (dv.mac && this.devices.find((x) => x.mac === dv.mac)) || (dv.name && this.devices.find((x) => x.name === dv.name));
        if (d) (idMap[id] = d.id), matched++;
        else missing++;
      }
      const aMap = {};
      for (const [aid, nm] of Object.entries(P.areas || {})) aMap[aid] = this.areaById.get(aid) ? aid : (this.areas.find((x) => x.name === nm) || {}).area_id || null;
      const DROP = {}, hs = (this._hass && this._hass.states) || {};
      const sw = (v) => {
        if (typeof v !== "string") return v;
        if (P.devices && v in P.devices) return idMap[v] || DROP;
        if (P.areas && v in P.areas) return aMap[v] || DROP;
        if (v.startsWith("entity:") && !hs[v.slice(7)]) return DROP;
        return v;
      };
      // a list of things keeps the ones found here; a record (a tuple, a link) whose device or room is gone goes whole
      const walk = (v) => {
        if (Array.isArray(v)) {
          const m = v.map(walk);
          return v.every((x) => typeof x === "string" || (x && typeof x === "object")) ? m.filter((x) => x !== DROP) : m.includes(DROP) ? DROP : m;
        }
        if (v && typeof v === "object") {
          const o = {};
          for (const [k, x] of Object.entries(v)) {
            const nk = sw(k), nx = walk(x);
            if (nk !== DROP && nx !== DROP) o[nk] = nx;
          }
          return o;
        }
        return sw(v);
      };
      const body = { ...walk(P.work), ...Object.fromEntries(PLAN_SETTINGS.filter((k) => P[k] !== undefined && P[k] !== null).map((k) => [k, P[k]])) };
      if (body.outside && !hs[body.outside]) delete body.outside; // the thermometer isn't on this Home Assistant
      return { body, matched, missing };
    }
      // Map devices: same id, else Zigbee IEEE, else MAC, else exact name.
    const positions = {};
    const idMap = {};
    let matched = 0;
    let missing = 0;
    const extra = (dv) => ({ ...(dv.approx ? { approx: true } : {}), ...(dv.z ? { z: dv.z } : {}), ...(dv.box ? { box: dv.box } : {}), ...(dv.light ? { light: dv.light } : {}), ...(dv.as ? { as: dv.as } : {}), ...(dv.air ? { air: dv.air } : {}), ...(dv.label ? { label: dv.label } : {}), ...(dv.opening ? { opening: dv.opening } : {}) });
    const spots = [];
    for (const dv of P.devices || []) {
      // 0.7.0: split spots and entities placed on their own come back when the entity exists here.
      if (String(dv.device_id).startsWith("entity:")) {
        if (this._hass && this._hass.states[dv.device_id.slice(7)]) spots.push(dv);
        else missing++;
        continue;
      }
      let d = this.byId.get(dv.device_id);
      if (!d && dv.ieee) d = this.devices.find((x) => x.ieee === dv.ieee);
      if (!d && dv.mac) d = this.devices.find((x) => x.mac === dv.mac);
      if (!d && dv.name) d = this.devices.find((x) => x.name === dv.name);
      if (!d) {
        missing++;
        continue;
      }
      matched++;
      idMap[dv.device_id] = d.id;
      positions[d.id] = { x: dv.x, y: dv.y, ...extra(dv) };
    }
    for (const dv of spots) {
      const of = dv.of ? idMap[dv.of] : null;
      if (dv.of && !of) {
        missing++;
        continue;
      }
      matched++;
      positions[dv.device_id] = { x: dv.x, y: dv.y, ...(of ? { of } : {}), ...extra(dv) };
    }
    // 0.7.2: "Next to" links follow their matched spots.
    for (const pos of Object.values(positions)) if (pos.opening && pos.opening.link) {
      const to = String(pos.opening.link).startsWith("entity:") ? pos.opening.link : idMap[pos.opening.link];
      if (to && positions[to]) pos.opening.link = to;
      else delete pos.opening;
    }
    // Bonds and phantoms (0.5.0) follow their matched devices.
    const bonds = {};
    const bondMeta = {};
    for (const b of P.bonds || []) {
      const m = (b.members || []).map((x) => idMap[x]).filter(Boolean);
      if (m.length < 2) continue;
      bonds[b.id] = m;
      const meta = {};
      for (const k of ["name", "icon", "tap", "show"]) if (b[k]) meta[k] = b[k];
      if (Object.keys(meta).length) bondMeta[b.id] = meta;
    }
    const phantoms = {};
    for (const ph of P.phantoms || []) {
      const { id, ...rest } = ph;
      phantoms[id] = { ...rest, members: (ph.members || []).map((x) => idMap[x]).filter(Boolean), ...(ph.one ? { one: idMap[ph.one] } : {}) };
    }
    const areaFor = (a) => (this.areaById.get(a.area_id) ? a.area_id : (this.areas.find((x) => x.name === a.name) || {}).area_id);
    const anchors = {};
    for (const a of P.anchors || []) {
      const id = areaFor(a);
      if (id) anchors[id] = { x: a.x, y: a.y };
    }
    const hidden = (P.hidden_rooms || []).map(areaFor).filter(Boolean);
    const shapes = {};
    for (const a of P.shapes || []) {
      const id = areaFor(a);
      if (id && Array.isArray(a.points)) shapes[id] = a.points;
    }
    return { body: { positions, anchors, shapes, refs: (P.refs || []).slice(0, 2), hidden_rooms: hidden, bonds, bond_meta: bondMeta, phantoms, ...(P.frame ? { frame: P.frame } : {}), ...(P.north != null ? { north: P.north } : {}) }, matched, missing };
  },

  /** 0.15.19 (B-1): ⋮ → Restore from a backup: the backup replaces this plan in place (same plan, floor and dashboard
   *  cards); its picture stays. Asked first: Undo can't bring the plan back. */
  async _restoreAsk(file) {
    const p = this._plan();
    if (!file || !p) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== "device_floorplan_plan" || !data.plan) throw new Error(dfT("ed.dash.this_is_not_a_device_floorplan"));
      const when = data.exported ? dfClock(data.exported, { day: "numeric", month: "numeric", year: "numeric" }) : "";
      this._restoreData = data;
      this.s.dialog = { type: "confirm", act: "restoredo", ok: dfT("ed.dash.restore"), title: dfT("ed.dash.restore_from_this_backup", { name: p.name }), text: (data.plan.name && data.plan.name !== p.name ? (when ? dfT("ed.dash.everything_on_this_plan_is_replaced", { name: data.plan.name, when }) : dfT("ed.dash.everything_on_this_plan_is_replaced_2", { name: data.plan.name })) : (when ? dfT("ed.dash.everything_on_this_plan_is_replaced_3", { when }) : dfT("ed.dash.everything_on_this_plan_is_replaced_4"))) };
    } catch (err) {
      this._toast(dfT("ed.dash.restore_failed", { errtext: errText(err) }));
    }
    this._render();
  },

  async _restorePlan() {
    const p = this._plan(), data = this._restoreData;
    this._restoreData = null;
    if (!p || !data) return;
    try {
      await this._flushSave();
      const { body, matched, missing } = this._backupBody(data.plan);
      const res = await this._ws("plan/update", { plan_id: p.id, ...body });
      Object.assign(p, res);
      if (Array.isArray(data.thermal) && data.thermal.length) await this._ws("thermal/lines", { restore: data.thermal }).catch(() => {});
      this._openPlan(p.id);
      // build B: what the dashboard draws of each door and window is worked out at every save; save once now
      if (Object.keys(this.work.openings || {}).length) {
        this.s.save = "busy";
        await this._flushSave();
      }
      this._render();
      this._toast((missing ? dfT("ed.dash.restored_devices_matched_not_found_here", { name: p.name, n: matched, missing }) : dfT("ed.dash.restored_devices_matched", { name: p.name, n: matched })), false);
    } catch (err) {
      this._toast(dfT("ed.dash.restore_failed", { errtext: errText(err) }));
    }
  },

  _saveRefLen() {
    const s = this.s;
    const i = s.refSel;
    const L = parseFloat(String(s.refLen).replace(",", "."));
    if (i === null || i === undefined || !(L > 0) || !this.work.refs[i]) return;
    this._change(() => {
      this.work.refs[i].length = L;
    });
    s.refSel = null;
    this._render();
  },
});

if (!customElements.get("device-floorplan-panel")) customElements.define("device-floorplan-panel", DeviceFloorplanPanel);
window.__DEVICE_FLOORPLAN_VERSION__ = VERSION;
