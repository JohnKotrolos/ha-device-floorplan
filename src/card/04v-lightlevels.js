import { LM_CEIL, LM_TYPES, lmDv, lmFromR, lmK, lmPanel, lmRound, lmStrip, lmToR } from "./../shared/30-lumens.js";
import { DeviceFloorplanCard } from "./03-devicefloorplancard.js";
import { defaultShape, inPoly, roomLinks, shapeEllipses, shapeGroup, wallSight } from "./02-night-look.js";
import { lcCanvas, lcKey, lcPolyPath } from "./04l-lightcomp.js";
import { dfT } from "./../i18n/i18n.js";
import { cesc } from "./00-head.js";
/* CD9-CD13 (John 22 Dec): Light levels, in the Lights overlay's Layers. A heatmap of the whole home, from Dark to
 * Bright on one fixed scale (no lux numbers: lux only from sensors, P1), worked out from every lamp's approximate
 * lumens (its size and mounting height, src/shared/30-lumens.js), where its light reaches through the walls and
 * openings (as the lamps' own light), and what the room bounces back. Two views: Live (the lamps as they are now,
 * with their brightness, and daylight) and Night simulation (every lamp on, no daylight, inside doors open; nothing
 * real is switched). Each room shows its average in words, and its darkest usable spot (away from walls and
 * corners) gets a light icon; tapping it shows "Try a light here": a suggested output and a slider, the light added
 * to the map. Illuminance sensors never feed the map (CD12). */
const LL_BOUNCE = 0.3; // the share of a lamp's light the room gives back, spread over the floor it lights
const LL_DAY = 300; // estimated lx where daylight is full (the daylight field's 1)
const LL_WALL = 0.6; // m: a suggested light keeps this far from walls and corners
const LL_LAMP = 1.0; // m: and this far from the lamps already there (CD16)
// CD21: where a virtual light is: the height of its light (m; ceiling = the floor's ceiling) and its icon
const LL_MOUNTS = { ceiling: { h: null, icon: "mdi:ceiling-light-outline" }, wall: { h: 1.8, icon: "mdi:wall-sconce-round-outline" }, table: { h: 1.0, icon: "mdi:lamp-outline" }, floor: { h: 1.5, icon: "mdi:floor-lamp-outline" } };
/** Light on the work plane (lx, an estimate) at horizontal distance rM from a lamp point of lm lumens. */
function lmAt(type, lm, dv, rM) {
  const d2 = dv * dv + rM * rM;
  return ((lmK(type) * lm) / Math.PI) * (dv * dv) / (d2 * d2);
}
/** The words of the Light levels scale (CD13): Dark under 50, Moderate up to 200, Bright from 200 (estimated lx). */
const LL_WORDS = [[50, "dark"], [200, "moderate"], [Infinity, "bright"]];
const llWord = (E) => LL_WORDS.find(([t]) => E < t)[1];
/** Where E sits on the one fixed scale: 0 at 10 lx, 1 at 500 lx (log). */
const llT = (E) => Math.max(0, Math.min(1, (Math.log10(Math.max(1, E)) - 1) / (Math.log10(500) - 1)));
const LL_STOPS = [[0, [58, 66, 140]], [0.3, [70, 108, 168]], [0.52, [104, 178, 184]], [0.74, [152, 200, 122]], [1, [240, 222, 132]]]; // CD16: like picture 4, softer, no red
function llRgb(t) {
  for (let i = 1; i < LL_STOPS.length; i++) {
    const [t1, c1] = LL_STOPS[i], [t0, c0] = LL_STOPS[i - 1];
    if (t <= t1) {
      const f = (t - t0) / (t1 - t0 || 1);
      return c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
    }
  }
  return LL_STOPS[LL_STOPS.length - 1][1];
}

