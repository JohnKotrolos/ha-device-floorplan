Object.assign(DeviceFloorplanPanel.prototype, {

  // -------------------------------------------------------------- 0.15 Property wizard (SPEC-PROPERTY-WIZARD,
  // FEEDBACK-SPEC-PROPERTY-1..4). Option 2: an existing site plan + the main house floorplan, lined up; every HA
  // area on one plan of the property; the other floors follow the main floor. Options 1 and 3 come later.
  _propSteps: ["Property", "Select", "Align", "Areas", "Floors", "Review"],

  /** Open the wizard (Settings & tools → Property). With a property it opens at Review, every step reachable. */
  _propOpen() {
    const pr = this.property;
    const cfg = (this._hass && this._hass.config) || {};
    const d = {
      type: "prop",
      step: pr ? 5 : -1,
      max: pr ? 5 : -1,
      opt: 2,
      name: pr ? pr.name : cfg.location_name || "Home",
      location: pr ? pr.location : cfg.latitude != null ? { lat: cfg.latitude, lon: cfg.longitude } : null,
      site: pr ? pr.site_plan : null, // the user picks (no guess: FEEDBACK-0.14.9.22 #4)
      main: pr ? pr.main_plan : null,
      areas: {},
      chk: null,
      saved: !!pr,
      err: null,
    };
    for (const p of this.plans) this._signImage(p);
    if (pr) {
      this._propAlignInit(d);
      this._propCheck(d);
    }
    this.s.menu = null;
    this.s.dialog = d;
  },

  _propAlignInit(d) {
    const main = this.plans.find((p) => p.id === d.main);
    const site = this.plans.find((p) => p.id === d.site);
    if (!main || !site || !main.width || !site.width) return;
    const on = main.on_site && "x" in main.on_site ? main.on_site : null;
    const ms = this._mpp(main);
    const mr = this._mpp(site);
    d.measured = !!(ms && mr);
    d.x = on ? on.x : 50;
    d.y = on ? on.y : 50;
    d.w = d.measured ? ((main.width * ms) / (site.width * mr)) * 100 : on ? on.w : 30;
    d.a = on ? on.a || 0 : 0;
    d.alignFor = `${d.site}|${d.main}`;
  },

  /** Property step: Home Assistant's own map card at the home zone (falls back to the coordinates). */
  async _propMap() {
    const host = this.shadowRoot.getElementById("propmap");
    if (!host) return;
    if (this._propMapEl) {
      if (this._propMapEl.parentNode !== host) host.appendChild(this._propMapEl);
      this._propMapEl.hass = this._hass;
      return;
    }
    if (this._propMapBusy || this._propMapFail) return;
    this._propMapBusy = true;
    try {
      const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
      if (!helpers) throw new Error("no card helpers");
      const el = helpers.createCardElement({ type: "map", entities: ["zone.home"], default_zoom: 17, aspect_ratio: "16:5" });
      el.hass = this._hass;
      this._propMapEl = el;
      const h2 = this.shadowRoot.getElementById("propmap");
      if (h2) h2.appendChild(el);
    } catch (_e) {
      this._propMapFail = true;
      this._render();
    }
    this._propMapBusy = false;
  },

  async _propCheck(d) {
    try {
      d.chk = await this._ws("property/check", { site_plan: d.site, main_plan: d.main });
      d.err = null;
    } catch (err) {
      d.chk = null;
      d.err = (err && err.message) || "Couldn't read the plans";
    }
    if (this.s.dialog === d) this._render();
  },

  /** Areas on more than one plan of the property that still need a choice. */
  _propOpenAreas(d) {
    return ((d.chk && d.chk.areas) || []).filter((a) => a.plans.length > 1 && !d.areas[a.id]);
  },

  _propCanNext(d) {
    if (d.step === -1) return d.opt === 2;
    if (d.step === 0) return !!(d.name || "").trim();
    if (d.step === 1) return !!(d.site && d.main && d.site !== d.main);
    if (d.step === 3) return !!d.chk && !this._propOpenAreas(d).length;
    return true;
  },

  async _propGo(d, step) {
    if (step === 1 && d.step === 0) {
      const inp = this.shadowRoot.getElementById("propname");
      if (inp) d.name = inp.value.trim();
    }
    if (step > d.step && !this._propCanNext(d)) return;
    if (step === 2 && d.alignFor !== `${d.site}|${d.main}`) this._propAlignInit(d);
    if (step === 3 && (!d.chk || d.chkFor !== `${d.site}|${d.main}`)) {
      d.chkFor = `${d.site}|${d.main}`;
      d.areas = {};
      await this._propCheck(d);
    }
    if (step === 4 && d.step === 3) {
      // The main floor becomes the house reference now, so its floors can be lined up to it in this step.
      if (!(await this._propSave(d, false))) return;
      await this._propCheck(d);
    }
    d.step = step;
    d.max = Math.max(d.max, step);
    this._render();
  },

  /** Save the property. done = Finish (the areas are applied); otherwise only the plans and the line-up. */
  async _propSave(d, done) {
    const body = {
      property: {
        name: (d.name || "Home").trim().slice(0, 40),
        location: d.location || null,
        site_plan: d.site,
        main_plan: d.main,
        on_site: d.x != null ? { x: +d.x.toFixed(3), y: +d.y.toFixed(3), w: +d.w.toFixed(3), a: +(d.a || 0).toFixed(2) } : {},
        option: 2,
        done,
      },
      ...(done ? { areas: d.areas } : {}),
    };
    try {
      const res = await this._ws("property/save", body);
      this._applyState(res.state);
      d.saved = true;
      d.moved = res.moved || [];
      return true;
    } catch (err) {
      this._saveError(err);
      return false;
    }
  },

  _propHtml(d, wrap) {
    const steps = this._propSteps;
    const name = (id) => (this.plans.find((p) => p.id === id) || {}).name || "—";
    const head = `<div class="inchd"><span class="asi big"><ha-icon icon="mdi:home-group"></ha-icon></span><span class="ast"><h2>${d.saved && d.step === 5 ? esc(d.name || "Property") : "Build your property"}</h2><small>${d.step < 0 ? "Choose how to start" : `Step ${d.step + 1} of ${steps.length} · ${steps[d.step]}`}</small></span><button class="small" data-act="closedlg" aria-label="Close">✕</button></div>`;
    const bar = d.step < 0 ? "" : `<div class="steps propsteps" role="tablist">${steps.map((t, i) => `<button role="tab" class="step ${i === d.step ? "on" : ""}" data-act="propgo" data-v="${i}" ${i > d.max ? "disabled" : ""}><span class="num ${i < d.step || (d.saved && i !== d.step) ? "done" : ""}">${i < d.step || (d.saved && i !== d.step) ? "✓" : i + 1}</span>${t}</button>`).join("")}</div>`;
    const body = [this._propStart, this._propStepName, this._propStepSelect, this._propStepAlign, this._propStepAreas, this._propStepFloors, this._propStepReview][d.step + 1].call(this, d, name);
    const can = this._propCanNext(d);
    const open = d.step === 3 ? this._propOpenAreas(d).length : 0;
    const next = d.step === 5
      ? `<button class="btn primary" data-act="propfinish">${d.saved && this.property && this.property.done ? "Save" : "Finish"}</button>`
      : `<button class="btn primary" data-act="propnext" ${can ? "" : "disabled"}>Next</button>`;
    const left = d.step === -1 ? `<button class="btn" data-act="closedlg">Not now</button>`
      : d.step === 5 && this.property ? `<button class="btn" data-act="propstartover">Start over…</button>`
        : `<button class="btn" data-act="propback">Back</button>`;
    const why = open ? this._stat("warn", `${open} room${open === 1 ? "" : "s"} on two floorplans · choose one for ${open === 1 ? "it" : "each"}`) : "";
    return wrap(`${head}${bar}<div class="propbody">${body}</div><div class="acts">${left}<span style="flex:1"></span>${why}${d.step === -1 ? "" : `<button class="btn" data-act="closedlg">Cancel</button>`}${next}</div>`, 900);
  },

  _propStart(d) {
    const card = (n, title, sub, a, b, on) => `<button class="propopt ${d.opt === n ? "on" : ""}" data-act="propopt" data-v="${n}" ${on ? "" : "disabled"}>
      <span class="pok">Option ${n}</span><b>${title}</b><small>${sub}</small><span>${a}</span><span>${b}</span>${on ? "" : `<span class="soon">Coming soon</span>`}</button>`;
    return `<p class="prolead">Bring your site plan and your house floors together into one property. Each room and device then has one place, and the site plan's card shows what's happening inside the house.</p>
      <div class="propopts">${card(1, "Detailed property plan", "House interior included", "I already have a floorplan of my entire property, including the interior of my house, in Floorplan Editor.", "Extract the house as a separate floorplan, retaining existing rooms and devices.", false)}
      ${card(2, "Property overview + house floorplans", "Separate existing plans", "I have already a plan of the plot and separate plans of the house, as separate floorplans in Floorplan Editor.", "Connect and align my house floorplans to the property overview.", true)}
      ${card(3, "House floorplans only", "No site plan yet", "I already have one or more house floorplans in the Floorplan Editor.", "Create a site plan from a map, an image or a blank canvas.", false)}</div>
      <p class="fhelp">You can change any of this later in Settings &amp; tools → Property.</p>`;
  },

  _propStepName(d) {
    const loc = d.location;
    const where = loc ? `${Number(loc.lat).toFixed(5)}, ${Number(loc.lon).toFixed(5)}` : null;
    const link = `<a class="link" href="/config/general" target="_top">Change in Home Assistant</a>`;
    const map = loc && !this._propMapFail ? `<div class="propmap" id="propmap"></div>` : "";
    return `<label class="f">Name of your property<input type="text" id="propname" maxlength="40" value="${esc(d.name || "")}"></label>
      ${map}<div class="proprow fhelp">${loc ? `Your home location in Home Assistant · ${where}` : "No home location set in Home Assistant"}<span style="flex:1"></span>${link}</div>`;
  },

  _propStepSelect(d) {
    const tile = (p, act, on) => `<button class="proptile ${on ? "on" : ""}" data-act="${act}" data-id="${esc(p.id)}">
      <span class="ptimg">${this._imgSrc(p) ? `<img src="${esc(this._imgSrc(p))}" alt="" draggable="false">` : ""}</span>
      <b>${esc(p.name)}</b><small>${p.kind === "floor" ? `Floor · Level ${p.level ?? "–"}` : "View"} · ${Object.keys(p.positions || {}).length} placed</small></button>`;
    const withImg = this.plans.filter((p) => p.image_url && p.width);
    const sites = withImg.map((p) => tile(p, "propsite", p.id === d.site)).join("");
    const mains = withImg.filter((p) => p.kind === "floor" && p.id !== d.site).map((p) => tile(p, "propmain", p.id === d.main)).join("");
    const nm = (id) => esc((this.plans.find((p) => p.id === id) || {}).name || "");
    return `<h3 class="proph">Which floorplan shows your whole property?</h3><p class="fhelp">Usually an aerial view or a plan of the plot. It becomes your site plan: the overview of the house, the garden and anything else on it.</p>
      <div class="proptiles">${sites}</div>
      <h3 class="proph">Which floorplan is the main floor of your house?</h3><p class="fhelp">Usually the ground floor. You'll line it up on the site plan in the next step, and your other floors stay aligned to it.</p>
      <div class="proptiles">${mains || `<p class="fhelp">No floor with a picture yet.</p>`}</div>
      ${d.site && d.main && d.site !== d.main ? `<div class="propinfo">${this._stat("ok", `${nm(d.site)} is your site plan · ${nm(d.main)} is the main floor of your house`)}</div>` : ""}`;
  },

  _propStepAlign(d, name) {
    const main = this.plans.find((p) => p.id === d.main);
    const site = this.plans.find((p) => p.id === d.site);
    if (!main || !site) return "";
    const ar = site.width / site.height;
    const h = d.w * (main.height / main.width) * ar;
    const pos = `left:${d.x}%;top:${d.y}%;width:${d.w}%;height:${h}%;transform:translate(-50%,-50%) rotate(${d.a}deg)`;
    const turn = (v, label) => `<button class="btn" data-act="sitenudge" data-k="a" data-v="${v}" title="Turn ${Math.abs(v)}° ${v < 0 ? "left" : "right"}">${label}</button>`;
    const size = d.measured
      ? `<small class="fhelp">Size from your measurements</small>`
      : `<small class="fhelp">Size</small><button class="btn" data-act="sitenudge" data-k="w" data-v="0.97" title="Smaller" aria-label="Smaller">−</button><button class="btn" data-act="sitenudge" data-k="w" data-v="1.03" title="Larger" aria-label="Larger">+</button>`;
    return `<div class="proprow"><span>Drag <b>${esc(name(d.main))}</b> onto the house on <b>${esc(name(d.site))}</b>, then turn it until the outer walls match.</span></div>
      <div class="frstage alstage" id="sitestage" style="--ar:${ar}">
        <img class="alref" src="${esc(this._imgSrc(site) || "")}" alt="" style="left:0;top:0;width:100%;height:100%" draggable="false">
        <img class="alimg" data-siteimg="1" src="${esc(this._imgSrc(main) || "")}" alt="" style="${pos}" draggable="false">
      </div>
      <div class="alrow"><small class="fhelp">Turn</small>${turn(-15, "−15°")}${turn(-1, "−1°")}<b class="siteang">${Math.round(d.a * 10) / 10}°</b>${turn(1, "+1°")}${turn(15, "+15°")}<span style="flex:1"></span>${size}</div>
      <p class="fhelp">It turns around its centre, so it stays on the house.${d.measured ? "" : " Measure both plans and the size is set for you."}</p>`;
  },

  /** Areas (John's mock-up, 30 Nov 21:50): a card per floorplan with its rooms (✓ only there, ⚠ on two),
   *  then one card per room on two floorplans to choose where it belongs. */
  _propStepAreas(d, name) {
    if (d.err) return `<p class="err">${esc(d.err)}</p>`;
    if (!d.chk) return `<p class="fhelp">Reading the rooms…</p>`;
    const areas = d.chk.areas;
    const dup = areas.filter((a) => a.plans.length > 1);
    const order = [d.site, d.main, ...(d.chk.floors || []).map((f) => f.id)];
    const OK = '<ha-icon class="paok" icon="mdi:check"></ha-icon>';
    const WARN = '<ha-icon class="pawarn" icon="mdi:alert-outline"></ha-icon>';
    const cards = order.map((pid, i) => {
      const mine = areas.filter((a) => a.plans.some((pp) => pp.id === pid));
      if (!mine.length && i > 1) return "";
      const kind = i === 0 ? ["mdi:map-outline", "Site plan"] : ["mdi:home-outline", i === 1 ? "House · main floor" : "House"];
      const rows = mine.map((a) => `<li>${a.plans.length > 1 ? WARN : OK}${esc(a.name)}</li>`).join("") || `<li class="fhelp">No rooms marked yet</li>`;
      return `<div class="pacard"><div class="pach"><ha-icon icon="${kind[0]}"></ha-icon><span><b>${kind[1]}</b><small>${esc(name(pid))}</small></span></div><ul>${rows}</ul></div>`;
    }).join("");
    const conflicts = dup.map((a) => {
      const opt = (pp) => {
        const moving = a.plans.filter((x) => x.id !== pp.id).reduce((t, x) => t + x.devices, 0);
        const what = pp.id === d.site ? "Site plan" : "House";
        return `<label class="pachoice"><input type="radio" name="pa_${esc(a.id)}" data-act="proparea" data-a="${esc(a.id)}" data-p="${esc(pp.id)}" ${d.areas[a.id] === pp.id ? "checked" : ""}><span><b>Keep in ${what} — ${esc(name(pp.id))}</b><small>${moving ? `${moving} device${moving === 1 ? "" : "s"} move here with the room` : "No devices move"}</small></span></label>`;
      };
      return `<div class="pacard conflict"><div class="pach">${WARN}<b>${esc(a.name)}</b></div>${a.plans.map(opt).join("")}</div>`;
    }).join("");
    const nOk = areas.length - dup.length;
    return `<p class="prolead">Each room belongs to one floorplan of the property. Where a room is marked on both, choose its floorplan: the room and the devices in it go there when you finish.</p>
      <div class="pasum"><span><b>${areas.length}</b> HA areas</span><span class="ok"><b>${nOk}</b> on one floorplan</span>${dup.length ? `<span class="warn"><b>${dup.length}</b> on two</span>` : ""}</div>
      <div class="pacards">${cards}</div>
      ${dup.length ? `<h3 class="proph">${WARN}Rooms on two floorplans</h3><div class="paconf">${conflicts}</div>` : `<div class="propinfo">${this._stat("ok", "Every room has one floorplan")}</div>`}`;
  },

  _propStepFloors(d, name) {
    const fl = (d.chk && d.chk.floors) || [];
    const rows = fl.map((f) => `<div class="proparea"><span class="pan">${esc(f.name)}</span><small class="fhelp">Level ${f.level ?? "–"}</small><span style="flex:1"></span>${f.aligned ? this._stat("ok", `Follows ${esc(name(d.main))}`) : `${this._stat("warn", "Not aligned")}<button class="btn" data-act="propalignfloor" data-id="${esc(f.id)}">Align</button>`}</div>`).join("");
    return `<p class="prolead">Your other floors are aligned to ${esc(name(d.main))}. When you move or turn it on the site plan, they follow.</p>
      ${rows ? `<div class="proparealist">${rows}</div>` : `<p class="fhelp">No other floors yet. A floor you add later can be aligned to ${esc(name(d.main))}.</p>`}`;
  },

  _propStepReview(d, name) {
    const chk = d.chk || { areas: [], floors: [] };
    const areasOf = (pid) => chk.areas.filter((a) => (a.plans.length > 1 ? d.areas[a.id] === pid : a.plans[0].id === pid)).map((a) => esc(a.name));
    const moves = chk.areas.filter((a) => a.plans.length > 1 && d.areas[a.id]).map((a) => {
      const n = a.plans.filter((pp) => pp.id !== d.areas[a.id]).reduce((s, pp) => s + pp.devices, 0);
      return `<li>${esc(a.name)}: room${n ? ` and ${n} device${n === 1 ? "" : "s"}` : ""} → ${esc(name(d.areas[a.id]))}</li>`;
    }).join("");
    const siteRooms = areasOf(d.site);
    const mainRooms = areasOf(d.main);
    const floors = chk.floors.map((f) => `<div class="ptn l2"><b>${esc(f.name)}</b><small>Level ${f.level ?? "–"} · ${f.aligned ? `follows ${esc(name(d.main))}` : "not aligned"}</small></div>`).join("");
    return `<p class="prolead">Check your property, then finish. Your plans don't change until you press Finish.</p>
      <div class="proptree">
      <div class="ptn"><b>${esc(d.name || "Property")}</b><small>Property</small></div>
      <div class="ptn l1"><b>${esc(name(d.site))}</b><small>Site plan${siteRooms.length ? ` · ${siteRooms.join(", ")}` : ""}</small></div>
      <div class="ptn l1"><b>House</b><small>Lined up on ${esc(name(d.site))}</small></div>
      <div class="ptn l2"><b>${esc(name(d.main))}</b><small>Main floor${mainRooms.length ? ` · ${mainRooms.join(", ")}` : ""}</small></div>
      ${floors}</div>
      ${moves ? `<h3 class="proph">On Finish</h3><ul class="ptl">${moves}</ul>` : ""}
      <p class="fhelp">${esc(name(d.site))}'s card will show ${esc(name(d.main))}'s devices live, in their place on the house.</p>`;
  },
});
