import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";
import { dfH, dfLocale, dfNum, dfT } from "./../i18n/i18n.js";
import { dfFlatShape, dfShapeArea } from "./00b-shape-arc.js";
import { dfHeatNow, dfRadOutline, dfRadSide } from "./../shared/40-heat.js";
import { entName, esc } from "./00-head.js";
import { inPolyXY } from "./10l-lightb.js";
/* Heating on the plan (DESIGN-DF-HEATING-V1, DECISIONS-DF-HEATING HT1-HT11, John 25 Dec): the heater's Heating section
 * in the Floorplan Editor: where its heating activity comes from, the other floors it heats, its radiators (two ends on
 * the wall, like a window) and its heated rooms (underfloor). On another floor it heats, the same section holds that
 * floor's radiators and rooms. */
Object.assign(DeviceFloorplanPanel.prototype, {

  /** A heater placed on this floor: a heat-only climate (HT1), or a switch / relay (or a part) the user made a heater. */
  _isHeater(id) {
    const pos = this.work && this.work.positions[id];
    if (!pos) return false;
    if (pos.as === "heater") return true;
    const eid = this._climateEnt(id);
    return !!eid && !this._canCool(eid);
  },

  /** The entity that tells when it heats: its climate, else its own main entity (a switch / relay heater). */
  _heatMain(id) {
    const d = this.byId.get(id);
    return this._climateEnt(id) || (d && (this.mainEntity[id] || d.main_entity || d.entity_id)) || null;
  },

  /** HT10: the plan where a heater is placed with heating set up that heats this floor too: {plan, heat} or null. */
  _heatHome(id) {
    const here = this._plan();
    if (!here || (this.work && this.work.positions[id])) return null;
    const house = new Set(this._houseFloorIds());
    for (const p of this.plans) {
      if (p.id === here.id) continue;
      const h = ((p.positions || {})[id] || {}).heat;
      if (!h) continue;
      const ok = h.floors === "house" ? house.has(here.id) : (h.floors || []).includes(here.id);
      return ok ? { plan: p, heat: h } : null;
    }
    return null;
  },

  /** The floors of the house (the property's House floors; without a property, every plan with a level). */
  _houseFloorIds() {
    if (this.property && this.property.done) return this.plans.filter((p) => this._inHouse(p)).map((p) => p.id);
    return this.plans.filter((p) => p.kind === "floor" && p.level != null).map((p) => p.id);
  },

  /** This floor's heating of a heater, made if asked: its own (placed here) or work.heat_ext[id] (placed elsewhere). */
  _heatRec(id, make = false) {
    const pos = this.work.positions[id];
    if (pos) {
      if (!pos.heat && make) pos.heat = {};
      return pos.heat || null;
    }
    const ext = this.work.heat_ext || (this.work.heat_ext = {});
    if (!ext[id] && make) ext[id] = {};
    return ext[id] || null;
  },

  _heatSum(id) {
    const h = this._heatRec(id) || {};
    const r = (h.rads || []).length, u = (h.ufh || []).length;
    const all = (h.ufh || []).some((x) => x.all);
    return [r ? dfT("ed.heat.radiators", { n: r }) : "", all ? dfT("ed.heat.whole_floor") : u ? dfT("ed.heat.rooms", { n: u }) : ""].filter(Boolean).join(" · ") || dfT("ed.dev.warm_glow_while_heating");
  },

  /** The total size of some rooms, in the plan's units ("" without a scale). */
  _heatRoomsM2(keys) {
    const p = this._plan(), sc = this._scale(), sh = (this.work && this.work.shapes) || {};
    if (!p || !sc.x || !sc.y) return "";
    let a = 0;
    for (const k of keys) if (Array.isArray(sh[k]) && sh[k].length >= 3) a += dfShapeArea(sh[k], this._ratio()) * (p.width / 100) * (p.height / 100) * sc.x * sc.y;
    if (!(a > 0)) return "";
    const us = this._hass && this._hass.config && this._hass.config.unit_system && this._hass.config.unit_system.length === "mi";
    const v = us ? a * 10.7639 : a;
    return `${v < 10 ? dfNum(v, 1) : Math.round(v)} ${us ? dfT("ed.heat.ft2") : "m²"}`;
  },

  /** HT12: underfloor heating of this floor: "none", "all" (the whole floor) or "some" (ticked rooms). */
  _heatUfhMode(id, h) {
    const u = (h && h.ufh) || [];
    if (u.some((x) => x.all)) return "all";
    if (u.some((x) => x.area) || this.s.htSome === id) return "some";
    return "none";
  },

  /** A radiator's length on the plan, in metres when the plan has a scale. */
  _heatLen(r, field) {
    const W = this._realW(), ar = this._ratio() || 1.6;
    const l = Math.hypot(r.x2 - r.x1, (r.y2 - r.y1) / ar);
    if (field) return ((l * W) / 100).toFixed(2).replace(/0$/, ""); // a number field takes 1.25
    return W ? `${dfNum((l * W) / 100, 2).replace(/0$/, "")} ${dfT("ed.g.m")}` : `${dfNum(l, 1)} %`;
  },

  /** "Now: …" with where it comes from (approved picture: "Now: Idle (reported by Legrand)"). */
  _heatNowText(d, hs) {
    const main = this._heatMain(d.id), now = dfHeatNow(this._hass, main, hs);
    const st = main && this._hass && this._hass.states[main];
    let from = "";
    if (hs.src === "entity" && hs.ent) from = ` (${dfT("ed.heat.from", { entname: entName(this._hass, hs.ent) })})`;
    else if (!now.assumed && st && st.attributes && st.attributes.hvac_action != null) from = ` (${dfT("ed.heat.reported_by", { name: d.name })})`;
    return dfT("ed.heat.now", { why: now.why, from });
  },

  /** The section: the approved picture (25 Dec 02:05) with HT9 / HT10 / HT12. On its own floor: activity, radiators,
   *  underfloor heating, Also heats. On another floor it heats: that floor's radiators and rooms. A selected radiator
   *  opens its own page. */
  _heatSectionHtml(d) {
    const s = this.s;
    const own = !!this.work.positions[d.id];
    const home = own ? null : this._heatHome(d.id);
    if (!own && !home) return "";
    const h = this._heatRec(d.id) || {};
    const hs = own ? h : home.heat;
    const rads = h.rads || [];
    const sel = s.heatSel && s.heatSel.id === d.id ? rads.find((r) => r.id === s.heatSel.r) : null;
    if (sel) return this._heatRadHtml(d, sel);
    const plan = this._plan();
    let act = "";
    if (own) {
      const seg = (v, lab) => `<button class="${(hs.src || "auto") === v ? "on" : ""}" data-act="htsrc" data-v="${v}" aria-pressed="${(hs.src || "auto") === v}">${lab}</button>`;
      const help = { auto: dfT("ed.heat.use_reported_heating_activity_when_available"), reported: dfT("ed.heat.show_heating_only_when_the_device"), entity: dfT("ed.heat.use_another_entity_to_determine_when") }[hs.src || "auto"];
      const ents = Object.keys((this._hass && this._hass.states) || {}).filter((e) => /^(binary_sensor|switch|input_boolean|climate)\./.test(e)).sort();
      act = `<div class="htl">${dfH("ed.heat.heating_activity_from")}</div><div class="htseg" role="group">${seg("auto", dfT("ed.heat.automatic"))}${seg("reported", dfT("ed.heat.reported_activity_only"))}${seg("entity", dfT("ed.heat.separate_entity"))}</div>
        <div class="hth">${help}</div>
        ${hs.src === "entity" ? `<div class="htfield"><span class="htl">${dfH("ed.heat.entity")}</span>${this._heatPicker("ent", hs.ent, `<select data-act="htent"><option value="">${dfH("ed.heat.choose")}</option>${ents.map((e) => `<option value="${esc(e)}" ${hs.ent === e ? "selected" : ""}>${esc(entName(this._hass, e))}</option>`).join("")}</select>`)}</div>` : ""}`;
    } else act = `<div class="hth">${dfH("ed.heat.heating_activity_is_set_on_where", { name: esc(home.plan.name), name2: esc(d.name) })} <button class="htlink" style="padding:0" data-act="plan" data-id="${esc(home.plan.id)}">${dfH("ed.heat.open", { name: esc(home.plan.name) })}</button></div>`;
    act += `<div class="htnow">${esc(this._heatNowText(d, hs))}</div>`;
    // Radiators: a row each, › opens its page
    const drawing = s.placingBox && s.placingBox.startsWith(`heat:${d.id}|`);
    const radRows = rads.map((r) => `<button class="htrow" data-act="htsel" data-r="${esc(r.id)}"><span class="htt"><b>${esc(r.name || dfT("ed.heat.radiator"))}</b><small>${esc(plan ? plan.name : "")} · ${this._heatLen(r)}${r.sensor ? ` · ${dfT("ed.heat.sensor_on_it")}` : ""}</small></span><ha-icon icon="mdi:chevron-right"></ha-icon></button>`).join("");
    const addRad = drawing ? `<div class="hth">${s.heatA ? dfT("ed.heat.now_click_its_other_end") : dfT("ed.heat.click_one_end_of_the_radiator")} <button class="htlink" style="padding:0" data-act="boxcancel">${dfH("ed.heat.cancel")}</button></div>` : `<button class="htlink" data-act="htadd">+ ${dfH("ed.heat.add_a_radiator")}</button>`;
    // HT12: underfloor heating: None · Whole floor · Some rooms (a dropdown of the floor's rooms)
    const shapes = this.work.shapes || {};
    const areas = Object.keys(shapes).filter((k) => Array.isArray(shapes[k]) && shapes[k].length >= 3 && this.areaById.get(k)).map((k) => ({ k, name: this.areaById.get(k).name })).sort((a, b) => a.name.localeCompare(b.name, dfLocale()));
    const ufh = h.ufh || [];
    const mode = this._heatUfhMode(d.id, h);
    const useg = (v, lab) => `<button class="${mode === v ? "on" : ""}" data-act="htufhmode" data-v="${v}" aria-pressed="${mode === v}">${lab}</button>`;
    let ufhHtml = `<div class="htseg" role="group">${useg("none", dfT("ed.heat.none"))}${useg("all", dfT("ed.heat.whole_floor_2"))}${useg("some", dfT("ed.heat.some_rooms"))}</div>`;
    if (!areas.length && mode !== "none") ufhHtml += `<div class="hth">${dfH("ed.heat.the_rooms_need_their_shapes_mark")}</div>`;
    else if (mode === "all") {
      // John 25 Dec 12:32: the whole floor leaves out its outdoor rooms (kept when it was chosen), and says which
      const skip = new Set((ufh.find((u) => u.all) || {}).skip || []);
      const m = this._heatRoomsM2(areas.filter((a) => !skip.has(a.k)).map((a) => a.k));
      const out = areas.filter((a) => skip.has(a.k)).map((a) => a.name);
      ufhHtml += `<div class="hth">${out.length ? dfH("ed.heat.all_rooms_of_except", { v: esc(plan ? plan.name : dfT("ed.guide.this_floor")), join: esc(out.join(", ")), v2: m ? ` · ${m}` : "" }) : dfH("ed.heat.all_rooms_of", { v: esc(plan ? plan.name : dfT("ed.guide.this_floor")), v2: m ? ` · ${m}` : "" })}</div>`;
    }
    else if (mode === "some") {
      const ticked = areas.filter((a) => ufh.some((u) => u.area === a.k));
      const m = this._heatRoomsM2(ticked.map((a) => a.k));
      const open = s.htddOpen === d.id;
      ufhHtml += `<div class="htddw"><button class="htdd" data-act="htdd" aria-expanded="${open}"><span>${ticked.length ? `${esc(ticked.map((a) => a.name).join(", "))}${m ? ` · ${m}` : ""}` : dfT("ed.heat.choose_rooms")}</span><ha-icon icon="${open ? "mdi:chevron-up" : "mdi:chevron-down"}"></ha-icon></button>${open ? `<div class="htddm">${areas.map((a) => `<label class="htrow"><input type="checkbox" data-act="htufh" data-k="${esc(a.k)}" ${ufh.some((u) => u.area === a.k) ? "checked" : ""}><span class="htt"><b>${esc(a.name)}</b></span></label>`).join("")}</div>` : ""}</div>`;
    }
    // HT10 / TB19: the floors it heats, its own first (ticked until unticked)
    let also = "";
    if (own) {
      const floors = this._houseFloorIds().filter((pid) => pid !== s.planId).map((pid) => this.plans.find((p) => p.id === pid)).filter(Boolean);
      if (floors.length) {
        const all = hs.floors === "house";
        const on = (pid) => (pid === s.planId ? hs.own !== false : all || (hs.floors || []).includes(pid));
        const here = this._plan();
        if (here) floors.unshift(here);
        // John 25 Dec 12:32: its help line, word for word; 26 Dec 03:46: "Floors served"
        also = `<div class="htl">${dfH("ed.heat.floors_served")}</div><label class="htrow"><input type="checkbox" data-act="htfloor" data-v="house" ${all && hs.own !== false ? "checked" : ""}><span class="htt"><b>${dfH("ed.heat.whole_house")}</b></span></label>${floors.map((p) => `<label class="htrow"><input type="checkbox" data-act="htfloor" data-v="${esc(p.id)}" ${on(p.id) ? "checked" : ""}><span class="htt"><b>${esc(p.name)}</b></span></label>`).join("")}<div class="hth">${dfH("ed.heat.make_this_heating_device_available_on")}</div>`;
      }
    }
    const rmFloor = !own && (rads.length || ufh.length) ? `<button class="htlink htdanger" data-act="htrmfloor">${dfH("ed.heat.remove_heating_on_this_floor")}</button>` : "";
    return `<div class="htsec">${act}
      <div class="htl">${dfH("ed.heat.radiators_2")}</div>${radRows}${addRad}
      <div class="htl">${dfH("ed.heat.underfloor_heating")}</div>${ufhHtml}
      ${also}${rmFloor}</div>`;
  },

  /** A radiator's page (approved picture, part 2, with HT9's glow reach, outline and Switch side). */
  _heatRadHtml(d, r) {
    const sens = Object.keys(this._hass.states).filter((e) => e.startsWith("sensor.") && (this._hass.states[e].attributes || {}).device_class === "temperature").sort();
    return `<div class="htsec">
      <button class="htlink" data-act="htsel" data-r="${esc(r.id)}">${dfH("ed.heat.radiators_3")}</button>
      ${this._heatPreview(r)}
      <div class="htname"><b>${dfH("ed.heat.radiator_2", { name: esc(r.name || dfT("ed.heat.radiator")) })}</b><small>${dfH("ed.heat.heated_by", { name: esc(d.name) })}</small></div>
      <label class="htfield"><span class="htl">${dfH("ed.heat.name")}</span><input id="ht_name" data-act="htname" value="${esc(r.name || "")}" maxlength="60"></label>
      <label class="htfield"><span class="htl">${dfH("ed.heat.length")}</span><span class="htlen">${this._realW() ? `<input id="ht_len" data-act="htlen" type="number" min="0.1" max="10" step="0.01" value="${this._heatLen(r, true)}" aria-label="${dfH("ed.heat.length_in_metres")}"><span>m</span>` : `<span>${this._heatLen(r)}</span>`}<small>${dfH("ed.heat.drag_the_ends_on_the_plan")}</small></span></label>
      <label class="htrow"><input type="checkbox" data-act="htwall" ${r.wall ? "checked" : ""}><span class="htt"><b>${dfH("ed.heat.on_the_wall")}</b><small>${dfH("ed.heat.snaps_to_the_nearest_wall_turns")}</small></span></label>
      <div class="htfield"><span class="htl">${dfH("ed.heat.sensor_on_the_radiator_or_its")}</span>${this._heatPicker("sensor", r.sensor, `<select data-act="htsensor"><option value="">${dfH("ed.heat.none")}</option>${sens.map((e) => `<option value="${esc(e)}" ${r.sensor === e ? "selected" : ""}>${esc(entName(this._hass, e))}</option>`).join("")}</select>`)}</div>
      <label class="htfield"><span class="htl">${dfH("ed.heat.glow_reach")} · <span data-out="htreach">${dfNum(r.reach || 0.6, 1)} ${dfT("ed.g.m")}</span></span><input type="range" min="0.2" max="2" step="0.1" data-act="htreach" value="${r.reach || 0.6}"></label>
      <label class="htrow"><input type="checkbox" data-act="htoutline" ${r.outline ? "checked" : ""}><span class="htt"><b>${dfH("ed.heat.show_radiator_outline")}</b><small>${dfH("ed.heat.for_plans_that_don_t_show")}</small></span></label>
      <button class="htlink" data-act="htflip" data-r="${esc(r.id)}">${dfH("ed.heat.switch_side")}</button>
      <div class="htacts"><button class="htlink" data-act="htdup" data-r="${esc(r.id)}"><ha-icon icon="mdi:content-copy"></ha-icon> ${dfH("ed.heat.duplicate")}</button><button class="htlink htdanger" data-act="htrm" data-r="${esc(r.id)}"><ha-icon icon="mdi:delete-outline"></ha-icon> ${dfH("ed.heat.remove_radiator")}</button></div></div>`;
  },

  /** Home Assistant's own entity picker (search, icon, name, area, entity ID), filtered to what the field takes; the
   *  plain list only while HA's picker is not loaded. Wired after each render in _hydrate (02-render.js). */
  _heatPicker(kind, value, fallback) {
    if (!customElements.get("ha-entity-picker")) {
      this._heatLoadPicker();
      return fallback;
    }
    return `<ha-entity-picker data-htpick="${kind}" data-v="${esc(value || "")}"></ha-entity-picker>`;
  },

  async _heatLoadPicker() {
    if (this._htPickLoad) return;
    this._htPickLoad = true;
    try {
      // HA defines its pickers with the editors that use them: an entities card's editor brings ha-entity-picker
      const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
      const el = helpers && helpers.createCardElement({ type: "entities", entities: [] });
      if (el && el.constructor && el.constructor.getConfigElement) await el.constructor.getConfigElement();
      await Promise.race([customElements.whenDefined("ha-entity-picker"), new Promise((r) => setTimeout(r, 8000))]);
    } catch (_e) { /* the plain list stays */ }
    if (customElements.get("ha-entity-picker")) this._render();
  },

  /** _hydrate: the pickers' hass, filter and value, and what a pick does. */
  _heatHydrate() {
    for (const el of this.shadowRoot.querySelectorAll("ha-entity-picker[data-htpick]")) {
      const kind = el.dataset.htpick;
      el.hass = this._hass;
      if (kind === "sensor") {
        el.includeDomains = ["sensor"];
        el.includeDeviceClasses = ["temperature"];
        el.label = "";
      } else if (kind === "outside") {
        el.entityFilter = (st) => this._outOk(st);
        el.label = "";
      } else el.includeDomains = ["binary_sensor", "switch", "input_boolean", "climate"];
      el.value = el.dataset.v || "";
      if (el._dfb) continue;
      el._dfb = true;
      el.addEventListener("value-changed", (e) => {
        const v = (e.detail && e.detail.value) || "";
        if (kind === "outside") return this._outPick(v);
        const id = this.s.sel;
        if (!id || !this.work) return;
        this._change(() => {
          const h = this._heatRec(id, true);
          if (kind === "ent") return v ? (h.ent = v) : delete h.ent;
          const r = (h.rads || []).find((x) => this.s.heatSel && x.id === this.s.heatSel.r);
          if (r) v ? (r.sensor = v) : delete r.sensor;
        });
      });
    }
  },

  /** Which side of a radiator its glow goes to: the side inside a room (or flipped). Normal in width units. */
  _heatSide(r) {
    const ar = this._ratio() || 1.6, sh = this.work.shapes || {};
    const inside = (x, y) => Object.keys(sh).some((k) => Array.isArray(sh[k]) && sh[k].length >= 3 && inPolyXY(x, y, dfFlatShape(sh[k], ar) || sh[k]));
    return { ...dfRadSide(r, ar, inside), ar };
  },

  /** The small plan view at the top of a radiator's page: the plan around it, the radiator, its ends, its glow. */
  _heatPreview(r) {
    const src = this._imgSrc(this._plan());
    const { nx, ny, cx, cy, len, ar } = this._heatSide(r);
    const W = this._realW(), reach = W ? ((r.reach || 0.6) / W) * 100 : 3;
    // the radiator and its glow with a margin, widened to the view's 3 : 1
    const xs = [r.x1, r.x2, cx + nx * reach * 1.4], ys = [r.y1 / ar, r.y2 / ar, cy + ny * reach * 1.4];
    const m = Math.max(len * 0.3, reach, 1.5);
    let x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m;
    if ((x1 - x0) < (y1 - y0) * 3) { const g = ((y1 - y0) * 3 - (x1 - x0)) / 2; x0 -= g; x1 += g; }
    else { const g = ((x1 - x0) / 3 - (y1 - y0)) / 2; y0 -= g; y1 += g; }
    const w = x1 - x0, hgt = y1 - y0, vx = x0, vy = y0;
    const f = (v) => v.toFixed(2), rr = hgt * 0.05;
    const ang = (Math.atan2(r.y2 / ar - r.y1 / ar, r.x2 - r.x1) * 180) / Math.PI;
    const ex = cx + nx * reach * 0.7, ey = cy + ny * reach * 0.7;
    return `<div class="htprev"><svg viewBox="${f(vx)} ${f(vy)} ${f(w)} ${f(hgt)}" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" aria-hidden="true">
      ${src ? `<image href="${esc(src)}" x="0" y="0" width="100" height="${f(100 / ar)}" preserveAspectRatio="none"/>` : ""}
      <ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(len / 2 + reach * 0.4)}" ry="${f(reach * 0.75)}" transform="rotate(${f(ang)} ${f(ex)} ${f(ey)})" fill="rgba(232,116,58,.35)" stroke="none"/>
      ${r.outline ? (() => { const o = this._heatOutline(r); return `<polygon points="${o.poly.map((q) => `${f(q[0])},${f(q[1] / ar)}`).join(" ")}" fill="rgba(245,243,238,.95)" stroke="rgba(110,110,110,.9)" stroke-width="${f(rr * 0.25)}" stroke-linejoin="round"/>${o.ribs.map((q) => `<line x1="${f(q[0])}" y1="${f(q[1] / ar)}" x2="${f(q[2])}" y2="${f(q[3] / ar)}" stroke="rgba(110,110,110,.7)" stroke-width="${f(rr * 0.15)}"/>`).join("")}`; })() : ""}
      <line x1="${f(r.x1)}" y1="${f(r.y1 / ar)}" x2="${f(r.x2)}" y2="${f(r.y2 / ar)}" stroke="#e8743a" stroke-width="${f(rr * 0.9)}" stroke-linecap="round" fill="none"/>
      <circle cx="${f(r.x1)}" cy="${f(r.y1 / ar)}" r="${f(rr)}" fill="#fff" stroke="var(--df-primary)" stroke-width="${f(rr * 0.4)}"/>
      <circle cx="${f(r.x2)}" cy="${f(r.y2 / ar)}" r="${f(rr)}" fill="#fff" stroke="var(--df-primary)" stroke-width="${f(rr * 0.4)}"/></svg></div>`;
  },

  /** On the wall (approved picture 02:01 / 02:04): the radiator stands in the room against its wall: its back edge (the
   *  line x1..y2) moves onto the wall's face on the room side. Read from the picture's walls (never a window's gap);
   *  false when no wall is close. */
  _heatSnap(r) {
    const rd = this._rdRead && this._rdRead();
    if (!rd || !rd.wall) return false;
    Object.assign(r, this._straightLine ? this._straightLine(r) : {});
    const W = rd.W, H = rd.H, t = Math.max(2, rd.t || 4), lim = Math.round(6 * t);
    const ax = (r.x1 / 100) * W, ay = (r.y1 / 100) * H, bx = (r.x2 / 100) * W, by = (r.y2 / 100) * H;
    const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy, ny = ux;
    const wall = (x, y) => { const X = Math.round(x), Y = Math.round(y); return X >= 0 && Y >= 0 && X < W && Y < H && !!rd.wall[Y * W + X]; };
    // the room side: where its room is (else away from the nearest wall)
    const sh = this.work.shapes || {}, ar = this._ratio();
    const inRoom = (x, y) => Object.keys(sh).some((k) => Array.isArray(sh[k]) && sh[k].length >= 3 && inPolyXY((x / W) * 100, (y / H) * 100, dfFlatShape(sh[k], ar) || sh[k]));
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    let side = 0;
    for (const k of [1.5, 3, 5]) {
      const a = inRoom(mx + nx * k * t, my + ny * k * t), b = inRoom(mx - nx * k * t, my - ny * k * t);
      if (a !== b) { side = a ? 1 : -1; break; }
    }
    if (!side) {
      let da = lim, db = lim;
      for (let d = 1; d <= lim; d++) {
        if (da === lim && wall(mx + nx * d, my + ny * d)) da = d;
        if (db === lim && wall(mx - nx * d, my - ny * d)) db = d;
      }
      if (da === lim && db === lim) return false;
      side = da > db ? 1 : -1; // the wall is on the nearer side; the room on the other
    }
    // at three points along it: the wall face on the room side, as a distance along n
    const faces = [];
    for (const f of [-L / 3, 0, L / 3]) {
      const px = mx + ux * f, py = my + uy * f;
      const at = (d) => wall(px + nx * d, py + ny * d);
      let face = null;
      if (at(0)) { for (let d = 0; Math.abs(d) <= lim; d += side) if (!at(d)) { face = d - side * 0.5; break; } }
      else { for (let d = 0; Math.abs(d) <= lim; d -= side) if (at(d)) { face = d + side * 0.5; break; } }
      if (face != null) faces.push(face);
    }
    if (faces.length < 2) return false;
    faces.sort((p, q) => p - q);
    const d = faces[Math.floor(faces.length / 2)];
    const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1000) / 1000;
    const dx = ((nx * d) / W) * 100, dy = ((ny * d) / H) * 100;
    Object.assign(r, { x1: c(r.x1 + dx), y1: c(r.y1 + dy), x2: c(r.x2 + dx), y2: c(r.y2 + dy) });
    return true;
  },

  /** Every radiator on this floor with its heater: placed here (positions) or heating this floor (heat_ext). */
  _heatAllRads() {
    const out = [];
    for (const [id, p] of Object.entries((this.work && this.work.positions) || {})) for (const r of (p.heat && p.heat.rads) || []) out.push({ id, r });
    for (const [id, h] of Object.entries((this.work && this.work.heat_ext) || {})) for (const r of (h && h.rads) || []) out.push({ id, r });
    return out;
  },

  /** The outline as the dashboard draws it (same shape, same size): points in % of the picture. */
  _heatOutline(r) {
    const { nx, ny, ar } = this._heatSide(r);
    const W = this._realW(), m = (v) => (W ? (v / W) * 100 : v * 6);
    return dfRadOutline(r, nx, ny, ar, m(0.1), m(0.06));
  },

  /** Length typed in metres: the radiator keeps its middle and grows or shrinks equally at both ends. */
  _heatSetLen(r, metres) {
    const W = this._realW(), ar = this._ratio() || 1.6;
    if (!W || !(metres > 0)) return false;
    const ax = r.x1, ay = r.y1 / ar, bx = r.x2, by = r.y2 / ar;
    const L = Math.hypot(bx - ax, by - ay) || 0.01, ux = (bx - ax) / L, uy = (by - ay) / L;
    const half = ((metres / W) * 100) / 2, cx = (ax + bx) / 2, cy = (ay + by) / 2;
    const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1000) / 1000;
    Object.assign(r, { x1: c(cx - ux * half), y1: c((cy - uy * half) * ar), x2: c(cx + ux * half), y2: c((cy + uy * half) * ar) });
    return true;
  },

  /** The section's clicks; true when handled. */
  _heatOnClick(act, el) {
    if (!act || !act.startsWith("ht")) return false;
    const s = this.s;
    const id = s.sel;
    if (!id || !this.work) return true;
    const own = !!this.work.positions[id];
    const find = (h) => (h.rads || []).find((r) => r.id === el.dataset.r);
    switch (act) {
      case "htsrc":
        if (own) this._change(() => {
          const h = this._heatRec(id, true);
          if (el.dataset.v === "auto") delete h.src;
          else h.src = el.dataset.v;
          if (h.src !== "entity") delete h.ent;
        });
        break;
      case "htadd":
        Object.assign(s, { placingBox: `heat:${id}|new`, heatA: null, heatSel: null });
        this._render();
        break;
      case "htufhmode": {
        const v = el.dataset.v;
        s.htSome = v === "some" ? id : null;
        s.htddOpen = v === "some" ? id : null;
        this._change(() => {
          const h = this._heatRec(id, true);
          if (v === "all") {
            // the rooms the Editor finds outdoor (terraces, balconies: the openings' own finding) are not heated
            const sh = this.work.shapes || {};
            const skip = [...(this._dwOutdoor ? this._dwOutdoor() : [])].filter((k) => sh[k]);
            h.ufh = [{ all: true, ...(skip.length ? { skip } : {}) }];
          }
          else if (v === "none" || (h.ufh || []).some((x) => x.all)) delete h.ufh;
        });
        break;
      }
      case "htdd":
        s.htddOpen = s.htddOpen === id ? null : id;
        this._render();
        break;
      case "htsel":
        s.heatSel = s.heatSel && s.heatSel.id === id && s.heatSel.r === el.dataset.r ? null : { id, r: el.dataset.r };
        this._render();
        break;
      case "htdup":
        this._change(() => {
          const h = this._heatRec(id, true);
          const r = find(h);
          if (!r) return;
          // the copy sits beside it, along its wall; the user drags it where the other radiator is
          const dx = (r.x2 - r.x1) * 1.2, dy = (r.y2 - r.y1) * 1.2;
          const c = { ...r, id: `r${Date.now().toString(36)}` };
          for (const [k, v] of [["x1", dx], ["x2", dx], ["y1", dy], ["y2", dy]]) c[k] = Math.min(100, Math.max(0, r[k] + v));
          if (c.wall && !this._heatSnap(c)) delete c.wall;
          h.rads.push(c);
          s.heatSel = { id, r: c.id };
        });
        break;
      case "htflip":
        this._change(() => {
          const r = find(this._heatRec(id, true));
          if (r) r.flip ? delete r.flip : (r.flip = true);
        });
        break;
      case "htrm":
        this._change(() => {
          const h = this._heatRec(id, true);
          h.rads = (h.rads || []).filter((r) => r.id !== el.dataset.r);
          if (!h.rads.length) delete h.rads;
          s.heatSel = null;
        });
        break;
      case "htrmfloor":
        if (!own && window.confirm(dfT("ed.heat.remove_the_radiators_and_heated_rooms"))) this._change(() => delete this.work.heat_ext[id]);
        break;
      default:
        return false;
    }
    return true;
  },

  /** The section's inputs, checkboxes and selects (change events); true when handled. */
  _heatOnChange(t) {
    const act = t.dataset && t.dataset.act;
    if (!act || !act.startsWith("ht")) return false;
    const s = this.s;
    const id = s.sel;
    if (!id || !this.work) return true;
    const sel = () => {
      const h = this._heatRec(id, true);
      return (h.rads || []).find((r) => s.heatSel && r.id === s.heatSel.r);
    };
    const set = (fn) => this._change(() => {
      const r = sel();
      if (r) fn(r);
    });
    switch (act) {
      case "htent":
        this._change(() => {
          const h = this._heatRec(id, true);
          if (t.value) h.ent = t.value;
          else delete h.ent;
        });
        break;
      case "htfloor":
        if (this.work.positions[id]) this._change(() => {
          const h = this._heatRec(id, true);
          const v = t.dataset.v;
          if (v === s.planId) { // TB19: its own floor
            if (t.checked) delete h.own;
            else h.own = false;
            return;
          }
          if (v === "house" && t.checked) delete h.own;
          if (v === "house") h.floors = t.checked ? "house" : [];
          else {
            const cur = h.floors === "house" ? this._houseFloorIds().filter((p) => p !== s.planId) : [...(h.floors || [])];
            h.floors = t.checked ? [...new Set([...cur, v])] : cur.filter((x) => x !== v);
          }
          if (Array.isArray(h.floors) && !h.floors.length) delete h.floors; // HT10 (5): unticked floors keep their radiators, hidden
        });
        break;
      case "htname":
        set((r) => {
          if (t.value.trim()) r.name = t.value.trim();
          else delete r.name;
        });
        break;
      case "htreach":
        set((r) => (r.reach = Math.round(Number(t.value) * 10) / 10));
        break;
      case "htlen":
        set((r) => {
          if (this._heatSetLen(r, Number(t.value)) && r.wall && !this._heatSnap(r)) delete r.wall;
        });
        break;
      case "htwall": {
        let ok = true;
        set((r) => {
          if (!t.checked) return delete r.wall;
          ok = this._heatSnap(r);
          if (ok) r.wall = true;
        });
        if (!ok) this._toast(dfT("ed.heat.no_wall_close_enough_drag_it"), false);
        break;
      }
      case "htoutline":
        set((r) => (t.checked ? (r.outline = true) : delete r.outline));
        break;
      case "htsensor":
        set((r) => (t.value ? (r.sensor = t.value) : delete r.sensor));
        break;
      case "htufh":
        this._change(() => {
          const h = this._heatRec(id, true);
          const k = t.dataset.k;
          const list = (h.ufh || []).filter((u) => u.area && u.area !== k);
          if (t.checked) list.push({ area: k });
          if (list.length) h.ufh = list;
          else delete h.ufh;
        });
        break;
      default:
        return false;
    }
    return true;
  },

  /** The room whose shape holds a point of the plan (the smallest, when shapes overlap). */
  _heatRoomAt(x, y) {
    const sh = (this.work && this.work.shapes) || {};
    const hit = Object.keys(sh).filter((k) => Array.isArray(sh[k]) && sh[k].length >= 3 && inPolyXY(x, y, dfFlatShape(sh[k], this._ratio()) || sh[k]));
    return hit.sort((a, b) => dfShapeArea(sh[a]) - dfShapeArea(sh[b]))[0] || null;
  },

  /** A click on the plan while a radiator is being drawn: its first end, then the other one. */
  _heatPlanClick(p) {
    const s = this.s;
    const q = { x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000 };
    const [, rest] = s.placingBox.split(":");
    const [id, which] = rest.split("|");
    if (!s.heatA) {
      s.heatA = q;
      this._render();
      return;
    }
    const a = s.heatA;
    this._change(() => {
      const h = this._heatRec(id, true);
      h.rads = h.rads || [];
      if (which === "new") {
        const r = { id: `r${Date.now().toString(36)}`, x1: a.x, y1: a.y, x2: q.x, y2: q.y, reach: 0.6 };
        if (this._heatSnap(r)) r.wall = true; // the picture: On the wall, ticked
        // its name: the room its glow goes into (beside the wall it is on)
        const { nx, ny, cx, cy, ar } = this._heatSide(r);
        const aid = [0.6, 1.5, 3].map((k) => this._heatRoomAt(cx + nx * k, (cy + ny * k) * ar)).find(Boolean) || this._heatRoomAt((r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2);
        if (aid && this.areaById.get(aid)) r.name = this.areaById.get(aid).name;
        h.rads.push(r);
        s.heatSel = { id, r: r.id };
      }
    });
    Object.assign(s, { placingBox: null, heatA: null });
    this._render();
  },

  /** On the plan: every radiator's outline that has it on (as the dashboard draws it); the selected heater's
   *  radiators as lines, the one being edited grabbable by its line (moves as a whole); the first end while drawing. */
  _heatSvg() {
    const s = this.s;
    if (!this.work) return "";
    const out = [];
    for (const { r } of this._heatAllRads()) {
      if (!r.outline) continue;
      const o = this._heatOutline(r);
      out.push(`<polygon points="${o.poly.map((q) => `${q[0] * 10},${q[1] * 10}`).join(" ")}" fill="rgba(245,243,238,.95)" stroke="rgba(110,110,110,.9)" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`);
      for (const q of o.ribs) out.push(`<line x1="${q[0] * 10}" y1="${q[1] * 10}" x2="${q[2] * 10}" y2="${q[3] * 10}" stroke="rgba(110,110,110,.7)" stroke-width="1" vector-effect="non-scaling-stroke"/>`);
    }
    if (!s.sel) return out.join("");
    const h = this._heatRec(s.sel);
    for (const r of (h && h.rads) || []) {
      const on = s.heatSel && s.heatSel.id === s.sel && s.heatSel.r === r.id;
      out.push(`<line x1="${r.x1 * 10}" y1="${r.y1 * 10}" x2="${r.x2 * 10}" y2="${r.y2 * 10}" stroke="#e8743a" stroke-width="${on ? 6 : 4}" stroke-linecap="round" stroke-opacity=".85" vector-effect="non-scaling-stroke"/>`);
      if (on) out.push(`<line class="htgrab" data-htline="1" x1="${r.x1 * 10}" y1="${r.y1 * 10}" x2="${r.x2 * 10}" y2="${r.y2 * 10}" stroke="transparent" stroke-width="18" vector-effect="non-scaling-stroke"><title>${dfH("ed.heat.drag_to_move_it_alt_anywhere")}</title></line>`);
    }
    if (s.heatA && s.placingBox && s.placingBox.startsWith(`heat:${s.sel}|`)) out.push(`<circle cx="${s.heatA.x * 10}" cy="${s.heatA.y * 10}" r="5" fill="#e8743a" vector-effect="non-scaling-stroke"/>`);
    return out.join("");
  },

  /** The selected radiator's two round ends, dragged like an opening's (approved picture: "drag the ends on the plan"). */
  _heatLayerHtml() {
    const s = this.s;
    if (!this.work || !s.sel || !s.heatSel || s.heatSel.id !== s.sel) return "";
    const r = ((this._heatRec(s.sel) || {}).rads || []).find((x) => x.id === s.heatSel.r);
    if (!r) return "";
    return `<span class="ohd dwend" data-htend="1" data-x="${r.x1}" data-y="${r.y1}" title="${dfH("ed.heat.drag_to_move_this_end")}"></span><span class="ohd dwend" data-htend="2" data-x="${r.x2}" data-y="${r.y2}" title="${dfH("ed.heat.drag_to_move_this_end")}"></span>`;
  },

  _heatEndMove(g, p) {
    const r = ((this._heatRec(this.s.sel) || {}).rads || []).find((x) => this.s.heatSel && x.id === this.s.heatSel.r);
    if (!r) return;
    const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1000) / 1000;
    if (g.which === "line") {
      // the whole radiator: as far as the pointer moved since the drag started
      const dx = p.x - g.p0.x, dy = p.y - g.p0.y, o = g.geo;
      Object.assign(r, { x1: c(o.x1 + dx), y1: c(o.y1 + dy), x2: c(o.x2 + dx), y2: c(o.y2 + dy) });
    } else if (g.which === "1") Object.assign(r, { x1: c(p.x), y1: c(p.y) });
    else Object.assign(r, { x2: c(p.x), y2: c(p.y) });
    g.moved = true;
  },

  _heatEndDone(g) {
    const r = ((this._heatRec(this.s.sel) || {}).rads || []).find((x) => this.s.heatSel && x.id === this.s.heatSel.r);
    if (!g.moved || !r) return this._render();
    if (r.wall && !g.alt && !this._heatSnap(r)) delete r.wall; // On the wall: against its wall again, turning with it
    if (g.alt) delete r.wall; // Alt: placed freely
    this._pushUndo(g.snap);
    this._scheduleSave();
    this._render();
  },
});
