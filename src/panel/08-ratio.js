import { dfH, dfNum, dfT } from "./../i18n/i18n.js";
import { LM_CEIL, LM_TYPES, lmFromR, lmPanel, lmRound, lmStrip, lmToR } from "./../shared/30-lumens.js";
import { opDraw } from "../shared/10-opdraw.js";
import { DOCS, SVG, TIP_TEXT, esc, lightCss, screenPoly } from "./00-head.js";
import { DeviceFloorplanPanel } from "./01-devicefloorplanpanel.js";

Object.assign(DeviceFloorplanPanel.prototype, {

  /** 0.14.9.6: a room's colour (shape on the plan, outline while placing, its tile in the lists): one source. */
  _roomCol(aid) {
    const cols = ["#4f9de0", "#7cc04b", "#f0a030", "#e57399", "#e8d24a", "#9b7be0", "#4fc1b5", "#e0784f"];
    return cols[[...String(aid || "")].reduce((t, ch) => t + ch.charCodeAt(0), 0) % cols.length];
  },

  _ratio() {
    const p = this._plan();
    return p && p.width && p.height ? p.width / p.height : 1.6;
  },

  _shapeSvg(s, cls) {
    const R = this._ratio();
    const lc = lightCss(s.color); // #112: preview the chosen colour
    const fill = lc ? `fill="${lc}" fill-opacity="${cls === "sel" ? ".28" : ".14"}"` : `fill="rgba(245,158,11,${cls === "sel" ? ".14" : ".06"})"`;
    const st = cls === "sel" ? `${fill} stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"` : `${fill} stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="3 4" opacity=".7"`;
    const ve = `vector-effect="non-scaling-stroke"`;
    if (s.type === "none") return "";
    if (s.type === "xmas") {
      const X = window.__dfcXmas;
      const pts = ["rings", "spiral", "scatter"].includes(s.lay) ? null : (s.pts || []);
      const guide = ["rings", "spiral", "scatter"].includes(s.lay)
        ? `<ellipse cx="${s.x * 10}" cy="${s.y * 10}" rx="${(Number(s.r) || 5) * 10}" ry="${(Number(s.r) || 5) * R * 10}" fill="none" stroke="#f59e0b" stroke-width="${cls === "sel" ? 1.5 : 1}" stroke-dasharray="4 4" ${ve} opacity=".7"/>`
        : `<polyline points="${pts.map((q) => `${q[0] * 10},${q[1] * 10}`).join(" ")}" fill="none" stroke="#f59e0b" stroke-width="${cls === "sel" ? 1.5 : 1}" stroke-dasharray="4 4" ${ve} opacity=".7"/>`;
      return X ? guide : guide; // the bulbs: _fxHtml (above pictures)
    }
    if (s.type === "drum") return `<ellipse cx="${s.x * 10}" cy="${s.y * 10}" rx="${s.r * 10}" ry="${s.r * R * 10}" fill="rgba(79,209,197,${cls === "sel" ? ".18" : ".08"})" stroke="#4fd1c5" stroke-width="${cls === "sel" ? 2 : 1.2}" stroke-dasharray="5 3" ${ve}/>`;
    if (s.type === "line") return `<line x1="${s.x1 * 10}" y1="${s.y1 * 10}" x2="${s.x2 * 10}" y2="${s.y2 * 10}" stroke="#4fd1c5" stroke-opacity="${cls === "sel" ? 1 : 0.6}" stroke-width="${cls === "sel" ? 3 : 2}" stroke-linecap="round" ${ve}/>`;
    if (s.type === "screen") {
      const g = screenPoly(s.x1, s.y1, s.x2, s.y2, s.r, s.a, R, s.tx, s.ty);
      return `<polygon points="${g.pts.map((q) => `${q[0] * 10},${q[1] * 10}`).join(" ")}" fill="rgba(170,200,255,${cls === "sel" ? ".22" : ".1"})" stroke="#8fb8ff" stroke-width="${cls === "sel" ? 2 : 1.2}" stroke-dasharray="6 4" ${ve}/><line x1="${s.x1 * 10}" y1="${s.y1 * 10}" x2="${s.x2 * 10}" y2="${s.y2 * 10}" stroke="#eaf2ff" stroke-width="2" stroke-linecap="round" ${ve}/>`;
    }
    if (s.type === "strip") return `<line x1="${s.x * 10}" y1="${s.y * 10}" x2="${s.x2 * 10}" y2="${s.y2 * 10}" stroke="rgba(245,158,11,.35)" stroke-width="${Math.max(4, s.r * 6)}" stroke-linecap="round"/><line x1="${s.x * 10}" y1="${s.y * 10}" x2="${s.x2 * 10}" y2="${s.y2 * 10}" ${st} ${ve}/>`;
    if (s.type === "panel") return `<rect x="${(s.x - s.w / 2) * 10}" y="${(s.y - s.h / 2) * 10}" width="${s.w * 10}" height="${s.h * 10}" rx="4" ${st} ${ve}/>`;
    if (s.type === "wall") {
      const a = ((s.a ?? 90) * Math.PI) / 180;
      const rx = s.r * 10;
      const ry = s.r * R * 10;
      const p0 = [s.x * 10 + Math.cos(a - Math.PI / 2) * rx, s.y * 10 + Math.sin(a - Math.PI / 2) * ry];
      const p1 = [s.x * 10 + Math.cos(a + Math.PI / 2) * rx, s.y * 10 + Math.sin(a + Math.PI / 2) * ry];
      return `<path d="M${p0[0]},${p0[1]} A${rx},${ry} 0 0 1 ${p1[0]},${p1[1]} Z" ${st} ${ve}/>`;
    }
    return `<ellipse cx="${s.x * 10}" cy="${s.y * 10}" rx="${s.r * 10}" ry="${s.r * R * 10}" ${st} ${ve}/>`;
  },

  /** 0.13.3: light on the plan above the device pictures (same layer order as the card): the night preview's glow
   *  and Christmas lights. Shape outlines and handles stay where they were. */
  _fxHtml() {
    if (!this.work) return "";
    const s = this.s;
    const lights = Object.keys(this.work.positions).filter((id) => this.byId.get(id) && !this.skipped.has(id) && (this._bondLeader(id) === id || this._lampMode(id)) && this._isLight(id));
    let out = "";
    let night = "";
    if (this._nightOn()) {
      const R = this._ratio();
      const N = window.__dfcNight;
      if (N) night = this._nightCard(N, lights, R);
      else {
        // Fallback when the card's code isn't loaded: a dark layer and round glows.
        out += `<defs><radialGradient id="lglow"><stop offset="0" stop-color="rgb(255,196,120)" stop-opacity=".95"/><stop offset=".55" stop-color="rgb(255,180,90)" stop-opacity=".45"/><stop offset="1" stop-color="rgb(255,170,80)" stop-opacity="0"/></radialGradient></defs><rect x="0" y="0" width="1000" height="1000" fill="rgba(10,16,38,.72)"/>`;
        for (const id of lights) {
          const sh = this._shape(id, this._lampMode(id));
          if (!sh || ["none", "screen", "drum", "line", "xmas"].includes(sh.type)) continue;
          const ells = sh.type === "strip" ? [0, 1, 2, 3, 4].map((i) => ({ x: sh.x + ((sh.x2 - sh.x) * i) / 4, y: sh.y + ((sh.y2 - sh.y) * i) / 4, rx: sh.r, ry: sh.r * R }))
            : sh.type === "panel" ? [{ x: sh.x, y: sh.y, rx: sh.w * 0.8, ry: sh.h * 0.8 }]
              : sh.type === "wall" ? [{ x: sh.x + Math.cos(((sh.a ?? 90) * Math.PI) / 180) * sh.r * 0.45, y: sh.y + Math.sin(((sh.a ?? 90) * Math.PI) / 180) * sh.r * 0.45 * R, rx: sh.r * 0.9, ry: sh.r * 0.9 * R }]
                : [{ x: sh.x, y: sh.y, rx: sh.r, ry: sh.r * R }];
          for (const e of ells) out += `<ellipse cx="${e.x * 10}" cy="${e.y * 10}" rx="${e.rx * 10}" ry="${e.ry * 10}" fill="url(#lglow)" style="mix-blend-mode:screen"/>`;
        }
      }
    }
    const X = window.__dfcXmas;
    // Christmas lights are a device's drawing: they follow the Devices layer (off: none;
    // faded outside Place devices, like the markers).
    const lDev = this._layer("devices");
    if (X && lDev !== "off") {
      const R = this._ratio();
      let bulbs = "";
      let xi = 0;
      for (const id of lights) {
        const sh = this._shape(id, this._lampMode(id));
        // 0.13.6: always lit and playing its effect here, so the effect can be judged in the Editor.
        if (sh && sh.type === "xmas") bulbs += X.svg(sh, R, { on: true, rooms: X.rooms(this.work.shapes, sh), realW: this._realW(), pxw: ((this._vpW || 800) * (s.z || 1)) / 100, id: `e${xi++}` });
      }
      if (bulbs) out += `<g class="xmas ${lDev === "full" ? "" : "fade"}" transform="scale(10)"><style>${X.css}</style>${bulbs}</g>`;
    }
    // 0.14.9.7: with the night on, the work aids (room shapes, light outlines) are drawn above it, like the markers.
    if (this._nightOn()) night += `<svg class="lwork" data-x="0" data-y="0" data-w="100" data-h="100" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${this._workSvg()}</svg>`;
    return night + (out ? `<svg class="lfx" data-x="0" data-y="0" data-w="100" data-h="100" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${out}</svg>` : "");
  },

  /** 0.14.9.6: the night preview drawn by the card's own night renderer (same darkness, colours and room clipping):
   *  every light on, each pool clipped to its room's shape and the rooms open to it; with every room shaped, only
   *  the inside of the home darkens. */
  _nightCard(N, lights, R) {
    const shapes = this.work.shapes || {};
    const areas = Object.fromEntries(Object.entries(shapes).filter(([, v]) => Array.isArray(v) && v.length >= 3).map(([k, v]) => [k, { shape: v }]));
    const pa = (P) => Math.abs(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2;
    const groups = {};
    const pools = [];
    // 0.15.9: connections and walls from the picture's reading, as on the card
    const rd = this.work.reader || {}, walls = rd.walls || null, RL = N.links ? N.links({ areas, links: rd.links || [] }) : undefined;
    for (const id of lights) {
      const sh = this._shape(id, this._lampMode(id));
      if (!sh || ["none", "screen", "drum", "line", "xmas"].includes(sh.type)) continue;
      const d = this.byId.get(this._lightLead(id)) || this.byId.get(id) || {};
      const aid = d.area_id || (d.of && (this.byId.get(d.of) || {}).area_id) || null;
      const under = Object.keys(areas).filter((k) => N.inPoly(sh.x, sh.y, areas[k].shape)).sort((x, y) => pa(areas[x].shape) - pa(areas[y].shape))[0] || null;
      const start = d.of && !d.area_id && under ? under : aid && areas[aid] ? aid : under;
      if (start && !(start in groups)) groups[start] = N.group(areas, start, RL);
      const ell = N.ell(sh.x, sh.y, sh, R);
      // 0.15.10: one light for every lamp, as on the card: with walls, the walls stop it (shapes or not)
      const reach = walls && N.reach ? N.reach(walls, sh.x, sh.y, ell) : null;
      pools.push({ rgb: N.rgb(sh.color) || "255,190,110", b: 1, ell, ratio: R, shapes: !reach && start ? groups[start] : null, reach });
    }
    // LC-1 (John 17 Dec 23:42): painted by the card's own light engine, so it looks exactly like the card's night
    const rooms = Object.keys(this.work.anchors || {}).concat(Object.keys(areas));
    const all = rooms.length && rooms.every((r) => areas[r]);
    if (N.paint) {
      this._ncSpec = { pools, strength: N.def.strength, style: N.def.style, shapes: all ? Object.values(areas).map((x) => x.shape) : null };
      return `<canvas class="lnight lnc" data-x="0" data-y="0" data-w="100" data-h="100"></canvas>`;
    }
    const k = Math.max(0, Math.min(100, Number(N.def.strength ?? 70))) / 100;
    const base = `rgba(10,16,38,${(0.86 * k).toFixed(3)})`;
    const sm = all ? N.shapes(Object.values(areas).map((x) => x.shape)) : "";
    const mk = pools.length ? N.pools(pools, "mask") : "";
    const layers = [sm, mk].filter(Boolean);
    const both = layers.length === 2 ? "-webkit-mask-composite:source-in;mask-composite:intersect;" : "";
    const mask = layers.length ? `-webkit-mask-image:${layers.join(",")};mask-image:${layers.join(",")};-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;${both}` : "";
    let h = `<div class="lnight" data-x="0" data-y="0" data-w="100" data-h="100" style="background:${base};${mask}"></div>`;
    if (pools.length) {
      const g = N.pools(pools, "glow");
      h += `<div class="lnight g1" data-x="0" data-y="0" data-w="100" data-h="100" style="background-image:${g};background-size:100% 100%"></div><div class="lnight g2" data-x="0" data-y="0" data-w="100" data-h="100" style="background-image:${g};background-size:100% 100%;opacity:.55"></div>`;
    }
    return h;
  },

  /** LC-1: paints the night preview's canvas at its size on screen (after each layout; lamps are kept pictures). */
  _ncPaint() {
    const cv = this.shadowRoot && this.shadowRoot.querySelector("#layer canvas.lnc"), N = window.__dfcNight;
    if (!cv || !N || !N.paint || !this._ncSpec) return;
    const dpr = window.devicePixelRatio || 1, W = Math.max(64, Math.min(2560, Math.round(cv.offsetWidth * dpr))), H = Math.max(32, Math.round((W * cv.offsetHeight) / (cv.offsetWidth || 1)));
    if (cv._ncW === W && cv._ncH === H && cv._ncS === this._ncSpec) return;
    cv.width = W;
    cv.height = H;
    cv._ncW = W;
    cv._ncH = H;
    cv._ncS = this._ncSpec;
    N.paint(cv, this._ncSpec);
  },

  /** Handles for the selected light's shape (drag on the plan). */
  _shapeHandles(s, id) {
    if (!s || s.type === "none") return "";
    // 0.12.6: every light shape can be moved away from its marker (to where the lamp hangs).
    // 0.15.10: not a split part's: the part is the light, so the part itself is moved.
    const part = !!(id && (this.work.positions[id] || {}).of);
    const c = !part && ["bulb", "spot", "strip", "panel", "wall"].includes(s.type) || (s.type === "xmas" && ["rings", "spiral", "scatter"].includes(s.lay)) ? `<span class="lhd lc" data-lh="c" data-x="${s.x}" data-y="${s.y}" title="${dfH("ed.img.drag_where_the_light_is")}"></span>` : "";
    return c + this._shapeHandles0(s);
  },

  _shapeHandles0(s) {
    const R = this._ratio();
    if (s.type === "xmas" && !["rings", "spiral", "scatter"].includes(s.lay)) return (s.pts || []).map((q, i) => `<span class="lhd" data-lh="p${i}" data-x="${q[0]}" data-y="${q[1]}" title="${dfH("ed.img.drag_a_corner_of_the_christmas")}"></span>`).join("");
    if (s.type === "strip") return `<span class="lhd" data-lh="end" data-x="${s.x2}" data-y="${s.y2}" title="${dfH("ed.img.drag_the_end_of_the_strip")}"></span>`;
    if (s.type === "line") return `<span class="lhd" data-lh="start" data-x="${s.x1}" data-y="${s.y1}" title="${dfH("ed.img.drag_one_end_of_the_machine")}"></span><span class="lhd" data-lh="end" data-x="${s.x2}" data-y="${s.y2}" title="${dfH("ed.img.drag_the_other_end_of_the")}"></span>`;
    if (s.type === "screen") return `<span class="lhd" data-lh="start" data-x="${s.x1}" data-y="${s.y1}" title="${dfH("ed.img.drag_one_end_of_the_screen")}"></span><span class="lhd" data-lh="end" data-x="${s.x2}" data-y="${s.y2}" title="${dfH("ed.img.drag_the_other_end_of_the_2")}"></span>`;
    if (s.type === "panel") return `<span class="lhd" data-lh="corner" data-x="${s.x + s.w / 2}" data-y="${s.y + s.h / 2}" title="${dfH("ed.img.drag_to_size_the_panel")}"></span>`;
    if (s.type === "wall") {
      const a = ((s.a ?? 90) * Math.PI) / 180;
      return `<span class="lhd" data-lh="wall" data-x="${s.x + Math.cos(a) * s.r}" data-y="${s.y + Math.sin(a) * s.r * R}" title="${dfH("ed.img.drag_size_and_direction")}"></span>`;
    }
    return `<span class="lhd" data-lh="r" data-x="${s.x + s.r}" data-y="${s.y}" title="${dfH("ed.img.drag_to_size_the_light")}"></span>`;
  },

  /** 0.13.2: Christmas lights: layout, bulbs, size, effect and speed. */
  _xmasHtml(s) {
    const chips = (act, cur, opts) => `<div class="lchips">${opts.map(([k, l]) => `<button class="${cur === k ? "on" : ""}" data-act="${act}" data-v="${k}">${l}</button>`).join("")}</div>`;
    const lay = s.lay || "line";
    const bulb = s.bulb || "multi";
    const cm = window.__dfcXmas ? window.__dfcXmas.cm(s) : Number(s.cm) || 3;
    const gl = window.__dfcXmas && window.__dfcXmas.glow ? window.__dfcXmas.glow(s) : cm * 3.2;
    return `<div style="display:flex;flex-direction:column;gap:6px">
      ${chips("xlay", lay, [["line", dfT("ed.img.line")], ["scatter", dfT("ed.img.scattered_a_tree")], ["spiral", dfT("ed.img.spiral")], ["rings", dfT("ed.img.rings")]])}
      ${lay === "line" ? `<div class="iacts"><button class="btn" data-act="xpt" data-v="add">+ ${dfH("ed.img.add_a_corner")}</button><button class="btn" data-act="xpt" data-v="del" ${(s.pts || []).length > 2 ? "" : "disabled"}>${dfH("ed.img.remove_the_last_corner")}</button></div>` : ""}
      <span style="font-size:12px"><b>${dfH("ed.img.bulbs")}</b></span>${chips("xbulb", bulb, [["multi", dfT("ed.img.multicolour")], ["white", dfT("ed.img.white")], ["own", dfT("ed.img.the_light_s_colour")]])}
      ${bulb === "white" ? `<label class="fl"><span style="font-size:12px"><b>${dfH("ed.img.white_warm_cool")}</b> <span style="color:var(--df-sec)">${(Number(s.k) || 2700) < 3300 ? dfH("ed.img.k_warm", { number: Number(s.k) || 2700 }) : ((Number(s.k) || 2700) < 4800 ? dfH("ed.img.k_neutral", { number: Number(s.k) || 2700 }) : dfH("ed.img.k_cool", { number: Number(s.k) || 2700 }))}</span></span><input type="range" id="xmask" min="2200" max="6500" step="100" value="${Number(s.k) || 2700}" aria-label="${dfH("ed.img.white_warm_to_cool")}"></label>` : ""}
      <label class="fl"><span style="font-size:12px"><b>${dfH("ed.img.bulb_size")}</b> <span style="color:var(--df-sec)">${this._realW() ? dfH("ed.img.cm", { tofixed: dfNum(cm, 1) }) : dfH("ed.img.cm_the_plan_isn_t_measured", { tofixed: dfNum(cm, 1) })}</span></span><input type="range" id="xmascm" min="0.5" max="8" step="0.5" value="${cm}" aria-label="${dfH("ed.img.bulb_size_in_centimetres")}"></label>
      <label class="fl"><span style="font-size:12px"><b>${dfH("ed.img.glow_around_each_bulb")}</b> <span style="color:var(--df-sec)">${dfH("ed.img.cm_in_the_bulb_s_own", { tofixed: dfNum(gl, 0) })}</span></span><input type="range" id="xmasgl" min="${cm}" max="50" step="1" value="${gl}" aria-label="${dfH("ed.img.glow_around_each_bulb_in_centimetres")}"></label>
      <span style="font-size:12px"><b>${dfH("ed.img.effect")}</b></span>${chips("xfx", s.fx || "twinkle", [["steady", dfT("ed.img.steady")], ["twinkle", dfT("ed.img.twinkle")], ["chase", dfT("ed.img.chase")], ["flash", dfT("ed.img.flash")]])}
      ${(s.fx || "twinkle") === "steady" ? "" : chips("xsp", s.sp || "normal", [["slow", dfT("ed.img.slow")], ["normal", dfT("ed.img.normal")], ["fast", dfT("ed.img.fast")]])}
      <div style="font-size:12px;color:var(--df-sec)">${lay === "line" ? dfH("ed.img.on_the_plan_drag_the_orange") : (lay === "scatter" ? dfH("ed.img.bulbs_scattered_through_the_tree_as") : (lay === "spiral" ? dfH("ed.img.one_string_winding_round_the_tree") : dfH("ed.img.on_the_plan_drag_the_dot")))}</div></div>`;
  },

  /** #112: colour for lights that don't report one (smart bulbs: Auto = their real colour). */
  _lightColourHtml(s) {
    const col = s.color || "auto";
    const k = col.startsWith("k:") ? Number(col.slice(2)) : 3000;
    const hex = /^#[0-9a-f]{6}$/i.test(col) ? col : "#ffd27f"; // 0.11: only a real colour reaches the HTML
    // 0.15 step 2: Auto · Warm–cool white · Custom, then only the control of the chosen one.
    const mode = col.startsWith("k:") ? "k" : col.startsWith("#") ? "hex" : "auto";
    return `<div class="fl"><span class="rowl">${dfH("ed.img.colour")}</span><div class="iseg"><button class="${mode === "auto" ? "on" : ""}" data-act="lightauto" title="${dfH("ed.img.use_the_real_colour_of_smart")}">${dfH("ed.img.auto")}</button><button class="${mode === "k" ? "on" : ""}" data-act="lightcol" data-v="k:${k}" title="${dfH("ed.img.warm_to_cool_white")}">${dfH("ed.img.warm_cool")}</button><button class="${mode === "hex" ? "on" : ""}" data-act="lightcol" data-v="${hex}">${dfH("ed.img.custom")}</button></div>
      ${mode === "k" ? `<div class="lclr"><input type="range" id="lightk" min="2200" max="6500" step="100" value="${k}" class="on" aria-label="${dfH("ed.img.warm_to_cool_white")}" title="${dfH("ed.img.pick_a_white_warm_cool")}"><span>${k} K</span></div>` : ""}
      ${mode === "hex" ? `<div class="lclr"><input type="color" id="lighthex" value="${hex}" class="on" aria-label="${dfH("ed.img.custom_colour")}" title="${dfH("ed.img.pick_any_colour")}"><span>${esc(hex)}</span></div>` : ""}</div>`;
  },

  _lightSectionHtml(d) {
    if (!this.work.positions[d.id] || !this._isLight(d.id)) return "";
    const s = this._shape(d.id);
    const W = this._realW();
    const v = (pct) => (W ? dfNum((pct * W) / 100, 1) : dfNum(pct, 1));
    const u = W ? "m" : dfT("ed.dev.of_the_plan");
    const appl = !this._isTv(d.id) && this._glowKind(d.id);
    if (appl) {
      // 0.7.4: appliances: a drum (machine seen from the front) or a line (seen from above / built in).
      const kinds = [["washer", dfT("ed.img.washer")], ["dryer", dfT("ed.img.dryer")], ["dishwasher", dfT("ed.img.dishwasher")], ["none_appl", dfT("ed.g.something_else")]];
      const shapes = [["drum", dfT("ed.img.drum")], ["line", dfT("ed.img.line")], ["none", dfT("ed.img.none")]];
      const lead = this._bondLeader(d.id);
      const setBy = (this.work.positions[lead] || {}).as;
      // 0.15.0.1: the help text follows the choice; the glow sentence only where there is a glow.
      const glow = s.type === "drum" || s.type === "line";
      const help = appl === "none_appl" ? dfT("ed.img.no_machine_glow_it_shows_like") : `${s.type === "drum" ? `${dfT("ed.img.put_the_marker_on_the_machine")} ` : s.type === "line" ? `${dfT("ed.img.drag_the_two_handles_to_the")} ` : dfT("ed.img.no_glow_it_still_shows_its_status")}${glow ? dfT("ed.img.on_the_card_live_it_glows") : ""}${this._bondOf(d.id) ? ` ${dfT("ed.img.readings_come_from_the_whole_bond")}` : ` ${dfT("ed.img.tip_bond_its_plug_and_door")}`}`;
      return `<div class="lsec"><div class="lh">${dfH("ed.img.machine_glow_on_the_plan")}<small>${setBy ? dfT("ed.dev.set_by_you") : dfT("ed.dev.recognised")}</small></div>
        <div class="lchips">${kinds.map(([k, l]) => `<button class="${appl === k ? "on" : ""}" data-act="applas" data-as="${k}">${l}</button>`).join("")}</div>
        ${appl === "none_appl" ? "" : `<div class="lchips">${shapes.map(([k, l]) => `<button class="${s.type === k ? "on" : ""}" data-act="lighttype" data-type="${k}">${l}</button>`).join("")}</div>`}
        <div style="font-size:12px;color:var(--df-sec)">${help.trim()}</div></div>`;
    }
    if (this._isTv(d.id)) {
      // 0.7.4: TV glow: the screen is a line (drag its other end), the glow reaches into the room and widens.
      const on = s.type === "screen";
      return `<div class="lsec"><div class="lh">${dfH("ed.img.tv_glow_on_the_plan")}<small>${s.auto ? dfT("ed.dev.automatic_low") : dfT("ed.dev.set_by_you")}</small></div>
        <div class="lchips"><button class="${on ? "on" : ""}" data-act="lighttype" data-type="screen">${dfH("ed.img.screen")}</button><button class="${!on ? "on" : ""}" data-act="lighttype" data-type="none">${dfH("ed.img.none")}</button></div>
        ${on ? `<div class="lsz"><label>${dfH("ed.img.reach")} <input id="lightr" inputmode="decimal" value="${v(s.r)}"></label>${u}<label>${dfH("ed.img.spread")} <input id="lighta" inputmode="numeric" value="${Math.round(s.a ?? 20)}"></label>°</div>` : ""}
        <div style="font-size:12px;color:var(--df-sec)">${on ? dfT("ed.img.on_the_plan_drag_the_two_orange") : dfT("ed.img.no_glow_on_the_card")}</div></div>`;
    }
    const types = [["bulb", dfT("ed.img.bulb")], ["spot", dfT("ed.img.spot")], ["strip", dfT("ed.img.strip")], ["panel", dfT("ed.img.panel")], ["wall", dfT("ed.dev.wall_lamp")], ["xmas", dfT("ed.img.christmas_lights")], ["none", dfT("ed.img.none")]];
    let size = "";
    if (s.type === "panel") size = `<label>${dfH("ed.img.width")} <input id="lightw" inputmode="decimal" value="${v(s.w)}"></label><label>${dfH("ed.img.height")} <input id="lighth" inputmode="decimal" value="${v((s.h / this._ratio()))}"></label>${u}`;
    else if (s.type !== "none" && s.type !== "xmas") size = `<label>${s.type === "strip" ? dfT("ed.img.glow_width") : dfT("ed.img.radius")} <input id="lightr" inputmode="decimal" value="${v(s.r)}"></label>${u}`;
    // 0.12.6: a bond of lamps: one light for the whole bond (default) or one per lamp, each at its own place.
    const bd = this._bondOf(d.id);
    const lampsOf = bd ? bd[1].filter((m) => this.work.positions[m]) : [];
    const lead = this._lightLead(d.id);
    const mName = (m) => (this.byId.get(m) || {}).name || m;
    const bondRow = bd && lampsOf.length > 1
      ? `<div class="lchips">${this._tip("lamps")}<button class="${this._lampMode(d.id) ? "" : "on"}" data-act="bondlights" data-v="">${dfH("ed.img.one_light_for_the_whole_bond")}</button><button class="${this._lampMode(d.id) ? "on" : ""}" data-act="bondlights" data-v="lamp">${dfH("ed.img.one_light_per_lamp")}</button></div>
        ${this._lampMode(d.id) ? `<div class="lchips">${lampsOf.map((m) => { const t = (this.work.positions[m].light || {}).type; return `<button class="${m === lead ? "on" : ""}" data-act="lampof" data-m="${esc(m)}">${esc(mName(m))}: ${esc(t ? (types.find((x) => x[0] === t) || [t, t])[1] : dfT("ed.img.bulb"))}</button>`; }).join("")}</div>` : ""}`
      : "";
    return `<div class="lsec"><div class="lh">${dfH("ed.img.light_on_the_plan")}<small>${s.auto ? dfT("ed.dev.automatic_low") : dfT("ed.dev.set_by_you")}</small></div>${bondRow}
      <label class="fl"><span class="rowl">${dfH("ed.g.light_type")} ${this._tip("light")}</span><select data-act="lighttypes">${types.map(([k, l]) => `<option value="${k}" ${s.type === k ? "selected" : ""}>${l.replace("🎄 ", "")}${s.auto && s.type === k ? ` (${dfT("ed.img.automatic")})` : ""}</option>`).join("")}</select></label>
      ${size ? `<div class="lsz">${size}</div>` : ""}${this._lightLmHtml(lead, s)}
      ${s.type === "xmas" ? this._xmasHtml(s) : s.type === "none" ? "" : this._lightColourHtml(s)}
      ${this._lightAwayHtml(lead)}<div style="font-size:12px;color:var(--df-sec)">${s.type === "none" ? dfT("ed.img.no_light_pool_on_the_card") : `${this._lightHandleText(s, !!(this.work.positions[lead] || {}).of)} ${this._tip("pool")}`}${this._bondOf(d.id) ? (this._lampMode(d.id) ? dfT("ed.img.each_lamp_has_its_own_light_it") : ` ${dfT("ed.img.one_light_for_the_whole_bond_2")}`) : ""}</div></div>`;
  },

  /** CD6 / CD8 (John 22 Dec): a lamp's approximate light output, from its size and its mounting height (Position tab),
   *  or the other way round when lumens are typed (_setLightLm). Only on a measured plan; no lumens for TV glow,
   *  Christmas lights or appliances. */
  _lightLm(lead, s) {
    const W = this._realW();
    if (!W || !s || !LM_TYPES.includes(s.type)) return null;
    const h = this._lampH(lead), r = this._ratio();
    if (s.type === "panel") return lmPanel((s.w * W) / 100, (s.h * W) / (100 * r));
    if (s.type === "strip") return lmStrip(Math.hypot(((s.x2 - s.x) * W) / 100, ((s.y2 - s.y) * W) / (100 * r)), (s.r * W) / 100);
    return lmFromR(s.type, (s.r * W) / 100, h);
  },

  /** The height a lamp's light comes from: its mounting height, else the floor's ceiling (as the card). */
  _lampH(lead) {
    const h = this._heightOf(this.byId.get(lead), this.work.positions[lead]);
    return Number.isFinite(h) ? h : Number((this._plan() || {}).ceiling) || LM_CEIL;
  },

  _lightLmHtml(lead, s) {
    const lm = this._lightLm(lead, s);
    if (lm == null) return "";
    return `<div class="lsz"><label>${dfH("ed.img.approx_light_output")} <input id="lightlm" inputmode="numeric" value="${lmRound(lm)}"></label>${dfH("ed.img.lm")}</div>`;
  },

  /** Lumens typed: the size that gives them (a round lamp's reach; a panel grows evenly; a strip's glow, its length stays). */
  _setLightLm(lead, lm) {
    const W = this._realW(), pos = this.work.positions[lead], cur = this._shape(lead), now = this._lightLm(lead, cur);
    if (!W || !pos || !(lm > 0) || now == null) return this._render();
    this._change(() => {
      const l = { ...(pos.light || { type: cur.type }), type: cur.type };
      if (cur.type === "panel") {
        const f = Math.sqrt(lm / now);
        Object.assign(l, { w: cur.w * f, h: cur.h * f });
      } else if (cur.type === "strip") Object.assign(l, { r: cur.r * (lm / now), x2: cur.x2, y2: cur.y2 });
      else l.r = Math.max(0.2, (lmToR(cur.type, lm, this._lampH(lead)) / W) * 100);
      pos.light = l;
    });
  },

  /** 0.15.10 (agreed 9 Dec): where, what to drag, what it does. A split part's light is where the part is. */
  _lightHandleText(s, part) {
    if (part) return s.type === "strip" ? dfT("ed.img.on_the_plan_drag_the_orange_2") : s.type === "panel" ? dfT("ed.img.on_the_plan_drag_the_orange_3") : s.type === "wall" ? dfT("ed.img.on_the_plan_drag_the_orange_4") : dfT("ed.img.on_the_plan_drag_the_orange_5");
    return s.type === "strip" ? dfT("ed.img.on_the_plan_drag_the_dot_2") : s.type === "panel" ? dfT("ed.img.on_the_plan_drag_the_dot_3") : s.type === "wall" ? dfT("ed.img.on_the_plan_drag_the_dot_4") : dfT("ed.img.on_the_plan_drag_the_dot_5");
  },

  /** 0.15.10: a light moved away from its marker: how far, and the way back. */
  _lightAwayHtml(lead) {
    const pos = this.work.positions[lead], l = pos && pos.light;
    if (!l || pos.of || !Number.isFinite(l.cx) || !Number.isFinite(l.cy)) return "";
    const W = this._realW();
    const m = W ? Math.hypot(((l.cx - pos.x) * W) / 100, ((l.cy - pos.y) * (W / this._ratio())) / 100) : 0;
    const txt = W ? dfT("ed.img.the_light_is_m_from_its", { v: m < 10 ? dfNum(m, 1) : Math.round(m) }) : dfT("ed.img.the_light_is_away_from_its");
    return `<div class="iacts" style="align-items:center;gap:8px"><span style="font-size:12px;flex:1">${txt}</span><button class="btn" data-act="lightback" data-id="${esc(lead)}" title="${dfH("ed.img.put_the_light_back_on_its")}">${dfH("ed.guide.bring_it_back")}</button></div>`;
  },

  _extraCtlHtml() {
    if (this.s.tool !== "place") return "";
    return `<button class="ovbtn ${this.s.nightPrev ? "on" : ""}" data-act="nightprev" aria-pressed="${!!this.s.nightPrev}" title="${dfH("ed.img.day_night_see_it_at_night")}" aria-label="${dfH("ed.img.day_night")}">${SVG.moon}</button>`;
  },

  /** Night preview and light-shape outlines in the SVG layer. */
  _lightSvg() {
    if (!this.work) return "";
    const s = this.s;
    const lights = Object.keys(this.work.positions).filter((id) => this.byId.get(id) && !this.skipped.has(id) && (this._bondLeader(id) === id || this._lampMode(id)) && this._isLight(id));
    let out = "";
    const selLead = s.sel && this.work.positions[s.sel] && this._isLight(s.sel) ? this._lightLead(s.sel) : null;
    // 0.12.6: a per-lamp bond shows all its lamps' shapes while selected.
    const mates = selLead && this._lampMode(s.sel) ? (this._bondOf(s.sel) || [null, []])[1].filter((m) => m !== selLead && this.work.positions[m]) : [];
    if (s.layers.lightshapes === true && s.tool === "place") for (const id of lights) if (id !== selLead && !mates.includes(id)) out += this._shapeSvg(this._shape(id, this._lampMode(id)), "");
    for (const m of mates) out += this._shapeSvg(this._shape(m, true), "");
    if (selLead) out += this._shapeSvg(this._shape(selLead, true), "sel");
    if (s.sel && this.work.positions[s.sel] && this._climateEnt(s.sel) && this._canCool(this._climateEnt(s.sel))) out += this._airSvg(this._air(s.sel), true);
    // C-4 (rule 27): in Place devices the doors and windows set up in step 3 are drawn as on the dashboard (closed,
    // faded); their devices' old bars step aside, as on the card
    const dwE = new Set();
    if (s.tool === "place" && s.layers.openings !== false) {
      const VW = this._vpW || 800, VH = this._vpH || 500, all = this._dwAll().filter((o) => this._dwDone1(o)), pxM = this._opPxM(all);
      for (const o of all) {
        const Tpx = this._dwTpx(o); // WT-1
        for (const c of o.c || []) dwE.add(c[0]);
        const dxp = ((o.x2 - o.x1) / 100) * VW, dyp = ((o.y2 - o.y1) / 100) * VH, Lp = Math.hypot(dxp, dyp) || 1, ang = (Math.atan2(dyp, dxp) * 180) / Math.PI;
        // PD-1 (John 12 Dec 14:44): shown simply, as on the dashboard: no sliding arrows, nothing that looks adjustable here
        const sp = this._opSpec(o, Lp, Tpx, "closed", { mask: this._dwMaskCols(o), rot: ang, sz: this._opSz(o, pxM, Tpx), arrows: false });
        out += `<g opacity=".6" pointer-events="none" transform="translate(${o.x1 * 10} ${o.y1 * 10}) scale(${1000 / VW} ${1000 / VH}) rotate(${ang.toFixed(2)})">${opDraw(sp)}</g>`;
      }
    }
    // 0.7.0: openings (doors, windows, shutters): all faint, the selected one bold.
    for (const id of s.tool === "doors" ? [] : Object.keys(this.work.positions)) {
      const g = this._openGeo(id);
      if (!g || dwE.has(this._openingEnt(id))) continue;
      const o = g.geo;
      const sel = id === s.sel || (g.base && g.base === s.sel);
      const col = this._openAs(id) === "shutter" ? "#ffffff" : "#26c6da";
      // Twins: a few screen pixels beside the bar (perpendicular).
      let ox = 0, oy = 0;
      if (g.merged) continue; // 0.7.3: combined into the other's bar
      if (g.side) {
        const W = (this._vpW || 800) * (s.z || 1), H = (this._vpH || 500) * (s.z || 1);
        const dx = ((o.x2 - o.x1) * W) / 100, dy = ((o.y2 - o.y1) * H) / 100;
        const L = Math.hypot(dx, dy) || 1;
        ox = ((-dy / L) * 9 * g.side * 100) / W;
        oy = ((dx / L) * 9 * g.side * 100) / H;
      }
      out += `<line x1="${(o.x1 + ox) * 10}" y1="${(o.y1 + oy) * 10}" x2="${(o.x2 + ox) * 10}" y2="${(o.y2 + oy) * 10}" stroke="${col}" stroke-opacity="${sel ? 0.95 : 0.45}" stroke-width="${sel ? 6 : 4}" stroke-linecap="round" vector-effect="non-scaling-stroke"${sel ? "" : ' stroke-dasharray="8 6"'}/>`;
    }
    return out;
  },

  // ------------------------------------------------------- bonds & phantoms (#56–#62)
  _tip(key, custom = null) {
    const T = custom ? [custom[0], custom[1], ""] : {
      ...TIP_TEXT,
      autobond: [dfT("ed.img.bonded_automatically"), dfT("ed.img.this_device_is_connected_through_the"), "bonds"],
      phantom: [dfT("ed.img.phantom"), dfT("ed.img.one_combined_value_from_devices_anywhere"), "phantoms"],
      stack: [dfT("ed.plan.same_spot"), dfT("ed.img.devices_on_the_same_spot_stay"), "bonds"],
    }[key];
    if (!T) return "";
    // 0.14.9.15: the shared connections guide; 0.15.8: a small example under the device suggestions info
    const extra = key === "devsugg" ? this._identExampleHtml() : "";
    const on = this.s.itip === key;
    // 0.14.9.8: the box itself goes to the top level of the editor (see _html), placed next to this button by _fitPop.
    // 0.16.10: a structured text (John 23 Dec 19:37): a line ending in "?" is a small heading, lines starting with
    // "- " a list; any other text shows as before.
    const rich = /\n- |\?\n/.test(T[1] || "");
    const body = rich ? `<span class="ipr">${(T[1] || "").split("\n").reduce((acc, ln) => {
      const t = ln.trim();
      if (!t) return acc;
      if (t.startsWith("- ")) return acc.endsWith("</ul>") ? `${acc.slice(0, -5)}<li>${esc(t.slice(2))}</li></ul>` : `${acc}<ul><li>${esc(t.slice(2))}</li></ul>`;
      return `${acc}${/\?$/.test(t) ? `<span class="iph">${esc(t)}</span>` : `<span class="ipp">${esc(t)}</span>`}`;
    }, "")}</span>` : `<span class="ipb">${esc(T[1])}</span>`;
    if (on && !this._ipop) this._ipop = `<span class="ipop ${(T[1] || "").length > 400 ? "long" : extra ? "wide" : ""}" role="note"><b>${esc(T[0])}</b>${body}${T[2] ? ` <a href="${DOCS}together/${T[2]}" target="_blank" rel="noopener">${dfH("ed.img.learn_more")}</a>` : ""}${extra}<button class="x" data-act="itip" data-key="${key}" aria-label="${dfH("ed.img.close")}">✕</button></span>`;
    return `<span class="itipw"><button class="itip ${on ? "on" : ""}" data-act="itip" data-key="${key}" aria-label="${dfH("ed.img.what_is", { v: esc(T[0]) })}" aria-expanded="${on}">i</button></span>`;
  },
});
