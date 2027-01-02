// Mobile card, landscape: the 3D home, the floor / room plan and the overlay rail (#86).
import { cesc, lsGet } from "./00-head.js";
import { dfT } from "../i18n/i18n.js";
import { DFM_OVC, DeviceFloorplanMobile } from "./26-mobile-model.js";

Object.assign(DeviceFloorplanMobile.prototype, {
  // ------------------------------------------------------------- landscape: the house explorer
  _landHtml(m) {
    const s = this._s;
    const multi = m.levels.length > 1 || !!m.prop;
    // #107: landscape shows floors (and the 3D Home), never one room: the portrait room page is the room view. A
    // room can be chosen on the plan (outlined, a chip); turning the phone back opens its page.
    const scope = s.page === "house" && multi ? "house" : "floor";
    const f = m.floors.find((q) => q.id === s.floor);
    const sel = scope === "floor" ? this._landSel(m) : null;
    const gone = this._hdrHidden ? "gone" : "";
    let body = "";
    if (scope === "house") {
      body = `${this._houseHtml(m)}
        <div class="float hdr chip ${gone}"><div><div class="h1">${cesc(this._placeName(m))}</div><div class="sub">${cesc([m.prop ? dfT("mob.site_floors", { n: m.levels.filter((l) => l.group === "house").length }) : dfT("mob.n_floors", { n: m.levels.length }), m.people.length ? dfT("mob.n_home", { n: m.people.filter((p) => p.home).length }) : "", this._outside() ? `${this._outside()} ${dfT("mob.outside")}` : ""].filter(Boolean).join(" · "))}</div></div></div>
        <div class="float hint ${gone}">${dfT("mob.house_hint")}</div>`;
    } else {
      // #92-6: a one-time hint (gone after the first tap on the plan in landscape).
      const hint = !lsGet("dfm_hint_l") ? `<div class="float hint2">${dfT("mob.hint_land")}</div>` : "";
      body = `${this._slot(f.id, "live", "", "land", "lplan")}${sel ? "" : hint}${this._ovCap(f)}`; // #109: the mark is on the plan, at the room
    }
    return `<div class="land ${scope === "house" ? "norail" : ""}">${this._navHtml(m, f, scope)}<div class="left full" ${scope === "floor" ? 'data-swipe="floor"' : ""}>${body}</div>${scope === "house" ? "" : this._railHtml(m, f)}</div>`;
  },

  /** #21 (John 23 Dec "yes"): one line under the plan saying what the chosen overlay shows; a tap opens the card's
   *  own legends (its ⓘ). Live and the overlays of one's own have none. */
  _ovCap(f) {
    const o = this._lov;
    const keys = ["lights", "comfort", "security", "network", "health", "cleaning", "energy"];
    if (!keys.includes(o)) return "";
    return `<button class="float ovcap" data-a="ovinfo"><b>${cesc(this._ovLabel(o, f))}</b> · ${cesc(dfT(`mob.cap_${o}`))}<ha-icon icon="mdi:information-outline"></ha-icon></button>`;
  },

  /** #107: the room chosen on the landscape plan (or the room page the phone was turned on). */
  _landSel(m) {
    const s = this._s;
    return s.page === "room" && s.room ? m.rooms.find((q) => q.id === s.room && q.floor === s.floor) || null : null;
  },

  /** #108 / #109: landscape navigation beside the plan, top left, in the Floorplan card's own floor-rail look:
   *  ☰ on a small tab, then one slim capsule with the floors (highest first) and ⌂ Home below a divider. */
  _navHtml(m, f, scope) {
    const menu = this._hdrOn ? `<button class="lnm" data-a="menu" aria-label="${dfT("mob.menu")}"><ha-icon icon="mdi:menu"></ha-icon></button>` : "";
    const short = (q) => (Number.isFinite(q.level) ? String(q.level) : (q.name || "?").trim().charAt(0).toUpperCase());
    if (m.prop) return `<nav class="lnav">${menu}<div class="lcap">${this._propRail(m, f, scope, short)}</div></nav>`;
    const fl = m.floors.length > 1 ? m.floors.map((q) => `<button class="fl ${scope === "floor" && q.id === f.id ? "on" : ""}" data-a="floor" data-v="${cesc(q.id)}" title="${cesc(q.name)}" aria-label="${cesc(q.name)}">${cesc(short(q))}</button>`).join("") : "";
    const home = m.levels.length > 1 ? `<span class="div"></span><button class="fl ${scope === "house" ? "on" : ""}" data-a="gohome" title="${cesc(this._homeName())}" aria-label="${cesc(this._homeName())}"><ha-icon icon="mdi:home-outline"></ha-icon></button>` : "";
    return `<nav class="lnav">${menu}${fl || home ? `<div class="lcap">${fl}${home}</div>` : ""}</nav>`;
  },

  /** With a property, from the top: the house's levels (one button per level; a level
   * with several plans steps through them), the site plan, the other buildings after a divider, outside plans after
   * a divider, and the property (its view) at the bottom. */
  _propRail(m, f, scope, short) {
    const out = [];
    let prev = null;
    for (const g of this._navGroups(m)) {
      if (prev !== null && g.sep) out.push(`<span class="div"></span>`);
      prev = g.key;
      for (const lv of g.levels) {
        const here = scope === "floor" && lv.some((q) => q.id === f.id);
        const i = lv.findIndex((q) => q.id === f.id);
        const go = here && lv.length > 1 ? lv[(i + 1) % lv.length] : lv[0];
        const nm = lv.map((q) => q.name).join(" · ");
        out.push(`<button class="fl ${here ? "on" : ""}" data-a="floor" data-v="${cesc(go.id)}" title="${cesc(nm)}" aria-label="${cesc(nm)}">${g.key === "site" ? '<ha-icon icon="dfp:site"></ha-icon>' : cesc(short(lv[0]))}${lv.length > 1 ? "<i class=\"more\"></i>" : ""}</button>`);
      }
    }
    const nm = this._placeName(m);
    out.push(`<span class="div"></span><button class="fl ${scope === "house" ? "on" : ""}" data-a="gohome" title="${cesc(nm)}" aria-label="${cesc(nm)}"><ha-icon icon="dfp:property"></ha-icon></button>`);
    return out.join("");
  },

  /** #93: the landscape overlay rail: the source card's overlays (its order), no background, labels whole (#101:
   *  no Home Replay here, the plan's round Replay button is the one switch); the mobile card's own element, so a state change never rebuilds it (its scroll stays). */
  _railHtml(m, f) {
    const ovs = this._overlayList(f).filter((o) => o !== "plan");
    const cur = ovs.includes(this._lov) ? this._lov : ovs.includes("live") ? "live" : ovs[0];
    this._lov = cur;
    return `<nav class="lrail" data-scroll="lrail">${ovs.map((o) => `<button class="lr ${o === cur ? "on" : ""}" data-a="lov" data-v="${cesc(o)}" style="--c:${DFM_OVC[o] || "var(--dfm-acc)"}"><ha-icon icon="${cesc(this._ovIcon(o, f))}"></ha-icon><span>${cesc(this._ovLabel(o, f))}</span></button>`).join("")}</nav>`;
  },

  /** The property: the site plan as the ground, the house's floors standing on it at their
   * real place (the house box on the site), the ground floor just above it, the upper floors above that. */
  _propStackHtml(m) {
    const site = m.prop.site;
    const box = new Map(m.prop.rows.filter((r) => r.on_site).map((r) => [r.id, r.on_site]));
    const house = m.levels.filter((l) => l.group === "house").map((l) => ({ ...l, plans: l.plans.filter((q) => box.has(q.id)) })).filter((l) => l.plans.length);
    // Floors below 0 (a basement, an underground garage) go under the site, one step down per level; the site turns
    // see-through so they show. A bigger step than upstairs brings them out in front of the (larger) site.
    const above = house.filter((l) => !(l.level < 0));
    const below = house.filter((l) => l.level < 0); // m.levels: highest first, so -1 before -2
    const A = site.a.image_width && site.a.image_height ? site.a.image_width / site.a.image_height : 1.6;
    const col = this._labelCol([site.name, ...house.map((l) => l.plans.map((q) => q.name).join(" · "))]);
    const W = col.W;
    const H = window.innerHeight - (this._top || 0) - 90;
    const th = (30 * Math.PI) / 180;
    const ph = (56 * Math.PI) / 180;
    const k = 0.25; // gap between house floors, as a share of the site's depth
    const lift = 0.06; // the ground floor stands just above the site
    const kb = 0.45; // gap between the site and each floor below it
    const zt = above.length ? lift + (above.length - 1) * k : 0;
    const zb = below.length * kb; // depth under the site
    const zf = zt + zb;
    const w = Math.max(120, Math.min(W / (Math.cos(th) + Math.sin(th) / A), H / ((Math.sin(th) + Math.cos(th) / A) * Math.cos(ph) + (zf * Math.sin(ph)) / A)));
    const h = w / A;
    const lab = (ids) => {
      const rs = m.rooms.filter((r) => ids.includes(r.floor));
      const att = rs.reduce((t, r) => t + r.attention, 0);
      const on = rs.reduce((t, r) => t + r.on, 0);
      return [att ? dfT("mob.n_attention", { n: att }) : "", on ? dfT("mob.n_on", { n: on }) : ""].filter(Boolean).join(" · ") || dfT("mob.quiet");
    };
    const up = (zb * h) / 2; // with floors below, the whole stack moves up by half their depth to stay centred
    const spots = (l) => l.plans.map((q) => {
      const b = box.get(q.id);
      return `<div class="spot" style="left:${(b.x - b.w / 2).toFixed(3)}%;top:${(b.y - b.h / 2).toFixed(3)}%;width:${b.w.toFixed(3)}%;height:${b.h.toFixed(3)}%;transform:rotate(${+b.a || 0}deg)">${this._housePlan(m, q, 100)}</div>`;
    }).join("");
    const layers = [{ z: up, html: this._housePlan(m, site, 100), plans: [site] }];
    above.slice().reverse().forEach((l, j) => layers.push({ z: (lift + j * k) * h + up, html: spots(l), plans: l.plans }));
    below.forEach((l, j) => layers.push({ z: -(j + 1) * kb * h + up, html: spots(l), plans: l.plans }));
    const Z = zt * h;
    // Labels on the right, top floor first, at least one label's height apart.
    const tops = this._labelTops(layers.map((x) => -(x.z - Z / 2) * Math.sin(ph)), H);
    const labels = layers.map((x, i) => `<button class="hl" data-a="floor" data-v="${cesc(x.plans[0].id)}" style="top:calc(50% + ${tops[i].toFixed(1)}px)"><b>${cesc(x.plans.map((q) => q.name).join(" · "))}</b><small>${cesc(lab(x.plans.map((q) => q.id)))}</small></button>`);
    return `<div class="house prop${below.length ? " under" : ""}"><div class="stage" style="left:${col.cx.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;--th:${(th * 180) / Math.PI}deg;--ph:${(ph * 180) / Math.PI}deg">${layers.map((x, i) => `<div class="lvl${i ? "" : " ground"}" style="transform:translateZ(${x.z.toFixed(1)}px)">${x.html}</div>`).join("")}</div>${labels.join("")}</div>`;
  },

  /** The floor labels' centres (px from the middle): each at its floor's height where
   * there is room, else pushed apart: 12 px between labels, down to 4 px when many floors share the height; the
   * column stays inside the view. */
  _labelTops(ys, H) {
    const LH = 46; // a label's height (.hl: name + one line)
    const n = ys.length;
    const out = [...ys];
    if (n < 2) return out;
    const gap = Math.max(4, Math.min(12, (H - n * LH) / (n - 1)));
    const ord = out.map((y, i) => i).sort((a, b) => out[a] - out[b]);
    for (let j = 1; j < n; j++) out[ord[j]] = Math.max(out[ord[j]], out[ord[j - 1]] + LH + gap);
    const lo = -H / 2 + LH / 2;
    const hi = H / 2 - LH / 2;
    const over = out[ord[n - 1]] - hi;
    if (over > 0) for (const i of ord) out[i] -= over;
    const under = lo - out[ord[0]];
    if (under > 0) for (const i of ord) out[i] += Math.min(under, Math.max(0, hi - out[ord[n - 1]]));
    return out;
  },

  /** The labels' own column on the right (as wide as the longest label, at most a
   * third of the screen); the stage fits and centres in what is left beside the navigation. */
  _labelCol(names) {
    const full = window.innerWidth - 48; // the view beside the navigation (no overlay rail here)
    const longest = Math.max(10, ...names.map((t) => String(t || "").length));
    const colW = Math.min(full * 0.34, Math.max(120, longest * 8.4 + 26));
    const W = full - colW - 24 - 16;
    return { W, cx: 8 + W / 2, colW };
  },

  /** #26: the House: all levels stacked on one footprint, one tilt for the whole building, sized to fit. */
  _houseHtml(m) {
    if (m.prop) return this._propStackHtml(m);
    const lv = m.levels;
    const n = lv.length;
    const ratio = (f) => (f.a.image_width && f.a.image_height ? f.a.image_width / f.a.image_height : 1.6);
    const A = Math.max(...lv.map((l) => l.plans.reduce((t, f) => t + ratio(f), 0)));
    // #83: the whole screen beside the navigation (#109). Minus the labels' column.
    const col = this._labelCol(lv.map((l) => l.plans.map((f) => f.name).join(" · ")));
    const W = col.W;
    const H = window.innerHeight - (this._top || 0) - 90;
    const th = (30 * Math.PI) / 180;
    const ph = (56 * Math.PI) / 180;
    const k = 0.5; // gap between levels, as a share of the footprint's depth
    const wW = W / (Math.cos(th) + Math.sin(th) / A);
    const wH = H / ((Math.sin(th) + Math.cos(th) / A) * Math.cos(ph) + ((n - 1) * k * Math.sin(ph)) / A);
    const w = Math.max(120, Math.min(wW, wH));
    const h = w / A;
    const g = k * h;
    const ys = this._labelTops(lv.map((l, i) => -((n - 1 - i) - (n - 1) / 2) * g * Math.sin(ph)), H);
    const levels = lv.map((l, i) => {
      const z = (n - 1 - i) * g; // m.levels: highest first
      const plans = l.plans.map((f) => this._housePlan(m, f, (ratio(f) / A) * 100)).join("");
      const rs = m.rooms.filter((r) => l.plans.some((f) => f.id === r.floor));
      const att = rs.reduce((t, r) => t + r.attention, 0);
      const on = rs.reduce((t, r) => t + r.on, 0);
      const lab = [att ? dfT("mob.n_attention", { n: att }) : "", on ? dfT("mob.n_on", { n: on }) : ""].filter(Boolean).join(" · ") || dfT("mob.quiet");
      const y = ys[i];
      return { html: `<div class="lvl" style="transform:translateZ(${z.toFixed(1)}px)">${plans}</div>`, label: `<button class="hl" data-a="floor" data-v="${cesc(l.plans[0].id)}" style="top:calc(50% + ${y.toFixed(1)}px)"><b>${cesc(l.plans.map((f) => f.name).join(" · "))}</b><small>${cesc(lab)}</small></button>` };
    });
    return `<div class="house"><div class="stage" style="left:${col.cx.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;--th:${(th * 180) / Math.PI}deg;--ph:${(ph * 180) / Math.PI}deg">${levels.map((x) => x.html).join("")}</div>${levels.map((x) => x.label).join("")}</div>`;
  },

  _housePlan(m, f, pct) {
    const img = this._img(f);
    const rs = m.rooms.filter((r) => r.floor === f.id);
    const polys = rs.map((r) => {
      const sh = Array.isArray(r.ar.shape) && r.ar.shape.length >= 3 ? r.ar.shape : null;
      const cls = r.attention ? "att" : r.lightsOn ? "lit" : r.presence ? "pres" : "";
      if (!cls) return "";
      return sh ? `<polygon class="${cls}" points="${sh.map((p) => p.join(",")).join(" ")}"/>` : `<ellipse class="${cls}" cx="${r.ar.x}" cy="${r.ar.y}" rx="5" ry="5"/>`;
    }).join("");
    const avs = m.people.filter((p) => p.room && p.room.floor === f.id).map((p) => `<span class="hav" style="left:${p.room.ar.x}%;top:${p.room.ar.y}%">${p.pic ? `<img src="${cesc(p.pic)}" alt="">` : cesc(p.name.slice(0, 1))}</span>`).join("");
    return `<button class="plane" data-a="floor" data-v="${cesc(f.id)}" style="width:${pct.toFixed(2)}%">${img ? `<img src="${cesc(img)}" alt="">` : ""}<svg viewBox="0 0 100 100" preserveAspectRatio="none">${polys}</svg>${avs}</button>`;
  },
});
