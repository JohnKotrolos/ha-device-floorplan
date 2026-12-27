Object.assign(DeviceFloorplanPanel.prototype, {

  // Outside temperature (TB1-TB3, TB15; picture outside-temperature-settings.png): one source, a thermometer or a weather
  // service. With a property it is the property's (a row in Manage property, its own window); a floorplan without one has
  // it in its Floor settings. DF offers it on a thermometer placed outside, and never changes it by itself.

  /** A plan of the finished property (as store.in_property). */
  _outInProp(p) {
    const pr = this.property;
    return !!(p && pr && pr.done && [pr.site_plan, pr.main_plan, ...(pr.house || []), ...(pr.views || []), ...(pr.linked || []).map((b) => b.plan_id)].includes(p.id));
  },

  /** What an entity says: {entity, name (its device's), v ("9.4°C"), sub (its room)}; null when it isn't there. */
  _outRec(e) {
    const h = this._hass, st = e && h && h.states[e];
    if (!st) return null;
    const wx = e.startsWith("weather."), reg = (h.entities || {})[e] || {}, dv = reg.device_id && (h.devices || {})[reg.device_id];
    const raw = wx ? st.attributes.temperature : st.state, n = Number(raw);
    const u = (wx ? st.attributes.temperature_unit : st.attributes.unit_of_measurement) || "°C";
    const ok = raw != null && raw !== "" && Number.isFinite(n) && !["unavailable", "unknown"].includes(st.state);
    return { entity: e, name: (!wx && dv && (dv.name_by_user || dv.name)) || st.attributes.friendly_name || e, v: ok ? `${(Math.round(n * 10) / 10).toFixed(1)}${u}` : null, dev: reg.device_id || null, wx };
  },

  /** The weather service used without a choice (the first, as the cards). */
  _outWx() {
    const e = Object.keys((this._hass && this._hass.states) || {}).filter((k) => k.startsWith("weather.")).sort()[0];
    return this._outRec(e);
  },

  /** The setting of a plan (null: the property): what is chosen, and what is used. */
  _outOf(p) {
    const own = p && !this._outInProp(p) ? p.outside : (this.property || {}).outside;
    return { own: own || null, rec: this._outRec(own) || this._outWx(), chosen: !!this._outRec(own) };
  },

  /** "Placed on Parking Space" for a thermometer on a plan. */
  _outPlaced(r) {
    const p = r && this.plans.find((q) => { const pos = q.id === this.s.planId && this.work ? this.work.positions : q.positions || {}; return pos[`entity:${r.entity}`] || (r.dev && pos[r.dev]); });
    return p ? `Placed on ${p.name}` : "";
  },

  _outPicker(v) {
    const list = Object.keys((this._hass && this._hass.states) || {}).filter((e) => this._outOk(this._hass.states[e])).sort();
    return this._heatPicker("outside", v, `<select id="outsel" data-act="outsel"><option value="">Not chosen</option>${list.map((e) => `<option value="${esc(e)}" ${v === e ? "selected" : ""}>${esc(entName(this._hass, e))}</option>`).join("")}</select>`);
  },

  _outOk(st) {
    return !!st && (st.entity_id.startsWith("weather.") || (st.entity_id.startsWith("sensor.") && (st.attributes || {}).device_class === "temperature"));
  },

  /** A pick in the window or in Floor settings: kept until Save. */
  _outPick(v) {
    const d = this.s.dialog;
    if (d && d.type === "outside") d.v = v || null;
    else this.s.form = { ...(this.s.form || {}), name: (this.shadowRoot.getElementById("fname") || {}).value ?? (this.s.form || {}).name, outside: v || null };
    this._render();
  },

  /** Manage property → Outside temperature. */
  _outRowHtml(item) {
    const o = this._outOf(null);
    return item("outside", "mdi:thermometer", "Outside temperature", `${o.rec ? `${esc(o.rec.name)} · ` : ""}Shared across all plans`, "", o.rec && o.rec.v ? `<span class="asval">${esc(o.rec.v)}</span>` : "");
  },

  _outDlgHtml(d, wrap) {
    const r = this._outRec(d.v), wx = this._outWx();
    const card = r ? `<div class="pocard outc"><span class="asi big"><ha-icon icon="${r.wx ? "mdi:weather-partly-cloudy" : "mdi:thermometer"}"></ha-icon></span><div class="pocv"><small class="nok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${esc(r.name)}</small><b class="pov">${esc(r.v || "Offline")}</b><small>${esc(r.wx ? "Weather service" : this._outPlaced(r) || "Not on a floorplan")}</small></div></div>` : "";
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><h2>Outside temperature</h2><small>${esc((this.property || {}).name || "Property")}</small></span><button class="small" data-act="closedlg" aria-label="Close">✕</button></div>
      <p class="prolead">Choose the thermometer or weather service that tells Device Floorplan the outside temperature. It is shared across all your floorplans and used in Thermal behaviour and on your Mobile dashboard.</p>
      ${card}<div class="outpick">${this._outPicker(d.v || "")}</div>
      ${wx ? `<p class="fhelp">Without a choice, your weather service is used: ${esc(wx.name)}${wx.v ? `, ${esc(wx.v)} now` : ""}.</p>` : ""}
      <div class="acts"><span style="flex:1"></span><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="outsave">Save</button></div>`, 560);
  },

  /** Floor settings: a floor of the property shows it, read only; a floorplan without one sets it here. */
  _outBlock(p, f) {
    const ic = '<ha-icon icon="mdi:thermometer"></ha-icon>';
    if (this._outInProp(p)) {
      const o = this._outOf(p);
      const tip = this._tip("outtemp", ["Outside temperature", "The property has one outside temperature, shared by all its plans. Change it in Manage property."]);
      return `<div class="fsec north"><div class="fsh">${ic}<b>Outside temperature</b>${tip}</div>
        <div class="ninh"><div class="ninb"><span class="ninv"><small>${esc(o.rec ? o.rec.name : "No thermometer or weather service")}</small><b>${esc((o.rec && o.rec.v) || "—")}</b></span>
          <span class="ninl"><ha-icon icon="mdi:link-variant"></ha-icon>Inherited from Property</span>
          <small class="fhelp">The outside temperature is shared across all plans in this property.</small></div></div>
        <button class="ninbtn" data-act="outsidego"><span>Change outside temperature</span><ha-icon icon="mdi:chevron-right"></ha-icon></button></div>`;
    }
    const v = f.outside !== undefined ? f.outside : p.outside, r = this._outRec(v) || this._outWx(), open = !!f.outOpen;
    return `<div class="fsec north"><div class="fsrow"><div class="fsh">${ic}<span class="fsht"><b>Outside temperature</b><small>${r && r.v ? `${esc(r.v)} now` : "Not set"}</small></span></div><button class="fsval" data-act="outopen" aria-expanded="${open}">${r ? `<span class="nok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${esc(r.name)}</span>` : "Not set"}<ha-icon icon="mdi:chevron-${open ? "up" : "down"}"></ha-icon></button></div>
      ${open ? `<div class="nopen"><div class="outpick">${this._outPicker(v || "")}</div><small class="fhelp nnote">Choose a thermometer or a weather service. Without a choice, your weather service is used.</small></div>` : ""}</div>`;
  },

  /** On a thermometer placed outside every room, or in an outdoor room: Use it; ✓ In use once chosen. Only while no
   *  thermometer is chosen, or on the chosen one. */
  _outDevHtml(d, pos) {
    if (!d || !pos || !this.work) return "";
    const ents = (d.loose || d.split ? [d.entity_id] : (d.entities || []).map((e) => e.entity_id)).filter((e) => String(e).startsWith("sensor.") && this._outOk(this._hass.states[e]) && !/device_temperature|internal_temperature|chip_temperature|cpu_temperature/i.test(e));
    if (!ents.length || !["sensors", "climate", "motion"].includes(d.group)) return "";
    const p = this._plan(), own = this._outOf(p).own, inUse = own && ents.includes(own);
    if (!inUse) {
      if (own && !own.startsWith("weather.") && this._outRec(own)) return "";
      const sh = this.work.shapes || {}, ids = Object.keys(sh).filter((k) => (sh[k] || []).length >= 3);
      if (!ids.length) return "";
      const od = this._dwOutdoor(), at = ids.filter((k) => inPolyXY(pos.x, pos.y, sh[k]));
      if (at.some((k) => !od.has(k))) return "";
    }
    return `<section class="isec outsec"><div class="ish"><span class="isi"><ha-icon icon="mdi:thermometer"></ha-icon></span><span class="ist"><b>Outside temperature</b><small>${inUse ? "Used for all of Device Floorplan" : "Placed outside your rooms"}</small></span>${inUse ? `<span class="nok">✓ In use</span>` : `<button class="btn" data-act="outuse" data-e="${esc(ents[0])}">Use it</button>`}</div></section>`;
  },

  async _outSet(planId, entity) {
    try {
      const res = await this._ws("outside/set", { ...(planId ? { plan_id: planId } : {}), entity_id: entity });
      if (res.property) this.property = res.property;
      const p = planId && this.plans.find((x) => x.id === planId);
      if (p && !this._outInProp(p)) p.outside = entity;
      return true;
    } catch (err) {
      this._saveError(err);
      return false;
    }
  },

  /** The clicks of this setting; true when handled. */
  async _outClick(act, el) {
    const s = this.s, d = s.dialog;
    if (act === "outside" || act === "outsidego") {
      const ret = act === "outsidego" ? d : d && d.type === "props" ? { type: "props" } : null, f = s.form;
      s.menu = null;
      s.dialog = { type: "outside", v: (this.property || {}).outside || null, ret, ...(act === "outsidego" ? { _retForm: f } : {}) };
    } else if (act === "outopen") {
      s.form = { ...(s.form || {}), outOpen: !(s.form && s.form.outOpen) };
    } else if (act === "outsave") {
      if (await this._outSet(null, d.v || null)) {
        s.dialog = d.ret || null;
        if (d._retForm) s.form = d._retForm;
        this._toast("Saved · your dashboards follow", false);
      }
    } else if (act === "outuse") {
      const r = this._outRec(el.dataset.e);
      if (await this._outSet(s.planId, el.dataset.e)) this._toast(`${r ? r.name : "The thermometer"} now tells the outside temperature`, false);
    } else return false;
    this._render();
    return true;
  },
});