Object.assign(DeviceFloorplanCard.prototype, {
  _llOn() {
    return this._overlay === "lights" && this._layerOn("lights", "levels", false) && !this._rpOn();
  },

  _llSimOn() {
    return this._layerOn("lights", "llsim", false);
  },

  /** Night simulation on screen now (CD16: lamps drawn on, no scene buttons, no live readings). */
  _llSimNow() {
    return this._llOn() && this._llSimOn();
  },

  _llCeil(a) {
    return Number(a.ceiling) > 0 ? Number(a.ceiling) : LM_CEIL;
  },

  /** A lamp's height: the one set in the Position tab, else its kind's usual mount, else the ceiling (as the Editor). */
  _llH(item, a) {
    if (Number.isFinite(Number(item.h)) && item.h !== null) return Number(item.h);
    const m = { floor: 0, desk: 0.8, wall: 1.5, high: 2.2 }[item.mount];
    return m != null ? m : this._llCeil(a);
  },

  /** The lamps that give light: in Live the ones on (with their brightness), in the simulation all of them. */
  _llSources(a, sim) {
    const W = Number(a.real_width_m), ratio = a.image_width && a.image_height ? a.image_width / a.image_height : 1.6;
    if (!(W > 0)) return [];
    const out = [];
    const lw = this._lightWalls(a).light, pass = lw ? (sim ? this._llPassSim(a) : this._lightPass(a)) : null, areas = a.areas || {};
    for (const { item, src, chosen, lights, on } of this._lightSrcs(a)) {
      const shape = chosen ? { ...defaultShape(src.light.type, a.real_width_m), ...src.light } : defaultShape("bulb", a.real_width_m);
      if (!LM_TYPES.includes(shape.type)) continue;
      if (!sim && !on.length) continue;
      const cx = Number.isFinite(shape.cx) ? shape.cx : item.x, cy = Number.isFinite(shape.cy) ? shape.cy : item.y;
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) continue;
      const h = this._llH(item, a);
      let lm;
      if (shape.type === "panel") lm = lmPanel((shape.w * W) / 100, ((shape.h != null ? shape.h : shape.w * ratio) * W) / (100 * ratio));
      else if (shape.type === "strip") lm = lmStrip(Math.hypot(((Number(shape.x2 ?? cx + 8) - cx) * W) / 100, ((Number(shape.y2 ?? cy) - cy) * W) / (100 * ratio)), (shape.r * W) / 100);
      else lm = lmFromR(shape.type, (shape.r * W) / 100, h);
      let b = 1;
      if (!sim) {
        const bs = on.map((s) => (s.attributes.brightness != null ? Number(s.attributes.brightness) / 255 : 1));
        b = Math.max(0.05, bs.reduce((x, y) => x + y, 0) / bs.length) * (on.length / lights.length);
      }
      const ell = shapeEllipses(cx, cy, shape, ratio);
      const reach = lw ? wallSight(lw, cx, cy, ell, pass) : null;
      let shapes = null;
      if (!reach) {
        const under = Object.keys(areas).find((k) => Array.isArray(areas[k].shape) && areas[k].shape.length >= 3 && inPoly(cx, cy, areas[k].shape));
        if (under) shapes = shapeGroup(areas, under, roomLinks(a));
      }
      out.push({ id: item.id, ents: lights, type: shape.type, lm: lm * b, h, pts: ell.map((e) => [e.x, e.y]), reach, shapes, x: cx, y: cy, key: `${item.id}:${Math.round(lm * b)}:${cx.toFixed(2)},${cy.toFixed(2)}:${reach ? lcKey(reach) : "-"}` });
    }
    return out;
  },

  /** TB27: Light levels for AI assistants. The integration can't work them out, so an administrator's card leaves them
   *  there: per floor once, and again only when its lamps, rooms or openings change. What each lamp alone gives each
   *  room (light adds up), and each room's darkest spot. In idle time, one floor at a time; nothing on screen changes. */
  _llShare() {
    const live = this._live || this._hass;
    if (this._llSh || this._dfmMode || !live || !live.user || !live.user.is_admin) return;
    this._llSh = true;
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 50));
    setTimeout(async () => {
      for (const f of this._floors()) {
        const a = f.sensor.attributes;
        if (!(Number(a.real_width_m) > 0) || !Object.keys(a.areas || {}).length) continue;
        try {
          const cfg = [Number(a.real_width_m), a.ceiling, a.light_bounds, a.found_ops, a.openings, Object.entries(a.areas).map(([k, r]) => [k, r.shape]), this._lightSrcs(a).map(({ item, src, lights }) => [item.id, item.x, item.y, item.h, item.mount, src.light, lights])];
          let h = 5381;
          for (const c of JSON.stringify(cfg)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
          const ask = { type: "device_floorplan/light_levels", plan_id: f.id, sig: `1-${h.toString(36)}` };
          if (!(await live.callWS(ask)).want) continue;
          await new Promise((r) => idle(r));
          const levels = this._llSummary(a);
          if (levels) await live.callWS({ ...ask, levels });
        } catch (_e) {
          return; // an older integration, or the plan is not ready: next time
        }
      }
    }, 8000);
  },

  /** {lamps: [{id, ents, lm, rooms: {area: its average from this lamp alone}}], rooms: {area: darkest spot or null}},
   *  as the Night simulation shows them. */
  _llSummary(a) {
    const F = this._lcDayField(a), W = Number(a.real_width_m);
    if (!F || !F.ids || !F.ids.length) return null;
    const { gw, gh } = F, N = gw * gh, H = (W * (Number(a.image_height) || 625)) / (Number(a.image_width) || 1000);
    const g = { F, gw, gh, N, cell: W / gw, cellY: H / gh, W, H, floor: F.floor }, kept = this._llEc, r1 = (v) => Math.round(v * 10) / 10;
    this._llEc = new Map();
    const all = this._llSources(a, true), sum = new Float32Array(N);
    const lamps = all.map((s) => {
      const E = this._llE(a, g, [s], 0), t = F.ids.map(() => [0, 0]);
      for (let i = 0; i < N; i++) {
        sum[i] += E[i];
        if (F.floor[i] && F.room[i]) { t[F.room[i] - 1][0] += E[i]; t[F.room[i] - 1][1]++; }
      }
      const rooms = {};
      F.ids.forEach((id, k) => { const v = t[k][1] ? r1(t[k][0] / t[k][1]) : 0; if (v) rooms[id] = v; });
      return { id: s.id, ents: s.ents, lm: Math.round(s.lm), rooms };
    });
    const rooms = {};
    for (const r of this._llRooms(a, g, sum, sum, all, all, true)) rooms[r.id] = r.spot ? { x: r1(r.spot.x), y: r1(r.spot.y), lm: r.spot.lm } : null;
    this._llEc = kept;
    return { lamps, rooms };
  },

  /** Night simulation (CD11): every inside door open; outside doors and windows as they are. */
  _llPassSim(a) {
    const lb = a.light_bounds === "both" ? "both" : "auto", all = this._lightOps(a).map((q) => (q.pass || (q.o.dr && q.o.dr.outer) ? q : { ...q, pass: true, sig: `${q.sig}:sim` }));
    if (!all.length) return null;
    const rooms = Object.values(a.areas || {}).map((x) => x.shape).filter((P) => Array.isArray(P) && P.length >= 3);
    const seg = (q) => ({ x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, t: q.t });
    const key = `sim|${lb}|${all.map((q) => q.sig).join(",")}`;
    if (!this._llPs || this._llPs.key !== key || this._llPs.a !== a) this._llPs = { key, a, v: { key, rooms, ops: rooms.length ? all.filter((q) => q.pass).map(seg) : [], block: all.filter((q) => !q.pass).map(seg) } };
    return this._llPs.v;
  },

  /** A virtual bulb on the ceiling at (x, y) %, of lm lumens (CD20). */
  _llTrySource(a, x, y, lm, id = "_try", mount = "ceiling") {
    const W = Number(a.real_width_m), ratio = a.image_width && a.image_height ? a.image_width / a.image_height : 1.6;
    const h = (LL_MOUNTS[mount] || LL_MOUNTS.ceiling).h ?? this._llCeil(a);
    const r = (lmToR("bulb", lm, h) / W) * 100, ell = shapeEllipses(x, y, { type: "bulb", r: Math.max(0.5, r) }, ratio);
    const lw = this._lightWalls(a).light, pass = this._llSimOn() ? this._llPassSim(a) : this._lightPass(a);
    return { id, type: "bulb", lm, h, pts: [[x, y]], reach: lw ? wallSight(lw, x, y, ell, pass) : null, shapes: null, x, y, key: `${id}:${lm}:${mount}:${x.toFixed(2)},${y.toFixed(2)}:${this._llSimOn() ? 1 : 0}` };
  },

  /** CD20: the virtual lights being tried on this screen (never saved). */
  _llVs() {
    return this._llV || (this._llV = []);
  },

  /** The levels: E (estimated lx) per cell of the daylight field's grid (the home's floor and its rooms). */
  _llField(a) {
    const W = Number(a.real_width_m);
    if (!(W > 0)) return null;
    const sim = this._llSimOn();
    const F = this._lcDayField(a);
    const pw = Number(a.image_width) || 1000, ph = Number(a.image_height) || 625;
    const gw = F ? F.gw : 120, gh = F ? F.gh : Math.max(16, Math.round((120 * ph) / pw)), H = (W * ph) / pw;
    const g = { F, gw, gh, N: gw * gh, cell: W / gw, cellY: H / gh, W, H, floor: F ? F.floor : new Uint8Array(gw * gh).fill(1) };
    const all = this._llSources(a, true), srcs = sim ? all.slice() : this._llSources(a, false);
    // daylight (Live): the daylight field (as the rooms' shading by day), as strong as the day is now
    let day = 0;
    if (!sim) {
      const n = this._night(), sun = this._hass.states["sun.sun"];
      day = n.mode === "off" || !this._ns ? (sun && sun.state === "above_horizon" ? 1 : 0) : 1 - (this._ns.f || 0);
      if (day > 0 && this._lcDayOn(a, n)) day *= 0.4 + 0.6 * this._lcWeather().f;
    }
    // CD20: the virtual lights with Preview add to the map; the suggestions are worked out without them (they stay put)
    const vs = this._llVs().filter((x) => x.prev).map((x) => this._llTrySource(a, x.x, x.y, x.lm, x.id, x.mount));
    const key = `${F ? F.key : gw}|${sim ? 1 : 0}|${day.toFixed(2)}|${srcs.map((s) => s.key).join(";")}|${vs.map((s) => s.key).join(";")}`;
    if (this._llC && this._llC.key === key && this._llC.a === a) return this._llC.v;
    const Eb = this._llE(a, g, srcs, day);
    // Live suggests a light only where the spot stays dark with all the room's lamps on (CD16)
    const Es = sim ? Eb : this._llE(a, g, all, 0);
    let E = Eb;
    if (vs.length) {
      const Ev = this._llE(a, g, vs, 0);
      E = new Float32Array(Eb.length);
      for (let i = 0; i < E.length; i++) E[i] = Eb[i] + Ev[i];
    }
    const v = { ...g, E, sim, srcs, rooms: this._llRooms(a, g, Eb, Es, all, srcs, sim) };
    this._llC = { key, a, v };
    return v;
  },

  _llE(a, g, srcs, day) {
    const { F, gw, gh, N, cell, cellY, W, H, floor } = g;
    const key = `${F ? F.key : gw}|${day.toFixed(2)}|${srcs.map((s) => s.key).join(";")}`;
    this._llEc = this._llEc || new Map();
    if (this._llEc.has(key)) return this._llEc.get(key);
    const useL = F && Array.isArray(a.found_ops); // L17: daylight by room only once DF has read the openings
    const E = new Float32Array(N);
    if (day > 0.01) for (let i = 0; i < N; i++) if (floor[i]) E[i] += LL_DAY * day * (useL ? F.L[i] : 0.5);
    // what each lamp lights: its reach (walls, openings), else its room's shapes, else the whole floor
    const mc = lcCanvas(gw, gh), mg = mc.getContext("2d");
    for (const s of srcs) {
      mg.setTransform(1, 0, 0, 1, 0, 0);
      mg.clearRect(0, 0, gw, gh);
      mg.fillStyle = "#fff";
      let M = null;
      if (s.reach || (s.shapes && s.shapes.length)) {
        mg.scale(gw / 100, gh / 100);
        if (s.reach) mg.fill(new Path2D(s.reach));
        else for (const P of s.shapes) mg.fill(lcPolyPath(P, 1, 1));
        M = mg.getImageData(0, 0, gw, gh).data;
      }
      const dv = lmDv(s.h), per = s.lm / s.pts.length;
      let lit = 0;
      for (let i = 0; i < N; i++) {
        if (!floor[i] || (M && M[i * 4 + 3] < 128)) continue;
        lit++;
        const X = ((i % gw) + 0.5) * cell, Y = (Math.floor(i / gw) + 0.5) * cellY;
        let e = 0;
        for (const [px, py] of s.pts) e += lmAt(s.type, per, dv, Math.hypot(X - (px * W) / 100, Y - (py * H) / 100));
        E[i] += e;
      }
      const bounce = (LL_BOUNCE * s.lm) / Math.max(4, lit * cell * cellY);
      for (let i = 0; i < N; i++) if (floor[i] && !(M && M[i * 4 + 3] < 128)) E[i] += bounce;
    }
    if (this._llEc.size > 6) this._llEc.clear();
    this._llEc.set(key, E);
    return E;
  },

  /** Each room: its average level, and its darkest usable spot (at least LL_WALL from walls) when that is dark. */
  _llRooms(a, g, E, Es, all, srcs, sim) {
    const { F, gw, gh, N, cell, cellY } = g;
    if (!F || !F.ids || !F.ids.length) return [];
    const areas = a.areas || {};
    // distance to the nearest wall or outside cell, in cells (two passes)
    const D = new Float32Array(N);
    for (let i = 0; i < N; i++) D[i] = F.floor[i] && F.room[i] ? 1e6 : 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      if (!D[i]) continue;
      const l = x ? D[i - 1] : 0, u = y ? D[i - gw] : 0;
      D[i] = Math.min(D[i], l + 1, u + 1);
    }
    for (let y = gh - 1; y >= 0; y--) for (let x = gw - 1; x >= 0; x--) {
      const i = y * gw + x;
      if (!D[i]) continue;
      const r = x < gw - 1 ? D[i + 1] : 0, d = y < gh - 1 ? D[i + gw] : 0;
      D[i] = Math.min(D[i], r + 1, d + 1);
    }
    // the levels smoothed over about a metre (a spot, not a single dark cell)
    const k = Math.max(1, Math.round(0.5 / cell));
    const sat = (V) => {
      const S = new Float64Array((gw + 1) * (gh + 1)), C = new Float64Array((gw + 1) * (gh + 1));
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = y * gw + x, j = (y + 1) * (gw + 1) + x + 1, ok = F.floor[i] && F.room[i] ? 1 : 0;
        S[j] = (ok ? V[i] : 0) + S[j - 1] + S[j - gw - 1] - S[j - gw - 2];
        C[j] = ok + C[j - 1] + C[j - gw - 1] - C[j - gw - 2];
      }
      return [S, C];
    };
    const [S, C] = sat(E), [S2, C2] = Es === E ? [S, C] : sat(Es);
    const box = (x, y, S, C) => {
      const x0 = Math.max(0, x - k), y0 = Math.max(0, y - k), x1 = Math.min(gw, x + k + 1), y1 = Math.min(gh, y + k + 1);
      const q = (X, Y) => Y * (gw + 1) + X, n = C[q(x1, y1)] - C[q(x0, y1)] - C[q(x1, y0)] + C[q(x0, y0)];
      return n ? (S[q(x1, y1)] - S[q(x0, y1)] - S[q(x1, y0)] + S[q(x0, y0)]) / n : Infinity;
    };
    const minD = LL_WALL / cell;
    const roomAt = (s) => F.room[Math.min(gh - 1, Math.floor((s.y / 100) * gh)) * gw + Math.min(gw - 1, Math.floor((s.x / 100) * gw))];
    // CD16: no suggestion in a room without lamps, and none close to a lamp (on or off)
    const lampRooms = new Set(all.map(roomAt).filter(Boolean)), onRooms = new Set(srcs.filter((s) => s.id !== "_try").map(roomAt).filter(Boolean));
    const lamps = all.map((s) => [((s.x / 100) * gw - 0.5) * cell, ((s.y / 100) * gh - 0.5) * cellY]);
    const nearLamp = (i) => lamps.some(([lx, ly]) => Math.hypot((i % gw) * cell - lx, Math.floor(i / gw) * cellY - ly) < LL_LAMP);
    const out = [];
    F.ids.forEach((id, ri) => {
      const r = ri + 1;
      let sum = 0, n = 0, best = Infinity, bi = -1, sx = 0, sy = 0;
      for (let i = 0; i < N; i++) {
        if (F.room[i] !== r || !F.floor[i]) continue;
        sum += E[i]; n++; sx += i % gw; sy += Math.floor(i / gw);
        if (D[i] >= minD && !nearLamp(i)) {
          const b = box(i % gw, Math.floor(i / gw), S, C);
          if (b < best) { best = b; bi = i; }
        }
      }
      if (!n) return;
      const avg = sum / n, area = n * cell * cellY, ar = areas[id] || {};
      const lx = Number.isFinite(Number(ar.x)) ? Number(ar.x) : ((sx / n + 0.5) / gw) * 100, ly = Number.isFinite(Number(ar.y)) ? Number(ar.y) : ((sy / n + 0.5) / gh) * 100;
      const room = { id, avg, word: llWord(avg), x: lx, y: ly };
      // the light icon: a dark spot in a room big enough, and in Live only where a lamp is on (CD12)
      const dark = LL_WORDS[0][0], ok = lampRooms.has(r) && (sim || (onRooms.has(r) && box(bi % gw, Math.floor(bi / gw), S2, C2) < dark));
      if (bi >= 0 && area >= 3 && best < dark && ok) {
        const target = Math.max(100, avg), dv = lmDv(this._llCeil(a));
        room.spot = { x: (((bi % gw) + 0.5) / gw) * 100, y: ((Math.floor(bi / gw) + 0.5) / gh) * 100, lm: Math.min(3000, Math.max(200, lmRound(((target - best) * Math.PI * dv * dv) / lmK("bulb")))) };
      }
      out.push(room);
    });
    return out;
  },

  _llHtml(a) {
    if (!this._llOn()) {
      // CD20: leaving Lights or turning Light levels off ends the experiment
      if (this._llV && this._llV.length) { this._llV = []; this._llSel = null; }
      return "";
    }
    const v = this._llField(a);
    if (!v) return "";
    const rooms = !this._layerOn("lights", "llrooms", false) ? "" : v.rooms.map((r) => {
      const c = llRgb(llT(r.avg)).join(",");
      return `<span class="llroom" style="left:${r.x}%;top:${r.y}%"><i style="background:rgb(${c})"></i>${dfT(`ll.${r.word}`)}</span>`;
    }).join("");
    const vs = this._llVs(), used = new Set(vs.map((x) => x.k));
    // dashed: a suggestion not tried yet (Layers → Lighting suggestions); solid amber: a virtual light; the selected one ringed
    const sug = this._layerOn("lights", "llsug", true);
    const spots = sug ? v.rooms.filter((r) => r.spot && !used.has(r.id)).map((r) => `<button class="llspot" style="left:${r.spot.x}%;top:${r.spot.y}%" data-llspot="${cesc(r.id)}" title="${dfT("ll.try")}" aria-label="${dfT("ll.try")}"><ha-icon icon="mdi:lightbulb-on-outline"></ha-icon></button>`).join("") : "";
    const virt = vs.map((x) => `<button class="llspot vl ${x.id === this._llSel ? "sel" : ""} ${x.prev ? "" : "off"}" style="left:${x.x}%;top:${x.y}%" data-llv="${cesc(x.id)}" title="${dfT("ll.try")}" aria-label="${dfT("ll.try")}"><ha-icon icon="${(LL_MOUNTS[x.mount] || LL_MOUNTS.ceiling).icon}"></ha-icon></button>`).join("");
    return `<canvas class="llev"></canvas>${rooms}${spots}${virt}`;
  },

  /** CD19: the Night simulation label sits on the card's visible area, outside the zoom and pan. */
  _llFloatHtml() {
    if (!this._llOn() || !this._llSimOn()) return "";
    // the open menu and the label never on the same side
    return `<div class="llsimp ${this._menu && this._layersPos(true).endsWith("left") ? "rt" : ""}"><ha-icon icon="mdi:weather-night"></ha-icon><span><b>${dfT("ll.sim")}</b><i>${dfT("ll.sim_note")}</i></span><button class="llx" data-llsimx="1" title="${dfT("ll.back_live")}" aria-label="${dfT("ll.back_live")}"><ha-icon icon="mdi:close"></ha-icon></button></div>`;
  },

  /** CD20: the bar under the plan: the selected virtual light's controls, and "3 virtual lights · Reset all". */
  _llBarHtml() {
    const vs = this._llVs();
    if (!vs.length) return "";
    const sel = vs.find((x) => x.id === this._llSel);
    const count = `<span class="llcnt">${dfT(vs.length === 1 ? "ll.one_virtual" : "ll.n_virtual").replace("{n}", vs.length)}</span><button class="llreset" data-llreset="1">${dfT("ll.reset_all")}</button>`;
    if (!sel) return `<div class="llbar slim"><ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>${count}</div>`;
    // John 23 Dec 00:16: one row: placement (the chosen one with its word, the others as icons), lumens, slider,
    // Preview, remove, the count with Reset all, close; on a narrow screen it wraps to two rows
    const mounts = Object.entries(LL_MOUNTS).map(([k, m]) => { const on = (sel.mount || "ceiling") === k; return `<button class="${on ? "on" : ""}" data-llmount="${k}" title="${dfT(`ll.m_${k}`)}" aria-label="${dfT(`ll.m_${k}`)}"><ha-icon icon="${m.icon}"></ha-icon>${on ? `<span>${dfT(`ll.m_${k}`)}</span>` : ""}</button>`; }).join("");
    return `<div class="llbar row" title="${dfT("ll.drag_hint")} · ${dfT("ll.sim_only")}"><div class="llmt">${mounts}</div><b class="lllm">${lmRound(sel.lm).toLocaleString()} lm</b><input type="range" min="100" max="3000" step="50" value="${sel.lm}" data-llrange="1" aria-label="${dfT("ll.output")}"><label class="llp"><input type="checkbox" data-llprev="1" ${sel.prev ? "checked" : ""}>${dfT("ll.preview")}</label><button class="llrm" data-llrm="1" title="${dfT("ll.remove")}" aria-label="${dfT("ll.remove")}"><ha-icon icon="mdi:trash-can-outline"></ha-icon></button><span class="llsep"></span>${count}<button class="llx" data-lldesel="1" aria-label="${dfT("close")}" title="${dfT("close")}"><ha-icon icon="mdi:close"></ha-icon></button></div>`;
  },

  /** CD17: under Light levels in Layers: Live / Night simulation, room words, suggestions, and what the view shows. */
  _llMenuHtml(sim, chk) {
    const ro = this._layerOn("lights", "llrooms", false), sg = this._layerOn("lights", "llsug", true);
    return `<div class="llseg"><button class="${!sim ? "on" : ""}" data-llsim="0">${dfT("ll.live")}</button><button class="${sim ? "on" : ""}" data-llsim="1">${dfT("ll.sim")}</button></div>
      <button class="chk ${ro ? "on" : ""}" data-lay="llrooms">${chk(ro)}${dfT("ll.rooms")}</button><button class="chk ${sg ? "on" : ""}" data-lay="llsug">${chk(sg)}${dfT("ll.sug")}</button>
      <p>${dfT(sim ? "ll.sim_what" : "ll.live_what")}</p>`;
  },

  _llLegendHtml() {
    if (!this._llOn()) return "";
    const grad = LL_STOPS.map(([t, c]) => `rgb(${c.join(",")}) ${Math.round(t * 100)}%`).join(", ");
    // CD17: compact, as the other overlays' legends
    return `${this._llBarHtml()}<div class="llleg"><span class="llt"><b>${dfT("lay.levels")}${this._llSimOn() ? ` · ${dfT("ll.sim")}` : ""}</b><i>${dfT("ll.estimated")}</i></span><span class="llb"><span class="bar" style="background:linear-gradient(90deg, ${grad})"></span><span class="tk"><span>${dfT("ll.dark")}</span><span>${dfT("ll.moderate")}</span><span>${dfT("ll.bright")}</span></span></span></div>`;
  },

  _drawLl() {
    const cv = this.shadowRoot && this.shadowRoot.querySelector("canvas.llev");
    const v = this._llC && this._llC.v;
    if (!cv || !v) return;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    const { gw, gh, E, floor } = v, N = gw * gh;
    // CD17: smooth on the scale, only between floor cells (never across a wall), about 25 cm
    let T = new Float32Array(N);
    for (let i = 0; i < N; i++) T[i] = floor[i] ? llT(E[i]) : 0;
    for (let pass = 0; pass < 2; pass++) {
      const o = new Float32Array(N);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = y * gw + x;
        if (!floor[i]) continue;
        let s = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const X = x + dx, Y = y + dy, k = Y * gw + X;
          if (X >= 0 && Y >= 0 && X < gw && Y < gh && floor[k]) { s += T[k]; n++; }
        }
        o[i] = s / n;
      }
      T = o;
    }
    // the walls take their floor neighbours' colour, so the smooth picture has no dark seam at them
    const col = lcCanvas(gw, gh), cg = col.getContext("2d"), img = cg.createImageData(gw, gh);
    const msk = lcCanvas(gw, gh), mg = msk.getContext("2d"), mi = mg.createImageData(gw, gh);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      let t = T[i];
      if (!floor[i]) {
        let s = 0, n = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const X = x + dx, Y = y + dy, k = Y * gw + X;
          if (X >= 0 && Y >= 0 && X < gw && Y < gh && floor[k]) { s += T[k]; n++; }
        }
        if (!n) continue;
        t = s / n;
      } else mi.data[i * 4 + 3] = 255;
      const [r, g, b] = llRgb(t);
      img.data.set([r, g, b, 255], i * 4);
    }
    cg.putImageData(img, 0, 0);
    mg.putImageData(mi, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.filter = `blur(${Math.max(1.5, W / 260).toFixed(1)}px)`;
    ctx.drawImage(col, 0, 0, W, H);
    ctx.filter = `blur(${Math.max(0.6, W / 900).toFixed(1)}px)`;
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(msk, 0, 0, W, H);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-over";
    cv.style.opacity = "0.66"; // CD17: a little more see-through
  },

  /** CD20: a virtual light is dragged on the plan (it is selected first); only that light moves. */
  _llDown(e) {
    const sp = e.target.closest && e.target.closest(".llspot.vl");
    if (!sp) return;
    const box = this.shadowRoot.querySelector(".box"), v = this._llVs().find((x) => x.id === sp.dataset.llv);
    if (!box || !v) return;
    e.stopPropagation();
    e.preventDefault();
    const r0 = box.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const mv = (ev) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
      moved = true;
      v.x = Math.max(0, Math.min(100, ((ev.clientX - r0.left) / r0.width) * 100));
      v.y = Math.max(0, Math.min(100, ((ev.clientY - r0.top) / r0.height) * 100));
      this._llSnap(v); // CD21: a wall light stays on a wall
      sp.style.left = `${v.x}%`;
      sp.style.top = `${v.y}%`;
      cancelAnimationFrame(this._llRaf);
      this._llRaf = requestAnimationFrame(() => this._llPaintOnly());
    };
    const up = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (moved) {
        this._llDragT = Date.now();
        this._llSel = v.id;
        this._update(true);
      }
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  },

  /** CD21: a wall light goes to the nearest wall (within 2 m), its light 20 cm in front of it. */
  _llSnap(v) {
    const g = this._llC && this._llC.v;
    if (!v || v.mount !== "wall" || !g || !g.F) return;
    const { gw, gh, floor, cell, cellY } = g, cx = (v.x / 100) * gw - 0.5, cy = (v.y / 100) * gh - 0.5;
    const R = Math.ceil(2 / cell);
    let best = null;
    for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(gh - 1, Math.ceil(cy + R)); y++) {
      for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(gw - 1, Math.ceil(cx + R)); x++) {
        if (floor[y * gw + x]) continue;
        const d = Math.hypot((x - cx) * cell, (y - cy) * cellY);
        if (!best || d < best.d) best = { x, y, d };
      }
    }
    if (!best || best.d < 1e-6) return;
    // from the wall towards where the light was, 20 cm (and half a cell) off the wall
    const ux = ((cx - best.x) * cell) / best.d, uy = ((cy - best.y) * cellY) / best.d, off = 0.2 + cell / 2;
    v.x = Math.max(0, Math.min(100, (((best.x + 0.5) * cell + ux * off) / g.W) * 100));
    v.y = Math.max(0, Math.min(100, (((best.y + 0.5) * cellY + uy * off) / g.H) * 100));
  },

  /** Clicks: the view (Live / Night simulation), a suggestion, a virtual light, the bar's controls. */
  _llClick(t) {
    if (Date.now() - (this._llDragT || 0) < 350) return true; // the click that ends dragging a virtual light
    const sim = t.closest("[data-llsim],[data-llsimx]");
    if (sim) {
      // CD20: the virtual lights stay, to compare the same arrangement in both views
      this._setLayer("lights", "llsim", sim.dataset.llsim === "1", false);
      if (sim.dataset.llsim != null) this._setLayer("lights", "levels", true, false); // CD60: chosen in a hidden layer: it shows; the menu stays open
      this._update(true);
      return true;
    }
    const sp = t.closest("[data-llspot]");
    if (sp) {
      const r = ((this._llC && this._llC.v && this._llC.v.rooms) || []).find((x) => x.id === sp.dataset.llspot);
      if (r && r.spot) {
        this._llN = (this._llN || 0) + 1;
        const v = { id: `v${this._llN}`, k: r.id, x: r.spot.x, y: r.spot.y, lm: r.spot.lm, prev: true, mount: "ceiling" };
        this._llVs().push(v);
        this._llSel = v.id;
      }
      this._update(true);
      return true;
    }
    const vl = t.closest("[data-llv]");
    if (vl) {
      this._llSel = vl.dataset.llv;
      this._update(true);
      return true;
    }
    const mt = t.closest("[data-llmount]");
    if (mt) {
      const v = this._llVs().find((x) => x.id === this._llSel);
      if (v) {
        v.mount = mt.dataset.llmount; // the lumens stay
        this._llSnap(v);
      }
      this._update(true);
      return true;
    }
    if (t.closest("[data-lldesel]")) {
      this._llSel = null;
      this._update(true);
      return true;
    }
    if (t.closest("[data-llrm]")) {
      this._llV = this._llVs().filter((x) => x.id !== this._llSel); // its suggestion comes back
      this._llSel = null;
      this._update(true);
      return true;
    }
    if (t.closest("[data-llreset]")) {
      this._llV = [];
      this._llSel = null;
      this._update(true);
      return true;
    }
    return !!t.closest(".llbar");
  },

  _llInput(t) {
    const v = this._llVs().find((x) => x.id === this._llSel);
    if (!v) return false;
    if (t.dataset.llrange) {
      v.lm = Number(t.value);
      const b = this.shadowRoot.querySelector(".llbar .lllm");
      if (b) b.textContent = `${lmRound(v.lm).toLocaleString()} lm`;
      cancelAnimationFrame(this._llRaf);
      this._llRaf = requestAnimationFrame(() => this._a && this._llPaintOnly());
      return true;
    }
    if (t.dataset.llprev) {
      v.prev = !!t.checked;
      this._update(true);
      return true;
    }
    return false;
  },

  /** The map worked out again and painted in place (the slider keeps moving under the finger). */
  _llPaintOnly() {
    const a = this._a;
    if (!a) return;
    this._llField(a);
    this._drawLl();
  },
});
