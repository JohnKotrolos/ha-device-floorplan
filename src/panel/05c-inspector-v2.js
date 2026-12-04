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
    const sf = id.stands_for ? `<div class="idr"><ha-icon icon="mdi:information-outline" aria-hidden="true"></ha-icon>Its name points to the ${esc(id.stands_for.label.toLowerCase())}: it stays a ${esc((id.label || "").toLowerCase())}; the appliance comes with an appliance suggestion</div>` : "";
    const hw = id.hardware ? `<div class="idr"><ha-icon icon="mdi:chip" aria-hidden="true"></ha-icon>Hardware: ${esc(id.hardware)} · on the plan it stands for the ${esc((id.represents || "").toLowerCase())}</div>` : "";
    return `<div class="idwhy"><div class="idwh"><b>${esc(id.label || id.kind)}</b><span class="idconf ${conf[1]}">${conf[0]} confidence</span></div>${hw}${sf}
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

  /** 0.15.6 (SPEC-APPLIANCE-BONDS): appliance suggestions still open: a bond of devices that are one appliance,
   *  or "Show as a dishwasher?" for a plug alone. Hidden once its devices are bonded, skipped or answered. */
  _applList() {
    const bonded = new Set(Object.values((this.work && this.work.bonds) || {}).flat());
    return (this.applSugg || []).filter((a) => a.members.every((m) => this.byId.get(m) && !this.skipped.has(m)) && !a.members.some((m) => bonded.has(m)));
  },

  /** Every suggestion of the review: identity rows ("d:<id>") and appliance rows ("a:<key>"). */
  _identAll() {
    return [...this._identList().map((d) => ({ k: `d:${d.id}`, conf: d.ident.confidence, d })), ...this._applList().map((a) => ({ k: `a:${a.key}`, conf: a.confidence, a }))];
  },

  /** Explorer: one line on top while a suggestion is not dismissed. */
  _identBarHtml() {
    const all = this._identAll();
    if (!all.length) return "";
    const dis = new Set(lsGet("iddis", []));
    if (all.every((x) => dis.has(this._identDisKey(x)))) return "";
    return `<div class="idbar"><button class="newbar" data-act="idreview"><ha-icon class="idico" icon="mdi:line-scan" aria-hidden="true"></ha-icon><span class="nb"><b>${all.length} identification suggestion${all.length > 1 ? "s" : ""}</b><small>Your setup stays as it is</small></span><span class="nbgo">Review ›</span></button><button class="small" data-act="iddismiss" title="Dismiss (still under More)" aria-label="Dismiss">${SVG.close}</button></div>`;
  },

  _identDisKey(x) {
    return x.d ? `${x.d.id}:${x.d.ident.line}` : `a:${x.a.key}`;
  },

  /** The review's selection: High confidence starts ticked, Medium unticked. */
  _identSel(dlg) {
    if (!dlg.sel) dlg.sel = Object.fromEntries(this._identAll().map((x) => [x.k, x.conf === "high"]));
    for (const x of this._identAll()) if (!(x.k in dlg.sel)) dlg.sel[x.k] = x.conf === "high";
    return dlg.sel;
  },

  _identIcon(line, cat) {
    return dfWhatIcon(line, null) || (GROUPS[cat] || GROUPS.other)[1];
  },

  _confPill(c) {
    const m = { high: ["High", "ok"], medium: ["Medium", "warn"] }[c];
    return m ? `<span class="idconf ${m[1]}">${m[0]}</span>` : "";
  },

  /** One identity row: ☐ · old icon › new icon · name + confidence · Old → New · room · effects · Why ▾ · Keep current. */
  _identRowHtml(d, sel, open) {
    const id = d.ident;
    const was = this._whatDetected(d), to = this._identWhat(d);
    const fx = this._identEffects(d);
    const amber = (f) => /^leaves|stop counting/.test(f);
    const two = id.hardware ? ` (on a ${esc(id.hardware.toLowerCase())})` : "";
    const k = `d:${d.id}`;
    return `<div class="idrow2"><label class="idck"><input type="checkbox" data-act="idsel" data-id="${esc(k)}"${sel[k] ? " checked" : ""} aria-label="Select ${esc(d.name)}"></label>
      <span class="idicons" aria-hidden="true"><ha-icon icon="${this._identIcon(was, d.category_auto)}"></ha-icon><span>›</span><ha-icon class="to" icon="${this._identIcon(to, id.category)}"></ha-icon></span>
      <span class="idn"><span class="idt"><b>${esc(d.name)}</b>${this._confPill(id.confidence)}</span>
        <small>${esc(this._whatLabel(was))} → <b>${esc(this._whatLabel(to))}</b>${two}${d.area_name ? ` · ${esc(d.area_name)}` : ""}</small>
        ${fx.length ? `<span class="idchips">${fx.map((f) => `<span class="idchip${amber(f) ? " amber" : ""}">${esc(f.replace(/^./, (c) => c.toUpperCase()))}</span>`).join("")}</span>` : ""}
        <span class="idacts"><button class="link" data-act="idwhy2" data-id="${esc(k)}" aria-expanded="${open}">Why ${open ? "▴" : "▾"}</button><button class="link" data-act="idkeep" data-id="${esc(d.id)}" title="Keep ${esc(this._whatLabel(was))}; this suggestion is not offered again">Keep current</button></span>
        ${open ? this._identWhyShort(id.reasons || [], open === "all") : ""}</span></div>`;
  },

  /** Why ▾: one sentence (the strongest evidence), "details" for the whole list. */
  _identWhyShort(reasons, all) {
    if (!reasons.length) return "";
    const list = all ? reasons : reasons.slice(0, 1);
    return `<span class="idwhy2">${list.map((r) => `<span class="idr"><ha-icon icon="mdi:check" aria-hidden="true"></ha-icon>${esc(r)}</span>`).join("")}${!all && reasons.length > 1 ? `<button class="link" data-act="idwhyall">details</button>` : ""}</span>`;
  },

  /** One appliance row: the bond (or the plug's appliance) on top, its devices underneath, one line of why. */
  _applRowHtml(a, sel, open) {
    const k = `a:${a.key}`;
    const ic = this._identIcon(`appliances:${a.appliance}`, "appliances");
    const mem = a.members.map((m) => {
      const d = this.byId.get(m);
      const line = d.ident ? d.ident.line : "";
      return `<span class="idmem"><ha-icon icon="${this._identIcon(line, d.ident ? d.ident.category : d.category)}" aria-hidden="true"></ha-icon>${esc(d.name)} <small>${esc(d.ident ? d.ident.label : "")}</small></span>`;
    }).join("");
    const title = a.type === "bond" ? `${esc(a.name)} · ${esc(a.label)}` : `Show ${esc(a.name)} as a ${esc(a.label.toLowerCase())}?`;
    const sub = a.type === "bond" ? `${a.members.length} devices, one marker · the appliance shows its state` : `It stays a plug; on the plan it looks and acts like the ${esc(a.label.toLowerCase())}`;
    return `<div class="idrow2"><label class="idck"><input type="checkbox" data-act="idsel" data-id="${esc(k)}"${sel[k] ? " checked" : ""} aria-label="Select ${esc(a.name)}"></label>
      <span class="idicons" aria-hidden="true"><ha-icon class="to" icon="${a.type === "bond" ? "mdi:link-variant" : ic}"></ha-icon></span>
      <span class="idn"><span class="idt"><b>${title}</b>${this._confPill(a.confidence)}</span><small>${sub}</small>
        <span class="idmems">${mem}</span>
        <span class="idacts"><button class="link" data-act="idwhy2" data-id="${esc(k)}" aria-expanded="${!!open}">Why ${open ? "▴" : "▾"}</button><button class="link" data-act="idnot" data-id="${esc(a.key)}">${a.type === "bond" ? "Not together" : "Keep as a plug"}</button></span>
        ${open ? this._identWhyShort(a.why || [], open === "all") : ""}</span></div>`;
  },

  /** What accepting the selection changes, in one line (the confirmation). */
  _identSummary(chosen) {
    const ds = chosen.filter((x) => x.d), bs = chosen.filter((x) => x.a && x.a.type === "bond"), ks = chosen.filter((x) => x.a && x.a.type === "kind");
    const parts = [];
    if (ds.length) parts.push(`${ds.length} device${ds.length > 1 ? "s" : ""} change type`);
    const lists = ds.filter((x) => x.d.category_auto !== x.d.ident.category).length;
    if (lists && lists !== ds.length) parts.push(`${lists} change list`);
    else if (lists) parts[parts.length - 1] += " and list";
    const left = ds.filter((x) => this._identEffects(x.d).includes("leaves the Lights overlay")).length;
    if (left) parts.push(`${left} leave${left > 1 ? "" : "s"} the Lights overlay`);
    if (bs.length) parts.push(`${bs.length} bond${bs.length > 1 ? "s" : ""} (one marker each)`);
    if (ks.length) parts.push(`${ks.length} plug${ks.length > 1 ? "s" : ""} shown as appliance${ks.length > 1 ? "s" : ""}`);
    return parts.join(" · ");
  },

  /** Review device identification: two sections, one selection, one confirmation, one Undo. */
  _identReviewHtml(wrap) {
    const dlg = this.s.dialog;
    const all = this._identAll();
    const sel = this._identSel(dlg);
    const f = dlg.filter || "all";
    const ids = all.filter((x) => x.d);
    const cnt = {
      all: all.length,
      cat: ids.filter((x) => x.d.category_auto !== x.d.ident.category).length,
      ref: ids.filter((x) => x.d.category_auto === x.d.ident.category).length,
      high: all.filter((x) => x.conf === "high").length,
    };
    const show = (x) => f === "all" || (f === "high" ? x.conf === "high" : x.d && (f === "cat" ? x.d.category_auto !== x.d.ident.category : x.d.category_auto === x.d.ident.category));
    const chip = (k, label) => (k === "all" || cnt[k] ? `<button class="idfil${f === k ? " on" : ""}" data-act="idfilter" data-id="${k}">${label} ${cnt[k]}</button>` : "");
    // Section 1, rows grouped by the new category
    const byCat = new Map();
    for (const x of ids.filter(show)) {
      const c = x.d.ident.category;
      if (!byCat.has(c)) byCat.set(c, []);
      byCat.get(c).push(x.d);
    }
    const sec1 = [...byCat.entries()].map(([c, ds]) => `<div class="idgh">${esc((GROUPS[c] || GROUPS.other)[0])} <span>${ds.length}</span></div>${ds.map((d) => this._identRowHtml(d, sel, dlg.why === `d:${d.id}` ? (dlg.whyAll ? "all" : "one") : "")).join("")}`).join("");
    const appl = all.filter((x) => x.a && show(x));
    const sec2 = appl.map((x) => this._applRowHtml(x.a, sel, dlg.why === x.k ? (dlg.whyAll ? "all" : "one") : "")).join("");
    const chosen = all.filter((x) => sel[x.k]);
    const n = chosen.length;
    const confirm = dlg.confirm && n ? `<div class="idconfirm"><b>Accept ${n} suggestion${n > 1 ? "s" : ""}?</b><span>${esc(this._identSummary(chosen))}</span><span class="idcfa"><button class="btn" data-act="idcancel">Cancel</button><button class="btn primary" data-act="idconfirm">Confirm</button></span></div>` : "";
    return wrap(`<div class="idhead"><ha-icon icon="mdi:line-scan" aria-hidden="true"></ha-icon><span><h2>Review device identification</h2><small>${all.length} suggestion${all.length === 1 ? "" : "s"} · Apply only after approval · Positions, custom appearance and parts are kept</small></span><button class="small" data-act="closedlg" aria-label="Close">${SVG.close}</button></div>
      <div class="idfils">${chip("all", "All")}${chip("cat", "Category changes")}${chip("ref", "Type refinements")}${chip("high", "High confidence")}</div>
      <div class="idlist">
        ${sec1 ? `<div class="idsec">What your devices are</div>${sec1}` : ""}
        ${sec2 ? `<div class="idsec">Devices that work together</div><p class="fhelp idsech">Each device keeps what it is; together they become the appliance you use.</p>${sec2}` : ""}
        ${!sec1 && !sec2 ? `<p>Nothing to review.</p>` : ""}
      </div>
      ${confirm}
      <div class="acts idfoot"><span class="idn2">${n} selected</span><span style="flex:1"></span>${all.length > 1 ? `<button class="btn" data-act="idselall">Accept all ${all.length}</button>` : ""}<button class="btn primary" data-act="idask"${n ? "" : " disabled"}>Accept ${n} selected</button></div>`, 620);
  },

  /** Apply the selected suggestions; one Undo brings everything back. */
  async _identApplySel() {
    const dlg = this.s.dialog;
    const sel = this._identSel(dlg);
    const chosen = this._identAll().filter((x) => sel[x.k]);
    const undo = { ids: [], bonds: [], appl: [] };
    for (const x of chosen.filter((y) => y.d)) {
      await this._ws("devices/options", { device_id: x.d.id, ident: "accept" }).catch((err) => this._saveError(err));
      undo.ids.push(x.d.id);
    }
    const bonds = chosen.filter((y) => y.a && y.a.type === "bond");
    if (bonds.length && this.work) {
      this._change(() => {
        const wb = this.work.bonds || (this.work.bonds = {});
        const meta = this.work.bond_meta || (this.work.bond_meta = {});
        for (const x of bonds) {
          const ms = x.a.members;
          const bid = `b${Date.now().toString(36)}${undo.bonds.length}`;
          wb[bid] = [...ms];
          meta[bid] = { name: x.a.name };
          x.bid = bid;
          const lead = ms.find((m) => this.work.positions[m]);
          if (lead) for (const m of ms) if (m !== lead && this.work.positions[m]) this._moveTo(m, this.work.positions[lead].x, this.work.positions[lead].y, !!this.work.positions[lead].approx);
          undo.bonds.push(bid);
        }
      });
    }
    // The appliance: the bond's own type (Appliances / Dryer), or the plug's Appliance kind (it stays a plug).
    for (const x of chosen.filter((y) => y.a && (y.a.type === "kind" || y.bid))) {
      const target = x.bid ? `bond:${x.bid}` : x.a.members[0];
      if (!x.bid && (this.deviceOpts[target] || {}).appliance) continue; // the user's own Appliance kind stays
      await this._ws("devices/options", { device_id: target, ...(x.bid ? { category: "appliances" } : {}), appliance: x.a.appliance }).catch((err) => this._saveError(err));
      undo.appl.push(target);
    }
    this.s.idUndo = undo;
    this.s.dialog = null;
    await this._reloadDevices();
    const n = undo.ids.length + undo.bonds.length + chosen.filter((y) => y.a && y.a.type === "kind").length;
    this.s.toast = null;
    this._toast(`${n} suggestion${n > 1 ? "s" : ""} applied · positions, look and parts are kept`, { act: "idundo" });
    this._render();
  },

  /** Undo of the last review: the older types back, the new bonds gone, appliance kinds cleared. */
  async _identUndo() {
    const u = this.s.idUndo;
    if (!u) return;
    this.s.idUndo = null;
    for (const id of u.ids) await this._ws("devices/options", { device_id: id, ident: "undo" }).catch((err) => this._saveError(err));
    for (const id of u.appl) await this._ws("devices/options", { device_id: id, appliance: null, ...(id.startsWith("bond:") ? { category: null } : {}) }).catch((err) => this._saveError(err));
    if (u.bonds.length && this.work) {
      this._change(() => {
        for (const b of u.bonds) {
          if (this.work.bonds) delete this.work.bonds[b];
          if (this.work.bond_meta) delete this.work.bond_meta[b];
        }
      });
    }
    await this._reloadDevices();
    this._toast("Undone: everything is as it was", false);
    this._render();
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
