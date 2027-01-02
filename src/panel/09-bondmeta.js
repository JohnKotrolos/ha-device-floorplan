import { dfH, dfT } from "./../i18n/i18n.js";
import { dfEntState } from "./../shared/05-entstate.js";
import { CONN, SVG, esc } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  _bondMeta(bid) {
    return ((this.work && this.work.bond_meta) || {})[bid] || {};
  },

  _commonPrefix(names) {
    if (names.length < 2) return "";
    let p = names[0];
    for (const n of names) while (p && !n.startsWith(p)) p = p.slice(0, -1);
    if (names.every((n) => n.length === p.length || /[\s\-_·.,]/.test(n[p.length]))) return p;
    const m = p.match(/^(.*[\s\-_·.,])/);
    return m ? m[1] : "";
  },

  _shortNames(names) {
    const p = this._commonPrefix(names);
    if (p.trim().length < 3) return names.slice();
    return names.map((n) => n.slice(p.length).replace(/^[\s\-_·.,]+/, "").trim() || n);
  },

  /** 0.8.0: an automatic bond's name on the plan (set in the Editor), else Home Assistant's device name. */
  _pl(d) {
    const pos = this.work && this.work.positions && this.work.positions[d.id];
    return (pos && pos.label) || d.name;
  },

  _bondName(b) {
    const meta = this._bondMeta(b[0]);
    if (meta.name) return meta.name;
    const names = b[1].filter((m) => this.work.positions[m]).map((m) => (this.byId.get(m) || {}).name || m);
    const p = this._commonPrefix(names).replace(/[\s\-_·.,]+$/, "").trim();
    return p.length >= 3 ? `${p} ×${names.length}` : names[0] || dfT("ed.bond.bond");
  },

  _bondMeaning(ids) {
    const doms = ids.map((m) => { const d = this.byId.get(m); const e = d && (this.mainEntity[d.id] || d.main_entity); return e ? e.split(".")[0] : ""; });
    const dcs = ids.map((m) => { const d = this.byId.get(m); const e = d && (this.mainEntity[d.id] || d.main_entity); const so = e && this._hass && this._hass.states[e]; return (so && so.attributes.device_class) || ""; });
    if (doms.every((x) => ["light", "switch", "fan", "media_player", "cover", "valve"].includes(x))) {
      // 0.13.9.1: this bond's own count, not an example that reads like one.
      const ents = ids.map((m) => { const d = this.byId.get(m); return d && (this.mainEntity[d.id] || d.main_entity); }).filter(Boolean);
      const on = ents.filter((e) => { const so = this._hass && this._hass.states[e]; return so && ["on", "open", "opening", "playing"].includes(so.state); }).length;
      return dfT("ed.bond.switched_together_on_the_card_shows", { on, n: ents.length });
    }
    if (dcs.every((x) => ["motion", "occupancy", "presence"].includes(x))) return dfT("ed.bond.detected_if_any_of_them_detects");
    if (dcs.every((x) => ["door", "window", "opening", "garage_door"].includes(x))) return dfT("ed.bond.open_if_any_of_them_is");
    if (dcs.every((x) => ["temperature", "humidity"].includes(x))) return dfT("ed.bond.one_value_the_average_the_card");
    return dfT("ed.bond.one_marker_on_the_card_tap");
  },

  /** 0.14.9.15 (handover p. 19): the member a tap on the bond opens (stored; the first member by default). */
  _bondPrimary(b, ids) {
    const p = this._bondMeta(b[0]).primary;
    return ids.includes(p) ? p : ids[0];
  },

  _memberRow(m, actOut, label) {
    const d = this.byId.get(m);
    const v = d ? this._ringVars(d) : { c1: "var(--df-sec)" };
    const ent = d && (this.mainEntity[d.id] || d.main_entity);
    const so = ent && this._hass ? this._hass.states[ent] : null;
    const state = so ? dfEntState(this._hass, so) : "";
    return `<div class="mem"><span class="cring" style="--c1:${v.c1}">${d ? this._iconHtml(d) : "?"}</span><button class="link" data-act="memopen" data-id="${esc(m)}" title="${esc(d ? d.name : m)}">${esc(label)}</button><span class="mst">${esc(state)}</span>${actOut ? `<button class="small" data-act="${actOut}" data-id="${esc(m)}" aria-label="${actOut === "bout" ? dfT("ed.bond.remove_from_bond", { v: esc(d ? d.name : m) }) : dfT("ed.bond.take_out", { v: esc(d ? d.name : m) })}" title="${actOut === "bout" ? dfT("ed.bond.remove_from_bond_2") : dfT("ed.bond.take_out_2")}">${SVG.close}</button>` : ""}</div>`;
  },

  /** 0.7.4: a bond inside a phantom: one row, its name, the ×N badge, its combined state. */
  _bondMemberRow(b, ids) {
    const lead = this.byId.get(ids[0]);
    const meta = this._bondMeta(b[0]);
    const v = lead ? this._ringVars(lead) : { c1: "var(--df-sec)" };
    const sts = ids.map((m) => { const d = this.byId.get(m); const e = d && (this.mainEntity[d.id] || d.main_entity); return e && this._hass ? this._hass.states[e] : null; }).filter(Boolean);
    const live = sts.filter((x) => !["unavailable", "unknown"].includes(x.state));
    const on = live.filter((x) => ["on", "open", "playing", "home"].includes(x.state)).length;
    const state = !sts.length ? "" : !live.length ? dfT("ed.bond.unavailable") : on === 0 ? dfT("ed.bond.off") : on === sts.length ? dfT("ed.bond.on") : dfT("ed.bond.of_on", { on, n: sts.length });
    const name = this._bondName(b);
    const icon = meta.icon ? `<ha-icon icon="${esc(meta.icon)}"></ha-icon>` : lead ? this._iconHtml(lead) : SVG.link;
    return `<div class="mem"><span class="cring" style="--c1:${v.c1}">${icon}</span><button class="link" data-act="selid" data-id="${esc(ids[0])}" title="${esc(name)}">${esc(name)}</button><span class="bcount" style="margin-left:6px">×${ids.length}</span><span class="mst">${esc(state)}</span><button class="small" data-act="phoutbond" data-id="${esc(b[0])}" aria-label="${dfH("ed.bond.take_out_3", { name: esc(name) })}" title="${dfH("ed.bond.take_out_2")}">${SVG.close}</button></div>`;
  },

  /** SPEC-APPLIANCE-BONDS §4 "Place apart": a member's own spot, shown only in the Network and Health overlays (the
   *  split device's box / radio spot, reused); the bond stays one marker everywhere else. */
  _apartHtml(ids, short) {
    const s = this.s;
    const rows = ids.map((m, i) => {
      const pos = this.work.positions[m] || {};
      if (s.placingBox === m) return `<div class="aprow">${dfH("ed.bond.click_on_the_plan_where_really", { v: esc(short[i]) })} · <button class="link" data-act="boxcancel">${dfH("ed.bond.cancel")}</button></div>`;
      if (pos.box) return `<div class="aprow">${dfH("ed.bond.has_its_own_spot", { v: esc(short[i]) })} · <button class="link" data-act="boxdel" data-id="${esc(m)}">${dfH("ed.bond.back_on_the_bond_s_marker")}</button></div>`;
      return `<div class="aprow"><button class="link" data-act="boxadd" data-id="${esc(m)}">${dfH("ed.bond.place_apart", { v: esc(short[i]) })}</button></div>`;
    }).join("");
    return `<div class="irow"><span class="rowl">${dfH("ed.bond.own_spot")} ${this._tip("bondapart", [dfT("ed.bond.place_apart_2"), dfT("ed.bond.a_member_placed_apart_gets_its")])}</span></div>${rows}`;
  },

  _bondCardHtml(b) {
    const ids = b[1].filter((m) => this.work.positions[m]);
    const meta = this._bondMeta(b[0]);
    const names = ids.map((m) => (this.byId.get(m) || {}).name || m);
    const short = this._shortNames(names);
    const lead = this.byId.get(ids[0]);
    const leadPos = this.work.positions[ids[0]] || {};
    const st = leadPos.approx ? "approx" : "placed";
    const bid = this._bodyId(ids[0]);
    const bd = this.byId.get(bid) || { id: bid };
    const bp = this.work.positions[bid];
    const conns = [...new Set(ids.flatMap((m) => (this.byId.get(m) || {}).conns || []))].map((c) => `<span class="ichip" style="color:${(CONN[c] || CONN.other).color};background:color-mix(in srgb, ${(CONN[c] || CONN.other).color} 14%, transparent)">${(CONN[c] || CONN.other).label}</span>`).join("");
    const chips = conns + (st === "approx" ? `<span class="ichipw">${this._stat("warn", dfT("ed.bond.approximate"))}${this._tip("approx")}</span>` : this._stat("ok", dfT("ed.bond.confirmed")));
    const head = this._ihead({
      icon: meta.icon ? `<ha-icon icon="${esc(meta.icon)}"></ha-icon>` : lead ? this._iconHtml(lead) : SVG.link,
      name: `<input class="nmin" id="bondname" data-bond="${esc(b[0])}" value="${esc(this._bondName(b))}" aria-label="${dfH("ed.bond.bond_name")}" maxlength="60">`,
      // 0.15.2 header v2: "2 linked devices · 1 marker on the plan"; the same device listed twice says so.
      sub: meta.same_device ? `<span class="bh">${dfH("ed.bond.same_device_entries_in_home_assistant", { n: ids.length })}</span>` : `<span class="bh"><span class="bcount">×${ids.length}</span>${dfH("ed.bond.linked_devices_1_marker_on_the", { n: ids.length })} ${this._tip("bond")}</span>`,
      chips,
      what: lead ? this._whatHtml(lead, `bond:${b[0]}`) : "",
      primary: st === "approx" ? [`<button class="btn primary" data-act="confirm">${dfH("ed.dev.confirm_position")}</button>`] : [],
      quick: [`<button class="btn" data-act="locate" data-id="${esc(ids[0])}">${dfH("ed.bond.locate", { locate: SVG.locate })}</button>`],
    });
    const secs = [];
    secs.push(this._isec("bond", {
      title: dfT("ed.g.bonded_devices"), sum: dfT("ed.bond.devices_tap_opens", { n: ids.length, v: short[ids.indexOf(this._bondPrimary(b, ids))] || "" }), icon: "mdi:link-variant", def: true,
      body: () => `<label class="fl"><span>${dfH("ed.bond.primary_device")} ${this._tip("bondprim", [dfT("ed.bond.primary_device"), dfT("ed.bond.a_tap_on_the_bond_s")])}</span><select id="bondprimary">${ids.map((m, i) => `<option value="${esc(m)}" ${m === this._bondPrimary(b, ids) ? "selected" : ""}>${esc(short[i])}</option>`).join("")}</select></label>
        <div class="irow"><span class="rowl">${dfH("ed.bond.members")} ${this._tip("bondtap", [dfT("ed.g.bonded_devices"), this._bondMeaning(ids)])}</span></div>
        <div class="mems">${ids.map((m, i) => this._memberRow(m, ids.length > 2 ? "bout" : null, short[i])).join("")}</div>
        <div style="font-size:12px;color:var(--df-sec)">${ids.length > 2
          ? dfT("ed.bond.drag_a_device_onto_this_marker_to")
          : dfT("ed.bond.drag_a_device_onto_this_marker_to_2")}</div>
        ${this._apartHtml(ids, short)}`,
    }));
    secs.push(this._secPos(bd, st, bp));
    secs.push(this._secBody(bd, bp, true, this._secEffects(lead || { id: ids[0] }, true)));
    // 0.15.11 (John 9 Dec): a bond has one action, Unbond; to take the devices off the plan, unbond and remove each.
    const foot = this._ifoot({ act: "unbondall", icon: "mdi:link-variant-off", label: dfT("ed.bond.unbond"), note: dfT("ed.bond.each_device_gets_its_own_marker") });
    return `<div class="details insp bondcard">${head}<div class="ibody">${secs.join("")}</div>${foot}</div>`;
  },

  /** #103: which entities of a member count (default: all its readings). */
  _phUsesHtml(pid, ph, m) {
    const d = this.byId.get(m);
    if (!d || d.loose) return "";
    const cands = (d.entities || []).filter((e) => ["sensor", "binary_sensor", "climate"].includes(e.domain));
    if (cands.length < 2) return "";
    const uses = (ph.uses || {})[m] || [];
    const open = this.s.phUses === m;
    const label = uses.length ? dfT("ed.bond.of", { n: uses.length, n2: cands.length }) : dfT("ed.bond.all_readings");
    const list = open ? `<div class="uses">${cands.map((e) => `<label class="chk"><input type="checkbox" data-act="phuse" data-ph="${esc(pid)}" data-m="${esc(m)}" data-e="${esc(e.entity_id)}" ${!uses.length || uses.includes(e.entity_id) ? "checked" : ""}> ${esc(e.name && e.name !== e.entity_id ? e.name : e.entity_id)} <small>${esc(e.domain)}</small></label>`).join("")}</div>` : "";
    return `<div class="usesrow"><button class="link" data-act="phusesopen" data-id="${esc(m)}">${dfH("ed.bond.uses", { label: esc(label), v: open ? "▴" : "▾" })}</button>${list}</div>`;
  },

  _phantomCardHtml(pid) {
    const ph = (this.work.phantoms || {})[pid];
    if (!ph) return "";
    const ids = (ph.members || []).filter((m) => this.work.positions[m]);
    const names = ids.map((m) => (this.byId.get(m) || {}).name || m);
    const vsel = ph.value || "average";
    // 0.7.4: a bond is one member here too (one row with its ×N badge), as on the plan and the card.
    const rows = [];
    const seen = new Set();
    ids.forEach((m, i) => {
      const b = this._bondOf(m);
      const inPh = b ? b[1].filter((x) => ids.includes(x)) : [];
      if (b && inPh.length > 1) {
        if (seen.has(b[0])) return;
        seen.add(b[0]);
        rows.push(this._bondMemberRow(b, inPh));
      } else rows.push(this._memberRow(m, "phout", names[i]) + this._phUsesHtml(pid, ph, m));
    });
    const head = this._ihead({
      icon: `<ha-icon icon="${esc(ph.icon || "dfp:phantom")}"></ha-icon>`,
      name: `<input class="nmin" id="phname" data-ph="${esc(pid)}" value="${esc(ph.name || dfT("ed.bond.phantom"))}" aria-label="${dfH("ed.bond.phantom_name")}" maxlength="60">`,
      sub: `<span class="bh"><span class="bcount ph">${rows.length}</span>${dfH("ed.bond.phantom_combined_value")} ${this._tip("phantom")}</span>`,
    });
    const vsum = { average: "average", min: "lowest", max: "highest", one: dfT("ed.bond.one_device") }[vsel];
    const secs = [this._isec("ph", {
      title: dfT("ed.bond.phantom"), sum: dfT("ed.bond.devices_value", { n: rows.length, vsum }), icon: "dfp:phantom", def: true,
      body: () => `${rows.length < 2 ? `<div class="note">${dfH("ed.bond.drag_devices_that_are_already_on")}</div>` : ""}
        ${ids.length ? `<div style="font-size:12px;font-weight:500">${dfH("ed.bond.combined_devices")}</div><div class="mems">${rows.join("")}</div>` : ""}
        <label class="fl"><span>${dfH("ed.bond.value_on_the_card_numbers")} ${this._tip("phvalue")}</span><select data-act="phvalue"><option value="average" ${vsel === "average" ? "selected" : ""}>${dfH("ed.bond.average")}</option><option value="min" ${vsel === "min" ? "selected" : ""}>${dfH("ed.bond.lowest")}</option><option value="max" ${vsel === "max" ? "selected" : ""}>${dfH("ed.bond.highest")}</option><option value="one" ${vsel === "one" ? "selected" : ""}>${dfH("ed.bond.one_device_2")}</option></select></label>
        ${vsel === "one" ? `<label class="fl">${dfH("ed.bond.which_device")}<select data-act="phone">${ids.map((m, i) => `<option value="${esc(m)}" ${ph.one === m ? "selected" : ""}>${esc(names[i])}</option>`).join("")}</select></label>` : ""}`,
    }), this._secBody({ id: `ph:${pid}` }, ph)];
    return `<div class="details insp phcard">${head}<div class="ibody">${secs.join("")}</div>${this._ifoot({ act: "phdel", icon: "mdi:delete-outline", label: dfT("ed.bond.delete_phantom"), note: dfT("ed.bond.only_the_phantom_goes_its_devices") })}</div>`;
  },
});
