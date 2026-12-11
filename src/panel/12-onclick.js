import { CONN_ORDER, EPTS, STATIC, VERSION, WHAT, clamp, glueShapes, lsSet } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";
import { DF_VIEWS_KEY } from "./17-property.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  async _onClick(e) {
    // 0.15.9: the top layer closes first: with an info pop-up open, a click outside it only closes the pop-up
    if (this.s.itip && !(e.target.closest && e.target.closest(".ipop, .itip"))) {
      this.s.itip = null;
      this._render();
      return;
    }
    // 0.14.9.12: a dialog opened from a menu remembers it; Cancel, ×, Esc and the backdrop go back to that menu.
    // 0.14.9.14 (#10): every way out of it goes back to that menu, Save included; a dialog that opens the next one
    // passes the way back on. Not when the action goes somewhere on purpose.
    const from = this.s.menu && e.target.closest(".menu") ? this.s.menu : null;
    const before = this.s.dialog;
    const el = e.target.closest && e.target.closest("[data-act]");
    await this._onClickAct(e);
    const d = this.s.dialog;
    if (d && d !== before && !d.back && (from || (before && before.back))) d.back = from || before.back;
    const away = ["aigo", "opendash", "opendevice", "dodelete", "plan", "ready", "tool"];
    if (before && before.back && !this.s.dialog && !this.s.menu && !(el && away.includes(el.dataset.act))) {
      this.s.menu = before.back;
      this._render();
    }
  },

  async _onClickAct(e) {
    const el = e.target.closest("[data-act]");
    // A click inside a dialog finds its backdrop (modalbg) first: that is a click on nothing.
    const inert = !el || el.dataset.act === "modalbg";
    // Any click outside an open menu / layer list closes it.
    if (this.s.menu && !e.target.closest(".menu") && !(el && ["appmenu", "tabmenu"].includes(el.dataset.act))) {
      this.s.menu = null;
      if (inert) return this._render();
    }
    // 0.14.9.6: the list's ⋯ menus close on any click outside them.
    // The Buildings & floors row menu (held on the dialog) Closes the same way.
    const dm = this.s.dialog && this.s.dialog.stMenu;
    if ((this.s.listMenu || this.s.gmenu || this.s.rmenu || this.s.vmore || dm) && !e.target.closest(".lmwrap")) {
      if (dm) this.s.dialog.stMenu = null;
      this.s.listMenu = false;
      this.s.vmore = false;
      this.s.gmenu = null;
      this.s.rmenu = null;
      if (inert) return this._render();
    }
    // 0.15.8: an editor opened in place (the "What is it?" row, a Why panel) closes on a click outside it
    if ((this.s.whatOpen || this.s.idWhy) && !e.target.closest(".iwhat, .idline, .idwhy, .idblock, [data-act='whatopen'], [data-act='idwhy']")) {
      this.s.whatOpen = null;
      this.s.idWhy = null;
      if (inert) return this._render();
    }
    if (this.s.layersOpen && !e.target.closest(".layerctl")) {
      this.s.layersOpen = false;
      if (inert) return this._render();
    }
    if (!el) return;
    const act = el.dataset.act;
    if (this.s.menu && e.target.closest(".menu")) this.s.menu = null;
    if (["colorby", "names", "groupby", "allfloors", "queue", "guidebox", "setupchk", "setupauto", "formimg", "dashkey", "dashwhere", "dashview", "dashplan", "dashscope", "dashside", "replacedev", "bondtap", "bondshow", "phvalue", "phone", "what", "lighttypes", "dashsrc", "aishare", "roomdev"].includes(act)) return;
    if (act === "modalbg") {
      // Only a press that also started on the backdrop closes it (a drag from inside
      // the dialog, selecting text or moving a line, ends here too).
      if (e.target === el && this._downBg && !(this.s.dialog && this.s.dialog.type === "bondask")) this._closeDialog();
      return;
    }
    const s = this.s;
    const id = el.dataset.id;
    switch (act) {
      case "menu":
        this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true }));
        break;
      case "pagereload":
        location.reload();
        break;
      case "reload":
        this._reload();
        break;
      case "fixprop": {
        // 0.11: a squeezed picture gets its true shape. The height changes so both directions use one scale;
        // everything is stored in % of the picture, so devices, rooms and lines stay where they are.
        const p = this._plan();
        const sc = this._scale();
        if (!p || !sc.h || !sc.v) break;
        const height = Math.max(1, Math.round((p.height * sc.v) / sc.h));
        this._ws("plan/update", { plan_id: p.id, width: p.width, height })
          .then((res) => {
            Object.assign(p, { width: res.width ?? p.width, height: res.height ?? height });
            this._render();
          })
          .catch((err) => this._saveError(err));
        break;
      }
      case "resetprop": {
        // 0.11: back to the picture's own shape.
        const p = this._plan();
        if (!p) break;
        this._ws("plan/update", { plan_id: p.id, reset_size: true })
          .then((res) => {
            Object.assign(p, { width: res.width, height: res.height, orig_size: res.orig_size });
            this._render();
          })
          .catch((err) => this._saveError(err));
        break;
      }
      case "saveretry": // 0.11
        this.s.save = "busy";
        this._flushSave();
        break;
      case "plan":
        this._openPlan(el.dataset.id);
        this._render();
        break;
      case "newplan":
        s.form = null;
        s.dialog = { type: "create" };
        this._render();
        break;
      case "settings":
        s.form = null;
        s.dialog = { type: "settings" };
        this._render();
        break;
      case "bldmenu": {
        const r = el.getBoundingClientRect();
        const b = el.dataset.b;
        s.menu = s.menu && s.menu.type === "bld" && s.menu.b === b ? null : { type: "bld", b, x: Math.max(8, Math.min(r.left, window.innerWidth - 330)), y: r.bottom + 6 };
        this._render();
        break;
      }
      case "propstep": { // One wizard step from the property menu (or the Properties window)
        const from = s.dialog && s.dialog.type === "props" ? { type: "props" } : null;
        this._propOpenStep(el.dataset.k);
        if (from && s.dialog) s.dialog.ret = from;
        this._render();
        break;
      }
      case "propsave1": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        this._propRead(d);
        const sum = this._stSummary(d);
        if (await this._propSave(d, true)) {
          s.dialog = d.ret || null; // back to the Manage property window when it came from there
          this._toast(sum.length ? `Saved · ${sum.join(" · ")}` : "Saved", false);
          await this._load();
        }
        this._render();
        break;
      }
      case "proplink": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        const pid = (this.shadowRoot.getElementById("proplinkplan") || {}).value;
        const p = this.plans.find((x) => x.id === pid);
        if (!p) break;
        const nm = ((this.shadowRoot.getElementById("proplinkname") || {}).value || "").trim() || p.name;
        d.linked = [...(d.linked || []), { plan_id: p.id, building: nm.slice(0, 40) }];
        this._render();
        break;
      }
      case "propunlink": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        d.linked = (d.linked || []).filter((_, i) => i !== Number(el.dataset.v));
        this._render();
        break;
      }
      case "sitedisp": {
        const pr = this.property || {};
        s.menu = null;
        const ret = s.dialog && s.dialog.type === "props" ? { type: "props" } : null;
        s.dialog = { type: "sitedisp", overlay: pr.house_overlay !== false, opacity: pr.house_opacity ?? 70, devices: pr.site_devices !== false, ret };
        this._render();
        break;
      }
      case "setmainref": { // The house's reference floor; every floor keeps its place
        const p = this.plans.find((x) => x.id === el.dataset.id);
        if (!p) break;
        s.menu = null;
        try {
          await this._ws("plan/update", { plan_id: p.id, main_ref: true });
          await this._load();
          this._toast(`${p.name} is the main floor · the other floors keep their place`, false);
        } catch (err) {
          this._saveError(err);
        }
        this._render();
        break;
      }
      case "sitedispsave": {
        const g = (id) => this.shadowRoot.getElementById(id);
        const pr0 = this.property || {};
        // A control not shown (an Option 1 house has no overlay) keeps its stored value.
        const body = { house_overlay: g("sdover") ? g("sdover").checked : pr0.house_overlay !== false, house_opacity: Number((g("sdop") || {}).value) || pr0.house_opacity || 70, site_devices: !!(g("sddev") && g("sddev").checked) };
        if (await this._propPut(body)) {
          s.dialog = (s.dialog && s.dialog.ret) || null;
          this._toast("Saved · the site plan's cards follow", false);
        }
        this._render();
        break;
      }
      // ---- the structure editor (Buildings & floors); a draft until Save / Finish.
      case "stmainfloor": { // floor ⋮ → Set as main floor: the editor, with that change in its draft
        const id = el.dataset.id;
        this._propOpenStep("floors");
        if (s.dialog && s.dialog.type === "prop") s.dialog.stMain = id;
        this._render();
        break;
      }
      case "stmenu":
      case "stsetmain":
      case "stout":
      case "stform":
      case "stformx":
      case "stformok":
      case "strepmove":
      case "stcreate": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        const id = el.dataset.id;
        const val = (k) => (this.shadowRoot.getElementById(k) || {}).value;
        if (act === "stmenu") d.stMenu = d.stMenu === id ? null : id;
        else d.stMenu = null;
        if (act === "stsetmain") d.stMain = id;
        if (act === "stout") {
          d.stOut = [...new Set([...(d.stOut || []), id])];
          d.stIn = (d.stIn || []).filter((x) => x.id !== id);
        }
        // A floor's form opens in its own card: the building it belongs to in the draft ("" = the house).
        if (act === "stform") d.stForm = { k: el.dataset.k, id, b: el.dataset.b != null ? el.dataset.b : ((d.linked || []).find((x) => x.plan_id === id) || {}).building || "" };
        if (act === "stformx") d.stForm = null;
        if (act === "strepmove" && d.stForm) d.stForm.move = el.dataset.v;
        if (act === "stcreate") {
          // Create new plan: the New plan dialog, then back here with it assigned.
          this._structRet = { d, b: el.dataset.b || "" };
          s.dialog = { type: "create" };
          s.form = null;
          this._render();
          break;
        }
        if (act === "stformok" && d.stForm) {
          const f = d.stForm;
          if (f.k === "replace") {
            const nw = val("strepnw");
            if (nw) {
              d.stRep = [...(d.stRep || []).filter((r) => r.old !== f.id), { old: f.id, nw, move: f.move || "stay" }];
              if (d.stMain === f.id) d.stMain = nw;
            }
          } else if (f.k === "assign" && f.b === DF_VIEWS_KEY) {
            const pid = val("stasg");
            if (pid) d.views = [...new Set([...(d.views || []), pid])];
            d.stOut = (d.stOut || []).filter((x) => x !== pid);
          } else if (f.k === "assign") {
            const pid = val("stasg");
            if (pid) {
              d.stIn = [...(d.stIn || []).filter((x) => x.id !== pid), { id: pid, b: f.b }];
              if (f.b) d.linked = [...(d.linked || []).filter((x) => x.plan_id !== pid), { plan_id: pid, building: f.b }];
            }
          } else if (f.k === "rename") {
            const nm = (val("strn") || "").trim().slice(0, 40);
            if (nm && !f.b) d.houseName = nm;
            else if (nm) d.linked = (d.linked || []).map((x) => (x.building === f.b ? { ...x, building: nm } : x));
          } else if (f.k === "addb") {
            const nm = (val("stbn") || "").trim().slice(0, 40);
            const pid = val("stbp");
            if (nm && pid) {
              d.linked = [...(d.linked || []), { plan_id: pid, building: nm }];
              d.stIn = [...(d.stIn || []), { id: pid, b: nm }];
            }
          }
          d.stForm = null;
        }
        this._render();
        break;
      }
      case "propremove": {
        const p = this._plan();
        if (!p) break;
        s.menu = null;
        const b = this._linkedOf(p);
        s.dialog = { type: "confirm", safe: true, act: "propremovedo", ok: "Remove from property", title: `Remove “${p.name}” from ${(this.property || {}).name || "the property"}?`, text: b ? `It's no longer part of ${b}; it stays a plan with its rooms and devices.` : `It leaves the house and stays its own plan, with its rooms and devices. It's no longer lined up with the main floor, so the site plan doesn't show its devices.` };
        this._render();
        break;
      }
      case "propremovedo": {
        const p = this._plan();
        const pr = this.property;
        if (!p || !pr) break;
        s.dialog = null;
        if (this._linkedOf(p)) await this._propPut({ linked: (pr.linked || []).filter((x) => x.plan_id !== p.id) });
        else {
          try {
            await this._ws("plan/update", { plan_id: p.id, own: true });
          } catch (err) {
            this._saveError(err);
          }
        }
        this._toast(`${p.name} is its own plan now`, false);
        await this._load();
        this._render();
        break;
      }
      case "propadd": {
        const p = this._plan();
        if (!p) break;
        s.menu = null;
        s.dialog = { type: "propadd", plan: p.id, as: null };
        this._render();
        break;
      }
      case "padd":
        if (s.dialog && s.dialog.type === "propadd") {
          const nm = this.shadowRoot.getElementById("paddname");
          if (nm) s.dialog.newName = nm.value;
          s.dialog.as = el.dataset.v;
          this._render();
        }
        break;
      case "propaddsave": {
        const d = s.dialog;
        const p = d && this.plans.find((x) => x.id === d.plan);
        const pr = this.property;
        if (!p || !pr || !d.as) break;
        try {
          if (d.as === "house") {
            const ch = { plan_id: p.id, own: false };
            if (p.kind !== "floor") {
              let lv = 0;
              while (this.plans.some((x) => x.kind === "floor" && x.level === lv)) lv++;
              Object.assign(ch, { kind: "floor", level: lv });
            }
            await this._ws("plan/update", ch);
            s.dialog = null;
            this._toast(`${p.name} is a floor of the house · line it up in ⋮ → Spatial alignment`, false);
          } else {
            const nm = ((this.shadowRoot.getElementById("paddname") || {}).value || "").trim() || p.name;
            if (!(await this._propPut({ linked: [...(pr.linked || []).filter((x) => x.plan_id !== p.id), { plan_id: p.id, building: nm.slice(0, 40) }] }))) break;
            s.dialog = null;
            this._toast(`${p.name} is part of ${pr.name || "the property"} as ${nm}`, false);
          }
          await this._load();
        } catch (err) {
          this._saveError(err);
        }
        this._render();
        break;
      }
      case "dupchoice":
        s.menu = null;
        s.dialog = { type: "dupchoice" };
        this._render();
        break;
      case "dupreg": {
        const p = this._plan();
        if (!p) break;
        this._signImage(p);
        s.dialog = { type: "dupreg", plan: p.id, hname: `${p.name} – region`.slice(0, 60), hw: 0, hh: 0, ha: 0, err: null };
        this._render();
        break;
      }
      case "dupregdo": {
        const d = s.dialog;
        if (!d || d.type !== "dupreg") break;
        this._propRead(d);
        const nm = this.shadowRoot.getElementById("prophname");
        if (nm) d.hname = nm.value.trim();
        if (await this._dupRegion(d)) s.dialog = null;
        this._render();
        break;
      }
      case "housemenu": {
        const r = el.getBoundingClientRect();
        s.menu = s.menu && s.menu.type === "house" ? null : { type: "house", x: Math.max(8, Math.min(r.left, window.innerWidth - 330)), y: r.bottom + 6 };
        this._render();
        break;
      }
      case "appmenu":
      case "tabmenu": {
        if (act === "tabmenu" && id !== s.planId) this._openPlan(id);
        const r = el.getBoundingClientRect();
        const x = Math.max(8, Math.min(r.left, window.innerWidth - 390));
        s.menu = s.menu && s.menu.type === (act === "appmenu" ? "app" : "tab") && (act === "appmenu" || s.menu.id === id) ? null : { type: act === "appmenu" ? "app" : "tab", id, x: act === "appmenu" ? Math.max(8, r.right - 380) : x, y: r.bottom + 6 };
        this._render();
        break;
      }
      case "dupplan": {
        // 0.14.9.10: a copy of this plan as a new plan that is not a floor (to turn it, another card…).
        const p = this._plan();
        if (!p) break;
        if (!el.dataset.ok) {
          s.dialog = { type: "confirm", safe: true, act: "dupplan", ok: "Duplicate", title: `Duplicate “${p.name}”?`, text: `Creates a new plan “${p.name} – copy” (not a floor) with the same image, frame, measurements, rooms, device positions, bonds and phantoms. Robot alignment and cleaning history are not copied. Home Assistant gets one more plan device with its sensors.` };
          this._render();
          break;
        }
        s.dialog = null;
        this._render();
        await this._duplicatePlan();
        break;
      }
      case "rbtab":
        s.rbTab = el.dataset.v;
        this._render();
        break;
      case "compass":
        // 0.14.9.10: a direction clicked on the compass (again: not set).
        s.form = { ...(s.form || {}), name: (this.shadowRoot.getElementById("fname") || {}).value ?? (s.form || {}).name, north: (s.form || {}).north === Number(el.dataset.v) ? null : Number(el.dataset.v) };
        this._render();
        break;
      case "mkhelp":
        s.dialog = { type: "mkhelp" };
        s.menu = null;
        this._render();
        break;
      case "menux":
        s.menu = null;
        this._render();
        break;
      case "showintro":
        try {
          window.localStorage.removeItem("device_floorplan_intro_seen_v1");
        } catch (_e) {
          /* */
        }
        this._showIntro();
        this._render();
        break;
      case "rename":
        s.dialog = { type: "rename" };
        this._render();
        setTimeout(() => {
          const i = this.shadowRoot.getElementById("rname");
          if (i) {
            i.focus({ preventScroll: true });
            i.select();
          }
        }, 50);
        break;
      case "alignplan":
        s.menu = null;
        if (this._plan()) {
          await this._flushSave();
          s.dialog = this._alignDialog(this._plan());
          if (!s.dialog) this._toast("Measure this floor first, then align it", false);
          else this._signImage(this.plans.find((x) => x.id === s.dialog.ref)); // the house floor's picture underneath
        }
        this._render();
        break;
      case "pturn":
      case "alturn": {
        // 0.13.2 (#21): the picture is turned here and saved as this floor's picture; Home Assistant turns
        // everything placed on it the same way, so nothing moves on the floor. #119: also from the plan's ⋮ menu.
        // 0.14.9.12: from the menu it asks first; one turn at a time; the toast's Undo turns it back.
        const d = act === "alturn" ? s.dialog : null;
        const p = this.plans.find((x) => x.id === (d ? d.plan : el.dataset.id));
        const q = Number(el.dataset.q) === 3 ? 3 : 1;
        if (!p || s.turning) break;
        if (act === "pturn" && !el.dataset.ok) {
          s.dialog = { type: "confirm", safe: true, act: "pturn", id: p.id, q, ok: `Turn ${q === 1 ? "right" : "left"}`, title: `Turn “${p.name}” 90° ${q === 1 ? "right" : "left"}?`, text: "The picture and everything placed on it turn together: devices, rooms, shapes, measurements and north. You can undo it right after." };
          this._render();
          break;
        }
        if (act === "pturn") s.dialog = null;
        s.turning = true;
        this._render();
        try {
          await this._flushSave();
          const file = await this._turnedImage(p, q);
          if (!file) break;
          const res = await this._uploadFile(p, file, true, q);
          if (!res) break;
          if (this.s.planId === p.id) this._openPlan(p.id);
          this._signImage(p);
          if (d) s.dialog = this._alignDialog(p);
          this._toast(`${p.name} turned ${q === 1 ? "right" : "left"}; everything on it turned too`, { act: "pturn", id: p.id, q: q === 1 ? 3 : 1 });
        } catch (err) {
          this._saveError(err);
        } finally {
          s.turning = false;
        }
        this._render();
        break;
      }
      case "dzz": {
        const st = el.closest(".frstage");
        const v = this._dzState();
        if (!st || !v) break;
        if (el.dataset.v === "fit") Object.assign(v, { z: 1, tx: 0, ty: 0 });
        this._dzTo(st, el.dataset.v === "in" ? v.z * 1.4 : el.dataset.v === "out" ? v.z / 1.4 : 1);
        break;
      }
      // A finished property is managed in the Properties window; the Property Builder only
      // creates one (or continues where it stopped).
      case "property":
        if (this.property && this.property.done) {
          s.menu = null;
          s.dialog = { type: "props" };
        } else this._propOpen();
        this._render();
        break;
      case "propbuilder": {
        const ret = s.dialog;
        this._propOpen();
        Object.assign(s.dialog, { step: 0, ret });
        this._render();
        break;
      }
      case "propopt":
        if (s.dialog && s.dialog.type === "prop") s.dialog.opt = Number(el.dataset.v);
        this._render();
        break;
      case "propmk": // Option 3: how the site plan is made
        if (s.dialog && s.dialog.type === "prop" && !e.target.closest("input,label.btn")) {
          this._propRead(s.dialog);
          s.dialog.mk = el.dataset.v;
          this._render();
        }
        break;
      case "propman": // Option 1: where the house is managed
        if (s.dialog && s.dialog.type === "prop") s.dialog.manage = el.dataset.v;
        this._render();
        break;
      case "hpad": { // Space around the house (before the cut): the box grows evenly on every side
        const d = s.dialog;
        const sp = d && this.plans.find((p) => p.id === d.site);
        if (!sp || !(d.hw > 0)) break;
        const mpp = this._mpp(sp);
        const step = mpp ? 0.5 : 2; // metres, or % of the box
        const max = mpp ? 3 : 10;
        const nv = Math.min(max, Math.max(0, (d.hpad || 0) + Number(el.dataset.v) * step));
        const dv = nv - (d.hpad || 0);
        if (!dv) break;
        if (d.hw0 == null) Object.assign(d, { hw0: d.hw, hh0: d.hh });
        if (mpp) {
          d.hw += ((2 * dv) / (sp.width * mpp)) * 100;
          d.hh += ((2 * dv) / (sp.height * mpp)) * 100;
        } else {
          d.hw = d.hw0 * (1 + (2 * nv) / 100);
          d.hh = d.hh0 * (1 + (2 * nv) / 100);
        }
        d.hpad = nv;
        this._render();
        break;
      }
      case "hsel": // Highlight the rooms of one count
      case "hcross": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        this._propRead(d);
        if (act === "hsel") d.hsel = d.hsel === el.dataset.v ? "" : el.dataset.v;
        else {
          d.hcross = { ...(d.hcross || {}), [el.dataset.id]: el.dataset.v };
          d.hgrew = null;
          if (el.dataset.v === "house" && this._propHouseGrow(d, el.dataset.id)) d.hgrew = (this.areaById.get(el.dataset.id) || {}).name || el.dataset.id;
        }
        this._render();
        break;
      }
      case "hnudge": {
        const d = s.dialog;
        if (!d || (d.type !== "prop" && d.type !== "dupreg")) break;
        if (d.type === "prop") this._propRead(d);
        else if (this.shadowRoot.getElementById("prophname")) d.hname = this.shadowRoot.getElementById("prophname").value;
        d.ha = Math.round(((((d.ha || 0) + Number(el.dataset.v)) % 360) + 360) % 360 * 10) / 10;
        this._render();
        break;
      }
      case "propnext":
      case "propback":
      case "propgo": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        await this._propGo(d, act === "propgo" ? Number(el.dataset.v) : d.step + (act === "propnext" ? 1 : -1));
        break;
      }
      case "propsitechange":
        if (s.dialog && s.dialog.type === "prop") s.dialog.siteOpen = true;
        this._render();
        break;
      case "propsite":
      case "propmain": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        d[act === "propsite" ? "site" : "main"] = el.dataset.id;
        if (act === "propsite") d.siteOpen = false;
        if (d.site === d.main) d[act === "propsite" ? "main" : "site"] = null;
        d.max = Math.min(d.max, 1);
        this._render();
        break;
      }
      case "proparea":
        if (s.dialog && s.dialog.type === "prop") s.dialog.areas[el.dataset.a] = el.dataset.p;
        this._render();
        break;
      case "propalignfloor": {
        const d = s.dialog;
        if (d) d.stMenu = null; // Every item closes the row menu
        const p = d && this.plans.find((x) => x.id === el.dataset.id);
        if (!p) break;
        this._signImage(p);
        s.dialog = this._alignDialog(p);
        if (s.dialog) s.dialog.ret = d;
        else s.dialog = d;
        this._render();
        break;
      }
      case "propfinish": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        if (await this._propSave(d, true)) {
          const n = (d.moved || []).reduce((t, m) => t + m.moved, 0);
          if (n) this._toast(`${n} device${n === 1 ? "" : "s"} moved with their rooms`, false);
          s.dialog = null;
          await this._load();
          // Finish opens the Dashboards dialog on the property ("Your property is ready").
          if (this.property && this.property.site_plan && this.plans.some((x) => x.id === this.property.site_plan)) {
            await this._openPlan(this.property.site_plan);
            await this._openReady(true);
            break;
          }
        }
        this._render();
        break;
      }
      case "propstartover":
        { // What will happen, before it happens; red (it can't be undone)
          const pr = this.property || {};
          const site = (this.plans.find((x) => x.id === pr.site_plan) || {}).name;
          // A house cut out of the site plan with nothing on it yet can go too (a tidy-up).
          const cut = this.plans.find((x) => x.cut_from && x.cut_from === pr.site_plan && !Object.keys(x.positions || {}).length && !Object.keys(x.anchors || {}).some((k) => !k.startsWith("__")));
          s.dialog = { type: "confirm", act: "propdelete", ok: "Remove property", title: "Remove the property?", text: `The property ${pr.name || ""} will be removed${site ? `, including where the house sits on ${site}` : ""}. Your plans, rooms and device positions stay as they are.`.replace("property  will", "property will"), ret: s.dialog, ...(cut ? { check: { id: cut.id, label: `Also delete ${cut.name}, the floorplan cut out of ${site || "the site plan"} (nothing is placed on it)` } } : {}) };
        }
        this._render();
        break;
      case "propdelete":
        try {
          const ck = s.dialog && s.dialog.check && this.shadowRoot.getElementById("dlgck");
          const drop = ck && ck.checked ? s.dialog.check.id : null;
          const res = await this._ws("property/delete");
          this._applyState(res.state);
          if (drop) {
            await this._ws("plan/delete", { plan_id: drop });
            this.plans = this.plans.filter((p) => p.id !== drop);
            if (s.planId === drop) this._openPlan(this.plans[0] ? this.plans[0].id : null, true);
          }
          this._toast("The property was removed; your plans are unchanged", false);
        } catch (err) {
          this._saveError(err);
        }
        s.dialog = null;
        this._render();
        break;
      // Adjust scale in the Align step.
      case "scaleopen":
      case "scaleclose":
      case "scalereset":
      case "scalefit":
      case "scalefl":
      case "scalemeasure": {
        const d = s.dialog;
        if (!d || !["prop", "align"].includes(d.type)) break;
        // The panel's ✕ (and Esc) Goes back to the size and answers it opened with.
        if (act === "scaleopen") Object.assign(d, { scaleOpen: true, scaleSnap: { k: d.k, fit: d.fit, floorsFix: d.floorsFix } });
        if (act === "scaleclose") Object.assign(d, { scaleOpen: false }, d.scaleSnap || { k: 1, fit: null, floorsFix: null });
        if (act === "scalereset") d.k = 1;
        if (act === "scalefit") d.fit = el.dataset.v;
        if (act === "scalefl") d.floorsFix = el.dataset.v;
        if (act === "scalemeasure") d.measureOther = !!el.checked;
        this._scaleSet(d);
        this._render();
        // On a narrow window the panel is under the stage: bring it into view.
        if (act === "scaleopen") setTimeout(() => { const sp = this.shadowRoot.querySelector(".scalepanel"); if (sp && sp.scrollIntoView) sp.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 0);
        break;
      }
      case "sitenudge": {
        const d = s.dialog;
        if (d && d.type === "align") { // 0.14.9.42: an unmeasured floor: larger / smaller around its centre, by eye
          const v = Number(el.dataset.v);
          const cx = d.x + d.w / 2;
          const cy = d.y + d.h / 2;
          Object.assign(d, { w: d.w * v, h: d.h * v, sized: true });
          Object.assign(d, { x: cx - d.w / 2, y: cy - d.h / 2 });
          this._render();
          break;
        }
        if (!d || d.type !== "prop") break;
        const v = Number(el.dataset.v);
        if (el.dataset.k === "a") d.a = Math.round((((d.a + v) % 360) + 360) % 360 * 10) / 10;
        else d.w = Math.min(400, Math.max(1, d.w * v));
        this._render();
        break;
      }
      case "alcentre":
      case "alsave": {
        const d = s.dialog;
        const p = d && this.plans.find((x) => x.id === d.plan);
        if (!p) break;
        // measured: the Adjust scale answer decides (measurements changed on Save, or a
        // size by eye); unmeasured: a size set with − / + goes with the position (Reset to centre keeps it).
        if (act === "alsave" && d.measured && this._propScaleWhy(d)) break;
        const eye = d.measured ? d.fit === "eye" && Math.abs((d.k || 1) - 1) >= 0.0005 : d.vis || d.sized;
        if (act === "alsave" && d.measured && this._propScaleChanges(d).length) {
          try {
            await this._propScaleApply(d);
            this._applyState(await this._ws("state")); // other floors follow new measurements
          } catch (err) {
            this._saveError(err);
            break;
          }
        }
        const align = { ...(act === "alcentre" ? {} : { x: +d.x.toFixed(3), y: +d.y.toFixed(3) }), ...(eye ? { w: +d.w.toFixed(3), fit: "visual" } : {}) };
        try {
          const res = await this._ws("plan/update", { plan_id: p.id, align });
          Object.assign(p, { align: res.align, frame_eff: res.frame_eff });
        } catch (err) {
          this._saveError(err);
        }
        const ret = d && d.ret;
        s.dialog = act === "alcentre" ? this._alignDialog(p) : ret || null;
        if (act === "alcentre" && s.dialog && ret) s.dialog.ret = ret;
        if (act !== "alcentre" && ret && ret.type === "prop") this._propCheck(ret); // 0.15: the wizard's floor list
        if (act === "alsave") this._toast("Aligned: the card shows both floors in the same place", false);
        this._render();
        break;
      }
      case "robotdlg":
        s.menu = null;
        if (this._plan()) {
          await this._flushSave();
          if (!window.__dfcRobot || !window.__dfcRobot.fit2) await import(`${STATIC}/device-floorplan-card.js?v=${VERSION}`).catch(() => {});
          s.dialog = window.__dfcRobot ? this._robotDialog(this._plan()) : null;
        }
        this._render();
        break;
      case "rbpick":
        if (s.dialog && s.dialog.type === "robot" && el.dataset.eid !== s.dialog.eid) s.dialog = this._robotDialog(this._plan(), el.dataset.eid);
        this._render();
        break;
      case "rbauto":
        if (s.dialog && s.dialog.type === "robot") this._rbAuto(s.dialog);
        this._render();
        break;
      case "rbop":
        if (s.dialog && s.dialog.type === "robot") this._rbOp(s.dialog, el.dataset.op, Number(el.dataset.v));
        this._render();
        break;
      case "rbsave":
      case "rbdel": {
        const d = s.dialog;
        const p = this._plan();
        if (!d || !p || d.type !== "robot" || !d.eid) break;
        const robots = { ...(p.robots || {}) };
        if (act === "rbdel") delete robots[d.eid];
        else robots[d.eid] = { source: d.source || "", op: d.op, ...(d.m && d.source ? { m: d.m.map((v) => +v.toPrecision(9)), map: window.__dfcRobot.sig(this._rbData(d)) } : {}) };
        try {
          const res = await this._ws("plan/update", { plan_id: p.id, robots, ...(act === "rbsave" ? { pace: d.pace, pace_default: Number(d.paceDef) } : {}) });
          p.robots = res.robots;
          p.pace = res.pace;
          p.pace_default = res.pace_default;
        } catch (err) {
          this._saveError(err);
          break;
        }
        s.dialog = act === "rbdel" ? this._robotDialog(p) : null;
        this._toast(act === "rbdel" ? "Robot removed from this plan" : d.m && d.source ? "Saved: the card shows the robot live while it cleans" : "Saved. Without a map, the card shows the robot where you place it on the plan", false);
        this._render();
        break;
      }
      case "frameplan":
        s.menu = null;
        if (this._plan()) s.dialog = this._frameDialog(this._plan());
        this._render();
        break;
      case "frlink":
        if (s.dialog && s.dialog.type === "frame") {
          s.dialog.linked = !s.dialog.linked;
          if (s.dialog.linked) s.dialog.r = s.dialog.b = s.dialog.l = s.dialog.t;
          this._render();
        }
        break;
      case "frreset":
        if (s.dialog && s.dialog.type === "frame") {
          Object.assign(s.dialog, { t: 0, r: 0, b: 0, l: 0 });
          this._render();
        }
        break;
      case "frsave": {
        const dlg = s.dialog;
        const p = this._plan();
        if (!dlg || !p) break;
        const frame = { t: dlg.t, r: dlg.r, b: dlg.b, l: dlg.l };
        // A floor's frame is the house frame: every other floor follows it.
        this._ws("plan/update", { plan_id: p.id, frame, ...(p.kind === "floor" ? { frame_ref: true } : {}) }).then((res) => Object.assign(p, res)).catch((err) => this._saveError(err));
        p.frame = frame;
        s.dialog = null;
        this._toast("Frame saved: dashboards use it unless a card sets its own", false);
        this._render();
        break;
      }
      case "dorename":
        await this._renamePlan();
        break;
      case "replaceimg":
        s.form = { changeImage: true };
        s.dialog = { type: "settings" };
        s.imgFailed = null;
        this._render();
        break;
      case "changeimg":
        s.form = { ...(s.form || {}), changeImage: true };
        this._render();
        break;
      case "moveplan":
        await this._movePlan(Number(el.dataset.dir));
        break;
      case "export":
        await this._flushSave();
        s.dialog = { type: "export" };
        this._render();
        break;
      case "doexport":
        await this._export(el.dataset.fmt);
        break;
      case "importplan": {
        const inp = this.shadowRoot.getElementById("importfile");
        if (inp) {
          inp.value = "";
          inp.click();
        }
        break;
      }
      case "ready":
        await this._openReady();
        break;
      case "preview": {
        const prev = s.dialog;
        s.dialog = { type: "preview", from: prev && prev.type === "ready" ? prev : null, dash: prev && prev.dash };
        this._render();
        break;
      }
      case "toadddash": {
        const from = s.dialog && ["ready", "preview"].includes(s.dialog.type) ? s.dialog : null;
        await this._openAddDash(from, false, from ? this._dashScope().plans.map((x) => x.id) : null);
        break;
      }
      // Create in the Dashboards dialog: a new dashboard with the scope (a property: all its plans).
      case "dbcreate": {
        const from = s.dialog;
        if (el.dataset.m === "1") await this._openNewDash(true);
        else await this._openAddDash(from, true, this._dashScope().plans.map((x) => x.id));
        break;
      }
      case "dlgback":
        s.dialog = s.dialog && s.dialog.from ? s.dialog.from : null;
        this._render();
        break;
      case "newdash":
        await this._openAddDash(null, true); // 0.15 #8: the same dialog as I'm ready → Add to dashboard
        break;
      case "newmob":
        await this._openNewDash(true);
        break;
      case "donewdash":
        await this._createDash();
        break;
      case "doadddash":
        await this._addToDashboard();
        break;
      case "opendash":
        s.dialog = null;
        this._navigate(el.dataset.path);
        break;
      case "opendevice": {
        const p = this._plan();
        s.dialog = null;
        if (p && p.device_id) this._navigate(`/config/devices/device/${p.device_id}`);
        break;
      }
      case "copyyaml":
        try {
          await navigator.clipboard.writeText(`type: custom:device-floorplan-card\nplan: ${s.planId}`);
          el.textContent = "Copied ✓";
        } catch (_e) {
          el.textContent = "Select the text above and copy it";
        }
        break;
      case "layers":
        s.layersOpen = !s.layersOpen;
        this._render();
        break;
      case "layerreset":
        s.layers = { refs: true, rooms: true, devices: true };
        lsSet("layers", s.layers);
        s.layersOpen = true;
        this._render();
        break;
      case "layer":
        if (["lightshapes", "roomdev"].includes(el.dataset.key)) s.layers = { ...s.layers, [el.dataset.key]: s.layers[el.dataset.key] !== true };
        else s.layers = { ...s.layers, [el.dataset.key]: s.layers[el.dataset.key] === false };
        lsSet("layers", s.layers);
        s.layersOpen = true;
        this._render();
        break;
      case "refedit":
        s.refSel = Number(el.dataset.i);
        s.refLen = this.work.refs[s.refSel].length.toFixed(2);
        this._render();
        setTimeout(() => {
          const i = this.shadowRoot.getElementById("reflen");
          if (i) {
            i.focus({ preventScroll: true });
            i.select();
          }
        }, 50);
        break;
      case "refsave":
        this._saveRefLen();
        break;
      case "refdel": {
        const i = el.dataset.i !== undefined ? Number(el.dataset.i) : s.refSel;
        const r = this.work.refs[i];
        if (!r) break;
        this._change(() => this.work.refs.splice(i, 1));
        s.refSel = null;
        this._render();
        this._toast(`${r.dir === "h" ? "Horizontal" : "Vertical"} measurement deleted`);
        break;
      }
      case "browse": {
        const inp = this.shadowRoot.getElementById("pickfile");
        if (inp) {
          inp.value = "";
          inp.click();
        }
        break;
      }
      case "halist":
        s.form = { ...(s.form || {}), haOpen: true, haList: null };
        this._render();
        try {
          const res = await this._ws("images/list");
          s.form.haList = res.images;
        } catch (_e) {
          s.form.haList = [];
        }
        this._render();
        break;
      case "halistclose":
        s.form.haOpen = false;
        this._render();
        break;
      case "pickha":
        s.form = { ...(s.form || {}), haOpen: false, err: null, image: { kind: "ha", url: el.dataset.url, preview: el.dataset.url } };
        this._render();
        break;
      case "picktpl": {
        const t = this.templates.find((x) => x.id === el.dataset.id);
        s.form = { ...(s.form || {}), err: null, img: "top", image: { kind: "template", id: t.id, preview: `${STATIC}/${t.thumbnail}` } };
        this._render();
        break;
      }
      case "backintro":
        s.dialog = null;
        s.form = null;
        this._render();
        this._showIntro();
        break;
      case "keepimg":
        s.form = { ...(s.form || {}), image: null, changeImage: false, samplesOpen: false, err: null };
        this._render();
        break;
      case "samplestog":
        s.form = { ...(s.form || {}), samplesOpen: !(s.form && s.form.samplesOpen) };
        this._render();
        break;
      case "clearimg":
        s.form = { ...(s.form || {}), image: null, err: null };
        this._render();
        break;
      case "applyimg":
        await this._applyCanvasImage();
        break;
      case "hideroom": {
        const dlg = s.dialog;
        const keep = el.dataset.keep === "1";
        this._change(() => {
          if (!this.work.hidden_rooms.includes(dlg.area)) this.work.hidden_rooms.push(dlg.area);
          delete this.work.anchors[dlg.area];
          if (!keep) dlg.ids.forEach((x) => delete this.work.positions[x]);
        });
        s.dialog = null;
        this._render();
        break;
      }
      case "sxsend": // Send to Sextant (hidden dialog, opened only by _sxOpen())
        await this._sxSend();
        break;
      case "sxundo":
        await this._sxUndo();
        break;
      case "closedlg":
        this._closeDialog();
        break;
      case "saveform":
        await this._saveForm(el.closest("[data-form]").dataset.form);
        break;
      case "aidlg": {
        s.dialog = { type: "ai", on: this.aiShare, ready: null };
        this._render();
        const p = this._plan();
        if (!p) break;
        try {
          await this._flushSave();
          const ready = await this._ws("plan/readiness", { plan_id: p.id });
          if (s.dialog && s.dialog.type === "ai") s.dialog.ready = ready;
        } catch (_e) {
          if (s.dialog && s.dialog.type === "ai") s.dialog.ready = { measured: !!this._scale().x, unshaped: [], unconnected: [], names: [] };
        }
        this._render();
        break;
      }
      case "rbaddtog":
        if (s.dialog) s.dialog.addOpen = !s.dialog.addOpen;
        this._render();
        break;
      case "rbaddpick":
        if (s.dialog && s.dialog.type === "robot") s.dialog = { ...this._robotDialog(this._plan(), el.dataset.eid), back: s.dialog.back };
        this._render();
        break;
      case "aisec":
        if (s.dialog) s.dialog[el.dataset.k] = !(s.dialog[el.dataset.k] ?? (el.getAttribute("aria-expanded") === "true"));
        this._render();
        break;
      case "aicopy":
        try {
          await navigator.clipboard.writeText(el.dataset.v);
          this._toast(`Copied ${el.dataset.v}`, false);
        } catch (_e) {
          /* no clipboard: the name stays readable */
        }
        break;
      case "aigo": {
        // A readiness row that needs work: close the dialog and open the place to fix it.
        const go = el.dataset.go;
        s.dialog = null;
        if (go === "measure" || go === "rooms") this._setTool(go);
        else if (go === "settings") s.dialog = { type: "settings" };
        else if (go === "approx") {
          this._setTool("place");
          s.status = ["approx"];
          s.viewBy[this.s.planId] = s.status;
          s.toolsOpen = true;
        }
        this._render();
        break;
      }
      case "aisave": {
        const on = !!(this.shadowRoot.getElementById("aishare") || {}).checked;
        try {
          const res = await this._ws("ai_share", { on });
          this.aiShare = !!res.ai_share;
          s.dialog = null;
          this._toast(this.aiShare ? "AI assistants can now ask the floorplan" : "The floorplan is no longer shared with AI assistants", false);
        } catch (err) {
          this._saveError(err);
        }
        this._render();
        break;
      }
      case "askdelete":
        s.dialog = { type: "delete" };
        this._render();
        break;
      case "dodelete":
        await this._deletePlan();
        break;
      case "resetsetup":
        await this._flushSave();
        await this._ws("setup/reset");
        this.setupDone = false;
        s.setup = null;
        s.dialog = null;
        this._render();
        break;
      case "whatplan":
        // Again later: everything ticked; only network clients and virtual / software devices (e.g. room devices of
        // a room-presence integration) pre-selected for skipping. Devices on a plan are never touched.
        s.setup = { ...this._setupDefaults(), groups: WHAT.map(([h]) => h), conns: CONN_ORDER.slice(), skipVirtual: true, skipNoArea: false, skipUnavailable: false, skipHidden: false };
        s.dialog = { type: "whatplan" };
        s.listMenu = null;
        s.setupInts = false;
        this._render();
        break;
      case "setupapply": {
        // 0.14.9.9: skip what no longer matches (never a device on a plan); with "restore", skipped devices that
        // match again come back. One undo step.
        const f = s.setup;
        const placed = this._placedAnywhere();
        const real = this.devices.filter((d) => !d.loose || d.physical);
        const ids = real.filter((d) => !this._setupKeep(d, f) && !placed.has(d.id) && !this.skipped.has(d.id)).map((d) => d.id);
        const back = f.restore ? real.filter((d) => this._setupKeep(d, f) && this.skipped.has(d.id)).map((d) => d.id) : [];
        s.dialog = null;
        s.setup = null;
        if (ids.length || back.length) this._pushUndo();
        if (ids.length) await this._setSkipped(ids, true);
        if (back.length) await this._setSkipped(back, false);
        this._render();
        this._toast(`${back.length ? `${back.length} back on the list · ` : ""}${ids.length} skipped. Devices on a plan were kept.`);
        break;
      }
      case "setupall":
      case "setupnone": {
        const k = el.dataset.key;
        s.setup[k] = act === "setupall" ? [...((this._setupOpts || {})[k] || [])] : [];
        this._render();
        break;
      }
      case "setupdef":
        s.setup = { ...this._setupDefaults(), restore: false };
        this._render();
        break;
      case "setupints":
        s.setupInts = !s.setupInts;
        this._render();
        break;
      case "setupdone":
        await this._finishSetup();
        break;
      case "undo":
        this._undoAct();
        break;
      case "redo":
        this._redoAct();
        break;
      case "tool":
        this._setTool(el.dataset.tool);
        break;
      case "guidetog":
        s.guideOpen = !s.guideOpen;
        lsSet("guideOpen", s.guideOpen);
        this._render();
        break;
      case "planlist": {
        const r = el.getBoundingClientRect();
        s.menu = s.menu && s.menu.type === "plans" ? null : { type: "plans", x: Math.max(8, r.right - 300), y: r.bottom + 6 };
        this._render();
        break;
      }
      case "guide":
        s.guide = !s.guide;
        lsSet("guide", s.guide);
        this._render();
        break;
      case "skip1":
        lsSet(`skip1_${s.planId}`, true);
        this._setTool("rooms");
        break;
      case "placingdetails":
        s.sel = s.placing;
        this._render();
        break;
      case "stopplace":
        Object.assign(s, { placing: null, placingRoom: null, placingBox: null, hover: null });
        this._render();
        break;
      case "pop":
        s.pop = s.pop === el.dataset.key ? null : el.dataset.key;
        this._render();
        break;
      case "closepop":
        s.pop = null;
        s.ftq = "";
        this._render();
        break;
      case "lgtog":
        s.legendOpen = s.legendOpen === false;
        this._render();
        break;
      case "fchk": {
        // A checkbox menu: empty = everything; ticking all again goes back to empty, none = ["__none__"].
        this._fresh = null;
        const key = el.dataset.key;
        const all = (el.closest(".fmenu").dataset.all || "").split("|").filter(Boolean);
        const v = el.dataset.val;
        // 0.14.9.7: "none" starts from nothing; only "everything" (empty) starts from all options.
        const none = s[key][0] === "__none__";
        let list = none ? [] : s[key].length ? s[key].slice() : all.slice();
        list = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
        s[key] = all.every((x) => list.includes(x)) ? [] : list.length ? list : ["__none__"];
        this._render();
        break;
      }
      case "fdrop":
        this._fresh = null;
        s[el.dataset.key] = s[el.dataset.key].filter((x) => x !== el.dataset.val);
        this._render();
        break;
      case "listmenu":
        s.listMenu = !s.listMenu;
        s.gmenu = null;
        this._render();
        break;
      case "gmenu":
        s.gmenu = s.gmenu === id ? null : id;
        s.listMenu = false;
        this._render();
        break;
      case "gauto":
        this._autoPlace(id);
        break;
      case "gskip": {
        s.gmenu = null;
        const ids = this.devices.filter((d) => this._inScope(d) && (!d.loose || d.physical) && d.area_id === id && this._status(d) === "unplaced").map((d) => d.id);
        if (!ids.length) break;
        this._pushUndo();
        await this._setSkipped(ids, true);
        this._render();
        this._toast(`${ids.length} devices skipped in ${(this.areaById.get(id) || {}).name || "this room"}. Devices on the plan were kept.`);
        break;
      }
      case "gonly":
        s.gmenu = null;
        s.roomOnly = id;
        s.collapsed[`room:${id}`] = false;
        this._render();
        break;
      case "gonlyx":
        s.roomOnly = null;
        this._render();
        break;
      case "gshape":
        s.gmenu = null;
        this._setTool("rooms");
        s.shapeEdit = id;
        if (!(this.work.shapes || {})[id]) this._change(() => { this.work.shapes = { ...(this.work.shapes || {}), [id]: this._shapeRect(id) }; });
        else this._render();
        break;
      case "rowskip": {
        const d = this.byId.get(id);
        if (!d) break;
        this._pushUndo();
        await this._setSkipped([id], true);
        this._render();
        this._toast(`${d.name} skipped · Restore it from the Skipped group`);
        break;
      }
      case "rowunskip":
        await this._unskip(id);
        break;
      case "optsopen":
        s.optsHidden = false;
        s.collapsed["opts:all"] = false;
        this._scrollOpts = true;
        this._render();
        break;
      case "optshide":
        s.optsHidden = true;
        lsSet("optsHidden", true);
        this._render();
        this._toast("Overlay points hidden · ⋯ → Show overlay points brings them back");
        break;
      case "optsshow":
        s.optsHidden = false;
        s.listMenu = false;
        lsSet("optsHidden", false);
        s.collapsed["opts:all"] = false;
        this._scrollOpts = true;
        this._render();
        break;
      case "sidehide":
        s.sideHidden = !s.sideHidden;
        lsSet("sideHidden", s.sideHidden);
        this._render();
        break;
      case "popall":
        this._fresh = null;
        s[s.pop] = [];
        this._render();
        break;
      case "popnone":
        this._fresh = null;
        s[s.pop] = ["__none__"];
        this._render();
        break;
      case "fclear":
        this._fresh = null;
        s[el.dataset.key] = [];
        if (s.pop === el.dataset.key) s.pop = null;
        this._render();
        break;
      case "tools":
        s.toolsOpen = !s.toolsOpen;
        if (!s.toolsOpen) s.pop = null;
        lsSet("tools", s.toolsOpen);
        this._render();
        break;
      // 0.15.4 device identification
      case "idwhy":
        s.idWhy = s.idWhy === id ? null : id;
        this._render();
        break;
      case "idaccept":
        await this._identSet([id], "accept");
        this._render();
        break;
      case "idkeep": {
        // 0.15.7: Keep current dismisses the suggestion (its tick cleared); the toast offers Undo
        await this._identSet([id], "keep");
        if (s.dialog && s.dialog.sel) delete s.dialog.sel[`d:${id}`];
        if (s.dialog && s.dialog.type === "ident" && !this._identAll().length) s.dialog = null;
        const kd = this.byId.get(id);
        this._toast(`${kd ? kd.name : "Device"}: kept as it is`, { act: "idkeepundo", id });
        this._render();
        break;
      }
      case "idkeepundo":
        s.toast = null;
        await this._ws("devices/options", { device_id: id, ident: "again" }).catch((err) => this._saveError(err));
        await this._reloadDevices();
        this._render();
        break;
      // 0.15.6 / 0.15.7 review dialog (SPEC-IDENTIFICATION-UI-AND-NAMES, SPEC-APPLIANCE-BONDS)
      case "idsel":
        if (s.dialog && s.dialog.type === "ident") {
          const sel = this._identSel(s.dialog);
          sel[id] = !sel[id];
          s.dialog.confirm = false;
          this._render();
        }
        break;
      case "idsecall":
      case "idsecnone":
        if (s.dialog && s.dialog.type === "ident") {
          const sel = this._identSel(s.dialog);
          for (const x of this._identAll()) if (x.k.startsWith(`${id}:`)) sel[x.k] = act === "idsecall";
          s.dialog.confirm = false;
          this._render();
        }
        break;
      case "idwhy2":
        if (s.dialog) {
          s.dialog.why = s.dialog.why === id ? null : id;
          s.dialog.whyAll = false;
          this._render();
        }
        break;
      case "idwhyall":
        if (s.dialog) {
          s.dialog.whyAll = true;
          this._render();
        }
        break;
      case "idnot": {
        await this._ws("devices/together", { key: id, no: true }).catch((err) => this._saveError(err));
        const gone = (this.applSugg || []).find((a) => a.key === id);
        this.applSugg = (this.applSugg || []).filter((a) => a.key !== id);
        if (s.dialog && s.dialog.sel) delete s.dialog.sel[`a:${id}`];
        if (s.dialog && s.dialog.type === "ident" && !this._identAll().length) s.dialog = null;
        this._toast(`${gone ? gone.name : "Suggestion"}: not suggested again`, { act: "idnotundo", id });
        this._render();
        break;
      }
      case "idnotundo":
        s.toast = null;
        await this._ws("devices/together", { key: id, no: false }).catch((err) => this._saveError(err));
        await this._reloadDevices();
        this._render();
        break;
      case "idaskall":
        if (s.dialog) {
          const sel = this._identSel(s.dialog);
          for (const x of this._identAll()) sel[x.k] = true;
          s.dialog.confirm = true;
          this._render();
        }
        break;
      case "idask":
        if (s.dialog) {
          s.dialog.confirm = true;
          this._render();
        }
        break;
      case "idcancel":
        if (s.dialog) {
          s.dialog.confirm = false;
          this._render();
        }
        break;
      case "idconfirm":
        await this._identApplySel();
        break;
      case "idundo":
        s.toast = null;
        this._renderToast();
        await this._identUndo();
        break;
      case "idagain": {
        // 0.15.8: the result shows right under the button (Advanced → Identification), nothing opens elsewhere
        const od = this.byId.get(id);
        const was = od ? this._whatLabel(od.ident_improve ? this._identWhat(od) : this._whatOf(od)) : "";
        await this._ws("devices/options", { device_id: id, ident: "again" }).catch((err) => this._saveError(err));
        await this._reloadDevices();
        const nd = this.byId.get(id);
        if (nd && nd.ident) {
          const now = this._whatLabel(nd.ident_improve ? this._identWhat(nd) : this._whatOf(nd));
          s.idRun = { id, now, was, same: now === was, conf: { high: "High", medium: "Medium", ambiguous: "Ambiguous" }[nd.ident.confidence] || "" };
        }
        this._openFor = s.sel; // keep the result (the device didn't change)
        this._render();
        break;
      }
      case "idgoadv":
        // 0.15.8: "1 suggestion ›" at the top: Advanced → Identification
        this._setOpen(["adv"], true);
        this._render();
        requestAnimationFrame(() => requestAnimationFrame(() => { const b = this.shadowRoot.querySelector(".idblock"); if (!b) return; if (b.scrollIntoView) b.scrollIntoView({ block: "nearest", behavior: "smooth" }); b.classList.add("flash"); setTimeout(() => b.classList.remove("flash"), 1400); }));
        break;
      case "idreview":
        s.listMenu = false;
        s.dialog = { type: "ident" };
        this._render();
        break;
      case "iddismiss":
        lsSet("iddis", this._identAll().map((x) => this._identDisKey(x)));
        this._render();
        break;
      // 0.15.2 same device (one physical device, several entries in Home Assistant)
      case "mergeoff":
      case "mergeon": {
        // 0.15.3: joining clears the choice on both (it may sit on either); separating offers Undo right away
        const ids = act === "mergeon" ? [id, s.sel].filter(Boolean) : [id];
        for (const x of ids) await this._ws("devices/options", { device_id: x, merge: act === "mergeoff" ? "off" : null }).catch((err) => this._saveError(err));
        await this._reloadDevices();
        if (act === "mergeoff") this._toast("Separated: it stays its own device", { act: "mergeon", id });
        else this._toast("Treated as the same device: one marker", false);
        this._render();
        break;
      }
      case "keepone": {
        // Keep the selected one's marker; the other one leaves the plan and becomes part of it (same MAC).
        const other = id;
        const keep = s.sel;
        if (!this.work.positions[other]) break;
        // 0.15.3: the real device keeps its identity; a router / Bluetooth entry only gives its position
        const weak = (x) => !x || x.net_client || !x.entity_count;
        const kd = this.byId.get(keep), od = this.byId.get(other);
        this._change(() => {
          if (keep && this.work.positions[keep] && weak(kd) && !weak(od)) {
            this.work.positions[other] = this.work.positions[keep];
            delete this.work.positions[keep];
          } else delete this.work.positions[other];
        });
        clearTimeout(this._saveT);
        await this._flushSave(); // saved first, so the device list sees one placed entry and merges the other
        await this._reloadDevices();
        this._toast("One marker: the other entry is now part of it · Undo brings the second marker back", false);
        this._render();
        break;
      }
      case "partown":
      case "partauto":
        await this._ws("devices/options", { device_id: id, part: act === "partown" ? "own" : null }).catch((err) => this._saveError(err));
        this.deviceOpts[id] = { ...(this.deviceOpts[id] || {}), part: act === "partown" ? "own" : undefined };
        await this._reloadDevices();
        if (act === "partown" && s.sel && this.work && this.work.positions[s.sel] && !this.work.positions[id]) {
          // Unbonded: it stays on the same spot as its own device (#62).
          const pp = this.work.positions[s.sel];
          this._change(() => (this.work.positions[id] = { x: pp.x, y: pp.y, ...(pp.approx ? { approx: true } : {}) }));
        }
        this._toast(act === "partown" ? "Unbonded: its own device on the same spot (it stays unbonded)" : "Bonded automatically again: one device with its parent", false);
        break;
      case "shapeedit": {
        const aid = el.dataset.id;
        if (s.shapeEdit === aid) { s.shapeEdit = null; this._render(); break; }
        s.shapeEdit = aid;
        if (!(this.work.shapes || {})[aid]) this._change(() => { this.work.shapes = { ...(this.work.shapes || {}), [aid]: this._shapeRect(aid) }; });
        else this._render();
        break;
      }
      case "shapereset":
        if (s.shapeEdit) this._change(() => (this.work.shapes[s.shapeEdit] = this._shapeRect(s.shapeEdit)));
        break;
      case "shapedel":
        if (s.shapeEdit) {
          const aid = s.shapeEdit;
          s.shapeEdit = null;
          this._change(() => delete this.work.shapes[aid]);
        }
        break;
      case "shconn": {
        const open = el.getAttribute("aria-expanded") !== "true";
        s.shConn = open;
        lsSet("shConn", open);
        this._render();
        break;
      }
      case "shapedone":
        s.shapeEdit = null;
        lsSet("shConnSeen", true); // 0.14.9.15: the connections guide opens by itself only in the first shape session
        this._render();
        break;
      case "phusesopen":
        s.phUses = s.phUses === el.dataset.id ? null : el.dataset.id;
        this._render();
        break;
      case "openroll": {
        const pos = this.work.positions[el.dataset.key];
        if (pos && pos.opening) this._change(() => (pos.opening.roll = el.dataset.roll));
        break;
      }
      case "openas": {
        const pos = this.work.positions[s.sel];
        if (pos) this._change(() => (pos.as = el.dataset.as));
        break;
      }
      case "opendraw": {
        const pos = this.work.positions[s.sel];
        if (!pos) break;
        const W = this._realW();
        const half = W ? (0.5 / W) * 100 : 3; // about 1 m long, horizontal, through the marker
        const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1000) / 1000;
        this._change(() => (pos.opening = { x1: c(pos.x - half), y1: c(pos.y), x2: c(pos.x + half), y2: c(pos.y) }));
        break;
      }
      case "openswap": {
        const g = this._openGeo(s.sel);
        if (!g) break;
        if (g.kind === "own") {
          const pos = this.work.positions[s.sel];
          this._change(() => (pos.opening.swap ? delete pos.opening.swap : (pos.opening.swap = true)));
        } else if (g.kind === "link") {
          const pos = this.work.positions[s.sel];
          this._change(() => (pos.opening.side = (pos.opening.side || 1) === 1 ? -1 : 1));
        } else {
          const bp = this.work.positions[g.base];
          this._change(() => (bp.opening.swap ? delete bp.opening.swap : (bp.opening.swap = true)));
        }
        break;
      }
      case "openmerge": {
        const g = this._openGeo(s.sel);
        const pos = this.work.positions[s.sel];
        if (!g || !pos || g.kind === "own") break;
        this._change(() => {
          const side = pos.opening && pos.opening.side === -1 ? -1 : 1;
          pos.opening = { link: g.base, side };
          if (!g.merged) pos.opening.merge = true;
        });
        break;
      }
      case "openownbar": {
        const g = this._openGeo(s.sel);
        const pos = this.work.positions[s.sel];
        if (!g || !pos) break;
        const W = (this._vpW || 800) * (s.z || 1), H = (this._vpH || 500) * (s.z || 1);
        const o = g.geo;
        const dx = ((o.x2 - o.x1) * W) / 100, dy = ((o.y2 - o.y1) * H) / 100;
        const L = Math.hypot(dx, dy) || 1;
        const ox = ((-dy / L) * 14 * (g.side || 1) * 100) / W, oy = ((dx / L) * 14 * (g.side || 1) * 100) / H;
        const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1000) / 1000;
        this._change(() => (pos.opening = { x1: c(o.x1 + ox), y1: c(o.y1 + oy), x2: c(o.x2 + ox), y2: c(o.y2 + oy) }));
        break;
      }
      case "opendel": {
        const pos = this.work.positions[s.sel];
        if (pos) this._change(() => delete pos.opening);
        break;
      }
      case "airtype": {
        const pos = this.work.positions[s.sel];
        if (!pos) break;
        const cur = this._air(s.sel);
        this._change(() => (pos.air = el.dataset.type === "none" ? { type: "none" } : this._airKeep(cur)));
        break;
      }
      case "lightcol": {
        const lead = this._lightLead(s.sel);
        const pos = this.work.positions[lead];
        if (!pos) break;
        const cur = this._shape(lead);
        this._change(() => {
          pos.light = { ...(pos.light || { type: cur.type }), type: cur.type, color: el.dataset.v };
        });
        break;
      }
      case "lightauto": {
        const lead = this._lightLead(s.sel);
        const pos = this.work.positions[lead];
        if (pos && pos.light) this._change(() => delete pos.light.color);
        break;
      }
      case "splitopen":
        s.splitOpen = s.sel;
        this._render();
        break;
      case "splitplace":
        s.placingBox = `${s.sel}|${el.dataset.id}`;
        s.placing = null;
        this._render();
        break;
      case "splitdel": {
        const key = el.dataset.id;
        const of = this.work.positions[key] && this.work.positions[key].of;
        this._change(() => delete this.work.positions[key]);
        const it = this.byId.get(key);
        if (it && it.split) { this.byId.delete(key); this.devices = this.devices.filter((x) => x !== it); }
        if (s.sel === key) s.sel = of || null;
        this._toast("Shown with the device again: it is at the device's spot");
        break;
      }
      case "boxadd": // a split device's box, or (SPEC-APPLIANCE-BONDS §4) a bond member placed apart: data-id
        s.placingBox = el.dataset.id || s.sel;
        s.placing = null;
        this._render();
        break;
      case "boxcancel":
        s.placingBox = null;
        this._render();
        break;
      case "boxdel": {
        const id = el.dataset.id || s.sel;
        this._change(() => delete this.work.positions[id].box);
        this._toast(this._bondOf(id) ? "Back on the bond's marker" : "Box / radio spot removed");
        break;
      }
      case "skipint": {
        const integ = el.dataset.int;
        const ids = this.devices.filter((x) => !x.loose && x.integration === integ && !this.skipped.has(x.id) && !(this.work && this.work.positions[x.id])).map((x) => x.id);
        if (!ids.length) break;
        this._pushUndo();
        await this._setSkipped(ids, true);
        s.sel = null;
        this._render();
        this._toast(`${ids.length} devices from ${this._intName(integ)} skipped. Devices already on the plan were kept.`);
        break;
      }
      case "clearf":
        this._fresh = null;
        // 0.15 #3: Clear all resets the filters; the view stays.
        Object.assign(s, { conn: [], type: [], newOnly: false, pop: null, roomOnly: null });
        this._render();
        break;
      case "clearall":
        this._fresh = null;
        Object.assign(s, { conn: [], type: [], newOnly: false, q: "", pop: null, roomOnly: null, allFloors: false });
        this._render();
        break;
      // 0.15 #3: the Explorer's views (one at a time, remembered per plan); Type / Connection stay.
      case "view": {
        const v = el.dataset.v;
        s.status = { all: [], unplaced: ["unplaced"], placed: ["placed", "approx"], approx: ["approx"], elsewhere: ["elsewhere"], skipped: ["skipped", "hiddenroom"] }[v] || [];
        s.viewBy[s.planId] = s.status;
        Object.assign(s, { vmore: false, pop: null, roomOnly: null });
        this._render();
        break;
      }
      case "vmore":
        s.vmore = !s.vmore;
        this._render();
        break;
      case "skipview":
        // 0.15 #5: a group's skipped count opens the Skipped view for that group (rooms) / all of it.
        s.status = ["skipped", "hiddenroom"];
        s.viewBy[s.planId] = s.status;
        s.roomOnly = s.groupBy === "room" && id && !id.startsWith("__") ? id : null;
        this._render();
        break;
      case "newx":
        s.newOnly = false;
        this._render();
        break;
      // The hidden-filters chips.
      case "qx":
        s.q = "";
        this._render();
        break;
      case "typex":
        s.type = [];
        this._render();
        break;
      case "connx":
        s.conn = [];
        this._render();
        break;
      case "allflx":
        s.allFloors = false;
        this._render();
        break;
      case "shownew":
        Object.assign(s, { newOnly: true, pop: null });
        this._render();
        break;
      case "group": {
        const key = el.dataset.key;
        s.collapsed[key] = el.dataset.open === "1";
        this._render();
        break;
      }
      case "pick":
        this._pickDevice(id);
        break;
      case "ebond": {
        // 0.11: one more grid meter seated at the panel (a normal bond: it stays a full device).
        const lead = this._eReal("__energy_panel");
        const m = this.byId.get(id);
        if (lead && m && this.work.positions[lead.id]) {
          this._change(() => {
            this._placeAt(m.id, this.work.positions[lead.id]);
            this._bond(m.id, lead.id);
          });
          this._toast(`${m.name} bonded to the panel`);
        }
        break;
      }
      case "ereplace": {
        // 0.11: the real device takes the dummy point's place; the point goes.
        const real = this._eReal(id);
        const pos = this.work.anchors[id];
        if (real && pos) {
          this._change(() => {
            this._placeAt(real.id, pos);
            delete this.work.anchors[id];
          });
          this._toast(`${real.name} is now the ${EPTS[id][0].toLowerCase()} point`);
        }
        break;
      }
      case "pickroom":
        Object.assign(s, { placingRoom: id, placing: null });
        this._render();
        break;
      case "ignore": {
        if (s.placingRoom === id) s.placingRoom = null;
        const placed = Object.keys(this.work.positions).filter((x) => (this.byId.get(x) || {}).area_id === id);
        if (placed.length) {
          s.dialog = { type: "hideroom", area: id, ids: placed };
          this._render();
          break;
        }
        this._change(() => {
          if (!this.work.hidden_rooms.includes(id)) this.work.hidden_rooms.push(id);
          delete this.work.anchors[id];
        });
        break;
      }
      case "unignore":
        this._change(() => {
          this.work.hidden_rooms = this.work.hidden_rooms.filter((x) => x !== id);
        });
        break;
      case "unpin":
        // 0.14.9.8: asks first (names the room and the outcome); Undo works after.
        if (!el.dataset.ok) {
          s.rmenu = null;
          s.dialog = { type: "confirm", act: "unpin", id, title: `Take ${this._areaName(id)}'s pin off the plan?`, text: "Its name leaves the plan; its devices and its shape stay. Drag the room back any time.", ok: "Take the pin off" };
          this._render();
          break;
        }
        s.dialog = null;
        this._change(() => delete this.work.anchors[id]);
        break;
      case "rshapedel":
        if (!el.dataset.ok) {
          s.rmenu = null;
          s.dialog = { type: "confirm", act: "rshapedel", id, title: `Remove ${this._areaName(id)}'s shape?`, text: "Light is no longer kept inside the room and devices are auto-placed near its pin. Undo brings the shape back.", ok: "Remove the shape" };
          this._render();
          break;
        }
        s.dialog = null;
        if (s.shapeEdit === id) s.shapeEdit = null;
        this._change(() => delete this.work.shapes[id]);
        break;
      case "roomhl":
        // 0.14.9.9: a pinned room's row highlights its shape on the plan; click again (or Esc) to clear.
        s.roomHl = s.roomHl === id ? null : id;
        s.rmenu = null;
        s.placingRoom = null;
        this._render();
        break;
      case "rmenu":
        s.rmenu = s.rmenu === id ? null : id;
        this._render();
        break;
      case "picoff": {
        const bp = this._bodyRec(this.s.sel);
        if (bp) this._change(() => {
          delete bp.pic;
          if (bp.mobile_pic === "plan") delete bp.mobile_pic;
        });
        break;
      }
      case "piclookreset": {
        const bp = this._bodyRec(this.s.sel);
        if (bp && bp.pic) this._change(() => delete bp.pic.looks);
        break;
      }
      case "bondlights": {
        const b = this._bondOf(s.sel);
        if (!b) break;
        const meta = { ...this._bondMeta(b[0]) };
        if (el.dataset.v === "lamp") meta.lights = "lamp";
        else delete meta.lights;
        s.lampOf = null;
        this._change(() => (this.work.bond_meta = { ...(this.work.bond_meta || {}), [b[0]]: meta }));
        break;
      }
      case "lampof":
        s.lampOf = el.dataset.m;
        this._render();
        break;
      case "picprev":
        this.s.picPrev = el.dataset.v || "on";
        this._render();
        break;
      case "picgrid":
        this.s.picGrid = this.s.picGrid === true ? false : true;
        this._render();
        break;
      case "photogrid":
        this.s.picGrid = this.s.picGrid === "photo" ? false : "photo";
        this._render();
        break;
      case "photooff": {
        const bp = this._bodyRec(this._bodyId(this.s.sel));
        if (bp) this._change(() => {
          delete bp.photo;
          if (bp.mobile_pic === "photo") delete bp.mobile_pic;
        });
        break;
      }
      case "picpick": {
        const bid = this._bodyId(this.s.sel);
        const forPhoto = this.s.picGrid === "photo";
        this.s.picGrid = false;
        if (forPhoto) {
          const bp = this._bodyRec(bid);
          if (bp) this._change(() => {
            if (el.dataset.src) bp.photo = el.dataset.src;
            else delete bp.photo;
            delete bp.mobile_pic; // a photo just picked is what the Mobile card shows (the default)
          });
        } else if (!el.dataset.src) {
          const bp = this._bodyRec(bid);
          if (bp) this._change(() => delete bp.pic);
        } else this._setPic(bid, el.dataset.src);
        break;
      }
      case "picup": {
        const bid = this._bodyId(this.s.sel);
        const f = this.shadowRoot.getElementById("picfile");
        if (f) {
          f.onchange = () => this._uploadPic(bid, f.files && f.files[0]);
          f.click();
        }
        break;
      }
      case "picdel": {
        const name = String(el.dataset.src || "").split("/").pop();
        this._ws("pictures/delete", { name })
          .then((r) => {
            this._ownPics = r.pictures || [];
            this._render();
          })
          .catch((err) => this._saveError(err));
        break;
      }
      // 0.15 step 2: "On the plan it shows": Icon · Picture · Touch area (one of them; undo brings the old back).
      case "showicon": {
        const bp = this._bodyRec(s.sel);
        if (bp && (bp.pic || bp.touch)) this._change(() => {
          delete bp.pic;
          delete bp.touch;
        });
        s.picGrid = false;
        break;
      }
      case "showpic": {
        const bp = this._bodyRec(s.sel);
        s.picGrid = bp && bp.pic ? false : s.picGrid === true ? false : true; // no picture yet: open the picker
        this._render();
        break;
      }
      case "showtouch": {
        const bp = this._bodyRec(s.sel);
        if (bp && !bp.touch) this._change(() => {
          delete bp.pic;
          bp.touch = { w: 6, h: 4 };
        });
        s.picGrid = false;
        break;
      }
      case "picreset": {
        const bp = this._bodyRec(s.sel);
        if (bp && bp.pic) this._change(() => {
          bp.pic.w = this._picDefaultW();
          bp.pic.r = 0;
        });
        break;
      }
      case "mobpic": {
        // 0.15 #9: what the Mobile card shows. Photo without one yet: open the picker first.
        const bp = this._bodyRec(s.sel);
        if (!bp) break;
        const v = el.dataset.v;
        if (v === "photo" && !bp.photo) {
          s.picGrid = "photo";
          this._render();
          break;
        }
        const def = bp.photo ? "photo" : bp.pic ? "plan" : "icon";
        this._change(() => {
          if (v === def) delete bp.mobile_pic;
          else bp.mobile_pic = v;
        });
        break;
      }
      case "info":
        this._moreInfo(id);
        break;
      case "locate":
        this._locate(id);
        break;
      case "isec": {
        // 0.15 step 1: open / close an inspector section (this session only, never saved).
        const k = el.dataset.key;
        const def = k === "bond" || k === "ph";
        this._setOpen([k], !this._isOpen(k, def));
        this._render();
        break;
      }
      case "iall": {
        const on = el.dataset.v === "1";
        this._setOpen(["pos", "show", "light", "air", "open", "looks", "mobile", "adv", "bond", "ph"], on);
        this._render();
        break;
      }
      // 0.15.2 Inspector header v2 / Device parts
      case "whatopen":
        s.whatOpen = s.whatOpen === id ? null : id;
        this._render();
        break;
      case "inroom":
        s.inspRoom = s.inspRoom && s.inspRoom.sel === s.sel && s.inspRoom.aid === id ? null : { sel: s.sel, aid: id };
        this._render();
        break;
      case "kidsopen":
        s.kidsOpen = s.kidsOpen === s.sel ? null : s.sel;
        this._render();
        break;
      case "entset":
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: id, view: "settings" }, bubbles: true, composed: true }));
        break;
      case "partsall": {
        const d = this.byId.get(s.sel);
        if (d) this._placeAllParts(d);
        this._render();
        break;
      }
      case "partsconn": {
        // 0.15.3: the lines show while the controller or a part is selected; this hides / shows them (per controller)
        const dev = id || s.sel;
        s.partsHide = { ...(s.partsHide || {}), [dev]: !(s.partsHide || {})[dev] };
        this._render();
        break;
      }
      case "partsall2":
        s.partsAll = s.partsAll === id ? null : id;
        this._render();
        break;
      case "partsmenu":
        s.partsMenu = s.partsMenu === id ? null : id;
        this._render();
        break;
      case "partsoff": {
        const d = this.byId.get(s.sel);
        if (!d) break;
        const keys = this._splitSpots(d.id);
        if (!keys.length || !confirm(`Take all ${keys.length} parts of ${d.name} off the plan? The controller stays where it is.`)) break;
        this._change(() => { for (const k of keys) delete this.work.positions[k]; });
        for (const k of keys) {
          const it = this.byId.get(k);
          if (it && it.split) { this.byId.delete(k); this.devices = this.devices.filter((x) => x !== it); }
        }
        s.partsMenu = null;
        this._toast(`${keys.length} parts taken off the plan · Undo brings them back`);
        this._render();
        break;
      }
      case "desel":
        this._fromRow = s.sel;
        s.sel = null;
        s.placing = null;
        this._render();
        break;
      case "unbond": {
        const sel = s.sel;
        this._change(() => this._unbond(sel));
        this._toast("Unbonded: it has its own marker again");
        break;
      }
      case "bondsugg": {
        const ids = String(el.dataset.ids || "").split(",").filter((x) => this.byId.get(x));
        const lead = s.sel;
        if (!ids.length || !this.work.positions[lead]) break;
        this._change(() => ids.forEach((m) => this._bond(m, lead)));
        this._toast(`Bonded: ${ids.length + 1} as one marker · Unbond all brings them back apart`);
        break;
      }
      case "dlgx":
        this._closeDialog();
        break;
      case "dlgleave": { // Leave the dialog behind the question, changes and all
        const back = s.dialog && s.dialog.ret;
        if (back) {
          back._leave = true;
          s.dialog = back;
        }
        this._closeDialog();
        break;
      }
      case "bout": {
        const b = this._bondOf(id);
        const d = this.byId.get(id);
        if (!el.dataset.ok) {
          s.dialog = { type: "confirm", act: "bout", id, title: `Remove ${d ? d.name : "this device"} from the bond?`, text: `It gets its own marker at the same spot. The other ${b ? b[1].length - 1 : ""} devices stay bonded.`.replace("  ", " "), ok: "Remove from bond" };
          this._render();
          break;
        }
        s.dialog = null;
        this._change(() => this._unbond(id));
        if (b && !this._bondOf(s.sel)) s.memberView = null;
        if (s.sel === id && this._bondOf(b ? b[1].find((m) => m !== id) : null)) s.sel = this._bondLeader(b[1].find((m) => m !== id));
        this._render();
        this._toast(`${d ? d.name : "Device"} left the bond · same spot, its own device`);
        break;
      }
      case "unbondall": {
        const b = this._bondOf(s.sel);
        if (!b) break;
        if (!el.dataset.ok) {
          s.dialog = { type: "confirm", act: "unbondall", title: `Unbond all ${b[1].length} devices?`, text: "Each device gets its own marker at the same spot.", ok: "Unbond all devices" };
          this._render();
          break;
        }
        s.dialog = null;
        this._change(() => {
          delete this.work.bonds[b[0]];
          if (this.work.bond_meta) delete this.work.bond_meta[b[0]];
        });
        s.memberView = null;
        this._render();
        this._toast(`Unbonded: ${b[1].length} devices, each on its own, same spot`);
        break;
      }
      case "bondask":
        s.dialog = { type: "bondask", a: s.sel, b: id };
        this._render();
        break;
      case "bondsame":
      case "bondyes": {
        const dl = s.dialog;
        s.dialog = null;
        if (!dl) break;
        const target = this._bondLeader(dl.b);
        const ids = (this._bondOf(dl.a) || [null, [dl.a]])[1].filter((m) => m !== target && this.work.positions[m]);
        this._change(() => {
          for (const m of ids) this._bond(m, target);
        });
        // 0.15.2: "Same device": a bond marked as one physical device (wording, offline only when all are).
        const tb = this._bondOf(target);
        if (act === "bondsame" && tb) this._change(() => { this.work.bond_meta = { ...(this.work.bond_meta || {}), [tb[0]]: { ...((this.work.bond_meta || {})[tb[0]] || {}), same_device: "1" } }; });
        s.sel = this._bondLeader(target);
        s.memberView = null;
        const n = ((this._bondOf(target) || [null, []])[1]).length;
        this._render();
        this._toast(act === "bondsame" ? "Same device: one marker on the card" : `Bonded: ${n} together · one device on the card`);
        break;
      }
      case "bondno":
        s.dialog = null;
        this._render();
        this._toast("Kept separate: same spot, not bonded", false);
        break;
      case "bondback":
        s.memberView = null;
        s.sel = this._bondLeader(s.sel);
        this._render();
        break;
      case "memopen":
        s.sel = id;
        s.memberView = id;
        this._render();
        break;
      case "selid":
        if (this.byId.get(id)) {
          s.sel = id;
          s.memberView = null;
          this._render();
        }
        break;
      case "more":
        s.more = !s.more;
        lsSet("more", s.more);
        this._render();
        break;
      case "itip":
        s.itip = s.itip === el.dataset.key ? null : el.dataset.key;
        this._render();
        break;
      case "stackpick":
        s.stack = null;
        s.sel = id;
        s.memberView = null;
        this._render();
        break;
      case "stackfan":
        s.stack = null;
        s.fan = id;
        this._render();
        break;
      case "nightprev":
        s.nightPrev = !s.nightPrev;
        this._render();
        break;
      case "applas": {
        const pos = this.work.positions[this._bondLeader(s.sel)];
        if (pos) this._change(() => {
          const off = el.dataset.as === "none_appl";
          if (off && pos.light && ["drum", "line"].includes(pos.light.type)) delete pos.light;
          // 0.15.2: on a device that isn't a washer / dryer / dishwasher (a robot…), "Something else" only removes
          // the machine glow; nothing is stored, so the section disappears instead of staying as "Off".
          // What the device is by itself (its name and readings), not by an earlier choice or a drawn drum.
          const keep = { as: pos.as, light: pos.light };
          delete pos.as;
          delete pos.light;
          const natural = this._applType(s.sel);
          if (keep.as !== undefined) pos.as = keep.as;
          if (keep.light !== undefined) pos.light = keep.light;
          if (off && !["washer", "dryer", "dishwasher"].includes(natural)) {
            if (["washer", "dryer", "dishwasher", "none_appl"].includes(pos.as)) delete pos.as;
          } else pos.as = el.dataset.as;
        });
        break;
      }
      case "lighttype": {
        const lead = this._lightLead(s.sel);
        const pos = this.work.positions[lead];
        if (!pos) break;
        const t = el.dataset.type;
        const keep = pos.light && pos.light.type === t ? pos.light : this._defaultShape(t, this._isLamp(s.sel));
        this._change(() => {
          pos.light = { ...keep, type: t };
          if (t === "strip" && pos.light.x2 == null) Object.assign(pos.light, { x2: clamp(pos.x + 8, 0, 100), y2: pos.y });
          if ((t === "screen" || t === "line") && pos.light.x2 == null) Object.assign(pos.light, { x1: clamp(pos.x - 3, 0, 100), y1: pos.y, x2: clamp(pos.x + 3, 0, 100), y2: pos.y });
          if (t === "panel" && pos.light.h == null) pos.light.h = pos.light.w * this._ratio();
          if (t === "xmas" && !pos.light.lay) Object.assign(pos.light, { lay: "line", pts: [[clamp(pos.x - 6, 0, 100), pos.y], [clamp(pos.x + 6, 0, 100), pos.y]], r: pos.light.r || 5 });
        });
        break;
      }
      case "spinreset": {
        const body = this._bodyRec(s.sel);
        if (!body || !body.pic || !body.pic.hl) break;
        this._change(() => {
          delete body.pic.hl.ox;
          delete body.pic.hl.oy;
        });
        break;
      }
      case "xtree": {
        const body = this._bodyRec(s.sel);
        const pos = this.work.positions[this._lightLead(s.sel)];
        if (!body || !body.pic || !pos) break;
        // 0.13.7: lights scattered through the tree, inside its outline (the tree's radius is half its width).
        this._change(() => (pos.light = { type: "xmas", lay: "scatter", cx: body.x, cy: body.y, r: Math.round(body.pic.w * 0.38 * 1000) / 1000, bulb: "multi", cm: 5, fx: "twinkle", sp: "normal" }));
        this._toast("Christmas lights added on the tree: they light up with the plug or light", false);
        break;
      }
      case "xlay":
      case "xbulb":
      case "xfx":
      case "xsp":
      case "xpt": {
        const pos = this.work.positions[this._lightLead(s.sel)];
        if (!pos || !pos.light || pos.light.type !== "xmas") break;
        const key = { xlay: "lay", xbulb: "bulb", xfx: "fx", xsp: "sp" }[act];
        this._change(() => {
          const L = pos.light;
          if (key) L[key] = el.dataset.v;
          if (act === "xlay" && el.dataset.v !== "line") L.r = L.r || 5;
          if (act === "xlay" && el.dataset.v === "line" && !(L.pts || []).length) L.pts = [[clamp(pos.x - 6, 0, 100), pos.y], [clamp(pos.x + 6, 0, 100), pos.y]];
          if (act === "xpt") {
            const P = L.pts || [];
            if (el.dataset.v === "del" && P.length > 2) P.pop();
            if (el.dataset.v === "add") {
              const [x1, y1] = P[P.length - 2] || [pos.x - 6, pos.y];
              const [x2, y2] = P[P.length - 1] || [pos.x + 6, pos.y];
              P.push([clamp(x2 + (x2 - x1) * 0.5, 0, 100), clamp(y2 + (y2 - y1) * 0.5 + (x1 === x2 && y1 === y2 ? 3 : 0), 0, 100)]);
            }
            L.pts = P;
          }
        });
        break;
      }
      case "phnew": {
        const pid = `p${Date.now().toString(36)}`;
        const n = Object.keys(this.work.phantoms || {}).length + 1;
        const x = clamp((50 - s.tx) / s.z, 4, 96);
        const y = clamp((50 - s.ty) / s.z, 4, 96);
        this._change(() => (this.work.phantoms = { ...(this.work.phantoms || {}), [pid]: { name: n > 1 ? `Phantom ${n}` : "Phantom", x, y, members: [] } }));
        s.sel = `ph:${pid}`;
        this._render();
        this._toast("New phantom: drag devices that are already on the plan onto it", false);
        break;
      }
      case "phoutbond": {
        const ph = (this.work.phantoms || {})[String(s.sel).slice(3)];
        const mem = ((this.work.bonds || {})[id]) || [];
        if (ph) this._change(() => (ph.members = (ph.members || []).filter((m) => !mem.includes(m))));
        break;
      }
      case "phout": {
        const ph = (this.work.phantoms || {})[String(s.sel).slice(3)];
        if (ph) this._change(() => (ph.members = (ph.members || []).filter((m) => m !== id)));
        break;
      }
      case "phdel": {
        const pid = String(s.sel).slice(3);
        const ph = (this.work.phantoms || {})[pid];
        this._change(() => delete this.work.phantoms[pid]);
        s.sel = null;
        this._render();
        this._toast(`Phantom ${ph ? ph.name : ""} deleted · its devices are not touched`);
        break;
      }
      case "confirm":
        this._change(() => {
          delete this.work.positions[s.sel].approx;
          this._syncBond(s.sel);
        });
        break;
      case "placeit":
        s.placing = s.sel;
        this._render();
        break;
      case "movehere":
        await this._moveHere(s.sel);
        break;
      case "glue": {
        const res = glueShapes(this.work.shapes || {}, this._ratio());
        if (!res.moved) {
          this._toast("Nothing to glue: no Room shapes overlap", false);
          break;
        }
        this._change(() => (this.work.shapes = { ...this.work.shapes, ...res.shapes }));
        s.glued = res.moved;
        s.glueLog = res.pairs;
        s.glueLines = res.lines;
        this._render();
        break;
      }
      case "gluefocus": {
        const k = el.dataset.k;
        s.glueFocus = k;
        const st = (this._glueState().strips || []).find((x) => x.key === k);
        if (st) {
          const cx = st.pts.reduce((t, q) => t + q[0], 0) / st.pts.length;
          const cy = st.pts.reduce((t, q) => t + q[1], 0) / st.pts.length;
          this._centerOn(cx, cy, 2.5);
        }
        this._render();
        break;
      }
      case "glueundo":
        this._undoAct();
        s.glued = 0;
        this._render();
        break;
      case "glueok":
        s.glued = 0;
        this._render();
        break;
      case "zhabond": {
        const d = this.byId.get(s.sel);
        const mem = this._zhaGroupsOf(d) || [];
        const ids = [d.id, ...mem];
        const target = ids.find((id) => this.work.positions[id]);
        if (!target) {
          this._toast("Place the group or one of its devices first", false);
          break;
        }
        this._change(() => {
          for (const id of ids) {
            const tb = this._bondOf(target);
            if (id !== target && !(tb && tb[1].includes(id))) this._bond(id, target);
          }
        });
        this._toast(`Bonded: ${ids.length} as one marker`);
        this._render();
        break;
      }
      case "snapwall": {
        const sp = this._wallSpot(s.sel);
        if (sp) {
          const ids = this._stackOf(s.sel);
          this._change(() => ids.forEach((id) => this._moveTo(id, sp.x, sp.y)));
          this._toast(ids.length > 1 ? `Snapped to the wall: ${ids.length} devices` : "Snapped to the wall");
        }
        this._render();
        break;
      }
      case "remove": {
        const d = this.byId.get(s.sel);
        const sel = s.sel;
        const wb = this._bondOf(sel);
        if (wb && s.memberView !== sel) {
          if (!el.dataset.ok) {
            s.dialog = { type: "confirm", act: "remove", title: `Remove ${this._bondName(wb)} from the plan?`, text: `All ${wb[1].length} devices leave the plan; they stay in the device list and in Home Assistant.`, ok: "Remove from plan" };
            this._render();
            break;
          }
          s.dialog = null;
          this._change(() => {
            for (const m of wb[1]) delete this.work.positions[m];
            delete this.work.bonds[wb[0]];
          });
          s.sel = null;
          this._render();
          this._toast(`${this._bondName(wb)} taken off the plan`);
          break;
        }
        this._change(() => {
          for (const k of this._splitSpots(sel)) delete this.work.positions[k];
          this._unbond(sel);
          delete this.work.positions[sel];
        });
        s.sel = d ? sel : null;
        this._render();
        this._toast(`${d ? d.name : "Removed device"} taken off the plan`);
        break;
      }
      case "skipone": {
        const d = this.byId.get(s.sel);
        const snap = this._snap();
        this._pushUndo(snap);
        await this._setSkipped([d.id], true);
        s.sel = null;
        this._render();
        this._toast(`${d.name} skipped`);
        break;
      }
      case "unskip":
        await this._unskip(s.sel);
        break;
      case "skipall":
        await this._skipShown();
        break;
      case "autoplace":
        this._autoPlace();
        break;
      case "devpage":
        this._openTab(`/config/devices/device/${s.sel}`);
        break;
      case "front":
      case "back":
        this._zOrder(s.sel, act === "front");
        break;
      case "zoomin":
      case "zoomout": {
        // Zoom around what you're working on (measuring point, selected marker), else the centre.
        const f = this._focusPoint();
        const nz = Math.round(this._zt() * 4) / 4 + (act === "zoomin" ? 0.25 : -0.25);
        this._zoomTo(nz, f ? s.tx + f.x * s.z : undefined, f ? s.ty + f.y * s.z : undefined);
        break;
      }
      case "zoomfit":
        this._zoomTo(1);
        break;
      case "setscale":
        this._applyScale();
        break;
      case "justmeasure":
        s.skipAuto = true;
        s.ask = false;
        this._render();
        break;
      case "cancelline":
        Object.assign(s, { m1: null, m2: null, mh: null, ask: false, skipAuto: false, lenInput: "" });
        this._render();
        break;
      case "usescale": {
        const m = this._distM(s.m1, s.m2);
        s.ask = true;
        s.lenInput = m ? m.toFixed(2) : "";
        this._render();
        break;
      }
      case "toastundo":
        this._undoAct();
        break;
      case "toastclose":
        s.toast = null;
        this._renderToast();
        break;
      default:
        break;
    }
  },
});

export {};
