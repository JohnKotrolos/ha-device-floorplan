import { dfH, dfNum, dfT } from "./../i18n/i18n.js";
import { dfGo } from "./00-head.js";
import { PIC_DEF, PIC_LIB, PIC_LOOKS, STATIC, WS, clamp, esc, guessOpenAs, picName, ptInPoly, signUrl, tracePic } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  /** 0.12.3: where a device's picture / touch area is kept. A bond is one device: its body sits on the member
   *  that already has one, else on its first placed member. */
  _bodyId(id) {
    if (String(id || "").startsWith("ph:")) return id; // 0.13.2: a phantom keeps its own
    const b = id && this._bondOf(id);
    if (!b) return id;
    const P = this.work.positions;
    const ids = b[1].filter((m) => P[m]);
    return ids.find((m) => P[m].pic) || ids.find((m) => P[m].touch) || ids[0] || id;
  },

  /** 0.13.2: the record holding a spot's picture / touch area: its placed position, or the phantom itself. */
  _bodyRec(id) {
    const bid = this._bodyId(id);
    if (String(bid || "").startsWith("ph:")) return (this.work.phantoms || {})[bid.slice(3)] || null;
    return (bid && this.work.positions[bid]) || null;
  },

  /** 0.15 #9/#10: what the Mobile card shows: Plan picture · Icon · Photo, each tile a live preview. The default
   *  (nothing stored) stays as before: its photo, else its plan picture, else its icon. */
  _photoHtml(pos, d = null, bond = false) {
    const ph = pos.photo;
    const open = this.s.picGrid === "photo";
    const def = ph ? "photo" : pos.pic ? "plan" : "icon";
    const cur = pos.mobile_pic || def;
    const ico = d && !String(d.id).startsWith("ph:") && this.byId.get(d.id) ? this._iconHtml(this.byId.get(d.id)) : `<ha-icon icon="${esc((pos.icon) || "dfp:phantom")}"></ha-icon>`;
    const tile = (v, label, inner) => `<button class="itile ${cur === v ? "on" : ""}" data-act="mobpic" data-v="${v}" aria-pressed="${cur === v}"><span class="itpv">${inner}</span>${label}</button>`;
    const tiles = [
      pos.pic ? tile("plan", dfT("ed.dev.plan_picture"), this._picThumb(pos.pic.src, pos.pic.tint)) : "",
      tile("icon", dfT("ed.dev.icon"), ico),
      tile("photo", dfT("ed.dev.own_picture"), ph ? this._picThumb(ph) : `<span class="itplus">＋</span>`),
    ].join("");
    const row = ph && cur === "photo" ? `<span class="picprev"><span class="pict">${this._picThumb(ph)}</span><span style="flex:1">${esc(ph.startsWith("lib:") ? picName(ph.slice(4)) : dfT("ed.dev.your_own_picture"))}</span><button class="btn" data-act="photogrid">${open ? dfT("ed.dev.close") : dfT("ed.dev.change")}</button><button class="btn" data-act="photooff">${dfH("ed.dev.remove")}</button></span>` : "";
    const help = bond ? dfT("ed.dev.used_for_this_bonded_group_s") : dfT("ed.g.used_on_the_device_tiles_of");
    const noMob = this._hasMobile === false ? `<div class="ihint">${dfH("ed.dev.you_don_t_have_a_mobile")} <button class="link" style="padding:0" data-act="newmob">${dfH("ed.dev.create_one")}</button></div>` : "";
    if (this._hasMobile === undefined) this._checkMobile();
    return `<div class="irow"><span class="rowl">${dfH("ed.dev.shows")} ${this._tip("mobile")}</span></div><div class="itiles">${tiles}</div>${row}${open ? this._picGridHtml(ph ? { src: ph } : null) : ""}<div class="ihint">${help}</div>${noMob}`;
  },

  /** Is there a Mobile dashboard (the strategy) on any dashboard? Checked once per Editor session. */
  async _checkMobile() {
    this._hasMobile = null;
    try {
      const list = (await this._hass.callWS({ type: "lovelace/dashboards/list" })) || [];
      for (const bd of list.filter((x) => x.url_path && x.mode === "storage")) {
        const cfg = await this._hass.callWS({ type: "lovelace/config", url_path: bd.url_path }).catch(() => null);
        if (cfg && cfg.strategy && String(cfg.strategy.type || "").includes("device-floorplan-mobile")) {
          this._hasMobile = true;
          return;
        }
      }
      this._hasMobile = false;
      this._render();
    } catch (_e) {
      this._hasMobile = true; // unknown: don't nag
    }
  },

  /** 0.15 step 2: "On the plan it shows": Icon · Picture · Touch area. They all do the same job (the spot you tap). */
  _showHtml(d, rec, bond = false) {
    const mode = rec.pic ? "pic" : rec.touch ? "touch" : "icon";
    const ico = String(d.id).startsWith("ph:") ? `<ha-icon icon="${esc(rec.icon || "dfp:phantom")}"></ha-icon>` : bond ? (() => { const b = this._bondOf(d.id); const m = b && this._bondMeta(b[0]); return m && m.icon ? `<ha-icon icon="${esc(m.icon)}"></ha-icon>` : this._iconHtml(d); })() : this._iconHtml(d);
    const tile = (v, act, label, inner) => `<button class="itile ${mode === v ? "on" : ""}" data-act="${act}" aria-pressed="${mode === v}"><span class="itpv">${inner}</span>${label}</button>`;
    // 0.15 7b: an opening (door / window contact, cover) is tapped on its bar: no touch area offered (one it
    // already has stays).
    const opening = !String(d.id).startsWith("ph:") && this.work.positions[d.id] && this._openingEnt(d.id);
    const touchTile = !opening || rec.touch ? tile("touch", "showtouch", dfT("ed.dev.touch_area"), `<span class="ittouch"></span>`) : "";
    const tiles = `<div class="itiles">${tile("icon", "showicon", dfT("ed.dev.icon"), ico)}${tile("pic", "showpic", dfT("ed.dev.picture_2"), rec.pic ? this._picThumb(rec.pic.src, rec.pic.tint) : `<span class="itplus">＋</span>`)}${touchTile}</div>`;
    const openNote = opening ? `<div class="ihint">${this._openGeo(d.id) ? dfH("ed.dev.in_live_the_bar_you_drew") : dfH("ed.dev.in_live_it_only_shows_while")}</div>` : "";
    let body = "";
    if (mode === "pic") body = this._picMainHtml(d, rec, bond, "pic");
    else if (this.s.picGrid === true) body = this._picGridHtml(null);
    if (mode === "touch") body += `<div class="note amber">${dfH("ed.dev.drag_the_orange_corner_on_the")}</div>`;
    return `<div class="irow"><span class="rowl">${dfH("ed.dev.shows")} ${this._tip("show")}</span></div>${tiles}${openNote}${body}`;
  },

  _picMainHtml(d, pos, _bond = false, part = "") {
    if (this.s.picGridFor !== d.id) {
      this.s.picGrid = false; // the picker closes when another device is picked
      this.s.picGridFor = d.id;
    }
    if (!pos) return ""; // every kind of spot (0.13.2: phantoms too)
    const p = pos.pic;
    const cur = p
      ? `<span class="picprev"><span class="pict">${this._picThumb(p.src, p.tint)}</span><span style="flex:1">${esc(p.src.startsWith("lib:") ? picName(p.src.slice(4)) : dfT("ed.dev.your_own_picture"))}</span><button class="btn" data-act="picgrid">${this.s.picGrid === true ? dfT("ed.dev.close") : dfT("ed.dev.change")}</button></span>`
      : "";
    const grid = this.s.picGrid === true ? this._picGridHtml(p) : "";
    if (!p) return part === "looks" ? "" : grid;
    const lk = p.looks || {};
    const sel = (k, label) => `<label class="fl" style="flex:1">${label}<select data-act="piclook" data-k="${k}">${PIC_LOOKS.map(([v, l]) => `<option value="${v}" ${(lk[k] || PIC_DEF[k]) === v ? "selected" : ""}>${l}${PIC_DEF[k] === v ? ` (${dfT("ed.dev.default")})` : ""}</option>`).join("")}</select></label>`;
    // 0.13.2: a Christmas tree on a light or plug: one tap puts Christmas lights in rings on it.
    const lead = !String(d.id).startsWith("ph:") && this.work.positions[d.id] && this._isLight(d.id) ? this._lightLead(d.id) : null;
    const tree = lead && p.src.startsWith("lib:tree-") ? `<button class="btn" data-act="xtree">${dfH("ed.dev.add_lights_on_the_tree")}</button>` : "";
    // 0.15 step 1: the picture itself ("On the plan it shows") and its looks ("State & visibility") are two sections.
    // 0.15 step 2: size and turn are set on the plan (corners resize, the round handle turns); shown here as values.
    const picPart = `<div class="fl" style="display:flex;flex-direction:column;gap:8px">${cur}${grid}${tree}
      <div class="irow"><span>${dfH("ed.dev.size")} ${this._tip("size")} ${dfH("ed.dev.turn", { w: p.w, r: p.r || 0 })}</span><button class="link" data-act="picreset">${dfH("ed.dev.reset_size_and_turn")}</button></div>
      <div class="ihint">${dfH("ed.dev.drag_a_corner_of_the_picture")}</div>
      <div class="irow"><label class="iswitch"><input type="checkbox" data-act="pictinton" ${p.tint ? "checked" : ""}><span>${dfH("ed.dev.tint")} ${this._tip("tint")}</span></label><input type="color" data-act="pictint" value="${esc(p.tint || "#9aa4ae")}" ${p.tint ? "" : "disabled"}></div>
      <span><button class="link sreset" data-act="picoff" title="${dfH("ed.dev.picture_size_turn_and_tint_go")}"><ha-icon icon="mdi:restore"></ha-icon>${dfH("ed.dev.reset_to_default")}</button></span></div>`;
    if (part === "pic") return picPart;
    const looksPart = `<div class="fl" style="display:flex;flex-direction:column;gap:6px">
      <span class="rowl">${dfH("ed.g.preview_on_the_plan")} ${this._tip("looks")}</span>
      <div class="pvsw iseg">${[["on", dfT("ed.dev.on")], ["off", dfT("ed.dev.off")], ["un", dfT("ed.dev.unavailable")], ...(p.hl ? [["hl", dfT("ed.dev.highlight")]] : [])].map(([v, l]) => `<button data-act="picprev" data-v="${v}" class="${(this.s.picPrev || "on") === v ? "on" : ""}">${l}</button>`).join("")}</div>
      <span class="rowl">${dfH("ed.dev.how_it_looks_on_the_card")}</span>
      <div class="ithree">${sel("on", dfT("ed.dev.on"))}${sel("off", dfT("ed.dev.off"))}${sel("un", dfT("ed.dev.unavailable"))}</div>
      <label class="fl"><span class="irow"><span class="rowl">${dfH("ed.g.outline_inset")} ${this._tip("inset")}</span><span style="color:var(--df-sec)">${dfH("ed.dev.of_the_picture", { inset: p.inset ?? 4 })}</span></span><input type="range" data-act="picnum" data-k="inset" min="0" max="20" step="1" value="${p.inset ?? 4}"></label>
      <label class="fl"><span>${dfH("ed.dev.highlight")} ${this._tip("hlcard")}</span><span style="display:flex;gap:8px;align-items:center"><select data-act="pichl">${[["", dfT("ed.dev.none")], ["glow", dfT("ed.dev.glow_still")], ["breathing", dfT("ed.dev.breathing_glow_animated")], ["flow", dfT("ed.dev.flow_a_light_runs_around_animated")], ["tint", dfT("ed.dev.tint_a_second_colour")], ["sparkle", dfT("ed.dev.sparkle_twinkling_dots_animated")], ["spin", dfT("ed.dev.spin_the_picture_turns_a_fan")]].map(([v, l]) => `<option value="${v}" ${(((p.hl || {}).look === "pulse" ? "breathing" : (p.hl || {}).look) || "") === v ? "selected" : ""}>${l}</option>`).join("")}</select>${p.hl ? `<input type="color" data-act="pichlcol" value="${esc(p.hl.color || "#2196f3")}">` : ""}</span></label>
      ${p.hl && p.hl.look === "spin" ? `<div class="fl" style="display:flex;flex-direction:column;gap:4px"><span>${dfH("ed.dev.spin_centre")} <span style="color:var(--df-sec)">${dfH("ed.dev.tap_or_drag_onto_the_point")}</span></span><span class="spinbox" data-spinbox="1" style="aspect-ratio:${p.ar || 1}">${this._picThumb(p.src, p.tint)}<i class="spinpt" style="left:${p.hl.ox ?? 50}%;top:${p.hl.oy ?? 50}%"></i></span>${p.hl.ox != null || p.hl.oy != null ? `<button class="link" data-act="spinreset" style="align-self:flex-start">${dfH("ed.dev.back_to_the_centre")}</button>` : ""}</div>` : ""}
      ${p.looks ? `<span style="display:flex;gap:6px"><button class="link sreset" data-act="piclookreset" title="${dfH("ed.dev.on_off_unavailable_looks_outline_inset")}"><ha-icon icon="mdi:restore"></ha-icon>${dfH("ed.dev.reset_to_default")}</button></span>` : ""}</div>`;
    if (part === "looks") return looksPart;
    return picPart + looksPart;
  },

  /** A small picture (with its tint) for the picker. */
  _picThumb(src, tint) {
    const url = this._picUrl(src);
    if (!url) return "";
    return `<img src="${esc(url)}" alt="" loading="lazy">${tint ? `<span class="ptint" style="background:${esc(tint)};-webkit-mask-image:url('${esc(url)}');mask-image:url('${esc(url)}')"></span>` : ""}`;
  },

  /** 0.12.3: the picture picker: thumbnails grouped, your own pictures (delete the unused ones) and upload. */
  _picGridHtml(p) {
    const cur = p ? p.src : "";
    const tile = (src, label, del) => `<button class="ptile ${cur === src ? "on" : ""}" data-act="picpick" data-src="${esc(src)}" title="${esc(label)}"><span class="pict">${src ? this._picThumb(src) : `<ha-icon icon="mdi:cancel"></ha-icon>`}</span><span class="pl">${esc(label)}</span>${del ? `<span class="pdel" data-act="picdel" data-src="${esc(src)}" title="${dfH("ed.dev.delete_this_picture_no_device_uses")}">×</span>` : ""}</button>`;
    if (!this._ownPics) {
      this._ownPics = [];
      this._ws("pictures/list")
        .then((r) => {
          this._ownPics = r.pictures || [];
          this._render();
        })
        .catch(() => {});
    }
    const own = (this._ownPics || []).map((x) => tile(x.url, dfT("ed.dev.your_picture"), !x.used && x.url !== cur)).join("");
    const groups = Object.entries(PIC_LIB).map(([g, list]) => `<div class="pgh">${esc(g)}</div><div class="pgrid">${list.map((n) => tile(`lib:${n}`, picName(n))).join("")}</div>`).join("");
    return `<div class="pgwrap"><div class="pgrid">${tile("", dfT("ed.dev.none_its_icon"))}<button class="ptile" data-act="picup" title="${dfH("ed.dev.a_transparent_png_or_webp_max")}"><span class="pict"><ha-icon icon="mdi:upload"></ha-icon></span><span class="pl">${dfH("ed.dev.upload_your_own")}</span></button></div>${own ? `<div class="pgh">${dfH("ed.dev.your_pictures")}</div><div class="pgrid">${own}</div>` : ""}${groups}<input type="file" id="picfile" accept="image/png,image/webp" hidden></div>`;
  },

  /** The picture's address: the library is a static file, an own picture is signed (async, then redrawn). */
  _picUrl(src) {
    if (!src) return null;
    if (src.startsWith("lib:")) return `${STATIC}/pictures/${src.slice(4)}.webp`;
    this._picSigned = this._picSigned || new Map();
    if (this._picSigned.has(src)) return this._picSigned.get(src);
    this._picSigned.set(src, null);
    signUrl(this._hass, src)
      .then((u) => {
        this._picSigned.set(src, u);
        this._renderOverlay();
      })
      .catch(() => {});
    return null;
  },

  /** 0.15 step 2: a new picture starts about the size of a marker (36 px at the Editor's fit width), in plan %. */
  _picDefaultW() {
    return Math.max(1, Math.round(((36 / (this._vpW || 900)) * 100) * 2) / 2);
  },

  /** Set the picture of the selected device: size from the touch area or a default, outline traced. */
  async _setPic(id, src) {
    const pos = this._bodyRec(id);
    if (!pos) return;
    let traced = { ar: 1, outline: null };
    try {
      const url = src.startsWith("lib:") ? this._picUrl(src) : await signUrl(this._hass, src);
      traced = await tracePic(url);
    } catch (_e) {
      /* keep a box outline */
    }
    this._change(() => {
      const old = pos.pic || {};
      pos.pic = { w: old.w || (pos.touch ? pos.touch.w : this._picDefaultW()), r: old.r || 0, inset: old.inset ?? 4, ...(old.tint ? { tint: old.tint } : {}), ...(old.looks ? { looks: old.looks } : {}), src, ar: traced.ar, ...(traced.outline ? { outline: traced.outline } : {}) };
      delete pos.touch; // the picture is the tap area
    });
  },

  async _uploadPic(id, file) {
    if (!file) return;
    if (!["image/png", "image/webp"].includes(file.type)) return this._toast(dfT("ed.dev.use_a_transparent_png_or_webp"), false);
    try {
      const url = `/api/${WS}/upload?pic=1`;
      const init = { method: "POST", body: file, headers: { "Content-Type": file.type } };
      const resp = this._hass.fetchWithAuth ? await this._hass.fetchWithAuth(url, init) : await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${this._hass.auth.data.access_token}` } });
      if (!resp.ok) throw new Error(dfT("ed.dev.upload_failed", { status: resp.status }));
      const r = await resp.json();
      this._ownPics = null; // listed again
      const forPhoto = this.s.picGrid === "photo";
      this.s.picGrid = false;
      if (forPhoto) {
        const bp = this._bodyRec(id);
        if (bp) this._change(() => (bp.photo = r.url));
      } else await this._setPic(id, r.url);
    } catch (err) {
      this._saveError(err);
    }
  },

  /** 0.12.1: a touch area: the device is already drawn in the plan picture (a TV, an AC); on the card's Live it
   *  can be tapped there, also when it is off. */
  /** 0.13.9.8: mounting height (m), optional. A bond has one height (kept on every member); a split device's box has its
   *  own. Used by AI assistants and to stack devices on one spot (highest on top) when they all have one. */
  /** 0.15.8: mounting heights by the kind's mount (Device Knowledge Base); "Ceiling" = this floor's ceiling height. */
  _mountTable() {
    const ceil = String((this._plan() || {}).ceiling || 2.6);
    return { floor: ["0", dfT("ed.dev.floor")], desk: ["0.8", dfT("ed.dev.desk")], wall: ["1.5", dfT("ed.dev.wall")], high: ["2.2", dfT("ed.dev.high_on_the_wall")], ceiling: [ceil, dfT("ed.dev.ceiling")] };
  },

  /** A placed device's height in metres: the one set, else the automatic one (not for bonds or after "Not set"); null if none. */
  _heightOf(d, pos) {
    if (!pos) return null;
    if (Number.isFinite(pos.h)) return pos.h;
    const am = d && !this._bondOf(d.id) && d.mount && !pos.h_off && this._mountTable()[d.mount];
    return am ? Number(am[0]) : null;
  },

  _heightHtml(d, pos) {
    if (!pos || String(d.id).startsWith("ph:")) return "";
    // 0.14.9.14: "Ceiling" is this floor's ceiling height (Floor settings).
    const ceil = String((this._plan() || {}).ceiling || 2.6);
    const presets = [["0", dfT("ed.dev.floor")], ["0.8", dfT("ed.dev.desk")], ["1.5", dfT("ed.dev.wall")], ["2.2", dfT("ed.dev.high_on_the_wall")], [ceil, dfT("ed.dev.ceiling")]];
    // 0.15.8: the kind's usual height (Device Knowledge Base) while none is set: shown as "automatic"
    const MOUNT = this._mountTable();
    const am = !this._bondOf(d.id) && d.mount && MOUNT[d.mount];
    const row = (which, v, label, tip) => {
      const known = v != null && presets.some(([pv]) => Number(pv) === v);
      const auto = which === "pos" && am && v == null && !pos.h_off;
      return `<label class="fl"><span>${label} ${this._tip(tip)}</span><span style="display:flex;gap:6px;align-items:center"><select data-hfor="${which}" style="flex:1">${which === "pos" && am ? `<option value="auto" ${auto ? "selected" : ""}>${dfH("ed.dev.m_automatic_2", { v: am[1], v2: am[0] })}</option>` : ""}<option value="" ${v == null && !auto ? "selected" : ""}>${dfH("ed.side.not_set")}</option>${presets.map(([pv, pl]) => `<option value="${pv}" ${known && Number(pv) === v ? "selected" : ""}>${pl} (${pv} m)</option>`).join("")}${v != null && !known ? `<option value="${v}" selected>${dfH("ed.dev.other_m", { v })}</option>` : ""}</select><input type="number" id="hin_${which}" data-hfor="${which}" min="0" max="10" step="0.1" value="${v == null ? "" : v}" placeholder="${which === "pos" && am && !pos.h_off ? am[0] : ""}" style="width:70px" aria-label="${dfH("ed.dev.in_metres", { label: esc(label) })}"> m</span></label>`;
    };
    const bond = this._bondOf(d.id);
    return `<div class="fl" style="display:flex;flex-direction:column;gap:4px">${row("pos", pos.h, bond ? dfT("ed.dev.mounting_height_of_the_bond") : dfT("ed.g.mounting_height"), "height")}${pos.box ? row("box", pos.box.h, dfT("ed.g.height_of_its_box"), "box") : ""}</div>`;
  },



  _airSectionHtml(d) {
    const eid = this.work.positions[d.id] && this._climateEnt(d.id);
    if (!eid) return "";
    if (!this._canCool(eid)) return ""; // a heat-only climate: Heating on the plan (07h-heating.js)
    const c = this._air(d.id);
    const W = this._realW();
    const v = (pct) => (W ? dfNum((pct * W) / 100, 1) : dfNum(pct, 1));
    const sp = c.s <= 40 ? "35" : c.s >= 80 ? "90" : "60";
    return `<div class="lsec air"><div class="lh">${dfH("ed.dev.air_flow_on_the_plan_2")}<small>${c.auto ? dfT("ed.dev.automatic_low") : dfT("ed.dev.set_by_you")}</small></div>
      <div class="lchips"><button class="${c.type === "cone" ? "on" : ""}" data-act="airtype" data-type="cone">${dfH("ed.dev.air_flow")}</button><button class="${c.type === "none" ? "on" : ""}" data-act="airtype" data-type="none">${dfH("ed.dev.none")}</button></div>
      ${c.type === "cone" ? `<div class="lsz"><label>${dfH("ed.dev.reach")} <input id="airr" inputmode="decimal" value="${v(c.r)}"></label>${W ? "m" : dfT("ed.dev.of_the_plan")}<label>${dfH("ed.dev.spread")} <select id="airs"><option value="35" ${sp === "35" ? "selected" : ""}>${dfH("ed.dev.narrow")}</option><option value="60" ${sp === "60" ? "selected" : ""}>${dfH("ed.dev.normal")}</option><option value="90" ${sp === "90" ? "selected" : ""}>${dfH("ed.dev.wide")}</option></select></label></div>` : ""}
      <div class="ihint">${c.type === "none" ? dfT("ed.dev.no_air_flow_on_the_card") : `${dfT("ed.dev.drag_the_end_handles_onto_the")} ${this._tip("air", [dfT("ed.dev.air_flow_on_the_plan"), dfT("ed.dev.drag_the_two_end_handles_onto")])}`}</div></div>`;
  },

  /** 0.7.0: the door / window / shutter of this spot: a cover, or a door/window contact. */
  _openingEnt(id) {
    const d = this.byId.get(id);
    if (!d || !this._hass || (d.category || d.group) === "moving") return null; // 0.12.3: no openings for moving things
    const ok = (eid) => {
      const dom = String(eid || "").split(".")[0];
      if (dom === "cover") return true;
      const st = this._hass.states[eid];
      return dom === "binary_sensor" && st && ["door", "window", "opening", "garage_door"].includes(st.attributes.device_class);
    };
    if (d.split || d.loose) return ok(d.entity_id) ? d.entity_id : null;
    const spots = new Set(this._splitSpots(d.id).map((k) => k.slice(7)));
    const ents = (d.entities || []).map((x) => x.entity_id).filter((e) => !spots.has(e));
    return ents.find((e) => e.startsWith("cover.") && ok(e)) || ents.find(ok) || null;
  },

  /** Door, window or shutter: chosen, else guessed from the device class and name. */
  _openAs(id) {
    const pos = this.work.positions[id] || {};
    if (["door", "window", "shutter"].includes(pos.as)) return pos.as;
    return guessOpenAs(this._openingEnt(id), this._hass, (this.byId.get(id) || {}).name);
  },

  /** 0.7.2: the bar of this spot: its own, its twin's (another sensor on the same spot) or a linked one. */
  _openGeo(id) {
    const P = this.work.positions;
    const pos = P[id];
    if (!pos || !this._openingEnt(id)) return null;
    const own = (k) => P[k] && P[k].opening && P[k].opening.x1 != null && this._openingEnt(k);
    if (own(id)) return { geo: pos.opening, side: 0, kind: "own" };
    let base = null;
    let kind = "twin";
    if (pos.opening && pos.opening.link && own(pos.opening.link)) {
      base = pos.opening.link;
      kind = "link";
    }
    if (!base && !pos.opening) base = Object.keys(P).find((k) => k !== id && own(k) && Math.hypot(P[k].x - pos.x, P[k].y - pos.y) < 1.5) || null;
    if (!base) return null;
    const twins = Object.keys(P).filter((k) => k !== base && !own(k) && this._openingEnt(k) && ((P[k].opening && P[k].opening.link === base) || (!P[k].opening && Math.hypot(P[base].x - P[k].x, P[base].y - P[k].y) < 1.5)));
    const n = twins.indexOf(id) + 1 || 1;
    let side = kind === "link" && pos.opening.side ? pos.opening.side : n % 2 ? 1 : -1;
    if (P[base].opening.swap) side = -side;
    return { geo: P[base].opening, side: side * Math.ceil(n / 2), kind, base, merged: !!(pos.opening && pos.opening.merge) };
  },

  _openSectionHtml(d) {
    if ((d.category || d.group) === "moving") return ""; // 0.12.3: a car's doors are no openings of the house
    const pos = this.work.positions[d.id];
    const eid = pos && this._openingEnt(d.id);
    if (!eid) return "";
    // C-2 (rule 27): doors and windows are set up in one place, Doors & windows; here only where this device is
    const op = this._dwOf(eid), o = op && this._dwGet(op);
    return `<div class="lsec opn"><div class="ihint">${o ? dfH("ed.dev.on_opening", { opening: `<button class="link dfgo" data-act="dwgoop" data-id="${esc(op)}">${esc(this._dwName(o))}</button>` }) : dfT("ed.dev.assign_it_to_its_door_or", { dfgo: dfGo("doors", dfH("ed.g.doors_and_windows")) })}</div></div>`;
  },

  /** Has this device (or its bond) a light? Light shapes live on the bond's leader (#84). */
  /** 0.7.4: a TV (media player of class tv), or anything set to a Screen glow by hand. */
  _isTv(id) {
    const pos = this.work && this.work.positions[id];
    if (pos && pos.light && pos.light.type === "screen") return true;
    const d = this.byId.get(id);
    if (!d || !this._hass) return false;
    const ents = d.split || d.loose ? [d.entity_id] : (d.entities || []).map((x) => x.entity_id);
    return ents.some((e) => String(e || "").startsWith("media_player.") && ((this._hass.states[e] || {}).attributes || {}).device_class === "tv");
  },

  /** 0.7.4: a washer, dryer or dishwasher (chosen, drawn, or recognised by its name and readings). */
  _applType(id) {
    const lead = this._bondLeader(id);
    const pos = this.work && this.work.positions[lead];
    if (pos && ["washer", "dryer", "dishwasher"].includes(pos.as)) return pos.as;
    if (pos && pos.as === "none_appl") return null;
    const b = this._bondOf(id);
    const ids = b ? b[1] : [id];
    const txt = [];
    let readings = false;
    for (const m of ids) {
      const d = this.byId.get(m);
      if (!d) continue;
      txt.push(d.name || "");
      const ents = d.split || d.loose ? [d.entity_id] : (d.entities || []).map((x) => x.entity_id);
      for (const e of ents) {
        txt.push(e || "");
        const st = this._hass && this._hass.states[e];
        const dc = st && st.attributes ? st.attributes.device_class : null;
        if (dc === "power" || dc === "running" || /run_state|operation_state|remain/.test(e || "")) readings = true;
      }
    }
    const t = txt.join(" ").toLowerCase();
    if (/(^| )vacuum\./.test(t)) return "vacuum"; // 0.15 #4: robots by their own entity
    if (/(^| )lawn_mower\./.test(t)) return "mower";
    const g = /dish|πιάτ|geschirr|lave-vaisselle|lavastoviglie|lavavajillas/.test(t) ? "dishwasher" : /dryer|tumble|στεγν|trockner|sèche|asciuga|secadora/.test(t) ? "dryer" : /wash|πλυντ|waschmaschine|lave-linge|lavatrice|lavadora/.test(t) ? "washer" : null;
    if (g && readings) return g;
    if (pos && pos.light && ["drum", "line"].includes(pos.light.type)) return "washer";
    return null;
  },

  /** 0.15.0.1: the machine glow (drum / line) is for washers, dryers and dishwashers only; "none_appl" = Something else.
   *  Robots and other appliances get none, unless a drum or line was already set on them (so it can be removed). */
  _glowKind(id) {
    const pos = this.work && this.work.positions[this._bondLeader(id)];
    if (pos && pos.as === "none_appl") return "none_appl";
    const a = this._applType(id);
    if (["washer", "dryer", "dishwasher"].includes(a)) return a;
    return pos && pos.light && ["drum", "line"].includes(pos.light.type) ? "washer" : null;
  },

  _isLight(id) {
    if (this._isTv(id)) return true;
    if (this._glowKind(id)) return true;
    const b = this._bondOf(id);
    const ids = b ? b[1] : [id];
    return ids.some((m) => {
      const d = this.byId.get(m);
      if (!d) return false;
      if (d.split) return d.entity_id.startsWith("light.") || d.as === "light";
      if (d.loose) return String(d.entity_id || "").startsWith("light.");
      // 0.15.11: a controller can have a light chosen by hand (a panel's screen glow), never one from its parts
      if (this._isController && this._isController(d)) return true;
      // 0.15.3: the Editor shows a light exactly when the card draws one: the device has a light of its own that was
      // not split away to a part, or it is in Lights and its own switch drives the glow (0.13.2: Christmas lights on
      // a plug). A controller whose every light went to its parts has none.
      const e = this.mainEntity[d.id] || d.main_entity;
      const spots = new Set(this._splitSpots(d.id).map((k) => k.slice(7)));
      const own = (!!e && e.startsWith("light.") && !spots.has(e)) || this._ownLights(d).length > 0;
      if ((d.category || d.group) === "lights") return own || (!!e && !spots.has(e) && /^(switch|input_boolean)\./.test(e));
      if (this._ownHandled(d)) return false; // 0.15.2: "What is it?" wins (a camera with a privacy switch is no lamp)
      return own;
    });
  },

  /** A real lamp gets a bulb automatically; anything else starts with no shape (#84). */
  _isLamp(id) {
    const b = this._bondOf(id);
    const ids = b ? b[1] : [id];
    return ids.some((m) => {
      const d = this.byId.get(m);
      if (!d) return false;
      if (d.split) return d.entity_id.startsWith("light.") || d.as === "light";
      if (d.loose) return String(d.entity_id || "").startsWith("light.");
      if (this._isController && this._isController(d)) return false; // 0.15.11: no automatic bulb on a controller
      return d.group === "lights" && this._ownLights(d).length > 0;
    });
  },

  _shape(id, exact = false) {
    const lead = exact ? id : this._lightLead(id);
    const pos = this.work.positions[lead];
    if (!pos) return null;
    const lamp = this._isLamp(id);
    const tv = this._isTv(id);
    const appl = !tv && this._glowKind(id);
    const s = pos.light && pos.light.type ? { ...this._defaultShape(pos.light.type, lamp), ...pos.light } : this._defaultShape(tv ? "screen" : appl && appl !== "none_appl" ? (appl === "dishwasher" ? "line" : "drum") : lamp ? "bulb" : "none");
    if (s.type === "strip" && (s.x2 == null || s.y2 == null)) Object.assign(s, { x2: clamp(pos.x + 8, 0, 100), y2: pos.y });
    if (s.type === "line") {
      if (s.x1 == null) Object.assign(s, { x1: clamp(pos.x - 3, 0, 100), y1: pos.y });
      if (s.x2 == null) Object.assign(s, { x2: clamp(pos.x + 3, 0, 100), y2: pos.y });
    }
    if (s.type === "screen") {
      // 0.7.4: the screen is its own line: both ends free; new screens are centred on the marker.
      if (s.x1 == null) Object.assign(s, s.x2 != null ? { x1: pos.x, y1: pos.y } : { x1: clamp(pos.x - 3, 0, 100), y1: pos.y });
      if (s.x2 == null) Object.assign(s, { x2: clamp(pos.x + 3, 0, 100), y2: pos.y });
      const d = this.byId.get(lead);
      const anc = d && d.area_id && this.work.anchors[d.area_id];
      s.tx = anc ? anc.x : 50;
      s.ty = anc ? anc.y : 50;
    }
    if (s.type === "panel" && s.h == null) s.h = s.w * this._ratio();
    // 0.12.6: a light shape can have its own centre (cx / cy), else the marker's place.
    return { ...s, x: Number.isFinite(s.cx) ? s.cx : pos.x, y: Number.isFinite(s.cy) ? s.cy : pos.y, auto: !pos.light, lead };
  },

  /** 0.8.2: where "Snap to wall" puts a marker: on the nearest edge of the Room it is in (else the nearest Room),
   *  moved just inside so the marker stays in that Room. Null when there are no Room shapes. */
  /** Devices sharing this marker's exact spot (a stack), the marker first. */
  _stackOf(id) {
    const p = this.work.positions[id];
    if (!p) return [id];
    return [id, ...Object.entries(this.work.positions).filter(([k, q]) => k !== id && q && Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01).map(([k]) => k)];
  },

  _wallSpot(id) {
    const pos = id && this.work && this.work.positions[id];
    const shapes = Object.values((this.work && this.work.shapes) || {}).filter((sh) => Array.isArray(sh) && sh.length >= 3);
    if (!pos || pos.x == null || !shapes.length) return null;
    const r = this._ratio(); // work in a square space: x in %, y scaled by the plan's height
    const P = [pos.x, pos.y / r];
    let best = null;
    const inside = shapes.filter((sh) => ptInPoly(pos.x, pos.y, sh, this._ratio()));
    for (const sh of inside.length ? inside : shapes) {
      for (let i = 0; i < sh.length; i++) {
        const A = [sh[i][0], sh[i][1] / r];
        const B = [sh[(i + 1) % sh.length][0], sh[(i + 1) % sh.length][1] / r];
        const dx = B[0] - A[0];
        const dy = B[1] - A[1];
        const L2 = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / L2));
        const Q = [A[0] + t * dx, A[1] + t * dy];
        const d = Math.hypot(P[0] - Q[0], P[1] - Q[1]);
        if (!best || d < best.d) best = { d, Q, sh, n: [-dy, dx] };
      }
    }
    if (!best) return null;
    // Inward normal: towards the Room's inside, about half a marker (1 % of the plan width).
    let [nx, ny] = best.n;
    const L = Math.hypot(nx, ny) || 1;
    nx /= L;
    ny /= L;
    const inset = 0.2; // the centre sits on the edge (a hair inside), so it stays on the wall at every zoom
    if (!ptInPoly(best.Q[0] + nx * inset, (best.Q[1] + ny * inset) * r, best.sh)) {
      nx = -nx;
      ny = -ny;
    }
    const x = +(best.Q[0] + nx * inset).toFixed(3);
    const y = +((best.Q[1] + ny * inset) * r).toFixed(3);
    if (Math.abs(x - pos.x) < 0.05 && Math.abs(y - pos.y) < 0.05) return null; // already on the wall
    return { x, y };
  },

  /** 0.8.2: ZHA groups (devices since HA 2026.11) and their member devices, from ZHA itself (once per visit). */
  _zhaGroupsOf(d) {
    if (!d || !d.zha_group) return null;
    if (this._zg === undefined) {
      this._zg = null;
      this._hass.callWS({ type: "zha/groups" }).then((gs) => {
        this._zg = (gs || []).map((g) => ({ name: String(g.name || ""), members: (g.members || []).map((m) => (m.device || {}).device_reg_id).filter(Boolean) }));
        this._render();
      }).catch(() => (this._zg = []));
    }
    const g = (this._zg || []).find((x) => x.name.trim().toLowerCase() === String(d.name || "").trim().toLowerCase());
    return g ? g.members.filter((id) => this.byId.has(id) && id !== d.id) : null;
  },


  /** 0.8.2: the floor whose frame is the house frame (from the integration), when there are 2+ floors. */
  _houseRef(plan) {
    const id = plan && plan.frame_eff && plan.frame_eff.ref;
    return id ? this.plans.find((p) => p.id === id) || null : null;
  },

  /** 0.12.1: a plan on the same level as an earlier plan (a garden, the other half of a big floor): it sits
   *  beside that plan, with its own frame. Returns the first plan of the level, or null. */
  _besidePlan(plan) {
    if (!plan || plan.kind !== "floor" || plan.level == null) return null;
    const first = this.plans.find((p) => p.kind === "floor" && p.level === plan.level);
    return first && first.id !== plan.id ? first : null;
  },

  /** The other plans of this plan's level (same level number), for the room list. */
  _levelMates(plan) {
    if (!plan || plan.kind !== "floor" || plan.level == null) return [];
    return this.plans.filter((p) => p.id !== plan.id && p.kind === "floor" && p.level === plan.level);
  },

  /** A later floor: part of a house whose frame comes from another floor. */
  _laterFloor(plan) {
    if (this._besidePlan(plan)) return null; // 0.12.1: a plan beside another keeps its own frame
    const ref = this._houseRef(plan);
    if (ref) return ref.id !== plan.id ? ref : null;
    if (plan && plan.own) return null; // 0.15.1: outside the house (backend has no house frame for it): Frame, not Align
    // Not saved yet: any other floor with a picture makes this one a later floor.
    if (!plan || plan.kind !== "floor") return null;
    return this.plans.find((p) => p.kind === "floor" && p.id !== plan.id && p.width) || null;
  },

  _measuredPlan(p) {
    if (!p || !p.width || !p.height) return false;
    return (p.refs || []).length > 0;
  },
});
