import { dfH, dfNum, dfT } from "./../i18n/i18n.js";
import { dfTermsP, nm } from "./00-head.js";
/* 0.15 step 1: the Device Inspector shell. One layout for every kind of item: a header (name, chips,
 * "What is it?", quick actions), collapsible sections with a live summary, and a footer for destructive actions.
 * The sections hold today's controls (moved 1:1); open / closed is UI state of this session only (never saved). */
import { AS_CAT, CONN, GROUPS, PIC_DEF, PRINTER_INTS, SVG, WHAT, WHAT_LABEL, entName, esc, picName } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  /** 0.14.9.6 (handover p. 33): open / closed is kept PER ITEM (a bond as one item), this session only. */
  _isecItem() {
    const s = this.s;
    const sel = String(s.sel || "");
    if (sel.startsWith("ph:")) return sel;
    const b = sel && this.work && this.work.positions[sel] && this._bondOf(sel);
    return b && s.memberView !== sel ? `bond:${b[0]}` : sel;
  },

  /** An item starts collapsed on its first visit; a device placed in this session opens Position & placement. */
  _isOpen(key, def = false) {
    const it = this._isecItem();
    const o = (this.s.isecs || {})[it];
    if (o && key in o) return o[key];
    if (key === "pos" && this._placedNow && this._placedNow.has(it)) return true;
    return def;
  },

  _setOpen(keys, on) {
    const it = this._isecItem();
    const cur = (this.s.isecs || {})[it] || {};
    this.s.isecs = { ...(this.s.isecs || {}), [it]: { ...cur, ...Object.fromEntries(keys.map((k) => [k, on])) } };
  },

  /** A direct edit on the plan (a light handle, the picture) opens its section and moves the focus to it. */
  _openSec(key) {
    if (!this._isOpen(key)) this._setOpen([key], true);
    this._focusSec = key;
  },

  /** One collapsible section. `body` is only built when the section is open. */
  _isec(key, { title, sum, icon, body, cls = "", def = false }) {
    // H21: every section a card draws is noted, so Collapse all / Expand all act on exactly these (any card)
    const it = this._isecItem(), seen = this._isecSeen || (this._isecSeen = new Map());
    if (!seen.has(it)) seen.set(it, new Map());
    seen.get(it).set(key, def);
    const open = this._isOpen(key, def);
    const inner = open ? dfTermsP(typeof body === "function" ? body() : body) : ""; // TX-1: DF terms in its sentences
    return `<section class="isec ${cls} ${open ? "open" : ""}"><button class="ish" data-act="isec" data-key="${key}" aria-expanded="${open}"><span class="isi"><ha-icon icon="${icon}"></ha-icon></span><span class="ist"><b>${esc(title)}</b>${sum ? `<small>${esc(sum)}</small>` : ""}</span><span class="ichev">${SVG.down}</span></button>${open ? `<div class="isb">${inner}</div>` : ""}</section>`;
  },

  /** The header: back link, icon + name + sub, chips, "What is it?", quick and primary actions, active hints. */
  _ihead({ back = "", icon, name, sub, chips = "", what = "", quick = [], primary = [], hint = "" }) {
    const keys = [...((this._isecSeen && this._isecSeen.get(this._isecItem())) || new Map())];
    const anyOpen = keys.some(([k, d]) => this._isOpen(k, d));
    // 0.14.9.7 (handover pp. 4–7): only the × closes (back to the list); "‹ Back to bond" stays for bond members.
    return `<div class="ihd">${back}
      <div class="top"><span class="ico iico">${icon}</span><div style="flex:1;min-width:0">${name}<div class="sub">${sub}</div></div>
      <button class="small" data-act="iall" data-v="${anyOpen ? "0" : "1"}" title="${anyOpen ? dfT("ed.dev.collapse_all") : dfT("ed.dev.expand_all")}" aria-label="${anyOpen ? dfT("ed.dev.collapse_all") : dfT("ed.dev.expand_all")}">${anyOpen ? "⊟" : "⊞"}</button>
      <button class="small" data-act="desel" title="${dfH("ed.dev.back_to_the_list")}" aria-label="${dfH("ed.dev.back_to_the_list")}">${SVG.close}</button></div>
      ${chips ? `<div class="ichips">${chips}</div>` : ""}${what}
      ${primary.length || quick.length ? `<div class="acts">${primary.join("")}${quick.join("")}</div>` : ""}${hint}</div>`;
  },

  /** 0.15.11 (John 9 Dec): the bottom of a card holds one action, left aligned (no buttons on the right): icon, red
   *  label, a grey line saying what happens. */
  _ifoot(a) {
    return a ? `<div class="ift ift1">${this._iact(a)}</div>` : "";
  },

  _ichip(text, cls = "", tip = "") {
    return tip ? `<span class="ichipw"><span class="ichip ${cls}">${esc(text)}</span>${this._tip(tip)}</span>` : `<span class="ichip ${cls}">${esc(text)}</span>`;
  },

  // ------------------------------------------------------------------ "What is it?" (0.15 #8)
  /** What Home Assistant tells us it is: a menu line "category:sub". */
  _whatDetected(d) {
    if (!d) return "other:";
    const appl = this._applType(d.id);
    if (appl) return `appliances:${appl}`;
    // 0.15.4: what device identification found, unless the device keeps the category an older version gave it
    if (d.ident && !d.pinned && !d.loose && !d.split && d.ident.line) return this._identWhat(d);
    if (PRINTER_INTS.includes(d.integration)) return "appliances:printer";
    const cat = d.category_auto || d.group || "other";
    const ents = d.loose || d.split ? [d.entity_id] : (d.entities || []).map((e) => e.entity_id);
    const doms = new Set(ents.map((e) => String(e || "").split(".")[0]));
    const dcs = new Set(ents.map((e) => { const st = this._hass && this._hass.states[e]; return st && st.attributes ? st.attributes.device_class : null; }).filter(Boolean));
    const pick = (sub) => `${cat}:${sub}`;
    switch (cat) {
      case "lights": return pick("light");
      case "plugs_switches": return pick("plug");
      case "climate": return doms.has("fan") && !doms.has("climate") ? pick("fan") : doms.has("humidifier") ? "appliances:dehumidifier" : doms.has("climate") || doms.has("water_heater") ? pick("ac") : pick("");
      case "covers": return dcs.has("garage") || dcs.has("gate") ? "contacts:garage" : pick("shutter");
      case "contacts": return dcs.has("garage_door") ? pick("garage") : dcs.has("window") ? pick("window") : dcs.has("door") || dcs.has("opening") ? pick("door") : pick("");
      case "security": return doms.has("lock") ? pick("lock") : doms.has("alarm_control_panel") ? pick("alarm") : pick("");
      case "safety": return pick("smoke");
      case "cameras": return pick("camera");
      case "media": return dcs.has("tv") ? pick("tv") : dcs.has("speaker") ? pick("speaker") : pick("");
      case "motion": return pick("motion");
      case "sensors": return dcs.has("temperature") || dcs.has("humidity") ? pick("temp") : pick("");
      case "moving": return d.integration === "mobile_app" ? pick("phone") : doms.has("lock") && doms.has("device_tracker") ? pick("car") : pick("");
      case "network": return pick("router");
      case "buttons": return pick("remote");
      case "garden": return doms.has("valve") ? pick("valve") : d.integration === "plant" ? pick("plant") : pick("");
      default: return pick("");
    }
  },

  /** The menu line that stands for a stored choice (category + appliance / kind); "" = the detected one. */
  _whatCur(o, det = "") {
    if (!o || (!o.category && !o.appliance && !o.kind)) return "";
    const cat = o.category || (o.appliance ? "appliances" : "");
    if (o.kind === "other") return `${cat}:`;
    const exact = `${cat}:${o.appliance || o.kind || ""}`;
    if ((o.appliance || o.kind) && WHAT_LABEL[exact]) return exact;
    // Chosen before 0.15 (a category only): the detected line when it is of that category, else its first line.
    if (String(det).startsWith(`${cat}:`) && WHAT_LABEL[det]) return det;
    return Object.keys(WHAT_LABEL).find((k) => k.startsWith(`${cat}:`)) || exact;
  },

  _whatLabel(v) {
    if (WHAT_LABEL[v]) return WHAT_LABEL[v];
    const cat = String(v).split(":")[0];
    return WHAT_LABEL[`${cat}:`] || (GROUPS[cat] || GROUPS.other)[0];
  },

  /** The "What is it?" select of a device, or of a bond (key "bond:<id>"). */
  _whatHtml(d, optKey) {
    const det = this._whatDetected(d);
    let cur = this._whatCur(this.deviceOpts[optKey], det);
    const pos = this.work && this.work.positions[optKey];
    if (!cur && pos && AS_CAT[pos.as] && !this._applType(optKey)) cur = this._whatCur({ category: AS_CAT[pos.as] }, det); // set by the older "Acts as"
    const groups = WHAT.map(([h, opts]) => `<optgroup label="${esc(h)}">${opts.map(([v, l]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</optgroup>`).join("");
    // 0.15.4: a device set up before keeps its type ("current"); a better detection is one more line to pick
    const first = d && d.ident_improve
      ? `<option value="" ${cur ? "" : "selected"}>${dfH("ed.dev.current", { whatlabel: esc(this._whatLabel(det)) })}</option><option value="ident:accept">${dfH("ed.dev.detected", { whatlabel: esc(this._whatLabel(this._identWhat(d))) })}</option>`
      : `<option value="" ${cur ? "" : "selected"}>${dfH("ed.dev.detected", { whatlabel: esc(this._whatLabel(det)) })}</option>`;
    return `<label class="iwhat"><span>${dfH("ed.g.what_is_it")} ${this._tip("what")}</span><select data-act="what" data-key="${esc(optKey)}">${first}${groups}</select></label>`;
  },

  // ------------------------------------------------------------------ section summaries
  _sumPos(st, pos) {
    const s = { placed: dfT("ed.dev.confirmed"), approx: dfT("ed.dev.approximate"), unplaced: dfT("ed.dev.not_on_the_plan"), hiddenroom: dfT("ed.dev.room_hidden"), skipped: dfT("ed.dev.skipped"), elsewhere: this._elseName() }[st] || "";
    if (!pos) return s;
    const pre = { 0: dfT("ed.dev.floor"), 0.8: dfT("ed.dev.desk"), 1.5: dfT("ed.dev.wall"), 2.2: dfT("ed.dev.high_on_the_wall"), 2.6: dfT("ed.dev.ceiling") };
    const d = this.byId.get(this.s.sel);
    const am = { floor: 0, desk: 0.8, wall: 1.5, high: 2.2, ceiling: Number((this._plan() || {}).ceiling || 2.6) }[d && !pos.h_off && !this._bondOf(d.id) ? d.mount : ""];
    const h = typeof pos.h === "number" ? `${pre[pos.h] ? `${pre[pos.h]} ` : ""}${dfNum(pos.h)} ${dfT("ed.g.m")}` : am != null ? dfT("ed.dev.m_automatic", { v: pre[am] || dfT("ed.dev.ceiling"), am }) : dfT("ed.dev.height_not_set");
    return [s, h].filter(Boolean).join(" · ");
  },

  _sumShow(rec) {
    if (!rec) return "";
    if (rec.pic) {
      const nm = rec.pic.src.startsWith("lib:") ? picName(rec.pic.src.slice(4)) : dfT("ed.dev.your_own_picture");
      return dfT("ed.dev.picture", { nm, w: rec.pic.w, r: rec.pic.r || 0 });
    }
    return rec.touch ? dfT("ed.dev.touch_area") : dfT("ed.dev.icon");
  },

  _sumLight(id) {
    const s = this._shape(id);
    if (!s) return "";
    const L = { bulb: dfT("ed.dev.bulb"), spot: dfT("ed.dev.spot"), strip: dfT("ed.dev.strip"), panel: dfT("ed.dev.panel"), wall: dfT("ed.dev.wall_lamp"), xmas: dfT("ed.dev.christmas_lights"), screen: dfT("ed.dev.screen_glow"), drum: dfT("ed.dev.drum"), line: dfT("ed.dev.line"), none: dfT("ed.dev.none") };
    const xm = s.type === "xmas" ? [{ line: dfT("ed.dev.line"), scatter: dfT("ed.dev.scattered"), spiral: dfT("ed.dev.spiral"), rings: dfT("ed.dev.rings") }[s.lay || "line"], { steady: dfT("ed.dev.steady"), twinkle: dfT("ed.dev.twinkle"), chase: dfT("ed.dev.chase"), flash: dfT("ed.dev.flash") }[s.fx || "steady"]].filter(Boolean) : [];
    // 0.15.0.1: a machine says its kind too ("Washer · Drum"); Something else = Off.
    const g = !this._isTv(id) && this._glowKind(id);
    if (g === "none_appl") return dfT("ed.dev.off");
    const kind = g ? [{ washer: dfT("ed.dev.washer"), dryer: dfT("ed.dev.dryer"), dishwasher: dfT("ed.dev.dishwasher") }[g]] : [];
    return [...kind, L[s.type] || s.type, ...xm].join(" · ") + (s.auto ? ` · ${dfT("ed.dev.automatic")}` : "");
  },

  _sumAir(id) {
    const eid = this._climateEnt(id);
    if (!eid) return "";
    if (!this._canCool(eid)) return dfT("ed.dev.warm_glow_while_heating");
    const c = this._air(id);
    return c.type === "none" ? dfT("ed.dev.none") : (c.s <= 40 ? dfT("ed.dev.air_flow_narrow") : (c.s >= 80 ? dfT("ed.dev.air_flow_wide") : dfT("ed.dev.air_flow_normal")));
  },

  _sumOpen(id) {
    const eid = this._openingEnt(id), op = eid && this._dwOf(eid), o = op && this._dwGet(op);
    return o ? this._dwName(o) : dfT("ed.dev.not_assigned");
  },

  _sumLooks(rec) {
    const p = rec && rec.pic;
    if (!p) return "";
    const lk = p.looks || {};
    const nm = (k) => dfT(`ed.dev.look_${lk[k] || PIC_DEF[k]}`);
    const hl = p.hl ? ` · ${{ glow: dfT("ed.dev.glow"), breathing: dfT("ed.dev.breathing"), pulse: dfT("ed.dev.breathing"), flow: dfT("ed.dev.flow"), tint: dfT("ed.dev.tint"), sparkle: dfT("ed.dev.sparkle"), spin: dfT("ed.dev.spin") }[p.hl.look] || dfT("ed.dev.highlight")}` : "";
    return `${nm("on")} / ${nm("off")} / ${nm("un")}${hl}`;
  },

  _sumMobile(rec) {
    if (!rec) return "";
    const v = rec.mobile_pic || (rec.photo ? "photo" : rec.pic ? "plan" : "icon");
    return { photo: dfT("ed.dev.own_picture"), plan: dfT("ed.dev.plan_picture"), icon: dfT("ed.dev.icon") }[v];
  },

  // ------------------------------------------------------------------ the sections of a placed spot
  /** Position & placement: height, Snap to wall, a shared spot (front / back, or the height order), bond with it. */
  _secPos(d, st, pos, extra = "") {
    const id = d.id;
    let stack = "";
    const cl = pos && this._clusters().find((c) => c.m.some((m) => m.d.id === id));
    if (cl && cl.m.length > 1) {
      const others = cl.m.filter((m) => m.d.id !== id).map((m) => m.d.name).join(", ");
      const same = cl.m.filter((m) => m.d.id !== id && this._canBond(id, m.d.id));
      const byH = cl.m.every((m) => typeof m.pos.h === "number");
      stack = `<div class="note">${dfH("ed.dev.same_spot_as_not_bonded", { others: esc(others) })} ${this._tip("stack")}<br>${byH ? `<span style="color:var(--df-sec)">${dfH("ed.dev.order_follows_the_mounting_height_highest")}</span>` : `<button class="link" data-act="front">${dfH("ed.dev.bring_to_front")}</button><button class="link" data-act="back">${dfH("ed.dev.send_to_back")}</button>${this._tip("front")}`}${same.length ? `<br><button class="link" data-act="bondask" data-id="${esc(same[0].d.id)}">${dfH("ed.dev.bond_with", { name: esc(same[0].d.name) })}</button>` : ""}</div>`;
    }
    // 0.15.8: always there once the plan has rooms; on the wall already: shown done, so it can still be found
    const rooms = Object.values((this.work && this.work.shapes) || {}).some((sh) => Array.isArray(sh) && sh.length >= 3);
    const snap = pos && rooms ? (() => {
      if (!this._wallSpot(this.s.sel)) return `<span class="acts"><button class="btn" disabled title="${dfH("ed.dev.already_on_the_edge_of_its")}">${dfH("ed.dev.snap_to_wall", { magnet: SVG.magnet })}</button><span class="onwall">${dfH("ed.dev.on_the_wall", { check: SVG.check })}</span>${this._tip("snap")}</span>`;
      const n = this._stackOf(this.s.sel).length;
      return `<span class="acts"><button class="btn" data-act="snapwall" title="${n > 1 ? dfT("ed.dev.move_all_devices_at_this_spot", { n }) : dfT("ed.dev.move_it_onto_the_nearest_edge")}">${dfH("ed.dev.snap_to_wall", { magnet: SVG.magnet })}</button>${this._tip("snap")}</span>`;
    })() : "";
    return this._isec("pos", { title: dfT("ed.dev.position_and_placement"), sum: this._sumPos(st, pos), icon: "mdi:map-marker-outline", body: () => `${this._heightHtml(d, pos)}${snap}${stack}${extra}` });
  },

  /** On the plan it shows (icon / picture / touch area), State & visibility, Picture on the Mobile card. */
  _secBody(d, rec, bond = false, effects = "") {
    if (!rec) return "";
    const out = [];
    out.push(this._isec("show", {
      title: dfT("ed.g.on_the_plan_it_shows"), sum: this._sumShow(rec), icon: "mdi:image-outline",
      body: () => this._showHtml(d, rec, bond),
    }));
    // 0.14.9.6: State & visibility belongs to the picture, so it sits right under it; effects follow.
    if (rec.pic) out.push(this._isec("looks", { title: dfT("ed.dev.state_and_visibility"), sum: this._sumLooks(rec), icon: "mdi:eye-outline", body: () => this._picMainHtml(d, rec, bond, "looks") }));
    if (effects) out.push(effects);
    out.push(this._isec("mobile", { title: dfT("ed.g.picture_on_the_mobile_card"), sum: this._sumMobile(rec), icon: "dfp:mobile", body: () => this._photoHtml(rec, d, bond) }));
    return out.join("");
  },

  /** Light (or TV glow / appliance shape), air flow and opening: only where they apply. */
  _secEffects(d, lightOnly = false) {
    const out = [];
    let L = this._lightSectionHtml(d);
    // 0.15.11: a controller lights only what is chosen here (e.g. Screen glow), from its own main entity
    if (L && this._isController(d)) L = `<p class="fhelp">${dfH("ed.dev.a_controller_lights_only_what_you")}</p>${L}`;
    if (L) {
      const tv = this._isTv(d.id);
      const appl = !tv && this._glowKind(d.id);
      out.push(this._isec("light", { title: tv ? dfT("ed.dev.tv_glow_on_the_plan") : appl ? dfT("ed.dev.machine_glow_on_the_plan") : dfT("ed.dev.light_on_the_plan"), sum: this._sumLight(d.id), icon: tv ? "mdi:television" : appl ? "mdi:washing-machine" : "mdi:lightbulb-on-outline", cls: "amber", body: L }));
    }
    if (this._isHeater(d.id)) out.push(this._isec("heat", { title: dfT("ed.dev.heating_on_the_plan"), sum: this._heatSum(d.id), icon: "mdi:radiator", cls: "amber", body: () => this._heatSectionHtml(d) }));
    const A = this._airSectionHtml(d);
    if (A) out.push(this._isec("air", { title: dfT("ed.dev.air_flow_on_the_plan"), sum: this._sumAir(d.id), icon: "mdi:air-conditioner", body: A }));
    if (lightOnly) return out.join(""); // a bond: light, and air flow when it is led by an AC (0.14.9.8)
    const O = this._openSectionHtml(d);
    if (O) out.push(this._isec("open", { title: dfT("ed.dev.opening_on_the_plan"), sum: this._sumOpen(d.id), icon: "mdi:window-open-variant", body: O }));
    return out.join("");
  },

  // ------------------------------------------------------------------ the inspector
  _detailsHtml() {
    const s = this.s;
    if (String(s.sel || "").startsWith("ph:")) return this._phantomCardHtml(s.sel.slice(3));
    const sb = s.sel && this.work && this.work.positions[s.sel] && this._bondOf(s.sel);
    if (sb && s.memberView !== s.sel) return this._bondCardHtml(sb);
    if (s.sel && !this.byId.has(s.sel) && this.work && this.work.positions[s.sel]) return this._removedHtml();
    const d = s.sel && this.byId.get(s.sel);
    if (!d) return "";
    const st = this._status(d);
    const onPlan = st === "placed" || st === "approx";
    const pos = onPlan ? this.work.positions[d.id] : null;
    const kind = d.split ? "split" : d.loose ? "loose" : "device";
    // Header
    // 0.15.3: an entry that is only a router's view of the device says so on the network chip, not in its own line
    const seenBy = (d.merged_info || []).filter((m) => m.router && m.integration).map((m) => this._intName(m.integration));
    const conns = (d.conns || []).map((c) => `<span class="ichip" ${c === "network" && seenBy.length ? `title="${dfT("ed.dev.seen_by", { join: esc([...new Set(seenBy)].join(", ")) })}"` : ""} style="color:${(CONN[c] || CONN.other).color};background:color-mix(in srgb, ${(CONN[c] || CONN.other).color} 14%, transparent)">${(CONN[c] || CONN.other).label}</span>`).join("");
    const stChip = { placed: [dfT("ed.dev.confirmed_2"), "ok"], approx: [dfT("ed.dev.approximate_2"), "ap"], unplaced: [dfT("ed.dev.not_on_the_plan_yet"), "tp"], hiddenroom: [dfT("ed.side.its_room_is_hidden_on_this"), ""], skipped: [dfT("ed.dev.skipped_nothing_changes_in_ha"), ""], elsewhere: [`${this._plan() && this._plan().site ? `${dfT("ed.dev.in_house")} ·` : dfT("ed.dev.on")} ${(this._otherFloorPlan(d) || {}).name || dfT("ed.g.another_floor")}`, "el"] }[st] || ["", ""];
    const bnd0 = this._bondOf(d.id);
    const phIn = Object.values((this.work && this.work.phantoms) || {}).filter((ph) => (ph.members || []).includes(d.id));
    // 0.14.9.14: the status in the one status look; the other chips stay tags.
    // 0.15.2 header v2: room chip · status · connection (one row, wraps); "not placed" is said only by the status.
    const roomId = onPlan ? (kind === "device" || d.physical ? d.area_id || this._spotRoom(d.id) : this._spotRoom(d.id)) : null;
    let chips = (roomId ? this._roomChip(roomId, d.id) : "") + (st === "placed" ? this._stat("ok", dfT("ed.dev.confirmed")) : st === "approx" ? `<span class="ichipw">${this._stat("warn", dfT("ed.dev.approximate"))}${this._tip("approx")}</span>` : this._ichip(stChip[0], stChip[1])) + conns;
    // 0.15.3: model / maker / firmware on hover (HA's wording "model by maker"), and in Advanced; no header line
    const about = this._aboutLine(kind === "split" ? this.byId.get(d.of) || d : d);
    if (phIn.length && onPlan) chips += `<span class="ichipw"><span class="ichip">${dfH("ed.dev.part_of_phantom", { join: phIn.map((ph) => esc(ph.name || dfT("ed.dev.phantom"))).join(", ") })}</span>${this._tip("phantom")}</span>`;

    const zmem = kind === "device" ? this._zhaGroupsOf(d) : null;
    const zAll = zmem && zmem.every((m) => bnd0 && bnd0[1].includes(m));
    if (zmem) chips += `<span class="ichipw"><span class="ichip" title="${esc(zmem.map((m) => (this.byId.get(m) || {}).name || m).join(", "))}">${zAll ? dfH("ed.dev.zha_group_of_bonded", { n: zmem.length }) : dfH("ed.dev.zha_group_of", { n: zmem.length })}</span>${this._tip("zha")}</span>`;

    const primary = [];
    if (st === "approx") primary.push(`<button class="btn primary" data-act="confirm">${dfH("ed.dev.confirm_position")}</button>`);
    // 0.15 #1: grabbed = already being placed: say so (no button that does nothing); else the button grabs it.
    const grabbed = this.s.placing === d.id && (st === "unplaced" || st === "hiddenroom");
    if (grabbed) primary.push(`<span class="grabbed">${this._stat("tp", dfT("ed.dev.ready_to_place_click_on_the"))}<button class="link" data-act="stopplace">${dfH("ed.dev.stop")}</button></span>`);
    else if (st === "unplaced" || st === "hiddenroom") primary.push(`<button class="btn primary" data-act="placeit">${d.loose ? dfT("ed.dev.add_to_plan") : dfT("ed.dev.place_on_plan")}</button>`);
    if (st === "elsewhere") primary.push(`<button class="btn primary" data-act="movehere">${dfH("ed.dev.move_to_this_floor")}</button>`);
    if (st === "skipped") primary.push(`<button class="btn outline" data-act="unskip">${dfH("ed.dev.add_to_plan")}</button>`);
    const mainEnt = this.mainEntity[d.id] || d.main_entity || d.entity_id;
    const mainName = (mainEnt && this._hass && this._hass.states[mainEnt] && this._hass.states[mainEnt].attributes.friendly_name) || d.name;
    const quick = [`<button class="btn" data-act="info" data-id="${esc(d.id)}" title="${dfH("ed.dev.home_assistant_s_more_info_for", { mainName: esc(mainName) })}">${dfH("ed.dev.more_info", { info: SVG.info })}</button>`];
    if (kind === "device") quick.push(`<button class="btn" data-act="devpage" title="${dfH("ed.dev.open_this_device_in_home_assistant")}">${dfH("ed.dev.device_page", { ext: SVG.ext })}</button>`);
    // 0.15: a split part whose device is on another plan of the property (switch in the house, light outside).
    const ofPlan = kind === "split" && !(this.work && this.work.positions[d.of]) ? this.plans.find((p) => p.id !== this.s.planId && p.positions && p.positions[d.of]) : null;
    if (kind === "split") quick.push(ofPlan ? `<button class="btn" data-act="plan" data-id="${esc(ofPlan.id)}">${dfH("ed.dev.open", { name: esc(ofPlan.name) })}</button>` : `<button class="btn" data-act="selid" data-id="${esc(d.of)}">${dfH("ed.dev.go_to", { name: esc((this.byId.get(d.of) || {}).name || dfT("ed.dev.device_low")) })}</button>`);
    if (onPlan) quick.push(`<button class="btn" data-act="locate" data-id="${esc(d.id)}" title="${dfH("ed.dev.show_it_on_the_plan")}">${dfH("ed.dev.locate", { locate: SVG.locate })}</button>`);
    if (zmem && !zAll && onPlan) quick.push(`<button class="btn" data-act="zhabond">${dfH("ed.dev.bond_them_as_one_marker")}</button>`);
    const bnd = this._bondOf(d.id);
    const back = bnd && onPlan ? `<button class="link back" data-act="bondback">${dfH("ed.dev.back_to_bond", { bondname: esc(this._bondName(bnd)) })}</button>` : "";
    const dev = kind === "split" ? this.byId.get(d.of) : null;
    // 0.15.12 (D1): one pattern for a part: "Part of <device>", details after ("· 7 of 9", "· on <plan>")
    const partOf = kind === "split" ? (ofPlan ? dfT("ed.dev.part_of_on", { v: esc(dev ? dev.name : dfT("ed.dev.a_device")), name: esc(ofPlan.name) }) : dfT("ed.dev.part_of", { v: esc(dev ? dev.name : dfT("ed.dev.a_device")), v2: this._partIndex(d) ? ` · ${this._partIndex(d)}` : "" })) : "";
    const sub = kind === "split" ? partOf + (ofPlan || !(this.work && this.work.positions[d.of]) ? ` ${this._tip("splitpart")}` : "") : kind === "loose" ? `${dfT("ed.dev.entity_without_a_device", { entityid: esc(d.entity_id) })} ${this._tip("loose")}` : onPlan ? "" : esc([d.area_name || dfT("ed.dev.no_area"), d.manufacturer, d.model].filter(Boolean).join(" · "));
    const name = d.parts && d.parts.length && onPlan ? `<input class="nmin" id="devlabel" value="${esc(this._pl(d))}" placeholder="${esc(d.name)}" aria-label="${dfH("ed.dev.name_on_the_plan")}" maxlength="60" ${about ? `title="${esc(about)}"` : ""}>` : `<div class="nm" ${about ? `title="${esc(about)}"` : ""}>${esc(d.name)}</div>`;
    let conn = "";
    if (kind === "device") {
      const kids = this.devices.filter((x) => !x.loose && x.via === d.id);
      const hub = d.via && this.byId.get(d.via);
      const bits = [];
      if (hub) bits.push(`${dfH("ed.dev.connected_through")} <button class="link" style="padding:0" data-act="selid" data-id="${esc(hub.id)}">${esc(hub.name)}</button>`);
      // 0.15.2: a count; the names on demand (Home Assistant's "connected via").
      if (kids.length) bits.push(s.kidsOpen === d.id ? `${dfH("ed.dev.devices_connect_through_it", { n: kids.length, join: kids.map((k) => esc(k.name)).join(", ") })} <button class="link" style="padding:0" data-act="kidsopen">${dfH("ed.dev.less")}</button>` : `<button class="link" style="padding:0" data-act="kidsopen" title="${dfH("ed.dev.show_their_names")}">${dfH("ed.dev.devices_connect_through_it_i", { n: kids.length })}</button>`);
      if (bits.length) conn = `<div class="ihint">${bits.join(" · ")}</div>`;
    }
    const hint = (st === "unplaced" || st === "hiddenroom" ? `<div class="ihint">${grabbed ? dfT("ed.dev.or_drag_it_from_the_list") : dfT("ed.dev.place_it_or_drag_it_from")}</div>` : "") + conn;
    // 0.14.9.8: an entity without a device (a YAML AC, a template…) and devices named after it ("Maximos Bedroom AC" →
    // "… AC Power", "… AC Remote") look like one thing: suggest bonding them (never automatic).
    let sugg = "";
    if (kind === "loose" && onPlan && !this._isGone(d)) { // GN-1: nothing to bond with a device that is gone
      const nm = String(d.name || "").trim().toLowerCase();
      const bondNow = this._bondOf(d.id);
      const like = nm.length >= 3 ? this.devices.filter((x) => !x.loose && x.id !== d.id && !this.skipped.has(x.id) && String(x.name || "").toLowerCase().startsWith(`${nm} `) && !(bondNow && bondNow[1].includes(x.id))).slice(0, 4) : [];
      if (like.length) sugg = `<div class="ihint sugg">${dfH("ed.dev.looks_like_one_thing", { join: like.map((x) => esc(x.name)).join(", ") })}${this._tip("bond")}<br><button class="btn" data-act="bondsugg" data-ids="${esc(like.map((x) => x.id).join(","))}">${dfH("ed.dev.bond_them_as_one_marker")}</button></div>`;
    }
    const wc = kind === "device" || (kind === "loose" && d.physical) ? this._whatCompact(d, d.id) : { chip: "", row: "" };
    // 0.15.2: one context line from Home Assistant's own state, plus relationships (one line each).
    const ctx = [this._ctxLine(d)];
    if (d.parts && d.parts.length) ctx.push(`<button class="link" style="padding:0" data-act="isec" data-key="bond">${dfH("ed.dev.linked_devices_1_marker_on_the", { v: d.parts.length + 1 })}</button>`);
    // 0.15.11: a device taken out of DF's automatic bond, while it isn't in a bond made by hand: the way back.
    const viaD = d.part_override === "own" && !bnd0 && d.via && this.byId.get(d.via);
    if (kind === "device" && d.part_override === "own" && !bnd0) ctx.push(`<span>${viaD ? dfH("ed.dev.not_bonded_automatically_with", { name: esc(viaD.name) }) : dfH("ed.dev.not_bonded_automatically")} ${this._tip("autobond")}</span> <button class="link" style="padding:0" data-act="partauto" data-id="${esc(d.id)}">${dfH("ed.dev.bond_again")}</button>`);
    // 0.15.5: the same device listed twice is merged silently (Advanced says so); only "placed twice" needs a fix here.
    for (const o of d.placed_twice_with || []) {
      const od = this.byId.get(o);
      if (od) ctx.push(`<span>${dfH("ed.dev.placed_twice_is_the_same_device", { name: esc(od.name) })} ${this._tip("samedevice")}</span> <button class="link" style="padding:0" data-act="keepone" data-id="${esc(o)}">${dfH("ed.dev.keep_one_marker")}</button>`);
    }
    const ctxHtml = ctx.filter(Boolean).length ? `<div class="ictx">${ctx.filter(Boolean).join(" · ")}</div>` : "";
    const head = this._ihead({ back, icon: this._iconHtml(d), name: name + wc.chip, sub, chips: chips + ctxHtml, what: wc.row, quick, primary, hint: hint + sugg });
    // Sections
    const secs = [];
    // 0.15.11: a bond DF made automatically (a part HA connects through this device: an AMS, NAS drives, an outlet)
    // shows like any bond: the members, × takes one out (it becomes its own device on the same spot).
    if (kind === "device" && d.parts && d.parts.length) {
      const v = this._ringVars(d);
      const row = (nm, sub, x) => `<div class="mem"><span class="cring" style="--c1:${v.c1}">${this._iconHtml(d)}</span><span class="mnm" title="${esc(nm)}">${esc(nm)}</span><span class="mst">${esc(sub || "")}</span>${x}</div>`;
      secs.push(this._isec("bond", {
        title: dfT("ed.g.bonded_devices"), sum: dfT("ed.dev.devices_bonded_automatically", { v: d.parts.length + 1 }), icon: "mdi:link-variant",
        body: () => `<p class="fhelp">${dfH("ed.dev.bonded_automatically_by_device_floorplan_hom", { n: d.parts.length, name: esc(d.name) })} ${this._tip("autobond")}</p>
          <div class="mems">${row(d.name, dfT("ed.dev.this_device"), "")}${d.parts.map((p) => row(p.name, p.model, `<button class="small" data-act="partown" data-id="${esc(p.id)}" aria-label="${dfH("ed.dev.take_out_of_the_bond", { name: esc(p.name) })}" title="${dfH("ed.dev.take_it_out_of_the_bond")}">✕</button>`)).join("")}</div>
          <div style="font-size:12px;color:var(--df-sec)">${dfH("ed.dev.takes_one_out_of_the_bond")}</div>`,
      }));
    }
    const partsSec = kind === "device" && onPlan ? this._partsSecHtml(d) : "";
    if (partsSec) secs.push(partsSec, `<div class="ilabel">${dfH("ed.dev.controller_settings")}</div>`);
    if (kind === "split" && !ofPlan && this.byId.get(d.of)) secs.push(this._partsSecHtml(this.byId.get(d.of), d.id), `<div class="ilabel">${dfH("ed.dev.part_settings")}</div>`);
    if (onPlan) {
      secs.push(this._outDevHtml(d, pos)); // TB1: a thermometer placed outside
      secs.push(this._secPos(d, st, pos));
      if (!bnd) secs.push(this._secBody(d, pos, false, this._secEffects(d)));
      else secs.push(this._secEffects(d));
    }
    // HT10: on another floor it heats, only this floor's radiators and heated rooms
    if (st === "elsewhere" && this._heatHome(d.id)) secs.push(this._isec("heat", { title: dfT("ed.dev.heating_on_this_floor"), sum: this._heatSum(d.id), icon: "mdi:radiator", cls: "amber", body: () => this._heatSectionHtml(d) }));
    // Advanced (handover p. 22): only real settings; explanations live in the ⓘ.
    const adv = [];
    const advSum = [];
    if (kind === "split") {
      if (!d.entity_id.startsWith("light.")) {
        adv.push(`<label class="fl">${dfH("ed.dev.acts_as")}<select data-act="splitas"><option value="">${dfH("ed.dev.as_in_home_assistant", { v: esc(d.entity_id.split(".")[0]) })}</option>${[["light", dfT("ed.dev.light")], ["switch", dfT("ed.dev.switch")], ["fan", dfT("ed.dev.fan")], ["heater", dfT("ed.dev.heater")], ["other", dfT("ed.dev.other")]].map(([k, l]) => `<option value="${k}" ${d.as === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>`);
        if (d.as === "heater") adv.push(`<div class="ihint">${dfH("ed.dev.heater_adds_heating_on_the_plan")}</div>`);
        advSum.push(d.as ? dfT("ed.dev.acts_as_2", { as: d.as }) : dfT("ed.dev.acts_as_in_home_assistant"));
      }
    }
    // HT1: a switch / relay device that runs the heating is made a heater by the user
    const asMain = kind === "device" && onPlan && String(this.mainEntity[d.id] || d.main_entity || "");
    if (asMain && /^(switch|input_boolean)\./.test(asMain)) {
      const cur = (pos && pos.as) || "";
      adv.push(`<label class="fl">${dfH("ed.dev.acts_as")}<select data-act="splitas"><option value="">${dfH("ed.dev.as_in_home_assistant", { v: esc(asMain.split(".")[0]) })}</option><option value="heater" ${cur === "heater" ? "selected" : ""}>${dfH("ed.dev.heater")}</option></select></label>`);
      if (cur === "heater") adv.push(`<div class="ihint">${dfH("ed.dev.heater_adds_heating_on_the_plan")}</div>`);
      advSum.push(cur === "heater" ? dfT("ed.dev.acts_as_heater") : dfT("ed.dev.acts_as_in_home_assistant"));
    }
    if (kind === "device") {
      // 0.15.11 (John 9 Dec): bonds are one thing for the user; a bond DF made automatically shows in its own Bonded
      // devices section (above), Advanced holds nothing about bonds.
      if (onPlan && !partsSec) {
        const sw = this._switchables(d);
        const spots = this._splitSpots(d.id);
        if (sw.length) {
          const open = spots.length || s.splitOpen === d.id;
          if (!open) adv.push(`<span class="acts"><button class="btn" data-act="splitopen">${dfH("ed.dev.place_a_part_elsewhere")}</button>${this._tip("split")}</span>`);
          else {
            const rows = sw.map((e) => {
              const key = `entity:${e.entity_id}`;
              const placed = spots.includes(key);
              const placing = s.placingBox === `${d.id}|${e.entity_id}`;
              const nm = (e.name && e.name !== e.entity_id ? e.name : null) || entName(this._hass, e.entity_id);
              const btn = placed
                ? `${this._stat("ok", "placed")}<button class="small" data-act="locate" data-id="${esc(key)}" title="${dfH("ed.dev.show_on_plan")}" aria-label="${dfH("ed.dev.show_on_plan")}">${SVG.locate}</button><button class="small" data-act="splitdel" data-id="${esc(key)}" title="${dfH("ed.dev.show_with_the_device_no_own")}" aria-label="${dfH("ed.dev.show_with_the_device")}"><ha-icon icon="mdi:call-merge"></ha-icon></button>`
                : placing ? `<span style="font-size:12px">${dfH("ed.dev.click_on_the_plan")}</span><button class="link" data-act="boxcancel">${dfH("ed.dev.cancel")}</button>`
                  : `<button class="link" data-act="splitplace" data-id="${esc(e.entity_id)}">${dfH("ed.dev.place_where_it_acts")}</button>`;
              return `<div class="srow"><span class="snm" title="${esc(e.entity_id)}">${esc(nm)}</span>${btn}</div>`;
            }).join("");
            adv.push(`<div class="note split"><div><b>${dfH("ed.dev.device_parts_split")}</b> ${this._tip("split")}</div>${rows}</div>`);
          }
          advSum.push(spots.length ? dfT("ed.dev.split_parts_placed", { n: spots.length }) : dfT("ed.dev.can_be_split"));
        }
      }
      // 0.15.5: the same device through another integration (same MAC): one line, and Separate if it's wrong.
      const infoOf = (id) => (d.merged_info || []).find((m) => m.id === id);
      for (const t of d.also_as || []) {
        const m = infoOf(t);
        const where = m ? `${esc(m.name)}${m.integration ? ` (${esc(this._intName(m.integration))})` : ""}` : esc(t);
        adv.push(`<div class="irow"><span class="rowl">${dfH("ed.dev.also_in_home_assistant_as", { where })} ${this._tip("samedevice")}</span><button class="btn" data-act="mergeoff" data-id="${esc(t)}">${dfH("ed.dev.separate")}</button></div>`);
        advSum.push(dfT("ed.g.same_device"));
      }
      for (const o of d.kept_apart_from || []) {
        const od = this.byId.get(o);
        adv.push(`<div class="irow"><span class="rowl">${dfH("ed.dev.kept_apart_from_same_mac", { v: nm(od ? od.name : o) })} ${this._tip("samedevice")}</span><button class="btn" data-act="mergeon" data-id="${esc(o)}">${dfH("ed.dev.treat_as_the_same_device")}</button></div>`);
        advSum.push(dfT("ed.dev.kept_apart"));
      }
      if (about) adv.push(`<div class="irow"><span class="rowl">${dfH("ed.dev.device")}</span><span class="ivr">${esc(about)}</span></div>`);
      // 0.15.5: run device identification again for this device (after a change in Home Assistant, or to see it fresh)
      if (d.ident && !d.split && !d.loose) adv.push(this._identBlockHtml(d)); // 0.15.8: Advanced → Identification
      if (st !== "skipped") {
        adv.push(`<span class="acts"><button class="btn" data-act="skipone">${dfH("ed.dev.skip_this_device")}</button>${this._tip("skip")}</span>`);
        if (d.integration) {
          const same = this.devices.filter((x) => !x.loose && x.integration === d.integration && !this.skipped.has(x.id) && !(this.work && this.work.positions[x.id]));
          if (same.length > 1) adv.push(`<button class="link" style="align-self:flex-start;padding:0" data-act="skipint" data-int="${esc(d.integration)}">${dfH("ed.dev.skip_all_not_on_the_plan", { n: same.length, intname: esc(this._intName(d.integration)) })}</button>`);
        }
        advSum.push(dfT("ed.dev.skip"));
      }
    }
    if (adv.length) secs.push(this._isec("adv", { title: dfT("ed.dev.advanced"), sum: advSum.join(" · "), icon: "mdi:tune-variant", body: adv.join("") }));
    // Footer (0.15.11): one action. A part: Unsplit (a 1:1 split) or Remove from the plan (it stays a part); a bond
    // member seen on its own: Take out of the bond. 0.15.12 (D3): a real box with parts on the plan can't leave the
    // plan: its footer takes its parts off (Unsplit, or Remove parts); a virtual controller leaves alone, parts stay.
    let foot = null;
    const nSp = this._splitSpots(d.id).length;
    if (kind === "split") {
      const ctl = this.byId.get(d.of);
      foot = this._oneToOne(d.of)
        ? { act: "partoff", id: d.id, icon: "mdi:call-merge", label: dfT("ed.dev.unsplit"), noteHtml: dfT("ed.dev.merges_with_as_one_marker", { name: esc(d.name), v: nm(ctl ? ctl.name : dfT("ed.dev.its_device")) }) }
        : { act: "partoff", id: d.id, icon: "mdi:map-marker-remove-outline", label: dfT("ed.dev.remove_from_the_plan"), noteHtml: dfT("ed.dev.goes_back_to_s_list_of", { v: nm(ctl ? ctl.name : dfT("ed.dev.its_device")) }) };
    } else if (onPlan && bnd && s.memberView === d.id) {
      foot = { act: "bout", id: d.id, icon: "mdi:link-variant-minus", label: dfT("ed.dev.take_out_of_the_bond_2"), note: dfT("ed.dev.it_keeps_its_own_marker_at") };
    } else if (onPlan && this._boxHeld(d)) {
      foot = this._partsOffAct(d);
    } else if (onPlan) {
      foot = { act: "remove", icon: "mdi:map-marker-remove-outline", label: dfT("ed.dev.remove_from_the_plan_2"), note: nSp ? dfT("ed.dev.its_placed_parts_stay_on_the", { n: nSp }) : dfT("ed.dev.goes_back_to_the_device_explorer") };
    }
    return `<div class="details insp">${head}<div class="ibody">${secs.join("")}</div>${this._ifoot(foot)}</div>`;
  },

  /** A spot whose device no longer exists in Home Assistant. */
  _removedHtml() {
    const cand = this.devices.filter((x) => this._inScope(x) && ["unplaced", "hiddenroom"].includes(this._status(x)));
    const head = this._ihead({ icon: `<span style="font-weight:700">?</span>`, name: `<div class="nm">${dfH("ed.plan.device_removed_from_home_assistant")}</div>`, sub: dfT("ed.dev.this_spot_belonged_to_a_device") });
    const body = `<label class="fl">${dfH("ed.dev.replace_with_keeps_this_spot")}<select data-act="replacedev"><option value="">${dfH("ed.dev.choose_a_device")}</option>${cand.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}${x.area_name ? ` · ${esc(x.area_name)}` : ""}</option>`).join("")}</select></label>`;
    return `<div class="details insp">${head}<div class="ibody">${body}</div>${this._ifoot({ act: "remove", icon: "mdi:map-marker-remove-outline", label: dfT("ed.dev.remove_from_the_plan_2"), note: dfT("ed.dev.only_this_spot_goes_undo_brings") })}</div>`;
  },
});
