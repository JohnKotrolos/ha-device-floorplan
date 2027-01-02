import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";
import { esc, nm } from "./00-head.js";
import { dfH, dfT } from "./../i18n/i18n.js";
Object.assign(DeviceFloorplanPanel.prototype, {

  // Property orientation v1 (design 14 Dec): the Orientation step, after Buildings & floors in every option.
  // North for the whole property, and each other building lined up on the site plan (where it stands and its
  // turn). The places are only for north: a building is never drawn on the site's cards.

  /** The other buildings of the draft: { name, plans, ref } (ref: the floor shown in Line up, the lowest level). */
  _propBlds(d) {
    return this._stState(d).buildings.map((g) => {
      const lv = (p) => Math.abs(this._stLevel(d, p) ?? 0);
      const withPic = g.plans.filter((p) => p.width && this._imgSrc(p));
      const ref = withPic.slice().sort((x, y) => lv(x) - lv(y))[0] || null;
      return { ...g, ref };
    });
  },

  /** A building's place in the draft: what Line up set, else the stored one, else its north gives the turn. */
  _bldPlace(d, g) {
    d.bplace = d.bplace || {};
    if (d.bplace[g.name]) return d.bplace[g.name];
    const ids = new Set(g.plans.map((p) => p.id));
    const st = (d.linked || []).map((b) => (ids.has(b.plan_id) ? b.place : null)).find((pl) => pl && pl.a != null);
    const site = this.plans.find((p) => p.id === d.site);
    const sn = site && site.north != null ? Number(site.north) : null;
    const rn = g.ref && g.ref.north != null ? Number(g.ref.north) : null;
    const a = st ? Number(st.a) : sn != null && rn != null ? (((sn - rn) % 360) + 360) % 360 : 0;
    return { x: st && st.x != null ? st.x : null, y: st && st.y != null ? st.y : null, w: st && st.w != null ? st.w : null, a, stored: !!st };
  },

  /** The building's width on the site plan (%): from the metres when both are measured, else by eye. */
  _bldW(d, g, pl) {
    const site = this.plans.find((p) => p.id === d.site);
    const ms = g.ref && this._mpp(g.ref);
    const mr = site && this._mpp(site);
    if (ms && mr) return { w: ((g.ref.width * ms) / (site.width * mr)) * 100, measured: true };
    return { w: pl.w || 25, measured: false };
  },

  /** North on the site plan now (the main floor's, through the house's turn; else the site plan's own). */
  _propNorthNow(d) {
    const main = this.plans.find((p) => p.id === d.main);
    const site = this.plans.find((p) => p.id === d.site);
    const a = d.a != null ? d.a : Number((main && main.on_site && main.on_site.a) || 0);
    if (main && main.north != null) return Math.round((((Number(main.north) + a) % 360) + 360) % 360);
    return site && site.north != null ? Math.round(Number(site.north)) : null;
  },

  /** The property's True North in the draft: the main floorplan's (the compass shows this one). */
  _propNorthMain(d) {
    const main = this.plans.find((p) => p.id === d.main);
    const w = (v) => Math.round((((v % 360) + 360) % 360) * 10) / 10 % 360;
    if (d.north !== undefined) return d.north == null ? null : w(Number(d.north) - this._propTurn(d));
    if (main && main.north != null) return w(Number(main.north));
    const site = this.plans.find((p) => p.id === d.site);
    return site && site.north != null ? w(Number(site.north) - this._propTurn(d)) : null;
  },

  /** Property orientation (John 15 Dec): one screen, in the Builder and from Manage property, the only place to set the
   *  property's True North. A card with the value and where it comes from; Align on map and Use compass under it. */
  _propStepNorth(d, name) {
    const main = this.plans.find((p) => p.id === d.main);
    const site = this.plans.find((p) => p.id === d.site);
    if (!site) return "";
    const hn = esc(d.houseName || this._houseName());
    const gref = [main, site].find((x) => x && this._geoCan(x) && this._geoSize(x)) || [main, site].find((x) => x && this._geoCan(x));
    d._gref = gref ? gref.id : null; // where the map alignment is (the compass replacing it needs to know)
    const nv = this._propNorthMain(d);
    const geo = !gref ? null : d.geo ? (d.geo.clear ? null : d.geo.plan_id === gref.id ? d.geo : gref.geo) : gref.geo;
    const st = { on: geo ? "map" : nv != null ? "compass" : "", pending: !!(d.geo && !d.geo.clear) };
    const done = this.property && this.property.done;
    const when = done ? dfT("ed.north.save") : dfT("ed.north.finish");
    const changed = d.north !== undefined || (d.geo && !d.geo.clear);
    const ok = (t) => `<small class="nok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${t}</small>`;
    let state, from;
    if (nv == null) { state = ""; from = ""; }
    else if (changed) { state = ok(st.on === "map" ? dfT("ed.north.aligned_on_the_map") : dfT("ed.north.set_with_compass")); from = dfT("ed.north.saved_when_you_press", { when }); }
    else { state = ok(dfT("ed.north.orientation_already_configured")); from = st.on === "map" ? dfT("ed.north.aligned_on_the_map_2", { name: esc(gref.name) }) : main && main.north != null ? dfT("ed.north.taken_from_main_floorplan", { name: esc(main.name) }) : dfT("ed.north.taken_from", { name: esc(site.name) }); }
    // Not set: no card (the two ways below are what to do); the intro already says it is shared, so the card doesn't
    const card = nv == null ? "" : `<div class="pocard">${this._northMini(nv)}<div class="pocv">${state}<b class="pov">${nv}°</b><small>${from}</small></div></div>`;
    // The two picture cards (Align on map, Use compass), as in Floor settings, with John's sentences (15 Dec)
    Object.assign(st, { mapSub: dfT("ed.north.find_your_property_on_a_map"), compSub: dfT("ed.north.choose_a_direction_or_enter_the_2") });
    const q = dfT("ed.north.where_is_true_north_on", { v: main ? main.name : site.name });
    const methods = `<div class="pometh">${this._northMethods(gref || site, nv, "p", "prop", geo, "", q, st)}</div>`;
    const swap = d.geo && d.geo.clear ? this._northSwapHtml("p", gref, true) : "";
    const conflict = done ? this._northConflictHtml() : "";
    const north = conflict || `${card}${methods}${swap}`;
    // The other buildings: where each stands on the site and its turn (for north; never drawn on the cards)
    const blds = this._propBlds(d);
    const cut = main && main.cut_from && main.cut_from === site.id;
    const houseTurn = d.a != null ? d.a : Number((main && main.on_site && main.on_site.a) || 0);
    const rows = [`<div class="bldrow"><span class="asi"><ha-icon icon="mdi:home-outline"></ha-icon></span><span class="ast"><b>${hn}</b><small>${esc(name(d.main))}</small></span><span class="bldt">${this._turnTxt(houseTurn)}</span><span class="bldst ok">${cut ? dfT("ed.north.cut_from_the_site_plan") : dfT("ed.north.lined_up_in_building_alignment")}</span></div>`];
    for (const g of blds) {
      const pl = this._bldPlace(d, g);
      const on = d.bsel === g.name;
      const st = !g.ref ? dfT("ed.north.no_picture") : pl.x != null ? dfT("ed.north.lined_up") : dfT("ed.north.not_lined_up");
      rows.push(`<button class="bldrow ${on ? "on" : ""}" data-act="bldsel" data-b="${esc(g.name)}" ${g.ref ? "" : "disabled"}><span class="asi"><ha-icon icon="mdi:office-building-outline"></ha-icon></span><span class="ast"><b>${esc(g.name)}</b><small>${esc(g.ref ? g.ref.name : g.plans.map((p) => p.name).join(", "))}</small></span><span class="bldt">${this._turnTxt(pl.a)}</span><span class="bldst ${pl.x != null ? "ok" : ""}">${st}</span></button>`);
    }
    const sel = blds.find((g) => g.name === d.bsel && g.ref);
    let stage = "";
    if (sel) {
      const pl = this._bldPlace(d, sel);
      const { w, measured } = this._bldW(d, sel, pl);
      const x = pl.x != null ? pl.x : 50;
      const y = pl.y != null ? pl.y : 50;
      const ar = site.width / site.height;
      const h = w * (sel.ref.height / sel.ref.width) * ar;
      const op = d.bop ?? 70;
      // The house where it stands, faint, to line the building up against
      const on = d.x != null ? { x: d.x, y: d.y, w: d.w, a: d.a } : main && main.on_site && main.on_site.x != null ? main.on_site : null;
      const house = on && main && main.width && !cut ? `<img class="alimg bldhouse" src="${esc(this._imgSrc(main) || "")}" alt="" draggable="false" style="position:absolute;left:${on.x}%;top:${on.y}%;width:${on.w}%;height:${on.w * (main.height / main.width) * ar}%;transform:translate(-50%,-50%) rotate(${on.a || 0}deg)">` : "";
      const turn = (v, label) => `<button class="btn" data-act="bldnudge" data-k="a" data-v="${v}" title="${v < 0 ? dfH("ed.prop.turn_left", { abs: Math.abs(v) }) : dfH("ed.prop.turn_right", { abs: Math.abs(v) })}">${label}</button>`;
      const size = measured
        ? `<span class="alhint">${dfH("ed.north.from_the_measurements_of_both_plans")}</span>`
        : `<button class="btn" data-act="bldnudge" data-k="w" data-v="0.97" title="${dfH("ed.north.smaller")}" aria-label="${dfH("ed.north.smaller")}">−</button><button class="btn" data-act="bldnudge" data-k="w" data-v="1.03" title="${dfH("ed.north.larger")}" aria-label="${dfH("ed.north.larger")}">+</button><span class="alhint">${dfH("ed.north.by_eye_measure_both_plans_for")}</span>`;
      stage = `<div class="proprow"><span>${dfH("ed.north.drag_onto_on_then_turn_it", { name: esc(sel.ref.name), name2: esc(sel.name), name3: nm(name(d.site)) })}</span></div>
        <div class="frstage alstage" id="bldstage" style="--ar:${ar};--sh:clamp(220px, calc(var(--dh, 90vh) - 560px), 56vh)">
          <img class="alref" src="${esc(this._imgSrc(site) || "")}" alt="" style="left:0;top:0;width:100%;height:100%" draggable="false">${house}
          <div class="alimgw" data-bldimg="1" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;transform:translate(-50%,-50%) rotate(${pl.a}deg)"><img class="alimg" src="${esc(this._imgSrc(sel.ref) || "")}" alt="" draggable="false" style="opacity:${op / 100}"></div>
        </div>
        <div class="stcard alctl">
          <div class="alrow"><span class="ash">${dfH("ed.north.rotation")}</span>${turn(-15, "−15°")}${turn(-1, "−1°")}<b class="siteang">${this._turnTxt(pl.a)}</b>${turn(1, "+1°")}${turn(15, "+15°")}</div>
          <div class="alrow"><span class="ash">${dfH("ed.north.size")}</span>${size}</div>
          <div class="alrow"><span class="ash">${dfH("ed.north.transparency")}</span><input type="range" id="bldop" min="20" max="100" step="5" value="${op}" aria-label="${dfH("ed.north.transparency_of", { name: esc(sel.ref.name) })}"></div>
        </div>`;
    }
    const bsec = blds.length ? `<h3 class="proph"><ha-icon icon="mdi:crop-rotate"></ha-icon>${dfH("ed.north.line_up_the_other_buildings")}</h3>
      <p class="fhelp">${dfH("ed.north.optional_place_each_building_where_it", { n: blds.length })}</p>
      <div class="bldlist">${rows.join("")}</div>${stage}` : "";
    // Rule 39 (John 15 Dec): what to do, why it matters (here), what happens if it's skipped (the note, in the Builder).
    // From Manage property the window's own title says "Property orientation"; in the Builder it's a step.
    const intro = `<p class="prolead">${dfH("ed.north.set_true_north_for_your_property")}</p>`;
    const head = d.single ? intro : `<div class="poh"><ha-icon icon="mdi:compass-outline"></ha-icon><b>${dfH("ed.head.property_orientation")}</b></div>${intro}`;
    const skip = d.single ? "" : `<p class="fhelp ponote">${dfH("ed.north.this_step_is_optional_your_floorplans")}</p>`;
    return `${head}${north}${bsec}${skip}`;
  },

  /** On Finish / Save: the buildings' places for property/save (the ones lined up or turned here). */
  _propPlaces(d, linked) {
    if (!d.bplace) return linked;
    const by = new Map();
    for (const g of this._propBlds(d)) for (const p of g.plans) by.set(p.id, g.name);
    return linked.map((b) => {
      const pl = d.bplace[by.get(b.plan_id)];
      if (!pl || !pl.set) return b;
      const g = this._propBlds(d).find((x) => x.name === by.get(b.plan_id));
      const w = g ? this._bldW(d, g, pl).w : pl.w;
      return { ...b, place: { a: +(pl.a || 0).toFixed(2), ...(pl.x != null ? { x: +pl.x.toFixed(3), y: +pl.y.toFixed(3), w: +(w || 25).toFixed(3) } : {}) } };
    });
  },

  /** The north chosen here, after the property is saved (the server spreads it). */
  async _propNorthApply(d) {
    if (d.north != null && !this.northCheck) { // changed here (the compass or the map): the site plan's, the rest follow
      await this._ws("plan/update", { plan_id: d.site, north: d.north });
    }
    if (d.geo && d.geo.plan_id) await this._ws("plan/update", { plan_id: d.geo.plan_id, geo: d.geo.clear ? null : { lat: d.geo.lat, lon: d.geo.lon } }); // Align on map (or the compass replaced it)
    await this._northRefresh();
  },
});
