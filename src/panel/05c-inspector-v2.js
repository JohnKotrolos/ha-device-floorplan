/* 0.15.2: Device Inspector header v2 (SPEC-INSPECTOR-HEADER-V2) and Device parts (SPEC-DEVICE-PARTS).
 * Header: room chip · status · connection, a compact "What is it?", one context line from Home Assistant's own
 * state. Device parts: one device whose controllable functions act in different places (a 2-channel relay, a KNX
 * actuator…): a section with its parts, "Place all in their rooms", and a "Controlled by" card on each part. */
const OWN_HANDLED = ["cameras", "climate", "media", "appliances"]; // "What is it?" types with their own handling
const PART_DOMAINS = ["light", "switch", "cover", "fan", "valve"];

Object.assign(DeviceFloorplanPanel.prototype, {

  // ------------------------------------------------------------------ "What is it?"
  /** The line that counts for a device: the user's choice, else the detected one ("cat:sub"). */
  _whatOf(d) {
    if (!d) return "other:";
    const det = this._whatDetected(d);
    return this._whatCur(this.deviceOpts[d.id], det) || det;
  },

  /** A type with its own handling (camera, robot, climate, media, appliance): no Light section, no Device parts. */
  _ownHandled(d) {
    return !!d && !d.split && !d.loose && OWN_HANDLED.includes(String(this._whatOf(d)).split(":")[0]);
  },

  /** Compact "What is it?": a chip when it's known; the full row when unknown or a guess ("Other"), or opened with ✎. */
  _whatCompact(d, optKey) {
    const cur = this._whatCur(this.deviceOpts[optKey], this._whatDetected(d));
    const v = cur || this._whatDetected(d);
    const known = !!cur || !/^other:|:$/.test(v);
    if (!known || this.s.whatOpen === optKey) return { chip: "", row: this._whatHtml(d, optKey) + this._identHtml(d, !cur) };
    // 0.15.4: a blue dot when a better detection waits; "Why?" for what was detected
    const dot = d && d.ident_improve ? `<span class="iddot" aria-label="A better type was detected"></span>` : "";
    return { chip: `<button class="whatchip" data-act="whatopen" data-id="${esc(optKey)}" title="What is it? Change it">${dot}${esc(this._whatLabel(v))}<ha-icon class="wpen" icon="mdi:pencil-outline" aria-hidden="true"></ha-icon></button>`, row: this._identHtml(d, !cur) };
  },

  // ------------------------------------------------------------------ 0.15.4 device identification (SPEC §6)
  /** Under the header: "Detected: Control panel · Why? · Accept" for a device that keeps an older type; for a device
   *  shown as detected only the Why? panel when opened. */
  _identHtml(d, auto) {
    if (!d || !d.ident || d.split || d.loose) return "";
    const s = this.s;
    const why = s.idWhy === d.id;
    let line = "";
    if (d.ident_improve) {
      line = `<div class="idline"><span class="iddot" aria-hidden="true"></span><span>Detected: <b>${esc(this._whatLabel(this._identWhat(d)))}</b></span> · <button class="link" data-act="idwhy" data-id="${esc(d.id)}" aria-expanded="${why}">Why?</button><span style="flex:1"></span><button class="link" data-act="idkeep" data-id="${esc(d.id)}" title="Keep ${esc(this._whatLabel(this._whatDetected(d)))}; this detection is not offered again">Keep</button><button class="link" data-act="idaccept" data-id="${esc(d.id)}">Accept</button></div>`;
    } else if (auto && !d.pinned) {
      line = `<div class="idline quiet"><button class="link" data-act="idwhy" data-id="${esc(d.id)}" aria-expanded="${why}">Why ${esc(this._whatLabel(this._identWhat(d)))}?</button></div>`;
    } else return "";
    return line + (why ? this._identWhyHtml(d) : "");
  },

  _identWhyHtml(d) {
    const id = d.ident;
    const conf = { high: ["High", "ok"], medium: ["Medium", "warn"], ambiguous: ["Ambiguous", "off"] }[id.confidence] || ["", "off"];
    const effects = d.ident_improve ? this._identEffects(d) : [];
    const hw = id.hardware ? `<div class="idr"><ha-icon icon="mdi:chip" aria-hidden="true"></ha-icon>Hardware: ${esc(id.hardware)} · on the plan it stands for the ${esc((id.represents || "").toLowerCase())}</div>` : "";
    return `<div class="idwhy"><div class="idwh"><b>${esc(id.label || id.kind)}</b><span class="idconf ${conf[1]}">${conf[0]} confidence</span></div>${hw}
      ${(id.reasons || []).map((r) => `<div class="idr"><ha-icon icon="mdi:check" aria-hidden="true"></ha-icon>${esc(r)}</div>`).join("")}
      ${effects.length ? `<div class="idfx">What changes: ${effects.map(esc).join(" · ")}</div>` : ""}
      <div class="idft"><ha-icon icon="mdi:shield-check-outline" aria-hidden="true"></ha-icon>${d.ident_improve ? "Position, look and parts are kept." : "Not right? Pick what it is above."}${id.dkb ? `<span style="flex:1"></span><span title="Device Knowledge Base version">DKB ${esc(id.dkb)}</span>` : ""}</div></div>`;
  },

  /** The detected "What is it?" line; a general one ("appliances:") keeps the precise kind DF can tell from the device
   *  itself (a washer by its name or its programmes), so a detection never loses detail the old type had. */
  _identWhat(d) {
    const l = d.ident && d.ident.line;
    if (!l || !l.endsWith(":")) return l;
    return this._whatDetected({ ...d, category_auto: d.ident.category, ident: null, pinned: false });
  },

  /** What accepting changes for the user, beyond the name (Explorer list, card, phone, icon). */
  _identEffects(d) {
    const was = d.category_auto, to = d.ident.category;
    const out = [];
    if (to !== was) out.push(`listed under ${(GROUPS[to] || GROUPS.other)[0]}`);
    if (to === "lights" && was !== "lights") out.push("joins the Lights overlay");
    if (was === "lights" && to !== "lights") out.push("leaves the Lights overlay");
    if (to === "appliances" && was !== "appliances") out.push("shows its machine state (running, done)");
    if (to === "moving" && was !== "moving") out.push("its doors stop counting as house openings");
    const ph = { lights: "Lights", climate: "Comfort", contacts: "Security", motion: "Security", cameras: "Security", appliances: "Appliances", media: "Media" };
    if (ph[to] && ph[to] !== ph[was]) out.push(`on the phone in ${ph[to]}`);
    const ent = this.mainEntity[d.id] || d.main_entity;
    if (dfWhatIcon(this._identWhat(d), ent) !== dfWhatIcon(this._whatDetected(d), ent)) out.push("new icon");
    return out;
  },

  /** Accept ("accept") or keep the older type for this detection ("keep"), for one or more devices. */
  async _identSet(ids, how) {
    for (const id of ids) {
      const d = this.byId.get(id);
      if (!d || !d.ident) continue;
      await this._ws("devices/options", { device_id: id, ident: how === "accept" ? "accept" : `keep:${d.ident.line}` }).catch((err) => this._saveError(err));
    }
    await this._reloadDevices();
    if (how === "accept") this._toast(ids.length > 1 ? `${ids.length} devices updated` : "Updated: position, look and parts are kept", false);
    this._render();
  },

  /** The devices whose detection is better than the type they keep. */
  _identList() {
    return this.devices.filter((d) => d.ident_improve && !d.loose && !this.skipped.has(d.id));
  },

  /** Explorer: one line on top while an improvement is not dismissed. */
  _identBarHtml() {
    const list = this._identList();
    if (!list.length) return "";
    const dis = new Set(lsGet("iddis", []));
    if (list.every((d) => dis.has(`${d.id}:${d.ident.line}`))) return "";
    return `<div class="idbar"><button class="newbar" data-act="idreview"><ha-icon class="idico" icon="mdi:line-scan" aria-hidden="true"></ha-icon><span class="nb"><b>${list.length} identification improvement${list.length > 1 ? "s" : ""}</b><small>Your setup is unchanged</small></span><span class="nbgo">Review ›</span></button><button class="small" data-act="iddismiss" title="Dismiss (still under More)" aria-label="Dismiss">${SVG.close}</button></div>`;
  },

  /** Review: each device "Switch / plug → Control panel", Accept / Keep; Accept all. */
  _identReviewHtml(wrap) {
    const list = this._identList();
    const rows = list.map((d) => {
      const fx = this._identEffects(d);
      return `<div class="idrow"><span class="idn"><b>${esc(d.name)}</b><small>${this._whatLabel(this._whatDetected(d)) === this._whatLabel(this._identWhat(d)) ? `<b>${esc(this._whatLabel(this._identWhat(d)))}</b>` : `${esc(this._whatLabel(this._whatDetected(d)))} → <b>${esc(this._whatLabel(this._identWhat(d)))}</b>`}${d.area_name ? ` · ${esc(d.area_name)}` : ""}</small><small class="idfx">${fx.length ? esc(fx.join(" · ").replace(/^./, (c) => c.toUpperCase())) : "Only the name changes"}</small></span><button class="link" data-act="idkeep" data-id="${esc(d.id)}">Keep</button><button class="btn" data-act="idaccept" data-id="${esc(d.id)}">Accept</button></div>`;
    }).join("");
    return wrap(`<h2>Identification improvements</h2><p class="fhelp">Device Floorplan now recognises what these devices are. The type decides where a device is listed, which overlays and phone section show it, and its icon; each line says what changes. Nothing changes until you accept; position, look and parts are kept.</p>
      <div class="idlist">${rows || `<p>Nothing to review.</p>`}</div>
      <div class="acts"><button class="btn" data-act="closedlg">Close</button>${list.length > 1 ? `<button class="btn primary" data-act="idacceptall">Accept all ${list.length}</button>` : ""}</div>`, 560);
  },

  // ------------------------------------------------------------------ rooms
  /** Which room a placed spot is in: the room shape it sits in, else Home Assistant's area. */
  _spotRoom(id) {
    const pos = this.work && this.work.positions[id];
    if (pos) {
      const sh = this.work.shapes || {};
      const R = this._ratio();
      const hit = Object.keys(sh).find((k) => Array.isArray(sh[k]) && sh[k].length >= 3 && !(this.work.hidden_rooms || []).includes(k) && ptInPoly(pos.x, pos.y, sh[k], R));
      if (hit) return hit;
    }
    const d = this.byId.get(id);
    if (d && d.split) {
      const e = this._hass && this._hass.entities && this._hass.entities[d.entity_id];
      if (e && e.area_id) return e.area_id;
    }
    return d ? d.area_id : null;
  },

  _roomName(aid) {
    const a = this.areaById && this.areaById.get(aid);
    return (a && a.name) || aid || "";
  },

  /** The room chip: its icon, colour and name (as in the Explorer); a tap highlights the room on the plan. */
  _roomChip(aid, id) {
    if (!aid) return "";
    const nm = this._roomName(aid);
    const multi = this.plans.length > 1 && this._plan();
    const on = this.s.inspRoom && this.s.inspRoom.sel === id && this.s.inspRoom.aid === aid;
    const c = this._roomCol(aid);
    return `<button class="roomchip ${on ? "on" : ""}" data-act="inroom" data-id="${esc(aid)}" style="--rc:${c}" title="Show the room on the plan" aria-pressed="${!!on}"><ha-icon icon="${esc(this._roomIco(aid, nm))}"></ha-icon>${multi ? `${esc(this._plan().name)} · ` : ""}${esc(nm)}</button>`;
  },

  // ------------------------------------------------------------------ the context line
  _ago(t) {
    const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 60000));
    if (m < 1) return "just now";
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
  },

  /** One line from Home Assistant's own state: "Docked · 87 %", "Cooling · 23 °C", "On · 28 W", "Clear · 4 min ago". */
  _ctxLine(d) {
    const h = this._hass;
    if (!h || !d) return "";
    const e = d.split || d.loose ? d.entity_id : this.mainEntity[d.id] || d.main_entity;
    const st = e && h.states[e];
    if (!st) return "";
    const fmt = (x) => (h.formatEntityState ? h.formatEntityState(x) : x.state);
    const bits = [fmt(st)];
    if (st.state === "unavailable") return bits[0];
    const dom = e.split(".")[0];
    const ents = d.split || d.loose ? [e] : (d.entities || []).map((x) => x.entity_id);
    const find = (dc) => ents.map((x) => h.states[x]).find((x) => x && x.attributes && x.attributes.device_class === dc && !["unavailable", "unknown"].includes(x.state));
    if (dom === "vacuum" || dom === "lawn_mower") {
      const b = st.attributes.battery_level != null ? st.attributes.battery_level : (find("battery") || {}).state;
      if (b != null && b !== "" && !Number.isNaN(Number(b))) bits.push(`${Math.round(Number(b))} %`);
    } else if (dom === "climate" || dom === "water_heater") {
      const t = st.attributes.current_temperature;
      if (t != null) bits.push(`${t} ${(h.config && h.config.unit_system && h.config.unit_system.temperature) || "°C"}`);
    } else if (["switch", "light", "fan"].includes(dom)) {
      const p = find("power");
      if (p) bits.push(fmt(p));
    } else if (["binary_sensor", "cover", "lock"].includes(dom)) {
      const b = find("battery");
      bits.push(this._ago(st.last_changed));
      if (b && dom !== "binary_sensor") bits.push(fmt(b));
    }
    return bits.filter(Boolean).join(" · ");
  },

  // ------------------------------------------------------------------ Device parts
  /** The parts of a device: its independently controllable entities (light, switch, cover, fan, valve; never
   *  config / diagnostic ones). Null when the section doesn't show: fewer than 2, or a type with its own handling —
   *  unless parts are already placed (an existing split). */
  _partsOf(d) {
    if (!d || d.split || d.loose || !this.work) return null;
    const placed = this._splitSpots(d.id);
    const ents = (d.entities || []).filter((x) => !x.other && PART_DOMAINS.includes(x.domain));
    if (placed.length) {
      const keys = new Set(ents.map((x) => x.entity_id));
      for (const k of placed) if (!keys.has(k.slice(7))) ents.push({ entity_id: k.slice(7), domain: k.slice(7).split(".")[0], name: entName(this._hass, k.slice(7)) });
      return ents;
    }
    if (ents.length < 2 || this._ownHandled(d)) return null;
    return ents;
  },

  _partName(e) {
    return (e.name && e.name !== e.entity_id ? e.name : null) || entName(this._hass, e.entity_id);
  },

  /** The room a part belongs in: its Home Assistant area, else the room named in its name (longest name first). */
  _partHome(eid, name) {
    const e = this._hass && this._hass.entities && this._hass.entities[eid];
    if (e && e.area_id && this.work.anchors[e.area_id]) return e.area_id;
    const nm = ` ${String(name || "").toLowerCase()} `;
    const rooms = [...(this.areaById ? this.areaById.values() : [])].filter((a) => this.work.anchors[a.area_id || a.id]).sort((x, y) => String(y.name).length - String(x.name).length);
    const idOf = (a) => a.area_id || a.id;
    const aliases = (a) => ((this._hass && this._hass.areas && this._hass.areas[idOf(a)] && this._hass.areas[idOf(a)].aliases) || a.aliases || []).map((x) => String(x).toLowerCase());
    // 1. the whole room name or one of HA's area aliases in the part's name ("Kitchen spots", alias "Living")
    const hit = rooms.find((a) => [String(a.name || "").toLowerCase(), ...aliases(a)].some((n) => n && nm.includes(` ${n} `)));
    if (hit) return idOf(hit);
    // 2. 0.15.3: one significant word of the part's name that is a word of exactly one room on this plan
    //    ("Living shutter" → Living Room); type words don't count; two rooms share it → no guess
    const TYPE = new Set(["light", "lights", "lamp", "lamps", "ceiling", "shutter", "shutters", "spots", "spot", "pendant", "switch", "relay", "blind", "blinds", "cover", "socket", "plug", "outlet", "fan", "valve", "wall", "room", "strip", "led", "main", "door", "window"]);
    const words = nm.split(/[^a-z0-9\u00c0-\u024f\u0370-\u03ff]+/).filter((w) => w.length >= 4 && !TYPE.has(w));
    for (const w of words) {
      const m = rooms.filter((a) => String(a.name || "").toLowerCase().split(/[^a-z0-9\u00c0-\u024f\u0370-\u03ff]+/).includes(w));
      if (m.length === 1) return idOf(m[0]);
    }
    return null;
  },

  /** "Place all in their rooms": each not-yet-placed part near its room's pin, approximate (only this device). */
  _placeAllParts(d) {
    const parts = this._partsOf(d) || [];
    const placed = new Set(this._splitSpots(d.id));
    const todo = parts.filter((e) => !placed.has(`entity:${e.entity_id}`));
    const byRoom = new Map();
    let none = 0;
    for (const e of todo) {
      const aid = this._partHome(e.entity_id, this._partName(e));
      if (!aid) { none++; continue; }
      byRoom.set(aid, [...(byRoom.get(aid) || []), e]);
    }
    let n = 0;
    this._change(() => {
      for (const [aid, list] of byRoom) {
        const spots = this._freeSpots(aid, list.length);
        list.forEach((e, i) => {
          const p = spots[i] || this.work.anchors[aid];
          if (!p) return;
          this.work.positions[`entity:${e.entity_id}`] = { x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000, of: d.id, approx: true };
          n++;
        });
      }
    });
    this._syncSplit();
    const msg = [`${n} part${n === 1 ? "" : "s"} placed in their rooms (approximate).`];
    if (none) msg.push(`${none} without a room: use Place where it acts.`);
    this._toast(msg.join(" "));
  },

  /** 0.15.3: "NSPanel-Easy by edwardtfn · firmware 2026.10.7" (Home Assistant's own wording). */
  _aboutLine(d) {
    if (!d || (!d.model && !d.manufacturer)) return "";
    const what = d.model && d.manufacturer ? `${d.model} by ${d.manufacturer}` : d.model || d.manufacturer;
    return d.sw_version ? `${what} · firmware ${d.sw_version}` : what;
  },

  /** The Device parts section (a controller). 0.15.3: a list of child devices, not a form (FEEDBACK-0.15.2 #5). */
  _partsSecHtml(d) {
    const parts = this._partsOf(d);
    if (!parts) return "";
    const s = this.s;
    const spots = new Set(this._splitSpots(d.id));
    const nPlaced = parts.filter((e) => spots.has(`entity:${e.entity_id}`)).length;
    const sum = `${nPlaced} of ${parts.length} placed`;
    const body = () => {
      const all = s.partsAll === d.id;
      const shown = all ? parts : parts.slice(0, 8);
      const rows = shown.map((e) => {
        const key = `entity:${e.entity_id}`;
        const placed = spots.has(key);
        const placing = s.placingBox === `${d.id}|${e.entity_id}`;
        const pos = placed && this.work.positions[key];
        const room = placed ? this._spotRoom(key) : null;
        const ico = e.domain === "light" ? "mdi:lightbulb-outline" : e.domain === "cover" ? "mdi:window-shutter" : e.domain === "fan" ? "mdi:fan" : e.domain === "valve" ? "mdi:valve" : "mdi:toggle-switch-outline";
        const where = placed ? esc(this._roomName(room) || "On the plan") : placing ? "Click on the plan…" : "Not placed";
        const st = !placed ? "" : pos && pos.approx ? `<span class="pdot" title="Approximate: drag it to its exact spot"></span>` : `<ha-icon class="pok" icon="mdi:check-circle-outline" title="Placed"></ha-icon>`;
        const end = placed ? `<button class="small" data-act="selid" data-id="${esc(key)}" title="Open this part" aria-label="Open this part">›</button>`
          : placing ? `<button class="link" data-act="boxcancel">Cancel</button>` : `<button class="link" data-act="splitplace" data-id="${esc(e.entity_id)}">Place</button>`;
        return `<div class="prt"><ha-icon class="pico" icon="${ico}"></ha-icon><span class="pmain"><span class="pnm" title="${esc(e.entity_id)}">${esc(this._partName(e))}<button class="small ren" data-act="entset" data-id="${esc(e.entity_id)}" title="Rename in Home Assistant (entity settings)" aria-label="Rename"><ha-icon icon="mdi:pencil-outline"></ha-icon></button></span><small>${where}</small></span>${st}${end}</div>`;
      }).join("");
      const more = parts.length > 8 ? `<button class="link pmore" data-act="partsall2" data-id="${esc(d.id)}">${all ? "Show fewer" : `Show all ${parts.length}`}</button>` : "";
      const left = parts.length - nPlaced;
      const hidden = !!(s.partsHide || {})[d.id];
      const foot = [];
      if (left) foot.push(`<button class="link" data-act="partsall" title="Place the parts that aren't on the plan near the room each one acts in (approximate)"><ha-icon icon="mdi:map-marker-outline"></ha-icon>Auto-place</button>`);
      foot.push(`<span style="flex:1"></span>`);
      if (nPlaced) foot.push(`<button class="link ${hidden ? "" : "on"}" data-act="partsconn" data-id="${esc(d.id)}" aria-pressed="${!hidden}" title="${hidden ? "Show" : "Hide"} the lines to the parts"><ha-icon icon="mdi:source-branch"></ha-icon>Connections</button>`);
      if (nPlaced) foot.push(`<button class="small" data-act="partsmenu" data-id="${esc(d.id)}" title="More" aria-label="More" aria-expanded="${s.partsMenu === d.id}">⋯</button>`);
      const menu = s.partsMenu === d.id && nPlaced ? `<div class="pmenu"><button class="link danger" data-act="partsoff">Take all parts off the plan…</button></div>` : "";
      return `<p class="fhelp">Place each part where it acts. ${this._tip("split")}</p>${rows}${more}<div class="pfoot">${foot.join("")}</div>${menu}`;
    };
    return this._isec("parts", { title: "Device parts", sum, icon: "mdi:source-branch", cls: "prtsec", body });
  },

  /** A part's "Controlled by" card. */
  _controlledByHtml(d) {
    const dev = this.byId.get(d.of);
    if (!dev) return "";
    const parts = this._partsOf(dev) || [];
    const room = this.work.positions[dev.id] ? this._spotRoom(dev.id) : dev.area_id;
    return `<div class="cby"><div class="cbyh">Controlled by</div><div class="cbyr"><span class="ico">${this._iconHtml(dev)}</span><span class="cbyn"><b>${esc(dev.name)}</b><small>${esc([this._roomName(room), `${parts.length} parts`].filter(Boolean).join(" · "))}</small></span>
      ${this.work.positions[dev.id] ? `<button class="small" data-act="locate" data-id="${esc(dev.id)}" title="Show on plan" aria-label="Show on plan">${SVG.locate}</button>` : ""}<button class="small" data-act="selid" data-id="${esc(dev.id)}" title="Open the controller" aria-label="Open the controller">›</button></div>
      <button class="link" data-act="partsconn" data-id="${esc(dev.id)}">${(this.s.partsHide || {})[dev.id] ? "Show" : "Hide"} connection to controller</button></div>`;
  },

  /** "Part 2 of 2" for a placed part. */
  _partIndex(d) {
    const dev = this.byId.get(d.of);
    const parts = (dev && this._partsOf(dev)) || [];
    const i = parts.findIndex((e) => e.entity_id === d.entity_id);
    return i >= 0 ? `Part ${i + 1} of ${parts.length}` : "";
  },
});
