// Device Floorplan 0.15.2: generated from src/ by tools/build.mjs (comments are in the sources).
function dfPtRest(q) {
  const b = Number(q && q[3]) || 0;
  if (b) return [q[2] ? 1 : 0, b];
  return q && q[2] ? [1] : [];
}
function dfArcPts(A, B, b, n = 12) {
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const c = Math.hypot(dx, dy);
  if (!b || c < 1e-9) return [];
  b = Math.max(-1, Math.min(1, b));
  const h = c / 2, s = b * h;
  const nx = -dy / c, ny = dx / c;
  const apex = [(A[0] + B[0]) / 2 + nx * s, (A[1] + B[1]) / 2 + ny * s];
  const r = (h * h + s * s) / (2 * Math.abs(s));
  const sg = s > 0 ? 1 : -1;
  const C = [apex[0] - nx * sg * r, apex[1] - ny * sg * r];
  const th = 4 * Math.atan(Math.abs(b));
  const a0 = Math.atan2(A[1] - C[1], A[0] - C[0]);
  const at = (a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];
  const m1 = at(a0 + th / 2), m2 = at(a0 - th / 2);
  const dir = Math.hypot(m2[0] - apex[0], m2[1] - apex[1]) < Math.hypot(m1[0] - apex[0], m1[1] - apex[1]) ? -1 : 1;
  const k = Math.max(4, Math.round(n * th / Math.PI));
  const out = [];
  for (let i = 1; i < k; i++) out.push(at(a0 + dir * th * i / k));
  return out;
}
function dfSideMid(P, Q, ratio = 1) {
  const R = ratio || 1;
  const b = Number(P[3]) || 0;
  const mx = (P[0] + Q[0]) / 2, my = (P[1] + Q[1]) / 2;
  if (!b) return [mx, my];
  const dx = Q[0] - P[0], dy = (Q[1] - P[1]) / R;
  const c = Math.hypot(dx, dy) || 1;
  const s = b * (c / 2);
  return [mx + -dy / c * s, my + dx / c * s * R];
}
function dfFlatShape(pts, ratio = 1) {
  if (!Array.isArray(pts) || !pts.some((p) => p && Number(p[3]))) return pts;
  const R = ratio || 1;
  const r3 = (v) => Math.round(v * 1e3) / 1e3;
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const P = pts[i], Q = pts[(i + 1) % pts.length];
    const f = P[2] ? [1] : [];
    out.push([P[0], P[1], ...f]);
    for (const q of dfArcPts([P[0], P[1] / R], [Q[0], Q[1] / R], Number(P[3]) || 0)) out.push([r3(Math.min(100, Math.max(0, q[0]))), r3(Math.min(100, Math.max(0, q[1] * R))), ...f]);
  }
  return out;
}
function dfShapeArea(pts, ratio = 1) {
  const F = dfFlatShape(pts, ratio) || [];
  let A = 0;
  for (let i = 0; i < F.length; i++) {
    const P = F[i], Q = F[(i + 1) % F.length];
    A += P[0] * Q[1] - Q[0] * P[1];
  }
  return Math.abs(A) / 2;
}

var WS = "device_floorplan";
var VERSION = "0.15.2";
function kelvinRgb(k) {
  const t = Math.max(1e3, Math.min(12e3, k)) / 100;
  const c = (v) => Math.round(Math.max(0, Math.min(255, v)));
  const r = t <= 66 ? 255 : c(329.698727446 * Math.pow(t - 60, -0.1332047592));
  const g = t <= 66 ? c(99.4708025861 * Math.log(t) - 161.1195681661) : c(288.1221695283 * Math.pow(t - 60, -0.0755148492));
  const b = t >= 66 ? 255 : t <= 19 ? 0 : c(138.5177312231 * Math.log(t - 10) - 305.0447927307);
  return [r, g, b];
}
function lightCss(col) {
  if (!col || col === "auto") return null;
  if (col.startsWith("#")) return col;
  if (col.startsWith("k:")) return `rgb(${kelvinRgb(Number(col.slice(2)) || 3e3).join(",")})`;
  return null;
}
var DOCS = "https://johnkotrolos.github.io/ha-device-floorplan/";
var LS = "device_floorplan_";
var EPTS = { __energy_panel: ["Electrical panel", "Where your electrical panel / house meter is: every device's flow line goes here."], __energy_source: ["Solar", "Where your solar inverter is: the solar flow starts here."], __energy_battery: ["Battery", "Where your home battery is: the battery flow starts here."] };
var EPT_ICON = { __energy_panel: "mdi:flash", __energy_source: "mdi:solar-power-variant", __energy_battery: "mdi:home-battery" };
var STATIC = "/device_floorplan_static";
var BRANDS = "https://brands.home-assistant.io";
var CONN = {
  zigbee: { label: "Zigbee", short: "ZB", color: "#0891b2" },
  network: { label: "Wi-Fi / Ethernet", short: "Wi-Fi", color: "#2563eb" },
  bluetooth: { label: "Bluetooth", short: "BT", color: "#7c3aed" },
  matter: { label: "Matter / Thread", short: "Matter", color: "#0f766e" },
  zwave: { label: "Z-Wave", short: "Z-Wave", color: "#be185d" },
  other: { label: "Other / cloud", short: "Other", color: "#6b7280" }
};
var CONN_ORDER = ["zigbee", "network", "bluetooth", "matter", "zwave", "other"];
var APPL_KINDS = { washer: "Washing machine", dryer: "Dryer", dishwasher: "Dishwasher", oven: "Oven", fridge: "Fridge", coffee: "Coffee machine", air_purifier: "Air purifier", dehumidifier: "Dehumidifier", printer: "3D printer", vacuum: "Robot vacuum", mower: "Robot lawn mower", other: "Other appliance" };
var GROUPS = {
  lights: ["Lights", "mdi:lightbulb-outline"],
  plugs_switches: ["Switches & plugs", "mdi:power-socket-eu"],
  climate: ["Climate", "mdi:thermostat"],
  covers: ["Covers", "mdi:window-shutter"],
  contacts: ["Doors & windows", "mdi:door"],
  motion: ["Motion & presence", "mdi:motion-sensor"],
  security: ["Security", "mdi:shield-home-outline"],
  safety: ["Safety", "mdi:smoke-detector-variant"],
  cameras: ["Cameras", "mdi:cctv"],
  media: ["Media & screens", "mdi:television"],
  appliances: ["Appliances", "mdi:washing-machine"],
  moving: ["Moving things", "mdi:robot-vacuum"],
  sensors: ["Sensors", "mdi:thermometer"],
  energy: ["Energy", "mdi:lightning-bolt"],
  garden: ["Water & garden", "mdi:sprinkler-variant"],
  buttons: ["Controls", "mdi:gesture-tap-button"],
  network: ["Network & repeaters", "mdi:router-wireless"],
  computers: ["Computers & servers", "mdi:server"],
  helpers: ["Helpers & entities", "mdi:tune-variant"],
  other: ["Other", "mdi:devices"]
};
var PIC_LIB = {
  "Climate & air": ["ac-wall", "ac-ceiling-cassette", "fan-ceiling", "air-purifier", "humidifier", "radiator"],
  "Media & network": ["tv-wall", "tv-stand", "soundbar", "speaker-smart", "speaker", "projector", "streaming-box", "router", "access-point-ceiling", "hub-box", "nas", "server-mini", "pc-case", "ups"],
  Lights: ["light-ceiling", "light-pendant", "lamp-floor", "lamp-desk", "lamp-table"],
  "Kitchen & appliances": ["washing-machine", "dishwasher", "fridge", "cooktop", "range-hood", "coffee-machine", "kettle", "printer-3d", "printer-3d-filament-unit", "pet-feeder", "aquarium"],
  "Moving things": ["robot-vacuum", "robot-vacuum-white", "robot-vacuum-dock", "lawn-mower-robot", "car-sedan", "car-suv", "car-offroad", "car-pickup", "car-sedan-dashed", "car-suv-dashed", "motorcycle", "bicycle"],
  Security: ["camera-bullet", "camera-360", "smoke-detector"],
  Plants: ["plant-flowers", "plant-cactus"],
  Christmas: ["tree-green", "tree-green-small", "tree-decorated", "tree-decorated-small", "tree-white", "tree-white-small", "tree-white-decorated", "tree-white-decorated-small"],
  "Outside": ["solar-panels", "pool", "hot-tub", "grill", "plant-irrigation"]
};
var PIC_LOOKS = [["full", "Full picture"], ["faint", "Faint picture"], ["outline", "Outline"], ["dotted", "Dotted outline"], ["hidden", "Hidden"]];
var PIC_DEF = { on: "full", off: "faint", un: "dotted" };
var picName = (n) => n.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
async function tracePic(url) {
  const im = await new Promise((res, rej) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("Could not read that picture"));
    i.src = url;
  });
  const W = im.naturalWidth;
  const H = im.naturalHeight;
  const S = 160 / Math.max(W, H);
  const w = Math.max(8, Math.round(W * S));
  const h = Math.max(8, Math.round(H * S));
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext("2d");
  cx.drawImage(im, 0, 0, w, h);
  let px;
  try {
    px = cx.getImageData(0, 0, w, h).data;
  } catch (_e) {
    return { ar: W / H, outline: null };
  }
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 40;
  const pts = [];
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let last = 0;
    for (let r = 0; r < Math.hypot(w, h); r += 0.5) {
      if (solid(Math.round(w / 2 + dx * r), Math.round(h / 2 + dy * r))) last = r;
    }
    pts.push([+((w / 2 + dx * last) / w * 100).toFixed(1), +((h / 2 + dy * last) / h * 100).toFixed(1)]);
  }
  return { ar: +(W / H).toFixed(4), outline: pts };
}
var WHAT = [
  ["Lights", [["lights:light", "Light"], ["lights:", "Other light"]]],
  ["Power", [["plugs_switches:plug", "Switch / plug"], ["plugs_switches:strip", "Power strip"], ["plugs_switches:relay", "Relay module"], ["plugs_switches:", "Other power"]]],
  ["Climate", [["climate:ac", "AC / heater"], ["climate:fan", "Fan"], ["appliances:air_purifier", "Air purifier"], ["appliances:dehumidifier", "Dehumidifier"], ["climate:", "Other climate"]]],
  ["Doors & windows", [["contacts:door", "Door"], ["contacts:window", "Window"], ["covers:shutter", "Shutter / blind"], ["contacts:garage", "Garage door"], ["security:lock", "Lock"], ["contacts:", "Other door / window"]]],
  ["Sensors", [["motion:motion", "Motion / presence"], ["sensors:temp", "Temperature / humidity"], ["sensors:", "Other sensor"]]],
  ["Safety & security", [["security:alarm", "Alarm"], ["safety:smoke", "Smoke / leak"], ["cameras:camera", "Camera"], ["security:doorbell", "Doorbell"], ["security:", "Other safety / security"]]],
  ["Household appliances", [["appliances:washer", "Washing machine"], ["appliances:dryer", "Dryer"], ["appliances:dishwasher", "Dishwasher"], ["appliances:oven", "Oven"], ["appliances:fridge", "Fridge"], ["appliances:coffee", "Coffee machine"], ["appliances:other", "Other appliance"]]],
  ["Machines & robots", [["appliances:printer", "3D printer"], ["appliances:printer_part", "3D printer accessory"], ["appliances:vacuum", "Robot vacuum"], ["appliances:mower", "Robot lawn mower"], ["appliances:", "Other machine"]]],
  ["Media", [["media:tv", "TV / screen"], ["media:speaker", "Speaker"], ["media:", "Other media"]]],
  ["Network", [["network:router", "Router / repeater"], ["network:hub", "Hub / gateway"], ["network:bt_proxy", "Bluetooth proxy"], ["network:client", "Network client"], ["computers:", "Computer / server"], ["network:", "Other network"]]],
  ["Energy", [["energy:meter", "Meter"], ["energy:solar", "Solar"], ["energy:battery", "Battery"], ["energy:", "Other energy"]]],
  ["People & cars", [["moving:phone", "Phone / watch"], ["moving:car", "Car"], ["moving:", "Other (people & cars)"]]],
  ["Water & garden", [["garden:valve", "Irrigation / valve"], ["garden:plant", "Plant sensor"], ["garden:", "Other garden"]]],
  ["Controls", [["buttons:controller", "Controller"], ["buttons:panel", "Control panel"], ["buttons:remote", "Remote / button"], ["lights:wall_switch", "Wall switch"], ["buttons:", "Other control"]]],
  ["Other", [["helpers:service", "Software service"], ["helpers:room", "Room presence (software)"], ["helpers:", "Helper / entity"], ["other:", "Something else"]]]
];
var WHAT_LABEL = Object.fromEntries(WHAT.flatMap(([, o]) => o));
var WHAT_HEAD_ICON = {
  Lights: "mdi:lightbulb-outline",
  Power: "mdi:power-socket-eu",
  Climate: "mdi:thermostat",
  "Doors & windows": "mdi:door",
  Sensors: "mdi:motion-sensor",
  "Safety & security": "mdi:shield-home-outline",
  "Household appliances": "mdi:washing-machine",
  "Machines & robots": "mdi:robot-vacuum",
  Media: "mdi:television",
  Network: "mdi:router-wireless",
  Energy: "mdi:lightning-bolt-outline",
  "People & cars": "mdi:account-outline",
  "Water & garden": "mdi:sprinkler-variant",
  Controls: "mdi:light-switch",
  Other: "mdi:dots-horizontal-circle-outline"
};
var PRINTER_INTS = ["bambu_lab", "octoprint", "prusalink", "moonraker", "creality"];
var TIP_TEXT = {
  what: ["What is it?", `What this device is. It sets its icon, where it's listed, and what the dashboard shows for it. "Detected" is our guess from Home Assistant; pick another line if it's wrong.`, ""],
  approx: ["Approximate", "Placed automatically near its room. Drag it to the exact spot, or press Confirm position.", ""],
  height: ["Mounting height", "How high it is mounted in the room. AI assistants use it to know where things are; if you have devices on the same spot, defining their height will place the highest stacked on top of the list.", ""],
  box: ["Height of its box", "For a device whose radio or hub sits somewhere else than what it controls (e.g. an electric shutter on the window and the relay on the wall). Optional.", ""],
  snap: ["Snap to wall", "Moves the marker onto the nearest wall of its room.", ""],
  front: ["Bring to front / Send to back", "Several devices share this spot and not all of them have a mounting height. Choose which one is on top and gets the click. Give them all a height and the order follows the height.", ""],
  show: ["On the plan it shows", "An icon, a picture or a touch area all do the same job: they are the spot you tap on the card to control this device (tap, long press and the rest work the same). Pick the one that looks best on your plan.", ""],
  size: ["Size", "Relative to the width of the plan.", ""],
  tint: ["Tint", "Colours the picture with the chosen colour. Works best with a bright or white picture of your device.", ""],
  light: ["Light type", "The glow drawn on the card when the light is on, in the light's colour. None draws no glow.", ""],
  lamps: ["One light for the whole bond / per lamp", "One glow for the whole group, or a separate glow at each lamp.", ""],
  looks: ["Preview on the plan", 'Try how the picture looks when the device is On, Off or Unavailable. It only changes this preview: the device itself is not switched. What the card shows in each state is set under "How it looks on the card".', ""],
  inset: ["Outline inset", "Pulls the outline inwards, in % of the picture, so it follows the device instead of the picture's edge. Used by the Outline and Dotted outline looks and by the Sparkle highlight.", ""],
  hl: ["Highlight", "An extra effect on top of the On look, e.g. a glow or a spin while it's running.", ""],
  mobile: ["Picture on the Mobile card", "Used on the device tiles of the Mobile dashboard/card. Your floorplan always shows the plan picture or the icon.", ""],
  bond: ["Bond", "Several devices shown as one marker. A tap opens the tap target; each device keeps working on its own in Home Assistant.", "bonds"],
  devsugg: ["Device suggestions", "Device Identification reads what HA already knows about your devices and works out what each one really is, so setting up your real devices in Device Floorplan is easier. Nothing changes until you accept.\n\nIt also corrects the older detection, which relied on a device's leading entity. A tablet whose leading entity was its camera was listed under Cameras, and an NSPanel whose leading entity was a relay was listed under Switches & plugs. Now the tablet is a Control panel, and so is the NSPanel, with its relays, buttons and display.\n\nAutomatic bond suggestions. Devices that together make up one appliance can become a bond. A dryer in HA is often a smart plug (power use, running state through your automations) and a door sensor. Bonded, they show as one device on your floorplan: the Dryer. Each part can still have its own marker for the Network and Health overlays, set in the Device Inspector.", ""],
  samedevice: ["Same device", "One physical device that Home Assistant lists twice, found by its MAC address (an ESP32's Wi-Fi device and its Bluetooth side, a camera also seen by the router). It shows as one marker and every overlay gets the values it needs from either entry. Separate it if it's wrong.", ""],
  split: ["Split", "For a device that controls something elsewhere (e.g. a relay switching a light in another room). The light gets its own marker where it shines; the device stays where it is.", "split"],
  dashsrc: ["Look and settings from", "Copies its overlays, look, rooms and people from one of your Floorplan cards. The plans come from above.", ""],
  skip: ["Skip", "Leaves it off the plan. Nothing changes in Home Assistant; Restore brings it back.", ""],
  rooms: ["Rooms", "Drag each room onto the plan and drop it in the middle of that room, or click a room and then the plan. To move a pin, drag the room's name on the plan. Click a placed room to see its shape highlighted. Rooms that are not on this plan: hide them with the eye button.", ""],
  inclusion: ["Device inclusion", "Choose which kinds of devices go on your list. The rest is skipped: nothing is deleted or changed in Home Assistant, and every skipped device can be restored from the Device Explorer (More \u2192 Skipped). Devices already on a plan are never skipped here.", ""],
  legend: ["Legend", "The ring colour is the connection (or the status). A double ring: a device with two connections. A dashed ring: placed automatically, an approximate spot; drag it to where it really is. Click a chip to show only those; hover it to see them on the plan.", ""],
  measure: ["Measurements", "Click the start and end of something you know on the plan, then type its real length. Drag the ends of a line to adjust it. One horizontal and one vertical measurement give the scale.", ""],
  glue: ["Glue Rooms", "Overlapping Rooms meet on one line, so they are properly connected; gaps stay walls. An edge the overlap covers completely moves onto the other Room's edge, otherwise both meet in the middle. The orange strips on the plan show where; click one to go there.", ""],
  place: ["Device Explorer", "All the devices of this plan. The tabs choose what you see; Type and Connection narrow it. Click a device, then the plan \u2014 or drag it there. Placed devices show a green \u2713, approximate ones a dashed amber ring.", ""],
  loose: ["Entity without a device", "Home Assistant has this entity without a device around it. It is placed directly on the plan, and the card shows it at this spot.", ""],
  splitpart: ["Part of a split device", "The device stays where its hardware is; this part sits where it acts (e.g. the light a relay switches).", "split"],
  zha: ["ZHA group", "These devices are one group in Zigbee Home Automation. Bond them to show them as one marker.", "bonds"],
  hlcard: ["Highlight", "An extra effect on top of the On look while the picture is On, e.g. a glow or a spin while it's running. To follow something else (a car charging, a washer running), pick it in the card: Edit markers \u2192 Live \u2192 Highlight when.", ""],
  pool: ["Light on the card", "The card draws a soft light pool here when the light is on, in the light's colour, kept inside its room.", ""],
  phvalue: ["Phantom value", "Motion: detected if any device detects it. Doors and windows: open if any is open. Numbers: the value you pick below. The card can show it with its own popup and graph.", "phantoms"]
};
var AS_CAT = { light: "lights", switch: "plugs_switches", fan: "climate" };
var CAT_AS = { lights: "light", plugs_switches: "switch", climate: "fan" };
var STATUSES = [
  ["unplaced", "To place"],
  ["approx", "Approximate"],
  ["placed", "Confirmed"],
  ["elsewhere", "On another floor"],
  ["new", "New"],
  ["skipped", "Skipped"]
];
var RESTART_MSG = "Device Floorplan was updated. Restart Home Assistant to finish the update.";
var RELOAD_MSG = "Device Floorplan was updated. Reload this page to finish the update.";
var errText = (e) => (e && e.code === "unknown_command" ? RESTART_MSG : null) || e && (e.message || e.code) || (typeof e === "string" || typeof e === "number" ? String(e) : "Connection to Home Assistant was lost.");
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function airGeom(c, ratio) {
  const rad = (d) => d * Math.PI / 180;
  const dir = [Math.cos(rad(c.a ?? 90)), Math.sin(rad(c.a ?? 90))];
  let e1, e2;
  if (c.x1 != null && c.x2 != null) {
    e1 = [c.x1, c.y1 / ratio];
    e2 = [c.x2, c.y2 / ratio];
  } else {
    const L = c.L || 4;
    const u = [-dir[1], dir[0]];
    const m = [c.x, c.y / ratio];
    e1 = [m[0] - u[0] * L / 2, m[1] - u[1] * L / 2];
    e2 = [m[0] + u[0] * L / 2, m[1] + u[1] * L / 2];
  }
  const dx = e2[0] - e1[0], dy = e2[1] - e1[1];
  const len = Math.hypot(dx, dy) || 0.01;
  let n = [-dy / len, dx / len];
  if (n[0] * dir[0] + n[1] * dir[1] < 0) n = [-n[0], -n[1]];
  const h = rad(Math.max(10, Math.min(60, (c.s ?? 60) / 2)));
  const mid = [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2];
  const d0 = len / 2 / Math.tan(h);
  const apex = [mid[0] - n[0] * d0, mid[1] - n[1] * d0];
  const R = d0 + Math.max(0.5, c.r || 10);
  const th = Math.atan2(n[1], n[0]);
  const far = (sg) => [apex[0] + Math.cos(th + sg * h) * (R / Math.cos(h)), apex[1] + Math.sin(th + sg * h) * (R / Math.cos(h))];
  const P = (q) => [q[0], q[1] * ratio];
  const f1 = far(-1), f2 = far(1);
  return { e1: P(e1), e2: P(e2), f1: P(f1), f2: P(f2), mid: P(mid), tip: P([mid[0] + n[0] * (R - d0), mid[1] + n[1] * (R - d0)]), apex: P(apex), d0, R, th: th * 180 / Math.PI, h: h * 180 / Math.PI, n };
}
function screenPoly(x, y, x2, y2, r, a, ratio, tx, ty) {
  const Y = (v) => v / ratio;
  const dx = x2 - x, dy = Y(y2) - Y(y);
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  let nx = -uy, ny = ux;
  const mx = (x + x2) / 2, my = (Y(y) + Y(y2)) / 2;
  if (tx != null && ty != null && (tx - mx) * nx + (Y(ty) - my) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const sp = Math.tan(Math.max(0, Math.min(60, a ?? 20)) * Math.PI / 180) * r;
  const P = [[x, Y(y)], [x2, Y(y2)], [x2 + nx * r + ux * sp, Y(y2) + ny * r + uy * sp], [x + nx * r - ux * sp, Y(y) + ny * r - uy * sp]];
  return { pts: P.map(([px, py]) => [px, py * ratio]), from: [mx, my * ratio], to: [mx + nx * r, (my + ny * r) * ratio] };
}
var clone = (o) => JSON.parse(JSON.stringify(o ?? null));
function lsGet(key, dflt) {
  try {
    const v = window.localStorage.getItem(LS + key);
    return v === null ? dflt : JSON.parse(v);
  } catch (_e) {
    return dflt;
  }
}
function lsSet(key, val) {
  try {
    window.localStorage.setItem(LS + key, JSON.stringify(val));
  } catch (_e) {
  }
}
var SVG = {
  robot: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="8.5" r="2"/><path d="M7 15.5h10"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
  locate: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  pin: '<svg viewBox="0 0 24 24" class="fill"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z"/></svg>',
  glue: '<svg viewBox="0 0 24 24"><path d="M3 5h8v14H3zM13 5h8v14h-8M11 9h2M11 15h2"/></svg>',
  magnet: '<svg viewBox="0 0 24 24"><path d="M6 3v9a6 6 0 0 0 12 0V3M6 3h4v9a2 2 0 0 0 4 0V3h4M6 7h4M14 7h4"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
  skip: '<svg viewBox="0 0 24 24"><path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-10-8-10-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 10 8 10 8a18 18 0 0 1-2.2 3.2M1 1l22 22"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M7 17L17 7M8 7h9v9"/></svg>',
  image: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
  okring: '<svg viewBox="0 0 24 24" class="okring"><circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.7 2.7L16 9.6"/></svg>',
  undo2: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 4.5v4.6h4.6"/></svg>',
  redo2: '<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M20 4.5v4.6h-4.6"/></svg>',
  okcircle: '<svg viewBox="0 0 24 24" class="fill"><circle cx="12" cy="12" r="11" fill="var(--df-ok)"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dots: '<svg viewBox="0 0 24 24" class="fill"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
  panel: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M15 4.5v15"/><path d="M15 5.5h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3z" fill="currentColor" fill-opacity=".18" stroke="none"/></svg>',
  layers: '<svg viewBox="0 0 24 24"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/></svg>',
  dash: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  ha: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  newdash: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 9v6M9 12h6"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M6.5 10H11V2.5M13 13h4.5"/></svg>'
};
var _signed =  new Map();
async function signUrl(hass, url) {
  if (!url || !url.startsWith("/api/")) return url;
  const hit = _signed.get(url);
  if (hit && hit.until > Date.now()) return hit.path;
  const res = await hass.callWS({ type: "auth/sign_path", path: url, expires: 24 * 3600 });
  _signed.set(url, { path: res.path, until: Date.now() + 23 * 3600 * 1e3 });
  return res.path;
}
function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1e3);
}
var REC_TIP = "All categories except Media and Other \xB7 all connections and integrations \xB7 all automatic exclusions on. Only changes the choices here: nothing is applied until you press Apply / Continue.";
var STYLE = `
/* 0.14.9.11: ONE layer order for the editor. Use these, never a bare number. */
:host { --z-side:20; --z-toast:40; --z-modal:50; --z-menu:60; --z-tip:70; --z-intro:80; }
:host { display:block; height:100%; color: var(--primary-text-color); background: var(--primary-background-color);
  font-family: var(--paper-font-body1_-_font-family, Roboto, system-ui, sans-serif);
  --df-primary: var(--primary-color, #03a9f4); --df-card: var(--card-background-color, #fff);
  --df-div: var(--divider-color, #e0e3e7); --df-sec: var(--secondary-text-color, #5f6368);
  --df-tint: color-mix(in srgb, var(--df-primary) 12%, var(--df-card));
  --df-ok: var(--success-color, #2e7d32); --df-warn: var(--warning-color, #d97706);
  --df-ok-tint: color-mix(in srgb, var(--df-ok) 12%, var(--df-card));
  --df-hover: color-mix(in srgb, var(--primary-text-color) 5%, transparent);
  /* 0.15 #4: ONE colour per device status, everywhere (markers, legend, Explorer, Inspector). Amber = attention. */
  --st-todo: var(--df-primary); --st-ok: var(--df-ok); --st-ap: var(--df-warn); --st-else: #64748b; --st-skip: var(--df-sec);
  /* 0.15.2: Device parts = slate (#607d8b; lighter on dark themes), never the room palette, the bond blue or red. */
  --df-parts: color-mix(in srgb, #607d8b 78%, var(--primary-text-color)); }
* { box-sizing: border-box; }
button { font: inherit; color: inherit; }
svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; flex: none; }
svg.fill { fill: currentColor; stroke: none; }
.app { height: 100vh; height: 100dvh; display: flex; flex-direction: column; overflow: hidden; }
header { display:flex; flex-wrap:nowrap; align-items:center; gap: 8px 16px; padding: 8px 12px 8px 4px; background: var(--app-header-background-color, var(--df-card)); color: var(--app-header-text-color, var(--primary-text-color)); border-bottom: 1px solid var(--df-div); }
header h1 { margin:0; font-size: 20px; font-weight: 400; white-space: nowrap; }
header h1 .ver { font-size: 12px; color: var(--df-sec); font-weight: 400; margin-left: 4px; }
.menu-btn { width:40px; height:40px; border:0; background:transparent; border-radius:50%; cursor:pointer; display:flex; align-items:center; justify-content:center; }
.tabs { display:flex; gap:4px; flex-wrap:nowrap; align-items:center; flex:1 1 auto; min-width:0; overflow-x:auto; overflow-y:hidden; scrollbar-width:none; padding:4px 24px 4px 0; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent); }
.tabs::-webkit-scrollbar { display:none; }
/* 0.14.9.13: two rows when the tabs don't fit (measured in _fitHeader); \u2304 = all plans, only when even that row is cut. */
header .tabsall { display:none; }
header.two { flex-wrap:wrap; row-gap:4px; }
header.two .tabs { order:10; flex:1 1 calc(100% - 48px); padding-left:8px; border-top:1px solid var(--df-div); padding-top:6px; }
header.two .tabsall { order:11; }
header.cut .tabsall { display:flex; }
.tabs > * { flex:none; }

.tab { border:0; background:transparent; border-radius:8px; padding:7px 12px; cursor:pointer; font-size:14px; display:inline-flex; align-items:center; gap:6px; line-height:20px; }
.tab.on { background: var(--df-tint); color: var(--df-primary); font-weight:500; }
.tab small { color: var(--df-sec); margin-left:-2px; font-size: 11px; }
.tab.new { border: 1px dashed var(--df-div); }
.hdr-right { margin-left:auto; display:flex; align-items:center; gap:8px; flex:none; white-space:nowrap; }
.iconbtn { width:38px; height:38px; border:0; background:transparent; border-radius:8px; display:flex; align-items:center; justify-content:center; cursor:pointer; color: var(--primary-text-color); }
.iconbtn:hover { background: var(--df-hover); }
.iconbtn[disabled] { opacity: .35; cursor: default; }
.save { font-size: 13px; color: var(--df-ok); padding: 0 6px; white-space:nowrap; display:inline-grid; justify-items:end; }
.save > span { grid-area: 1 / 1; }
.save .svk { visibility: hidden; }
.save.busy { color: var(--df-sec); }
.save.err { color: var(--error-color, #b3261e); }
.toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding: 8px 16px; background: var(--df-card); border-bottom: 1px solid var(--df-div); }
.toolbar .guidelink { margin-left:auto; --mdc-icon-size:22px; color: var(--df-sec); }
.toolbar .guidelink.on { color: var(--df-primary); background:transparent; }
.stepsep { align-self:center; color: var(--df-sec); opacity:.6; font-size:16px; padding:0 2px; }
.autobtn ha-icon { --mdc-icon-size:18px; display:flex; }
.toolbar .btn svg, .acts .btn svg { width:18px; height:18px; fill:none; stroke: currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
.steps { display:flex; gap:4px; background: var(--primary-background-color); border-radius:10px; padding:4px; flex-wrap:wrap; }
.step { display:flex; align-items:center; gap:8px; border:0; background:transparent; border-radius:7px; padding:7px 12px; font-size:14px; cursor:pointer; }
.step.on { background: var(--df-card); color: var(--df-primary); font-weight:500; box-shadow: 0 1px 3px rgba(0,0,0,.15); }
.step[disabled] { opacity:.4; cursor:not-allowed; }
.num { width:20px; height:20px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; background: var(--df-div); color: var(--primary-text-color); }
.step.on .num { background: var(--df-primary); color:#fff; }
.num.done { background: var(--df-ok) !important; color:#fff !important; }
/* 0.14.9.14: one status style: icon + text on one line, no background. */
.stat { display:inline-flex; align-items:center; gap:6px; font-size:13px; font-weight:500; white-space:nowrap; color: var(--df-sec); }
.stat svg, .stat .stati { width:16px; height:16px; flex:none; }
.stat svg.okring { fill:none; stroke: currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }
.stat .stati { border-radius:50%; border:2px solid currentColor; box-sizing:border-box; display:inline-flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; }
.stat.ok { color: var(--df-ok); } .stat.warn { color:#b45309; } .stat.tp { color: var(--st-todo); }
.grabbed { display:inline-flex; align-items:center; gap:12px; min-height:36px; }
.placing { display:flex; align-items:center; gap:10px; font-size:13px; color:#fff; background: var(--df-primary); border-radius:8px; padding:5px 6px 5px 12px; }
.placing button { border:0; background:#fff; color: var(--df-primary); border-radius:6px; padding:5px 10px; font-size:12px; font-weight:500; cursor:pointer; }
.placing label { display:flex; align-items:center; gap:4px; font-size:12px; }
.guide { display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px; margin: 8px 0 0 16px; /* 0.15 #14: the plan area's side spacing */ padding:8px 12px; border-radius:12px; background: color-mix(in srgb, var(--df-primary) 8%, var(--df-card)); border:1px solid color-mix(in srgb, var(--df-primary) 25%, transparent); }
.guide.open { align-items:flex-start; padding:10px 14px; }
.guide .guidetog { margin-left:auto; color: var(--df-primary); }
.guide .badge { width:28px; height:28px; border-radius:50%; background: var(--df-primary); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px; flex:none; }
.guide .badge.done { background: var(--df-ok); }
.guide .txt { flex: 1 1 360px; min-width:0; display:flex; flex-direction:column; gap:3px; }
.guide .t1 { font-size:14px; font-weight:500; }
.guide .t2 { font-size:13px; line-height:1.45; }
.guide .t3 { font-size:12px; line-height:1.4; color: var(--df-sec); }
.guide .acts { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.btn { border:1px solid var(--df-div); background: var(--df-card); border-radius:8px; padding:7px 12px; font-size:13px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; }
.btn:hover { background: var(--df-hover); }
.btn.primary { border:0; background: var(--df-primary); color:#fff; font-weight:500; }
.btn.ok { border:0; background: var(--df-ok); color:#fff; font-weight:500; }
.btn.danger { color: var(--error-color, #b3261e); }
.btn.outline { border-color: var(--df-primary); color: var(--df-primary); font-weight:500; }
.link { border:0; background:transparent; color: var(--df-primary); font-size:13px; cursor:pointer; padding:4px; text-decoration: underline; }
.body { flex:1; min-height:0; display:flex; gap:12px; padding-right:16px; }
.lcol { flex:1; min-width:0; min-height:0; display:flex; flex-direction:column; }
main { flex:1; min-height:0; display:flex; gap:12px; padding:12px 0 12px 16px; overflow:hidden; }
.sidecol { flex: 0 0 360px; min-width:0; min-height:0; display:flex; flex-direction:column; gap:10px; margin: 12px 0; overflow-y:auto; overscroll-behavior:contain; }
.sidecol > .side { flex: none; overflow: visible; }
.imgtip { font-size:12px; line-height:1.4; color: var(--df-sec); padding:8px 10px; border-radius:8px; background: var(--primary-background-color); }
.imgtip.warn { background: color-mix(in srgb, var(--df-warn) 12%, var(--df-card)); color: var(--primary-text-color); }
.frstage { position:relative; flex: none; width: min(100%, calc(var(--sh, 45vh) * var(--ar, 1.6))); aspect-ratio: var(--ar, 1.6); margin: 0 auto; background: repeating-conic-gradient(#0000000d 0 25%, transparent 0 50%) 0 0 / 16px 16px; border-radius:10px; overflow:hidden; user-select:none; touch-action:none; }
.frstage img { position:absolute; object-fit:fill; pointer-events:none; }
.frstage .dz { position:absolute; inset:0; transform-origin:0 0; }
.frstage .dzctl { position:absolute; right:8px; bottom:8px; z-index:5; display:flex; align-items:center; gap:2px; padding:3px; border-radius:10px; background: color-mix(in srgb, var(--df-card, #1f2125) 88%, transparent); box-shadow:0 1px 6px rgba(0,0,0,.3); }
.frstage .dzctl button { border:0; background:transparent; color: var(--primary-text-color); font: inherit; font-size:15px; min-width:28px; height:28px; border-radius:7px; cursor:pointer; }
.frstage .dzctl button:hover { background: rgba(127,127,127,.18); }
.frstage .dzctl span { font-size:12px; min-width:40px; text-align:center; color: var(--df-sec); }
.frstage .frbox { position:absolute; outline: 2px solid var(--df-primary); box-shadow: 0 0 0 9999px rgba(0,0,0,.18); pointer-events:none; }
.frstage .frl { position:absolute; z-index:2; }
.frstage .frl.v { top:0; bottom:0; width:16px; margin-left:-8px; cursor:ew-resize; background: linear-gradient(90deg, transparent 7px, var(--df-primary) 7px, var(--df-primary) 9px, transparent 9px); }
.frstage .frl.h { left:0; right:0; height:16px; margin-top:-8px; cursor:ns-resize; background: linear-gradient(0deg, transparent 7px, var(--df-primary) 7px, var(--df-primary) 9px, transparent 9px); }
.alstage img { position:absolute; object-fit:fill; }
.rbstage { cursor: move; --sh: 46vh; }
.rbstage #rbdraw { position:absolute; inset:0; pointer-events:none; }
.rbsvg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
.rbsvg polygon { fill: rgba(33,150,243,.14); stroke:#2196f3; stroke-width:1.5; vector-effect: non-scaling-stroke; }
.rbsvg polyline { fill:none; stroke:#2196f3; stroke-width:1.5; opacity:.6; vector-effect: non-scaling-stroke; }
.rbname { position:absolute; transform: translate(-50%,-50%); font-size:11px; line-height:1.5; padding:0 6px; border-radius:8px; background: rgba(33,150,243,.88); color:#fff; white-space:nowrap; }
.rbdot { position:absolute; transform: translate(-50%,-50%); width:16px; height:16px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:10px; box-shadow: 0 1px 3px rgba(0,0,0,.4); }
.rbdot.dock { background:#fff; color:#f9a825; }
.rbdot.bot { background:#2196f3; border:2px solid #fff; }
.rbp { margin:0 0 8px; color: var(--df-sec); font-size:13px; }
.rbpace { margin:10px 0 0; font-size:13px; } .rbpace summary { cursor:pointer; color: var(--df-sec); } .rbprow { display:flex; align-items:center; gap:8px; margin:4px 0; } .rbprow span { flex:1; } .rbprow select { min-width:150px; }
.rbempty { margin:16px 0; color: var(--df-sec); }
.rbbar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:0 0 12px; }
.rbchip { display:flex; align-items:center; gap:8px; padding:6px 12px 6px 8px; border-radius:12px; border:1px solid var(--df-border, rgba(0,0,0,.15)); background:none; color:inherit; font:inherit; cursor:pointer; text-align:left; }
.rbchip svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:1.8; }
.rbchip small { display:block; font-size:11px; color: var(--df-sec); }
.rbchip.on { border-color: var(--df-primary); background: var(--df-tint); }
.rbadd { padding:8px 10px; border-radius:12px; font:inherit; }
.rbframe { position:absolute; border:1.5px dashed #2196f3; pointer-events:none; }
.rbh { position:absolute; transform: translate(-50%,-50%); pointer-events:auto; background:#fff; border:2px solid #2196f3; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
.rbh.c { width:12px; height:12px; border-radius:3px; }
.rbh.e { width:10px; height:10px; border-radius:50%; }
.rbrow { display:flex; gap:12px; flex-wrap:wrap; } .rbrow label.f { flex:1 1 220px; }
.rbtools { display:flex; flex-wrap:wrap; gap:6px; align-items:center; margin:8px 0 0; } .rbtools .btn { padding:6px 10px; } .rbpic { display:flex; align-items:center; gap:8px; font-size:13px; color: var(--df-sec); margin-left:8px; } .rbpic input { width:110px; }
.alstage .alref { opacity:.45; filter: grayscale(.6); pointer-events:none; }
.alstage .alimg { opacity:.72; cursor:move; outline: 2px solid var(--df-primary); pointer-events:auto; }
.siteang { min-width:44px; text-align:center; font-variant-numeric: tabular-nums; }
/* 0.15 Property wizard: one dialog, the editor's stepper, cards and rows in the 4/8/12/16 rhythm. */
.propsteps { width:fit-content; margin:0 0 4px; }
.propbody { display:flex; flex-direction:column; gap:12px; }
.prolead { margin:0; font-size:14px; line-height:1.5; }
.proph { margin:4px 0 0; font-size:15px; font-weight:500; }
.propopts { display:grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap:12px; }
.propopt { display:flex; flex-direction:column; gap:8px; text-align:left; padding:16px; border:1px solid var(--df-div); border-radius:12px; background: var(--df-card); color: var(--primary-text-color); font: inherit; font-size:13px; line-height:1.45; cursor:pointer; }
.propopt.on { border:2px solid var(--df-primary); padding:15px; }
.propopt[disabled] { opacity:.55; cursor:not-allowed; }
.propopt b { font-size:16px; font-weight:500; }
.propopt small { color: var(--df-sec); font-size:13px; }
.propopt .pok { font-size:11px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color: var(--df-primary); }
.propopt .soon { align-self:flex-start; font-size:11px; font-weight:500; color: var(--df-sec); border:1px solid var(--df-div); border-radius:999px; padding:2px 8px; }
.proptiles { display:grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap:8px; }
.proptile { position:relative; display:flex; flex-direction:column; gap:4px; text-align:left; padding:8px; border:1px solid var(--df-div); border-radius:12px; background: var(--df-card); color: var(--primary-text-color); font: inherit; cursor:pointer; }
.proptile.on { border:2px solid var(--df-primary); padding:7px; }
.proptile .ptimg { position:relative; display:block; height:110px; border-radius:8px; overflow:hidden; background: var(--primary-background-color); }
.proptile .ptimg img { width:100%; height:100%; object-fit:cover; display:block; }
.proptile .ptok { position:absolute; top:6px; right:6px; width:22px; height:22px; border-radius:50%; background: var(--df-primary); color:#fff; display:flex; align-items:center; justify-content:center; --mdc-icon-size:16px; }
.propchosen { display:flex; align-items:center; gap:12px; padding:8px; border:1px solid var(--df-div); border-radius:12px; }
.propchosen .ptimg { width:96px; height:56px; border-radius:8px; overflow:hidden; flex:none; background: var(--primary-background-color); }
.propchosen .ptimg img { width:100%; height:100%; object-fit:cover; display:block; }
.propchosen small { display:block; font-size:12px; color: var(--df-sec); }
.proptile b { font-size:14px; font-weight:500; margin-top:4px; }
.proptile small { font-size:12px; color: var(--df-sec); }
.propinfo { margin-top:12px; }
.contbar { display:flex; align-items:center; gap:8px; padding:8px 12px; border:1px solid var(--df-div); border-radius:10px; font-size:13px; --mdc-icon-size:18px; }
.contbar span { flex:1; }
.propopts.two { grid-template-columns: repeat(2, minmax(0,1fr)); }
.propopt.pstart { gap:4px; padding:12px; } .propopt.pstart .pdraw { height:60px; } .propopt.pstart.on { padding:11px; background: var(--df-tint); }
.pohd { display:flex; align-items:center; justify-content:space-between; }
.pradio { width:18px; height:18px; border-radius:50%; border:2px solid var(--df-div); display:flex; align-items:center; justify-content:center; --mdc-icon-size:12px; color:#fff; }
.pradio.on { border-color: var(--df-primary); background: var(--df-primary); }
.pdraw { width:100%; height:72px; margin:4px 0; display:block; }
.propopt.pstart b { font-size:14px; } .propopt.pstart small { font-size:12px; }
.propopt.pstart q { font-style:italic; color: var(--df-sec); font-size:12px; line-height:1.4; quotes:"\u201C" "\u201D"; margin-top:4px; }
.potodo { display:flex; flex-direction:column; gap:2px; border-top:1px solid var(--df-div); padding-top:6px; margin-top:auto; font-size:12px; line-height:1.4; }
.potodo .ash { color: var(--df-primary); }
.pbenh { font-weight:600; margin-top:4px; }
.pbens { display:grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap:12px; }
.pben { display:flex; flex-direction:column; gap:2px; font-size:12px; line-height:1.4; } .pben .pdraw { height:64px; margin:0 0 4px; } .pben b { font-size:13px; font-weight:500; } .pben small { color: var(--df-sec); font-size:12px; }
.propopt.pmk { cursor:pointer; }
.propopt.pmk .proprow { gap:12px; }
.propopt.pmk label.btn { align-self:flex-start; cursor:pointer; }
.hstage { cursor:crosshair; }
.hstage .hhd { position:absolute; width:12px; height:12px; margin:-6px; background: var(--df-card); border:2px solid var(--df-primary); border-radius:3px; box-sizing:border-box; }
.hhd.tl { left:0; top:0; cursor:nwse-resize; } .hhd.t { left:50%; top:0; cursor:ns-resize; } .hhd.tr { left:100%; top:0; cursor:nesw-resize; } .hhd.r { left:100%; top:50%; cursor:ew-resize; }
.hhd.br { left:100%; top:100%; cursor:nwse-resize; } .hhd.b { left:50%; top:100%; cursor:ns-resize; } .hhd.bl { left:0; top:100%; cursor:nesw-resize; } .hhd.l { left:0; top:50%; cursor:ew-resize; }
.hrooms { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; overflow:visible; }
.hrm { fill: color-mix(in srgb, var(--df-sec) 10%, transparent); stroke: var(--df-sec); stroke-width:1.5; vector-effect:non-scaling-stroke; opacity:.6; }
.hrm.in { fill: color-mix(in srgb, var(--df-primary) 22%, transparent); stroke: var(--df-primary); opacity:1; } .hrm.x { fill: color-mix(in srgb, var(--df-warn) 25%, transparent); stroke: var(--df-warn); stroke-width:2; opacity:1; }
.hrm.pin { stroke-width:2; } .hrm.fade, .hrl.fade { opacity:.15; }
.hrl { position:absolute; transform:translate(-50%,-50%); font-size:11px; font-weight:600; padding:1px 5px; border-radius:6px; background: color-mix(in srgb, var(--df-card) 80%, transparent); pointer-events:none; white-space:nowrap; }
.hrooms.hion .hrm:not(.hi) { opacity:.15; } .hrm.hi { stroke-width:3; opacity:1; }
.hxpanel { display:flex; flex-direction:column; gap:6px; border:1px solid var(--df-div); border-radius:12px; padding:12px; background: var(--df-card); }
.hxhd { display:flex; align-items:center; justify-content:space-between; gap:8px; font-weight:600; } .hxst { font-size:12px; color: var(--df-warn); } .hxst.ok { color: var(--df-ok); }
.hxpanel .fhelp { margin:0; }
.hxrow { display:flex; align-items:center; gap:8px; padding:6px 0; border-top:1px solid var(--df-div); font-size:13px; --mdc-icon-size:18px; } .hxrow .hxn { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hxrow.open .hxn { color: var(--df-warn); } .hxrow ha-icon { color: var(--df-ok); } .hxrow.open ha-icon { color: var(--df-warn); }
.hxseg { display:inline-flex; background: color-mix(in srgb, var(--df-sec) 12%, transparent); border-radius:999px; padding:2px; }
.hxseg button { border:0; background:none; color: var(--df-sec); font: inherit; font-size:12px; padding:3px 10px; border-radius:999px; cursor:pointer; max-width:96px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hxseg button.on { background: var(--df-card); color: var(--df-primary); font-weight:600; box-shadow:0 1px 3px rgba(0,0,0,.18); }
.hxfoot { margin:0; font-size:12px; color: var(--df-warn); border-top:1px solid var(--df-div); padding-top:6px; }
.hprevw { display:flex; flex-direction:column; align-items:center; gap:4px; }
.hprev { position:relative; overflow:hidden; border-radius:8px; border:1px solid var(--df-div); background: var(--df-card); }
.hprev img { position:absolute; left:50%; top:50%; max-width:none; }
.dshd { font-weight:600; } .dsopt { align-items:flex-start; } .dsopt .dsic { --mdc-icon-size:20px; color: var(--df-primary); flex:none; margin-top:2px; }
.dsfollow { display:flex; align-items:center; gap:4px; color: var(--df-primary) !important; --mdc-icon-size:14px; margin-top:4px; }
.dslist { display:flex; flex-direction:column; gap:8px; border:1px solid var(--df-div); border-radius:12px; padding:10px 12px; }
.dsgrp { display:flex; flex-direction:column; gap:4px; } .dsflat { display:flex; flex-wrap:wrap; gap:6px 14px; margin-top:4px; }
.dsrow { display:flex; align-items:center; gap:8px; font-size:14px; --mdc-icon-size:18px; } .dsrow ha-icon { color: var(--df-sec); }
.hcnts { display:flex; gap:6px; flex-wrap:wrap; } .hcnt .hdot { width:8px; height:8px; border-radius:50%; background: var(--df-sec); } .hcnt.in .hdot, .hcnt.in .cnt { background: var(--df-primary); } .hcnt.x .hdot, .hcnt.x .cnt { background: var(--df-warn); } .hcnt.out .cnt { background: var(--df-sec); }
.hctl { display:flex; align-items:flex-end; gap:16px; flex-wrap:wrap; } .hfields { display:flex; gap:8px; flex:1; min-width:280px; } .hfields .f { flex:1; }
.hstage .hbox { position:absolute; border:2px solid var(--df-primary); background: color-mix(in srgb, var(--df-primary) 14%, transparent); box-shadow:0 0 0 9999px rgba(0,0,0,.22); cursor:move; }
.pachoice.propman { border:1px solid var(--df-div); border-radius:12px; padding:12px; margin-bottom:8px; }
.pachoice.propman.on { border-color: var(--df-primary); }
.pachoice.propman small + small { margin-top:4px; }
.propmap { height:180px; border-radius:var(--df-r,8px); overflow:hidden; margin:12px 0 4px; }
.propmap > * { display:block; height:100%; }
.pasum { display:flex; gap:16px; flex-wrap:wrap; font-size:13px; margin:8px 0 12px; }
.pasum .ok b { color: var(--success-color, #2e7d32); }
.pasum .warn b { color: var(--warning-color, #e65100); }
.pacards { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:12px; }
.pacard { border:1px solid var(--divider-color); border-radius:var(--df-r,8px); padding:8px 12px; }
.pacard.conflict { border-color: var(--warning-color, #e65100); }
.pacard .pach { display:flex; align-items:center; gap:8px; margin-bottom:4px; --mdc-icon-size:20px; }
.pacard .pach small { display:block; color:var(--secondary-text-color); font-size:12px; }
.pacard ul { list-style:none; margin:0; padding:0; font-size:13px; }
.pacard li { display:flex; align-items:center; gap:4px; padding:2px 0; --mdc-icon-size:16px; }
.paok { color: var(--success-color, #2e7d32); }
.pawarn { color: var(--warning-color, #e65100); --mdc-icon-size:18px; }
.paconf { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:12px; }
.pachoice { display:flex; gap:8px; align-items:flex-start; padding:4px 0; cursor:pointer; }
.pachoice small { display:block; color:var(--secondary-text-color); font-size:12px; }
.proph ha-icon { margin-right:4px; vertical-align:-3px; }
.proprow { display:flex; align-items:center; gap:8px; font-size:14px; line-height:1.45; }
.proparea { display:flex; align-items:center; gap:12px; padding:8px 12px; border-top:1px solid var(--df-div); font-size:14px; }
.proparea:first-child { border-top:0; }
.proparea .pan { min-width:160px; font-weight:500; }
.proparea .pap { display:flex; gap:16px; flex-wrap:wrap; color: var(--df-sec); }
.proparea.dup { background: color-mix(in srgb, var(--st-ap) 6%, transparent); }
.proparea .pach { display:inline-flex; align-items:center; gap:6px; color: var(--primary-text-color); cursor:pointer; }
.proparea .pach small { color: var(--df-sec); font-size:12px; }
.ptl { color: var(--df-sec); font-size:13px; }
.ptl { margin:0; padding-left:48px; display:flex; flex-direction:column; gap:4px; }
@media (max-width: 760px) { .propopts, .pbens { grid-template-columns: 1fr; } .proptiles { grid-template-columns: repeat(2, minmax(0,1fr)); } }
.sreset { display:inline-flex; align-items:center; gap:4px; color: var(--df-sec); --mdc-icon-size:15px; } .sreset:hover { color: var(--df-primary); }
.alrow { display:flex; align-items:center; gap:8px; flex-wrap:wrap; } .alrow .btn { --mdc-icon-size:16px; }
.frvals { display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin-top:8px; font-size:13px; }
.gluebox { margin: 12px 14px 0; padding:10px 12px; border-radius:10px; background: var(--df-tint); font-size:12px; color: var(--df-sec); display:flex; flex-direction:column; gap:4px; }
.gluebox.ok { color: var(--df-ok, #43a047); }
.gluebox.warn { background: color-mix(in srgb, var(--df-warn) 12%, var(--df-card)); }
.glstrip { fill: #f59e0b; fill-opacity:.45; stroke:#d97706; stroke-width:2; stroke-dasharray: 5 3; }
.glstrip.focus { fill-opacity:.75; stroke-width:3; }
.glline { stroke:#16a34a; stroke-width:4; stroke-linecap:round; animation: glfade 4s ease-out forwards; }
@keyframes glfade { 0%, 60% { opacity:1; } 100% { opacity:.25; } }
.app:has([data-act="glue"]:hover) .glstrip { animation: glpulse .9s ease-in-out infinite alternate; }
@keyframes glpulse { from { fill-opacity:.25; } to { fill-opacity:.85; } }
.gluepair { text-align:left; font-size:12px; padding:2px 0; }
.gluebar { display:flex; align-items:center; gap:8px; font-size:13px; padding: 4px 6px 4px 12px; border-radius: 18px; background: var(--df-tint); }
.gluebox b { color: var(--primary-text-color); }
.gluebox .acts { display:flex; gap:8px; justify-content:flex-end; }
.selcard { flex:none; background: var(--df-card); border:1.5px solid var(--df-primary); border-radius:12px; overflow:hidden; }
.selcard > .details { margin:0; padding: 12px 14px; border:0; border-radius:0; background: transparent; }
/* 0.15 step 1: the inspector shell */
.selcard { border:1px solid var(--df-div); overflow:clip; }
.selcard > .details.insp { padding:0; gap:0; }
.insp .ihd { padding:12px 14px 12px; display:flex; flex-direction:column; gap:8px; border-bottom:1px solid var(--df-div); position:sticky; top:0; z-index:3; background: var(--df-card); }
.insp .ihd .back { font-size:12px; }
.insp .iico { width:40px; height:40px; border-radius:10px; background: color-mix(in srgb, var(--df-sec) 12%, transparent); display:flex; align-items:center; justify-content:center; flex:none; --mdc-icon-size:22px; }
.insp .ihd .nm { font-size:16px; font-weight:600; }
.insp .ichips { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
/* 0.15.2 Inspector header v2 */
.insp .roomchip { display:inline-flex; align-items:center; gap:5px; padding:2px 9px 2px 6px; border-radius:999px; border:1px solid color-mix(in srgb, var(--rc) 55%, var(--df-div)); background: color-mix(in srgb, var(--rc) 14%, var(--df-card)); color: var(--primary-text-color); font:inherit; font-size:12px; cursor:pointer; }
.insp .roomchip ha-icon { --mdc-icon-size:15px; color: var(--rc); }
.insp .roomchip.on { box-shadow: 0 0 0 2px var(--rc); }
.insp .ibrand { font-size:12px; color: var(--df-sec); }
.insp .ictx { flex-basis:100%; font-size:12.5px; color: var(--df-sec); }
.insp .whatchip { margin-left:6px; padding:1px 8px; border-radius:999px; border:1px solid var(--df-div); background: var(--df-hover); color: var(--df-sec); font:inherit; font-size:11.5px; cursor:pointer; vertical-align:middle; }
.insp .nm + .whatchip, .insp .nmin + .whatchip { margin-top:4px; }
.insp .ilabel { margin:10px 2px 2px; font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); }
.insp .isec.prtsec .isi ha-icon { color: var(--df-parts); }
.insp .prt { display:flex; align-items:center; gap:10px; padding:6px 0; border-bottom:1px solid var(--df-div); }
.insp .prt .pico { --mdc-icon-size:18px; color: var(--df-parts); flex:none; }
.insp .prt .pmain { flex:1; min-width:0; display:flex; flex-direction:column; }
.insp .prt .pnm { font-size:13px; font-weight:500; display:flex; align-items:center; gap:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.insp .prt .pmain small { font-size:12px; color: var(--df-sec); }
.insp .ren { --mdc-icon-size:15px; color: var(--primary-color); padding:0 2px !important; min-height:0; }
.insp .prt .pok { --mdc-icon-size:16px; color: var(--success-color, #43a047); flex:none; }
.insp .prt .pdot { width:9px; height:9px; border-radius:50%; background: var(--warning-color, #ffa000); flex:none; margin:0 3px; }
.insp .prt .link { font-size:12.5px; }
.insp .pmore { font-size:12.5px; margin-top:4px; }
.insp .pfoot { display:flex; align-items:center; gap:8px; margin-top:8px; }
.insp .pfoot .link { display:inline-flex; align-items:center; gap:4px; --mdc-icon-size:16px; font-size:12.5px; }
.insp .pfoot .link:not(.on)[data-act="partsconn"] { color: var(--df-sec); }
.insp .pmenu { display:flex; justify-content:flex-end; margin-top:4px; }
/* 0.15.4 device identification */
.insp .iddot, .idline .iddot { display:inline-block; width:7px; height:7px; border-radius:50%; background: var(--df-primary); margin-right:5px; vertical-align:1px; flex:none; }
.insp .idline { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px; font-size:12.5px; color: var(--df-sec); }
.insp .idline b { color: var(--primary-text-color); font-weight:600; }
.insp .idline .link { font-size:12.5px; padding:0 2px; }
.insp .idline.quiet { margin-top:2px; }
.insp .idwhy { margin-top:6px; padding:8px 10px; border:1px solid var(--df-div); border-radius:10px; background: var(--df-card); font-size:12.5px; display:flex; flex-direction:column; gap:3px; }
.insp .idwh { display:flex; align-items:center; gap:8px; margin-bottom:2px; }
.idconf { font-size:11px; padding:1px 7px; border-radius:999px; }
.idconf.ok { color: var(--df-ok); background: var(--df-ok-tint); }
.idconf.warn { color: var(--df-warn); background: color-mix(in srgb, var(--df-warn) 12%, var(--df-card)); }
.idconf.off { color: var(--df-sec); background: var(--df-hover); }
.insp .idr { display:flex; align-items:center; gap:6px; --mdc-icon-size:14px; }
.insp .idr ha-icon { color: var(--df-ok); }
.insp .idfx { color: var(--df-sec); margin-top:2px; }
.insp .idft { display:flex; align-items:center; gap:6px; margin-top:4px; color: var(--df-sec); font-size:12px; --mdc-icon-size:14px; }
/* 0.15.7: the suggestions banner: same width as "N new devices", Review aligned, \u2715 inside (in the banners' right gutter) */
/* (doubled class names: an older .newbar rule further down has the same weight) */
button.newbar[data-act="shownew"], .newbar.idbanner { position:relative; padding:8px 34px 8px 10px; }
.newbar.idbanner { margin-top:6px; }
.newbar.idbanner .idmain { flex:1; display:flex; align-items:center; gap:8px; border:0; background:transparent; color:inherit; font:inherit; text-align:left; cursor:pointer; padding:0; --mdc-icon-size:20px; }
.newbar.idbanner .idico { color: var(--df-primary); --mdc-icon-size:18px; width:20px; flex:none; display:flex; justify-content:center; }
.newbar.idbanner .idx { position:absolute; right:6px; top:50%; transform:translateY(-50%); }
.ipop.long { width:420px; max-width:90vw; }
/* 0.15.8: Advanced \u2192 Identification (the review's row reused) */
.insp .idblock { display:flex; flex-direction:column; gap:6px; padding:8px 0; border-top:1px solid var(--df-div); }
.insp .idbh { font-weight:600; }
.insp .idnow { display:flex; align-items:baseline; gap:8px; font-size:13px; }
.insp .idnow > span, .insp .idsugh { color: var(--df-sec); font-size:12.5px; min-width:64px; }
.insp .idnow small { color: var(--df-sec); }
.insp .idrow2.insp2 { border-bottom:0; padding:2px 0; }
.insp .idres { display:flex; align-items:center; gap:4px; font-size:12.5px; color: var(--df-sec); }
.insp .idres svg { width:14px; height:14px; color: var(--df-ok); }
.insp button.newbar.insb { width:100%; margin:6px 0 2px; }
.insp .idblock.flash { animation: idflash 1.4s ease-out; border-radius:8px; }
@keyframes idflash { 0%, 40% { background: color-mix(in srgb, var(--df-primary) 18%, transparent); } 100% { background: transparent; } }
/* 0.15.9: the review row in the narrow Inspector: change + pill, chips, then the actions on their own line */
.insp .idrow2.insp2 .idn { display:flex; flex-direction:column; gap:4px; }
.insp .idrow2.insp2 .idt { display:contents; }
.insp .idrow2.insp2 .idnm { order:1; }
.insp .idrow2.insp2 > .idn > small { order:0; }
.insp .idrow2.insp2 .idchips { order:2; }
.insp .idrow2.insp2 .idacts { order:3; margin-left:0; }
.insp .idrow2.insp2 .idwhy2 { order:4; }
.idwhy2 .idr.alt ha-icon { color: var(--df-sec); }
.insp .onwall { display:inline-flex; align-items:center; gap:4px; color: var(--df-ok); font-size:12.5px; }
.insp .onwall svg { width:14px; height:14px; }
.idex { display:flex; flex-direction:column; gap:4px; margin-top:10px; padding-top:8px; border-top:1px solid var(--df-div); }
.ipop .idex b { display:inline; margin:0; font-size:inherit; }
.ipop .idex .idexh { font-weight:600; font-size:13px; }
.idex .idrow2 { border-bottom:0; padding:6px 0; }
.idexrow { display:block; opacity:.7; pointer-events:none; } /* the real review row, as an example: greyed, inert */
.idexl { font-size:12.5px; color: var(--df-sec); }
.idlist { display:flex; flex-direction:column; max-height:55vh; overflow:auto; }
/* 0.15.6 review device identification (two sections) */
.idhead { display:flex; align-items:flex-start; gap:10px; --mdc-icon-size:22px; }
.idhead > ha-icon { color: var(--df-primary); margin-top:2px; }
.idhead > span { flex:1; min-width:0; display:flex; flex-direction:column; }
.idhead h2 { margin:0; }
.idhead small { color: var(--df-sec); font-size:12.5px; }
.idtitle { display:flex; align-items:center; gap:6px; }
.idsec2 { border-bottom:0; }
.idsech2 { position:sticky; top:0; background: var(--df-card, var(--card-background-color)); z-index:1; padding:4px 0; }
.idrow2 .idt { justify-content:space-between; }
.idrow2 .idnm { display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0; }
.idrow2 .idacts { display:flex; align-items:center; gap:10px; flex:none; margin-left:auto; }
.idrow2 .idkeepb { padding:3px 10px; font-size:12.5px; min-height:0; height:auto; }
@media (max-width: 520px) { .idrow2 .idt { display:contents; } .idrow2 .idacts { order:99; margin-left:0; } }
.idfils { display:flex; flex-wrap:wrap; gap:6px; margin:10px 0 4px; }
.idfil { border:1px solid var(--df-div); background: var(--df-card); color: var(--primary-text-color); border-radius:999px; padding:3px 10px; font-size:12.5px; cursor:pointer; }
.idfil.on { background: color-mix(in srgb, var(--df-primary) 14%, var(--df-card)); border-color: var(--df-primary); color: var(--df-primary); }
.idsec { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); margin:12px 0 2px; font-weight:600; }
.idsech { margin:0 0 4px; }
.idgh { font-size:12.5px; font-weight:600; margin:8px 0 0; color: var(--primary-text-color); }
.idgh span { color: var(--df-sec); font-weight:400; }
.idrow2 { display:flex; align-items:flex-start; gap:10px; padding:9px 0; border-bottom:1px solid var(--df-div); }
.idrow2 .idck { padding-top:2px; }
.idrow2 .idck input { width:18px; height:18px; accent-color: var(--df-primary); cursor:pointer; }
.idicons { display:flex; align-items:center; gap:3px; color: var(--df-sec); --mdc-icon-size:18px; padding-top:1px; }
.idicons .to { color: var(--df-primary); }
.idrow2 .idn { flex:1; min-width:0; display:flex; flex-direction:column; gap:3px; }
.idrow2 .idt { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.idrow2 small { color: var(--df-sec); font-size:12.5px; }
.idrow2 small b { color: var(--primary-text-color); font-weight:600; }
.idchips, .idmems { display:flex; flex-wrap:wrap; gap:5px; }
.idchip { font-size:11.5px; padding:1px 8px; border-radius:999px; background: var(--df-hover); color: var(--df-sec); }
.idchip.amber { color: var(--df-warn); background: color-mix(in srgb, var(--df-warn) 12%, var(--df-card)); }
.idmem { display:inline-flex; align-items:center; gap:4px; font-size:12.5px; padding:2px 8px; border:1px solid var(--df-div); border-radius:8px; --mdc-icon-size:15px; }
.idmem ha-icon { color: var(--df-sec); }
.idacts { display:flex; gap:12px; }
.idacts .link { padding:0; font-size:12.5px; }
.idwhy2 { display:flex; flex-direction:column; gap:3px; padding:6px 8px; border-radius:8px; background: var(--df-hover); font-size:12.5px; }
.idwhy2 .idr { display:flex; align-items:center; gap:6px; --mdc-icon-size:14px; }
.idwhy2 .idr ha-icon { color: var(--df-ok); flex:none; }
.idwhy2 .link { align-self:flex-start; padding:0; font-size:12px; }
.idconfirm { display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; margin-top:10px; padding:10px 12px; border-radius:10px; border:1px solid var(--df-primary); background: color-mix(in srgb, var(--df-primary) 8%, var(--df-card)); font-size:13px; }
.idconfirm > span:not(.idcfa) { color: var(--df-sec); flex:1 1 220px; }
.idcfa { display:flex; gap:8px; margin-left:auto; }
.idfoot { align-items:center; }
.idfoot .idn2 { color: var(--df-sec); font-size:12.5px; }
.idrow { display:flex; align-items:center; gap:10px; padding:8px 0; border-bottom:1px solid var(--df-div); }
.idrow .idn { flex:1; min-width:0; display:flex; flex-direction:column; }
.idrow .idn small { color: var(--df-sec); font-size:12px; }
.idrow .idn small.idfx { color: var(--df-primary); }
.insp .whatchip .wpen { --mdc-icon-size:14px; color: var(--primary-color); margin-left:4px; vertical-align:-2px; }
.insp .cby { border:1px solid var(--df-div); border-left:3px solid var(--df-parts); border-radius:10px; padding:8px 10px; display:flex; flex-direction:column; gap:6px; }
.insp .cbyh { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); }
.insp .cbyr { display:flex; align-items:center; gap:8px; }
.insp .cbyn { flex:1; min-width:0; display:flex; flex-direction:column; }
.insp .cbyn small { color: var(--df-sec); }
.insp .cby .link { align-self:flex-start; padding:0; }
.insp .ichip { font-size:11.5px; padding:2px 8px; border-radius:999px; background: color-mix(in srgb, var(--df-sec) 12%, transparent); color: var(--df-sec); white-space:nowrap; }
.insp .ichipw { display:inline-flex; align-items:center; gap:4px; white-space:nowrap; }
.insp .ichip.ok { background: color-mix(in srgb, var(--df-ok, #43a047) 16%, transparent); color: var(--df-ok, #2e7d32); }
.insp .ichip.ap { background: transparent; border:1px dashed var(--st-ap); color: var(--st-ap); }
.insp .ichip.tp { background: color-mix(in srgb, var(--st-todo) 14%, transparent); color: var(--st-todo); }
.insp .ichip.el { background: color-mix(in srgb, var(--st-else) 14%, transparent); color: var(--st-else); }
.insp .iwhat { display:flex; align-items:center; gap:8px; font-size:12.5px; color: var(--df-sec); }
.insp .iwhat > span { white-space:nowrap; display:flex; align-items:center; gap:4px; }
.insp .iwhat select { flex:1; min-width:0; }
.insp .ihint { font-size:12px; color: var(--df-sec); }
.insp .ibody { padding:10px 12px 12px; display:flex; flex-direction:column; gap:8px; }
.insp .isec { border:1px solid var(--df-div); border-radius:12px; background: var(--df-card); }
.insp .ish { width:100%; display:flex; align-items:center; gap:10px; padding:8px 10px; border:0; background:transparent; color: inherit; font: inherit; text-align:left; cursor:pointer; border-radius:11px; }
.insp .ish:hover { background: color-mix(in srgb, var(--df-primary) 6%, transparent); }
.insp .ish:focus-visible { outline:2px solid var(--df-primary); outline-offset:-2px; }
.insp .isi { width:30px; height:30px; border-radius:8px; background: color-mix(in srgb, var(--df-primary) 12%, transparent); color: var(--df-primary); display:flex; align-items:center; justify-content:center; flex:none; --mdc-icon-size:18px; }
.insp .ist { flex:1; min-width:0; display:flex; flex-direction:column; }
.insp .ist b { font-size:14px; font-weight:600; }
.insp .ist small { font-size:12px; color: var(--df-sec); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.insp .ichev { color: var(--df-sec); display:flex; }
.insp .ichev svg { width:16px; height:16px; transition: transform .15s; }
.insp .isec.open { border-color: color-mix(in srgb, var(--df-primary) 50%, var(--df-div)); }
.insp .isec.open .ish { background: color-mix(in srgb, var(--df-primary) 8%, transparent); border-radius:11px 11px 0 0; }
.insp .isec.open .ichev svg { transform: rotate(180deg); }
.insp .isec.amber .isi { background: color-mix(in srgb, #f59e0b 18%, transparent); color:#d48806; }
.insp .isec.amber.open { border-color: color-mix(in srgb, #f59e0b 60%, var(--df-div)); }
.insp .isec.amber.open .ish { background: color-mix(in srgb, #f59e0b 12%, transparent); }
.insp .isb { padding:10px 12px 12px; display:flex; flex-direction:column; gap:10px; }
.insp .isb > .lsec { border:0; background:transparent; padding:0; }
.insp .isb > .lsec > .lh { display:none; }
.insp .isb > .lsec.opn, .insp .isb > .lsec.air { border:0; background:transparent; padding:0; }
.insp .iacts { display:flex; flex-wrap:wrap; gap:6px; }
.insp .iacts select { width:auto; flex:1; min-width:120px; }
/* 0.15 step 2: section contents */
.insp .rowl { font-size:12.5px; font-weight:600; color: var(--primary-text-color); display:inline-flex; align-items:center; gap:4px; }
.insp .irow { display:flex; align-items:center; gap:8px; justify-content:space-between; font-size:12.5px; }
.insp .itiles { display:flex; gap:8px; }
.insp .itile { flex:1; min-width:0; display:flex; flex-direction:column; align-items:center; gap:5px; padding:8px 4px 7px; border:1px solid var(--df-div); border-radius:10px; background: var(--df-card); color: inherit; font: inherit; font-size:12px; cursor:pointer; }
.insp .itile:hover { border-color: color-mix(in srgb, var(--df-primary) 50%, var(--df-div)); }
.insp .itile.on { border:2px solid var(--df-primary); padding:7px 3px 6px; background: color-mix(in srgb, var(--df-primary) 7%, var(--df-card)); font-weight:600; }
.insp .itpv { width:48px; height:48px; border-radius:9px; background: color-mix(in srgb, var(--df-sec) 10%, transparent); display:flex; align-items:center; justify-content:center; overflow:hidden; --mdc-icon-size:26px; position:relative; }
.insp .itpv img { width:86%; height:86%; object-fit:contain; }
.insp .itplus { font-size:20px; color: var(--df-sec); }
.insp .ittouch { width:34px; height:22px; border:2px dashed #f0a020; border-radius:3px; }
.insp .iseg { display:flex; border:1px solid var(--df-div); border-radius:8px; overflow:hidden; }
.insp .iseg button { flex:1; border:0; border-right:1px solid var(--df-div); border-radius:0; background: var(--df-card); color: inherit; font: inherit; font-size:12.5px; padding:6px 4px; cursor:pointer; min-width:0; }
.insp .iseg button:last-child { border-right:0; }
.insp .iseg button.on { background: var(--df-primary); color:#fff; }
.insp .ithree { display:flex; gap:6px; }
.insp .ithree > label { flex:1; min-width:0; }
.insp .iswitch { display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:600; cursor:pointer; }
.insp .note.amber { background: color-mix(in srgb, #f59e0b 14%, var(--df-card)); }
.insp .lclr span { font-size:12px; color: var(--df-sec); min-width:56px; text-align:right; }
.insp .ift { border-top:1px solid var(--df-div); padding:10px 12px; display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
header h1 { display:flex; align-items:center; gap:8px; }
header h1 .logo { width:28px; height:28px; }
.plancard { flex: 1 1 auto; min-width:0; min-height:0; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:8px; }
.canvas { position:relative; flex:1 1 0; min-height:220px; background: var(--primary-background-color); border-radius:8px; overflow:hidden; }
.viewport { position:absolute; left:50%; top:50%; transform: translate(-50%, -50%); overflow:hidden; touch-action:none; user-select:none; -webkit-user-select:none; }
/* test12 (#16): a tall plan zoomed in grows to the canvas width and scrolls up / down. */
.vscroll { position:absolute; inset:0; overflow:hidden; }
.vscroll.grown { overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; }
.vscroll.grown > .viewport { position:relative; left:auto; top:auto; transform:none; margin:4px auto; }
.viewport.cross { cursor: crosshair; }
.stage { position:absolute; inset:0; transform-origin:0 0; }
.stage img { position:absolute; inset:0; width:100%; height:100%; display:block; pointer-events:none; }
.stage svg.ov { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; overflow:visible; }
.layer { position:absolute; inset:0; pointer-events:none; }
.stage .houseov { position:absolute; pointer-events:none; }
.stage .houseov img { opacity:.45; }
.stage .houseov i { position:absolute; width:6px; height:6px; margin:-3px 0 0 -3px; border-radius:50%; background: var(--df-primary); opacity:.6; }
.stage .houseov i.up { background:transparent; border:1.5px solid var(--df-primary); }
.mk { position:absolute; width:40px; height:40px; margin:-20px 0 0 -20px; padding:0; border:0; background:transparent; display:flex; align-items:center; justify-content:center; cursor:grab; pointer-events:auto; touch-action:none; }
.mk .ring { width:28px; height:28px; border-radius:50%; background: var(--df-card); display:flex; align-items:center; justify-content:center; border: 2.5px solid var(--c1); box-shadow: 0 1px 3px rgba(0,0,0,.25); --mdc-icon-size: 16px; color: var(--primary-text-color); }
.mk.two .ring { box-shadow: 0 0 0 2px var(--df-card), 0 0 0 4px var(--c2); }
.mk.approx .ring { border-style: dashed; }
.mk.sel .ring { outline: 3px solid var(--df-primary); outline-offset: 4px; }
.mk .tip.multi { white-space:nowrap; text-align:left; line-height:1.35; }
.mk .tip { position:absolute; bottom:38px; left:50%; transform:translateX(-50%); white-space:nowrap; background: rgba(28,28,28,.92); color:#fff; font-size:12px; padding:4px 8px; border-radius:6px; opacity:0; pointer-events:none; transition: opacity .12s; }
.mk:hover .tip, .mk.sel .tip, .names-always .mk .tip { opacity:1; }
.names-off .mk:not(:hover):not(.sel) .tip { opacity:0; }
.mk:hover, .mk.sel { z-index: 5; }
.mk .count { position:absolute; top:0; right:0; min-width:18px; height:18px; border-radius:9px; background: var(--df-primary); color:#fff; font-size:11px; font-weight:500; display:flex; align-items:center; justify-content:center; border:2px solid var(--df-card); }
.mk.flash::after { content:''; position:absolute; left:50%; top:50%; width:28px; height:28px; margin:-14px 0 0 -14px; border-radius:50%; animation: pulse 1.2s ease-out 4; pointer-events:none; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--df-primary) 60%, transparent); } 100% { box-shadow: 0 0 0 22px transparent; } }
.mk.dragging { cursor: grabbing; z-index: 6; pointer-events:none; }
.mk .count.bondc { background: var(--df-ok); }
.mk .count.stk { background: #6b7280; }
.mk.approx::before { content:''; position:absolute; left:50%; top:50%; width:44px; height:44px; margin:-22px 0 0 -22px; border-radius:50%; background: radial-gradient(circle, rgba(245,158,11,.6) 45%, rgba(245,158,11,0) 70%); pointer-events:none; }
.mk.droptgt { z-index: 7; }
.mk.droptgt .ring { transform: scale(1.45); transition: transform .15s; box-shadow: 0 0 0 4px var(--df-card), 0 0 0 7px var(--df-primary); }
.mk.droptgt .tip { opacity:1; background: var(--df-primary); }
.mk.ph { width:48px; height:48px; margin:-24px 0 0 -24px; }
.mk.ph .ring { width:36px; height:36px; background: var(--primary-text-color); color: var(--df-card); border:2px dashed var(--df-card); outline: 2px dashed var(--primary-text-color); outline-offset: 1px; --mdc-icon-size: 22px; }
.mk.ph.sel .ring { outline: 3px solid var(--df-primary); outline-offset: 4px; }
.mk.ph.empty .ring { animation: phglow 1.6s ease-in-out infinite; }
@keyframes phglow { 0%,100% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--df-primary) 50%, transparent); } 50% { box-shadow: 0 0 0 10px color-mix(in srgb, var(--df-primary) 15%, transparent); } }
.mk .count.phc { background: var(--primary-text-color); color: var(--df-card); }
.stackpop { position:absolute; transform: translate(-50%, 26px); background: var(--df-card); color: var(--primary-text-color); border:1px solid var(--df-div); border-radius:10px; box-shadow:0 6px 18px rgba(0,0,0,.25); padding:6px; display:flex; flex-direction:column; gap:2px; min-width:200px; pointer-events:auto; z-index:9; font-size:13px; }
.stackpop.up { transform: translate(-50%, calc(-100% - 26px)); }
.stackpop .sh { font-size:11px; color: var(--df-sec); padding:2px 6px 4px; display:flex; align-items:center; position:sticky; top:-6px; background: var(--df-card); z-index:1; }
.stackpop { overflow-y:auto; overscroll-behavior:contain; }
:host(.stackon) .mk .tip { opacity:0 !important; }
.stackpop .sh button { margin-left:auto; }
.stackpop .si { display:flex; align-items:center; gap:8px; border:0; background:transparent; padding:6px; border-radius:8px; cursor:pointer; font: inherit; color: inherit; text-align:left; }
.stackpop .si:hover { background: var(--df-hover); }
.stackpop .si .ico { --mdc-icon-size:16px; display:flex; }
.details .bh { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.details .bcount { background: var(--df-ok); color:#fff; border-radius:9px; font-size:11px; font-weight:600; padding:1px 7px; }
.details .bcount.ph { background: var(--primary-text-color); color: var(--df-card); }
.details .mems { display:flex; flex-direction:column; gap:2px; }
.details .aprow { font-size:13px; padding:2px 0; } /* bond member placed apart (Network, Health) */
.details .mem { display:flex; align-items:center; gap:8px; padding:4px 2px; border-radius:8px; }
.details .mem .cring { width:22px; height:22px; border-radius:50%; border:2px solid var(--c1); display:flex; align-items:center; justify-content:center; --mdc-icon-size:13px; flex:none; background: var(--df-card); }
.details .mem .link { padding:0; text-align:left; flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.details .mem .mst { font-size:12px; color: var(--df-sec); white-space:nowrap; }
.details .mem .small { width:24px; height:24px; }
.details input.nmin { font: inherit; font-size:15px; font-weight:500; border:1px solid transparent; border-radius:6px; padding:2px 4px; margin-left:-4px; width:100%; background:transparent; color: inherit; box-sizing:border-box; }
.details input.nmin:hover, .details input.nmin:focus { border-color: var(--df-div); background: var(--df-card); outline:none; }
.details .more { display:flex; flex-direction:column; gap:10px; border-top:1px dashed var(--df-div); padding-top:10px; }
.details .back { align-self:flex-start; padding:0; font-size:12px; }
.details label.fl { font-size:12px; color: var(--df-sec); display:flex; flex-direction:column; gap:4px; }
.itipw { position:relative; display:inline-flex; vertical-align:middle; }
.itip { width:18px; height:18px; border-radius:50%; border:1px solid var(--df-sec); background:transparent; color: var(--df-sec); font: italic 600 11px/1 Georgia, serif; cursor:pointer; padding:0; display:inline-flex; align-items:center; justify-content:center; }
.itip.on, .itip:hover { border-color: var(--df-primary); color: var(--df-primary); }
.ipop { position:fixed; top:-999px; left:-999px; width:260px; z-index:var(--z-tip); background: var(--df-card); color: var(--primary-text-color); border:1px solid var(--df-div); border-radius:10px; box-shadow:0 8px 24px rgba(0,0,0,.22); padding:10px 12px; font-size:12.5px; line-height:1.45; font-style:normal; font-weight:400; text-align:left; white-space:normal; }
.ipop b { display:block; font-size:13px; margin-bottom:4px; }
.ipop .ipb { white-space: pre-line; }
.ipop a { color: var(--df-primary); }
.ipop .x { position:absolute; top:4px; right:4px; border:0; background:transparent; color: var(--df-sec); cursor:pointer; font-size:13px; }
.ovctl.layerctl { display:flex; gap:6px; align-items:flex-start; }
.pici { position:absolute; pointer-events:none; z-index:2; opacity:.92; }
.spinbox { position:relative; display:block; width:160px; max-width:100%; border-radius:8px; background: repeating-conic-gradient(rgba(127,127,127,.18) 0 25%, transparent 0 50%) 0 0/16px 16px; cursor:crosshair; touch-action:none; overflow:hidden; }
.spinbox img { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; pointer-events:none; }
.spinbox .spinpt { position:absolute; width:18px; height:18px; margin:-9px 0 0 -9px; border-radius:50%; border:2px solid #f59e0b; background: rgba(245,158,11,.25); box-shadow: 0 0 0 1px rgba(0,0,0,.5); pointer-events:none; }
.spinbox .spinpt::before, .spinbox .spinpt::after { content:""; position:absolute; background:#f59e0b; }
.spinbox .spinpt::before { left:7px; top:-6px; width:2px; height:26px; }
.spinbox .spinpt::after { top:7px; left:-6px; height:2px; width:26px; }
.lnight { position:absolute; pointer-events:none; z-index:2; }
/* 0.14.9.8: with the night preview on, what you work with stays above the night (pictures stay under it, as on the card) */
:where(.layer.nightp) > .mk, :where(.layer) > svg.lwork { z-index:3; }
svg.lwork { position:absolute; pointer-events:none; overflow:visible; background:none; border:0; padding:0; stroke:none; fill:none; } .lnight.g1 { mix-blend-mode: soft-light; } .lnight.g2 { mix-blend-mode: screen; }
svg.lfx { position:absolute; pointer-events:none; z-index:2; overflow:visible; background:none; border:0; padding:0; stroke:none; stroke-width:0; fill:none; } /* not the icon style (svg { stroke\u2026 }) */
.pici img, .pict img { width:100%; height:100%; display:block; object-fit:contain; }
.pici .ptint, .pict .ptint { position:absolute; inset:0; mix-blend-mode:multiply; -webkit-mask-size:100% 100%; mask-size:100% 100%; -webkit-mask-repeat:no-repeat; mask-repeat:no-repeat; pointer-events:none; }
.pict { position:relative; display:inline-flex; align-items:center; justify-content:center; width:44px; height:44px; border-radius:8px; background:var(--df-bg2, rgba(127,127,127,.08)); overflow:hidden; flex:none; }
.pict .ptint { -webkit-mask-size:contain; mask-size:contain; -webkit-mask-position:center; mask-position:center; }
.picprev { display:flex; align-items:center; gap:8px; }
.pgwrap { display:flex; flex-direction:column; gap:6px; max-height:340px; overflow:auto; padding:6px; border:1px solid var(--df-line, rgba(127,127,127,.25)); border-radius:10px; }
.pgh { font-size:13px; font-weight:700; color:var(--df-text, var(--primary-text-color)); margin-top:8px; } /* 0.13.1: group names stand out from picture names */
.pgrid { display:grid; grid-template-columns:repeat(auto-fill, minmax(72px, 1fr)); gap:6px; }
.ptile { position:relative; display:flex; flex-direction:column; align-items:center; gap:3px; padding:6px 4px; border:1px solid transparent; border-radius:8px; background:none; cursor:pointer; font:inherit; color:inherit; }
.ptile:hover { background: rgba(127,127,127,.08); }
.ptile.on { border-color: var(--df-accent, #03a9f4); }
.ptile .pl { font-size:11px; line-height:1.2; text-align:center; }
.ptile .pdel { position:absolute; top:2px; right:4px; font-size:14px; line-height:1; color:var(--df-sec); }
.pici.sel { outline: 2px dashed #f59e0b; outline-offset:2px; }
.pici.pr { opacity:1; }
.pici.fade, .pici.pr.fade { opacity:.2; } /* As.mk.fade */
.lfx g.xmas.fade { opacity:.2; }
.pici.pr .pic { pointer-events:none; cursor:default; }
.pvsw { display:flex; gap:4px; flex-wrap:wrap; }
.pvsw.iseg { gap:0; flex-wrap:nowrap; }
.pvsw button { flex:1; min-width:60px; border:1px solid var(--df-line, rgba(0,0,0,.2)); background:transparent; color:inherit; border-radius:6px; padding:4px 6px; font:inherit; font-size:12px; cursor:pointer; }
.pvsw button.on { background: var(--primary-color, #03a9f4); color:#fff; border-color: var(--primary-color, #03a9f4); }
.tza { position:absolute; box-sizing:border-box; border:2px dashed #f59e0b; background: rgba(245,158,11,.12); border-radius:6px; pointer-events:none; z-index:5; }
.lhd { position:absolute; width:14px; height:14px; margin:-7px 0 0 -7px; border-radius:50%; background:#f59e0b; border:2px solid #fff; box-shadow:0 1px 4px rgba(0,0,0,.4); cursor:grab; pointer-events:auto; touch-action:none; z-index:6; }
.details .layerpop > * { flex:none; }
.lsec { display:flex; flex-direction:column; gap:6px; border:1px solid color-mix(in srgb, #f59e0b 45%, transparent); background: color-mix(in srgb, #f59e0b 8%, var(--df-card)); border-radius:10px; padding:8px 10px; }
.details .lsec .lh { display:flex; align-items:center; gap:6px; font-size:13px; font-weight:500; }
.details .lsec .lh small { font-weight:400; color: var(--df-sec); margin-left:auto; }
.details .lchips { display:flex; flex-wrap:wrap; gap:4px; }
.details .lchips button { border:1px solid var(--df-div); background: var(--df-card); color: inherit; border-radius:14px; padding:3px 10px; font: inherit; font-size:12px; cursor:pointer; }
.details .lchips button.on { border-color:#f59e0b; background: color-mix(in srgb, #f59e0b 22%, var(--df-card)); font-weight:500; }
.details .lsz { display:flex; gap:8px; align-items:center; font-size:12px; color: var(--df-sec); flex-wrap:wrap; }
.details .lsz input { width:64px; font: inherit; font-size:13px; border:1px solid var(--df-div); border-radius:6px; padding:4px 6px; background: var(--df-card); color: var(--primary-text-color); }
.ovbtn ha-icon { --mdc-icon-size: 22px; display:flex; }
.ovbtn.on { background: var(--df-tint); color: var(--df-primary); border-color: var(--df-primary); }
.mk.bond .ring { box-shadow: 0 0 0 2px var(--df-card), 0 0 0 4px var(--c1); }
.lvlhint { margin:6px 0 0; padding:6px 8px; border-radius:8px; background: color-mix(in srgb, var(--df-primary) 10%, transparent); font-size:12px; }
.pin.epin { width:32px; height:32px; padding:0; box-sizing:border-box; justify-content:center; border-radius:50%; border:2px solid #488fc2; background:#fff; color:#222; }
.pin.epin.src { border-color:#ff9800; }
.pin.epin.bat { border-color:#4db6ac; }
.pin.epin { border-style:dashed; } /* a point you set, not a device: dashed like phantoms */
.pin.epin ha-icon { --mdc-icon-size:18px; }
.epts { margin: 0 0 8px; }
.epts .ghead.static { padding: 8px 12px; cursor:default; }
.epts .row { flex-wrap:wrap; }
.epts .row:has(.rep)::after { content:""; order:8; flex-basis:100%; } /* Replace / Bond go under the name */
.epts .row .rep { order:9; margin: 0 0 8px 38px; border:1px solid #488fc2; color:#2f6fa8; background:transparent; border-radius:12px; padding:2px 10px; font:inherit; font-size:12px; cursor:pointer; max-width: calc(100% - 50px); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.epts .row .rep.note { border-color: transparent; color: var(--df-sec); cursor:default; padding-left:0; }
.epts .ico.av.eptag { display:inline-flex; align-items:center; justify-content:center; width:34px; height:34px; box-sizing:border-box; border-radius:50%; border:2px solid #488fc2; background:#fff; color:#222; }
.epts .ico.av.eptag.src { border-color:#ff9800; }
.epts .ico.av.eptag.bat { border-color:#4db6ac; }
.epts .ico.av.eptag.dummy { border-style:dashed; }
.epts .row.faded .ico.av.eptag { opacity:.45; filter: grayscale(1); }
.epts .ico.av.eptag ha-icon { --mdc-icon-size:16px; }
.pin { position:absolute; transform: translate(-50%, -50%); display:flex; align-items:center; gap:2px; font-size:12px; font-weight:500; color: var(--df-primary); background: var(--df-card); border:1.5px solid var(--df-primary); border-radius:12px; padding:3px 8px 3px 4px; white-space:nowrap; pointer-events:auto; cursor:grab; touch-action:none; box-shadow:0 1px 4px rgba(0,0,0,.2); }
.pin svg { width:14px; height:14px; }
#dragghost { position:fixed; left:-1000px; top:-1000px; pointer-events:none; }
.pin.dragpin { position:static; transform:none; display:inline-flex; border-radius: 12px; }
.dragmk { width:40px; height:40px; display:flex; align-items:center; justify-content:center; }
.dragmk .ring { width:28px; height:28px; border-radius:50%; background: var(--df-card); display:flex; align-items:center; justify-content:center; border: 2.5px dashed var(--c1); --mdc-icon-size:16px; }
.pin.dim { opacity:.75; pointer-events:none; }
.ghost { position:absolute; display:flex; align-items:center; gap:6px; pointer-events:none; transform: translate(-12px,-12px); }
.ghost .c { width:24px; height:24px; border-radius:50%; border:2.5px dashed var(--df-primary); background: color-mix(in srgb, var(--df-card) 80%, transparent); }
.ghost .n { font-size:12px; background: var(--df-primary); color:#fff; padding:2px 7px; border-radius:6px; white-space:nowrap; }
.mh { position:absolute; width:26px; height:26px; margin:-13px 0 0 -13px; border-radius:50%; border:3px solid #c2410c; background: rgba(255,255,255,.8); pointer-events:auto; cursor:grab; touch-action:none; }
.mbox { position:absolute; transform: translate(-50%, -135%); display:flex; align-items:center; gap:8px; background:#c2410c; color:#fff; padding:6px 10px; border-radius:8px; white-space:nowrap; pointer-events:auto; box-shadow:0 2px 8px rgba(0,0,0,.25); font-size:13px; }
.mbox input { width:64px; border:0; border-radius:6px; padding:5px 6px; font: inherit; color:#1c1c1c; background:#fff; color-scheme: light; }
.mbox input::placeholder { color:#8a8f94; }
.mbox .x { background:transparent; color:#fff; padding:2px 4px; font-size:15px; line-height:1; }
.mbox button { border:0; background:#fff; color:#9a3412; border-radius:6px; padding:5px 10px; font-size:12px; font-weight:500; cursor:pointer; }
.mbox .lk { background:transparent; color:#fff; text-decoration:underline; padding:0; }
.reflbl { position:absolute; transform: translate(-50%, 4px); font-size:11px; color: var(--df-primary); background: color-mix(in srgb, var(--df-card) 90%, transparent); padding:1px 6px; border-radius:4px; white-space:nowrap; }
.empty { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; text-align:center; padding:24px; color: var(--df-sec); }
.planfoot { flex:none; display:flex; align-items:center; flex-wrap:wrap; gap:6px 16px; font-size:12px; color: var(--df-sec); }
.ovctl { position:absolute; z-index:8; }
.ovctl.layerctl { z-index:9; } /* its Layers panel opens over the zoom control */
.ovctl.zoomctl { right:10px; bottom:10px; }
.ovctl.scalectl { left:12px; bottom:12px; pointer-events:none; font-size:12px; color: var(--primary-text-color); background: color-mix(in srgb, var(--df-card) 85%, transparent); border-radius:6px; padding:4px 8px 6px; }
.ovctl.layerctl { right:10px; top:10px; }
.layerctl .lwrap { position:relative; }
.scalebar { display:flex; flex-direction:column; gap:2px; }
.scalebar span:last-child { height:6px; border:2px solid var(--primary-text-color); border-top:0; }
.ovbtn { width:38px; height:38px; border:1px solid var(--df-div); background: var(--df-card); border-radius:10px; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 1px 4px rgba(0,0,0,.15); }
.ovbtn.open { background: var(--df-tint); color: var(--df-primary); border-color: var(--df-primary); }
.layerpop { position:absolute; right:0; top:44px; width:320px; max-height:calc(100vh - 220px); overflow-y:auto; overscroll-behavior:contain; background: var(--df-card); border:1px solid var(--df-div); border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,.2); padding:0; display:flex; flex-direction:column; z-index:30; }
.layerpop .lpophd { display:flex; align-items:center; gap:10px; padding:12px 12px 10px; border-bottom:1px solid var(--df-div); }
.layerpop .lpophd .ast { flex:1; display:flex; flex-direction:column; text-align:left; }
.layerpop .lpophd .ast b { font-size:14px; }
.layerpop .lpophd .ast small { font-size:12px; color: var(--df-sec); }
.lpsec { display:flex; flex-direction:column; gap:1px; padding:6px; border-bottom:1px solid var(--df-div); }
.lrow { display:flex; align-items:center; gap:10px; border:0; background:transparent; border-radius:10px; padding:6px 8px; cursor:pointer; font: inherit; font-size:14px; text-align:left; color: var(--primary-text-color); }
.lrow:hover { background: var(--df-hover); }
.lrow .lico { width:30px; height:30px; border-radius:8px; display:flex; align-items:center; justify-content:center; flex:none; background: color-mix(in srgb, var(--df-primary) 12%, transparent); color: var(--df-primary); --mdc-icon-size:18px; }
.lrow.sub .lico { width:26px; height:26px; --mdc-icon-size:16px; }
.lrow .lcon { color: var(--df-sec); width:12px; flex:none; font-size:13px; }
.lrow .l { flex:1; min-width:0; display:flex; flex-direction:column; }
.lrow .l small { font-size:11px; color: var(--df-sec); }
.lrow .eye { color: var(--df-primary); display:flex; --mdc-icon-size:20px; }
.lrow.off .eye, .lrow.off .l { color: var(--df-sec); }
.lrow.off .lico { background: var(--primary-background-color); color: var(--df-sec); }
.lrow.locked .eye { opacity:.45; }
.lrow[disabled] { cursor:default; }
.lrow[disabled]:hover { background:transparent; }
.lrow.sub { padding-left:12px; font-size:13px; }
.lpsec.lview { gap:8px; padding:10px 14px; }
.lvh { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); }
.lvsel { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:13px; color: var(--df-sec); }
.lvsel > span { display:flex; align-items:center; gap:6px; --mdc-icon-size:16px; }
.lvsel select { font: inherit; font-size:13px; border:1px solid var(--df-div); border-radius:16px; padding:4px 10px; background: var(--df-card); color: var(--primary-text-color); min-width:130px; }
.layerpop .lft { display:flex; align-items:center; justify-content:space-between; padding:10px 14px; font-size:12px; color: var(--df-sec); }
.layerpop .lft .link { display:flex; align-items:center; gap:4px; --mdc-icon-size:16px; font-size:13px; }
.fade-refs line.ref { opacity:.3; }
.reflbl.fade, .rh.fade { opacity:.3; pointer-events:none !important; }
.pin.fade { opacity:.3; pointer-events:none; }
.pin.lbl { background:transparent; border:0; box-shadow:none; padding:0; font-weight:500; color: var(--primary-text-color); text-shadow: 0 0 3px var(--df-card), 0 0 3px var(--df-card), 0 0 2px var(--df-card); transform: translate(-50%, -50%); }
.mk.fade { opacity:.2; pointer-events:none; }
.mk.missing .ring { border-color: var(--df-sec); border-style: dotted; color: var(--df-sec); font-weight:700; }
.rh { position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%; border:2.5px solid var(--df-primary); background: var(--df-card); pointer-events:auto; cursor:grab; touch-action:none; z-index:3; }
.reflbl.edit { pointer-events:auto; cursor:pointer; border:1px solid color-mix(in srgb, var(--df-primary) 50%, transparent); }
.reflbl.edit:hover, .reflbl.on { background: var(--df-primary); color:#fff; }
.refpop { position:absolute; transform: translate(-50%, 18px); display:flex; align-items:center; gap:8px; background: var(--df-card); color: var(--primary-text-color); border:1px solid var(--df-div); padding:8px 10px; border-radius:10px; white-space:nowrap; pointer-events:auto; box-shadow:0 6px 18px rgba(0,0,0,.25); font-size:13px; z-index:9; }
.refpop input { width:64px; border:1px solid var(--df-div); border-radius:6px; padding:5px 6px; font: inherit; background: var(--df-card); color: inherit; }
.refpop button { border:0; border-radius:6px; padding:6px 10px; font-size:12px; cursor:pointer; background: var(--df-primary); color:#fff; display:flex; align-items:center; gap:4px; }
.refpop button.del { background:transparent; color: var(--error-color, #b3261e); padding:6px; }
.legend { display:flex; flex-wrap:wrap; align-items:center; gap:4px 12px; }
.legend i { display:inline-block; width:12px; height:12px; border-radius:50%; border:2px solid; vertical-align:-2px; margin-right:4px; }
.legend select { font: inherit; font-size:12px; border:1px solid var(--df-div); border-radius:6px; padding:2px 4px; background: var(--df-card); color: inherit; }
.zoom { display:flex; align-items:center; gap:2px; border:1px solid var(--df-div); border-radius:10px; padding:2px; background: var(--df-card); box-shadow:0 1px 4px rgba(0,0,0,.15); }
.zoom button { width:32px; height:32px; border:0; background:transparent; font-size:18px; cursor:pointer; border-radius:8px; }
.zoom .fit { width:auto; font-size:12px; padding:0 10px; border-left:1px solid var(--df-div); border-radius:0 8px 8px 0; }
.zoom span { min-width:44px; text-align:center; color: var(--primary-text-color); }
.side { flex: 0 0 360px; min-width: 0; min-height:0; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; display:flex; flex-direction:column; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; }
.lmwrap.nomenu { width:34px; flex:none; } /* keeps the row's columns in line without a \u22EE */
.restartbar { margin:0 16px 8px; padding:8px 12px; border:1px solid var(--df-div); border-radius:10px; background: var(--df-card); display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.sidehead { padding:12px 14px 4px; display:flex; flex-direction:column; gap:2px; }
.sidehead h2 { margin:0; font-size:16px; font-weight:500; display:flex; align-items:baseline; gap:8px; }
.sidehead p { margin:0; font-size:12px; color: var(--df-sec); line-height:1.4; }
.pill { font-size:12px; font-weight:500; border-radius:10px; padding:1px 8px; background: var(--df-tint); color: var(--df-primary); white-space: nowrap; }
.pill.ok { background: var(--df-ok-tint); color: var(--df-ok); }
.pill.grey { background: var(--primary-background-color); color: var(--df-sec); font-weight:400; }
.pill.warn { background: color-mix(in srgb, var(--df-warn) 15%, var(--df-card)); color: color-mix(in srgb, var(--df-warn) 80%, var(--primary-text-color)); }
/* 0.15 #15: only skipped / room-hidden rows are faded; placed ones show their status icon instead */
.row.faded .main > .ico { opacity:.45; filter: grayscale(1); }
.row.faded .rname { color: var(--df-sec); }
.controls { padding: 8px 12px 6px; display:flex; flex-direction:column; gap:8px; position:relative; }
.search { width:100%; border:1px solid var(--df-div); border-radius:8px; padding:9px 10px; font: inherit; font-size:14px; background: var(--df-card); color: inherit; }
.frow { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
.fbtn { display:flex; align-items:center; gap:6px; border:1px solid var(--df-div); background: var(--df-card); border-radius:16px; padding:6px 10px; font-size:13px; font-weight:600; cursor:pointer; }
.fbtn.act { border-color: var(--df-primary); }
.fbtn.open { background: var(--df-tint); }
.fbtn .cnt { background: var(--df-primary); color:#fff; border-radius:9px; font-size:11px; line-height:16px; padding:0 6px; }
.fbtn svg { width:12px; height:12px; }
.pop { position:absolute; left:12px; right:12px; top:100%; z-index:20; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,.18); padding:12px; display:flex; flex-direction:column; gap:10px; max-height:60vh; overflow-y:auto; overscroll-behavior:contain; }
.pop > .btn.primary { position:sticky; bottom:0; box-shadow:0 -6px 10px var(--df-card); }
.chips { display:flex; flex-wrap:wrap; gap:6px; }
.chip { display:flex; align-items:center; gap:6px; border:1px solid var(--df-div); background: var(--df-card); border-radius:16px; padding:6px 10px; font-size:13px; cursor:pointer; }
.chip.on { border-color: var(--df-primary); background: var(--df-tint); color: var(--df-primary); font-weight:500; }
.chip small { color: var(--df-sec); font-size:12px; font-weight:400; }
.chip.done:not(.on) { opacity:.7; }
.chip small.okc { color: var(--df-ok); font-weight:700; font-size:13px; }
.dot { width:9px; height:9px; border-radius:50%; flex:none; }
.opts { display:flex; flex-wrap:wrap; gap:6px 10px; align-items:center; font-size:12px; color: var(--df-sec); }
.opts select { font: inherit; font-size:12px; border:1px solid var(--df-div); border-radius:6px; padding:3px 4px; background: var(--df-card); color: inherit; }
.newbar { margin: 0 12px; padding: 8px 10px; border-radius:8px; background: var(--df-tint); font-size:13px; display:flex; align-items:center; gap:8px; }
.list { flex:none; border-top:1px solid var(--df-div); }
.ghead { width:100%; display:flex; align-items:center; gap:8px; padding:9px 14px; border:0; border-bottom:1px solid var(--df-div); background: color-mix(in srgb, var(--primary-background-color) 60%, var(--df-card)); cursor:pointer; text-align:left; position: sticky; top: 0; z-index: 1; }
.ghead svg { width:14px; height:14px; color: var(--df-sec); }
.ghead b { font-size:14px; font-weight:500; flex:1; }
.row { display:flex; align-items:center; gap:2px; padding:0 6px 0 14px; border-bottom:1px solid color-mix(in srgb, var(--df-div) 50%, transparent); cursor:grab; }
.row:hover { background: var(--df-hover); }
.row.sel { background: var(--df-tint); box-shadow: inset 3px 0 0 var(--df-primary); }
.row .main { flex:1; min-width:0; display:flex; align-items:center; gap:10px; border:0; background:transparent; padding:5px 0; cursor:pointer; text-align:left; }
.ico { width:28px; height:28px; border-radius:8px; background: var(--primary-background-color); display:flex; align-items:center; justify-content:center; flex:none; --mdc-icon-size: 18px; }
.ico.av { width:34px; height:34px; border-radius:50%; background: var(--df-card); border:1px solid var(--df-div); overflow:hidden; }
.ico.av img { width:22px; height:22px; object-fit:contain; }
.rtxt { display:flex; flex-direction:column; gap:3px; min-width:0; flex:1; }
.rname { font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.row.todo .rname { font-weight:500; }
.row.faded .rname { color: var(--df-sec); }
.rmeta { display:flex; gap:4px; align-items:center; flex-wrap:wrap; font-size:12px; color: var(--df-sec); }
.badge { font-size:11px; line-height:16px; padding:0 6px; border-radius:8px; }
.bat-low { color:#8c1d18; background:#fde7e6; }
.bat { color: var(--df-sec); background: var(--primary-background-color); }
.newtag { color:#fff; background: var(--df-primary); }
.small { width:34px; height:34px; border:0; background:transparent; border-radius:50%; cursor:pointer; display:flex; align-items:center; justify-content:center; color: var(--df-sec); flex:none; }
.small:hover { background: var(--df-hover); }
.small.eyeon { color: var(--df-primary); }
.side > .details { flex: none; }
.details .note.parts .prow { display:flex; align-items:center; gap:6px; margin-top:4px; }
.details .note.parts .prow .pn { flex:1; min-width:0; display:flex; flex-direction:column; }
.details .note.parts .prow .pn b { font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.details .note.parts .prow .pn small { color: var(--df-sec); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.details .note.parts .prow .btn { flex:none; padding:2px 8px; min-height:0; font-size:12px; }
.details { margin: 10px 12px 0; padding: 12px; border-radius:12px; border:1px solid color-mix(in srgb, var(--df-primary) 40%, transparent); background: color-mix(in srgb, var(--df-tint) 50%, var(--df-card)); display:flex; flex-direction:column; gap:10px; }
.details .top { display:flex; gap:10px; align-items:flex-start; }
.details .nm { font-size:15px; font-weight:500; }
.details .sub { font-size:12px; color: var(--df-sec); margin-top:2px; }
.details .acts { display:flex; flex-wrap:wrap; gap:6px; }
.stage svg.ov line.she { pointer-events: stroke; cursor: move; touch-action:none; }
.stage svg.ov line.she:hover { stroke: rgba(179,38,30,.25); }
.shc { position:absolute; width:14px; height:14px; margin:-7px 0 0 -7px; border-radius:50%; background:#fff; border:2.5px solid #b3261e; cursor:grab; pointer-events:auto; touch-action:none; z-index:6; box-shadow:0 1px 3px rgba(0,0,0,.35); }
.shp { position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%; background: rgba(179,38,30,.85); color:#fff; font-size:13px; line-height:16px; text-align:center; cursor:copy; pointer-events:auto; touch-action:none; z-index:5; opacity:.75; }
.shp:hover { opacity:1; }
.shp.bent { background: var(--df-primary); } /* 0.15.2: a bent wall's handle sits on its arc */
.she { position:absolute; width:18px; height:18px; margin:-9px 0 0 -9px; border-radius:5px; background:#b3261e; color:#fff; font-size:10px; line-height:18px; text-align:center; cursor:pointer; pointer-events:auto; z-index:5; opacity:.85; }
.she.open { background:#2e7d32; }
.shbox { position:absolute; z-index:20; width:290px; max-height:calc(100% - 72px); overflow:auto; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; box-shadow:0 6px 20px rgba(0,0,0,.25); padding:10px 12px; font-size:13px; display:flex; flex-direction:column; gap:8px; }
.shbox .shhd { display:flex; align-items:center; gap:8px; cursor:move; user-select:none; }
.shbox .shgr { color: var(--df-sec); letter-spacing:-2px; }
.shbox .shhd .ast { flex:1; min-width:0; display:flex; flex-direction:column; } .shbox .shhd b { font-size:14px; } .shbox .shhd small { font-size:12px; color: var(--df-sec); }
.shbox .shhd .asi { width:28px; height:28px; border-radius:8px; background: var(--df-tint); color: var(--df-primary); --mdc-icon-size:18px; }
.shgest { display:flex; flex-wrap:wrap; gap:4px; }
.shchip { display:inline-flex; align-items:center; gap:4px; font-size:12px; padding:3px 8px; border-radius:999px; background: color-mix(in srgb, var(--df-sec) 8%, var(--df-card)); color: var(--primary-text-color); --mdc-icon-size:14px; }
.shchip ha-icon { color: var(--df-primary); }
.shbox .aisec { border-top:1px solid var(--df-div); } .shbox .aisech { padding:8px 0; --mdc-icon-size:18px; }
.shbox .shacts { display:flex; flex-wrap:wrap; gap:6px; align-items:center; border-top:1px solid var(--df-div); padding:8px 0 2px; position:sticky; bottom:-10px; background: var(--df-card); margin-bottom:-2px; }
.shbox .shacts .btn { --mdc-icon-size:16px; padding:6px 10px; }
/* 0.14.9.15: the shared Room connections guide */
.cguide { display:flex; flex-direction:column; gap:8px; padding:4px 0 8px; }
.cgrow { display:flex; align-items:center; gap:12px; }
.cgrow svg { width:74px; height:40px; flex:none; overflow:visible; }
.cgrow span { display:flex; flex-direction:column; } .cgrow b { font-size:13px; font-weight:600; } .cgrow small { font-size:12px; color: var(--df-sec); line-height:1.35; }
.cguide .cga { fill: color-mix(in srgb, #8b6fc9 22%, var(--df-card)); stroke:#8b6fc9; stroke-width:1.5; }
.cguide .cgb { fill: color-mix(in srgb, #3f9c8f 22%, var(--df-card)); stroke:#3f9c8f; stroke-width:1.5; }
.cguide .cgo { fill: color-mix(in srgb, var(--df-primary) 35%, transparent); stroke: var(--df-primary); stroke-width:1; }
.cguide .cgw { stroke: var(--df-sec); stroke-width:3; fill:none; }
.cguide .cgx { stroke: var(--error-color, #b3261e); stroke-width:2; fill:none; }
.cguide .cgarr { stroke: var(--df-primary); stroke-width:1.6; fill:none; stroke-linecap:round; stroke-linejoin:round; }
.cgnote { display:flex; gap:6px; align-items:flex-start; font-size:12px; color: var(--df-sec); background: color-mix(in srgb, var(--df-primary) 7%, var(--df-card)); border-radius:8px; padding:6px 8px; --mdc-icon-size:14px; }
.cgnote ha-icon { color: var(--df-primary); flex:none; }
.ipop.wide { width:300px; } .ipop .cguide { margin-top:8px; }
.details .usesrow { margin: -2px 0 4px 30px; font-size:12px; }
.details .usesrow .link { padding:0; font-size:12px; }
.details .uses { display:flex; flex-direction:column; gap:2px; margin-top:4px; }
.details .uses small { color: var(--df-sec); }
/* 0.11 (#5): every drag handle sits above markers and labels, with a bigger invisible grip; names never catch the mouse. */
.lhd, .ohd, .ahd, .rh { z-index:20 !important; }
.pch, .prh { position:absolute; width:12px; height:12px; margin:-6px 0 0 -6px; background:#fff; border:2px solid var(--df-primary); box-shadow:0 1px 3px rgba(0,0,0,.35); z-index:21; pointer-events:auto; }
.pch { border-radius:2px; cursor:nwse-resize; }
.prh { border-radius:50%; cursor:grab; width:14px; height:14px; margin:-7px 0 0 -7px; }
.lhd.lc { background:#fff; border:3px solid #f59e0b; cursor:move; }
.lhd::before, .ohd::before, .ahd::before, .rh::before { content:""; position:absolute; inset:-10px; border-radius:50%; }
.pin.lbl, .mk .tip, .bx .tip { pointer-events:none; }
.ahd { position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%; background:#fff; border:3px solid #4fa3ff; cursor:grab; pointer-events:auto; touch-action:none; z-index:6; box-shadow:0 1px 3px rgba(0,0,0,.35); }
.ohd { position:absolute; width:16px; height:16px; margin:-8px 0 0 -8px; border-radius:50%; background:#fff; border:3px solid #26c6da; cursor:grab; pointer-events:auto; touch-action:none; z-index:6; box-shadow:0 1px 3px rgba(0,0,0,.35); }
.details .lsec.opn { border-color: color-mix(in srgb, #26c6da 45%, transparent); background: color-mix(in srgb, #26c6da 8%, var(--df-card)); }
.details .lsec.air { border-color: color-mix(in srgb, #4fa3ff 45%, transparent); background: color-mix(in srgb, #4fa3ff 8%, var(--df-card)); }
.details .lclr { display:flex; align-items:center; gap:8px; font-size:12px; color: var(--df-sec); }
.details .lclr button { border:1px solid var(--df-div); background: var(--df-card); color: inherit; border-radius:12px; padding:2px 10px; font: inherit; cursor:pointer; }
.details .lclr button.on { border-color:#f59e0b; color: var(--primary-text-color); }
.details .lclr input[type=range] { flex:1; min-width:80px; height:6px; -webkit-appearance:none; appearance:none; border-radius:3px; background: linear-gradient(90deg, rgb(255,160,70), rgb(255,240,225), rgb(200,220,255)); outline:none; opacity:.55; }
.details .lclr input[type=range].on { opacity:1; }
.details .lclr input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:16px; height:16px; border-radius:50%; background:#fff; border:2px solid #f59e0b; cursor:pointer; }
.details .lclr input[type=color] { width:28px; height:24px; padding:0; border:1px solid var(--df-div); border-radius:6px; background:none; cursor:pointer; opacity:.6; }
.details .lclr input[type=color].on { opacity:1; border-color:#f59e0b; }
.details .note.split .srow { display:flex; align-items:center; gap:6px; margin-top:6px; }
.details .note.split .snm { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:500; }
.details .note { font-size:12px; line-height:1.4; border-radius:8px; padding:7px 9px; background: var(--primary-background-color); }
.details select { font: inherit; font-size:13px; border:1px solid var(--df-div); border-radius:8px; padding:6px; background: var(--df-card); color: inherit; width:100%; }
.toast { position:fixed; left:50%; bottom:24px; transform:translateX(-50%); z-index:var(--z-toast); display:flex; align-items:center; gap:12px; background:#1c1c1c; color:#fff; border-radius:10px; padding:10px 10px 10px 16px; font-size:14px; box-shadow:0 6px 20px rgba(0,0,0,.35); max-width: calc(100% - 32px); }
.toast button { border:0; background:transparent; color:#7cc6ea; font-weight:500; cursor:pointer; padding:6px 8px; font-size:14px; }
.modal { position:fixed; inset:0; background: rgba(0,0,0,.45); z-index:var(--z-modal); display:flex; align-items:center; justify-content:center; padding:16px; }
.dialog { width:100%; max-width:560px; max-height: calc(100vh - 32px); overflow:auto; background: var(--df-card); border-radius:16px; box-shadow:0 12px 40px rgba(0,0,0,.3); padding:20px; display:flex; flex-direction:column; gap:12px; }
.dialog h2 { margin:0; font-size:20px; font-weight:500; }
.dialog p { margin:0; font-size:14px; line-height:1.45; color: var(--df-sec); }
.dialog label.f { display:flex; flex-direction:column; gap:4px; font-size:12px; color: var(--df-sec); }
.dialog input[type=text], .dialog input[type=number], .dialog select { font: inherit; font-size:14px; border:1px solid var(--df-div); border-radius:8px; padding:9px 10px; background: var(--df-card); color: var(--primary-text-color); box-sizing:border-box; min-height:40px; }
.dialog select { -webkit-appearance:none; appearance:none; padding-right:34px; background-image: linear-gradient(45deg, transparent 50%, var(--df-sec) 50%), linear-gradient(135deg, var(--df-sec) 50%, transparent 50%); background-position: calc(100% - 18px) 52%, calc(100% - 13px) 52%; background-size:5px 5px, 5px 5px; background-repeat:no-repeat; }
.dialog .acts { display:flex; justify-content:flex-end; gap:8px; flex-wrap:wrap; }
.opt { display:flex; gap:10px; align-items:flex-start; border:1px solid var(--df-div); border-radius:12px; padding:10px 12px; cursor:pointer; background: var(--df-card); }
.opt.on { border-color: var(--df-primary); background: var(--df-tint); }
.opt b { font-size:14px; font-weight:500; display:block; }
.opt span { font-size:12px; color: var(--df-sec); }
.total { font-size:15px; padding:10px 12px; border-radius:10px; background: var(--df-tint); }
.err { color: var(--error-color, #b3261e); font-size:13px; }
.welcome { flex:1; min-height:0; display:flex; align-items:flex-start; justify-content:center; padding:24px; overflow:auto; }
.welcome .dialog { box-shadow:none; border:1px solid var(--df-div); max-height:none; overflow:visible; }
.tabwrap { position:relative; display:flex; align-items:center; border-radius:8px; }
/* The property's tabs as one group (Home | House | other buildings). */
.tabgroup { display:flex; align-items:center; gap:4px; padding:4px; border-radius:12px; background: color-mix(in srgb, var(--primary-text-color) 5%, transparent); flex:none; }
.tabgroup .tgsep { width:1px; height:20px; background: var(--df-div); flex:none; }
.flmenu .okt { color: var(--success-color, #2e7d32); }
.tabwrap.on { background: var(--df-tint); }
/* Icon and text centred on one line (the.tab is an inline flex row). */
.tabwrap .tab ha-icon { --mdc-icon-size:18px; display:flex; flex:none; }
.tabwrap.house .tab svg { width:12px; height:12px; flex:none; }
.tabsep { flex:none; width:1px; height:20px; background: var(--df-div); margin:0 4px; }
.plansmenu .asi.lvl { font-weight:600; font-size:13px; }
.plansmenu .asrow .ase svg { width:16px; height:16px; color: var(--df-primary); fill:none; stroke:currentColor; stroke-width:2.5; }
.tabwrap.on .tab { background: transparent; }
.tabmenu { width:28px; height:30px; border:0; background:transparent; border-radius:6px; cursor:pointer; display:flex; align-items:center; justify-content:center; color: var(--df-sec); margin-left:-6px; margin-right:2px; }
.tabmenu:hover { background: var(--df-hover); color: var(--primary-text-color); }
.tabmenu svg { width:16px; height:16px; }
.tabwrap:not(.on) .tabmenu { opacity:0; }
.tabwrap:not(.on):hover .tabmenu, .tabwrap:not(.on) .tabmenu:focus-visible { opacity:1; }
@media (hover: none) { .tabwrap:not(.on) .tabmenu { display:none; } }
.tabdot { position:absolute; top:5px; right:4px; width:7px; height:7px; border-radius:50%; background: var(--df-primary); }
.menu { position:fixed; z-index:var(--z-menu); min-width:220px; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; box-shadow:0 10px 30px rgba(0,0,0,.22); padding:6px; display:flex; flex-direction:column; }
.menu button { border:0; background:transparent; text-align:left; padding:9px 12px; border-radius:8px; font-size:14px; cursor:pointer; display:flex; align-items:center; gap:10px; }
.menu button:hover { background: var(--df-hover); }
.menu button[disabled] { opacity:.4; cursor:default; }
.menu button.danger { color: var(--error-color, #b3261e); }
.menu hr { border:0; border-top:1px solid var(--df-div); margin:4px 0; width:100%; }
.ready { white-space:nowrap; } /* 0.14.9.14: a .btn.ok like every other button (one look) */
.shstat { padding:2px 0 0; }
.save svg.okring { width:16px; height:16px; fill:none; stroke: currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; vertical-align:-3px; margin-right:4px; }
.ready.anim { animation: readyin .5s ease-out; }
.ready svg { width:16px; height:16px; }
.ready small { font-weight:400; opacity:.9; font-size:12px; }
@keyframes readyin { from { opacity:0; transform: translateY(-4px); } }
.drop { border:2px dashed var(--df-div); border-radius:12px; padding:22px 16px; display:flex; flex-direction:column; align-items:center; gap:6px; text-align:center; cursor:pointer; color: var(--df-sec); font-size:13px; transition: border-color .15s, background .15s; }
.drop:hover, .drop.over { border-color: var(--df-primary); background: var(--df-tint); }
.drop svg { width:28px; height:28px; color: var(--df-primary); }
.drop b { color: var(--primary-text-color); font-size:15px; font-weight:500; }
.srcrow { display:flex; flex-wrap:wrap; gap:8px; align-items:center; }
.tpls { display:grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap:8px; }
.tpl { border:1px solid var(--df-div); border-radius:10px; background: var(--df-card); padding:4px; cursor:pointer; display:flex; flex-direction:column; gap:4px; font-size:11px; color: var(--df-sec); text-align:center; }
.tpl:hover { border-color: var(--df-primary); }
.tpl img { width:100%; aspect-ratio: 4 / 3; object-fit:contain; border-radius:6px; background: var(--primary-background-color); }
.chosen { display:flex; gap:12px; align-items:center; border:1px solid var(--df-div); border-radius:12px; padding:8px; }
.chosen img { width:120px; height:90px; object-fit:contain; border-radius:8px; background: var(--primary-background-color); flex:none; }
.chosen .t { flex:1; min-width:0; font-size:13px; }
.chosen .t b { display:block; font-size:14px; font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.secttl { font-size:12px; color: var(--df-sec); }
.box { border-radius:10px; padding:10px 12px; background: var(--primary-background-color); font-size:13px; line-height:1.45; }
.box b { font-weight:500; }
.yaml { font-family: ui-monospace, Menlo, monospace; font-size:12px; white-space:pre; background: var(--primary-background-color); border-radius:8px; padding:10px; overflow:auto; }
.mrow { display:flex; align-items:center; gap:10px; padding:10px 14px; border-bottom:1px solid color-mix(in srgb, var(--df-div) 50%, transparent); font-size:14px; }
.mrow .k { width:22px; display:flex; justify-content:center; color: var(--df-primary); }
.mrow .v { margin-left:auto; font-weight:500; }
.mrow.unset { color: var(--df-sec); }
.warnbox { margin:10px 12px 0; padding:9px 11px; border-radius:8px; font-size:13px; line-height:1.4; background: color-mix(in srgb, var(--df-warn) 14%, var(--df-card)); color: color-mix(in srgb, var(--df-warn) 70%, var(--primary-text-color)); }
.chip.pick { padding:7px 12px 7px 10px; }
.chip.pick .ck { width:16px; height:16px; border-radius:50%; border:1.5px solid var(--df-div); display:flex; align-items:center; justify-content:center; }
.chip.pick.on { background: var(--df-primary); border-color: var(--df-primary); color:#fff; }
.chip.pick.on .ck { border-color:#fff; background:#fff; color: var(--df-primary); }
.chip.pick .ck svg { width:11px; height:11px; stroke-width:3; }
.chip.pick:not(.on) { color: var(--df-sec); background: transparent; }
.backlink { align-self:flex-start; text-decoration:none; padding:0; margin-bottom:-6px; font-size:14px; }
.okttl { display:flex; align-items:center; gap:10px; }
.okttl > svg { width:28px; height:28px; flex:none; }
/*.14.9.33 #2: the Dashboards dialog */
.rdhd { display:flex; align-items:center; gap:12px; }
.rdhd .ast { display:flex; flex-direction:column; }
.rdhd .ast b { font-size:20px; font-weight:600; }
.rdhd .ast small { font-size:13px; color: var(--df-sec); }
.rdhd .asi.big { --mdc-icon-size:26px; color: var(--df-primary); }
.rdprog { display:flex; flex-direction:column; gap:6px; }
.rdtree .rdh { display:flex; align-items:center; gap:8px; --mdc-icon-size:18px; color: var(--primary-text-color); font-size:14px; }
.rdtree .rdh ~ .rdrow { padding-left:24px; }
.rdtree .rdn small { display:block; font-size:12px; color: var(--df-sec); }
.rdbtns { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.rdbtns .btn, .rddash .btn { display:inline-flex; align-items:center; justify-content:center; gap:6px; --mdc-icon-size:16px; }
.okttl .rdt { display:flex; flex-direction:column; }
.okttl .rdt small { font-size:13px; font-weight:400; color: var(--df-sec); }
.rdfact { margin:0; font-size:13px; color: var(--df-sec); }
.rdtree { display:flex; flex-direction:column; gap:2px; border:1px solid var(--df-div); border-radius:12px; padding:8px; }
.rdtree .rdh { font-weight:600; padding:8px 8px 4px; }
/* Show devices in Mark rooms (the editor's one switch look,.incsw) */
.roomdevsw { margin-top:8px; padding-top:8px !important; border-top:1px solid var(--df-div); --mdc-icon-size:20px; }
.roomdevsw > ha-icon { color: var(--df-sec); }
/* Adjust scale in the Align step */
.alstage .alimgw { position:absolute; cursor:move; touch-action:none; }
.alstage .alimgw .alimg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.alimgw .sch { position:absolute; width:12px; height:12px; margin:-6px; background: var(--df-card); border:2px solid var(--df-primary); border-radius:3px; box-sizing:border-box; cursor:nwse-resize; }
.alimgw .sch.tl { left:0; top:0; } .alimgw .sch.tr { left:100%; top:0; cursor:nesw-resize; } .alimgw .sch.bl { left:0; top:100%; cursor:nesw-resize; } .alimgw .sch.br { left:100%; top:100%; }
.alsplit { display:grid; grid-template-columns: minmax(0,1fr) 300px; gap:16px; align-items:start; }
.alsplit .alleft { min-width:0; display:flex; flex-direction:column; gap:8px; }
@media (max-width: 760px) { .alsplit { grid-template-columns: 1fr; } }
#sitestage .dzctl { right:auto; bottom:auto; left:8px; top:8px; } /* the view zoom away from Adjust scale */
.rectag { display:block; font-size:12px; color: var(--df-ok); margin-top:2px; }
.scaleqt { margin:4px 0 0; font-size:14px; font-weight:500; }
.scalehd .small { width:28px; height:28px; }
.scalepanel { display:flex; flex-direction:column; gap:8px; border:1px solid var(--df-div); border-radius:12px; padding:12px; }
.scalehd { display:flex; align-items:center; gap:8px; --mdc-icon-size:18px; color: var(--df-primary); }
.scalehd b { color: var(--primary-text-color); }
.scalesl { display:flex; flex-direction:column; gap:4px; font-size:13px; }
.scalesl input { width:100%; }
.scaleinfo { display:flex; gap:8px; font-size:12px; color: var(--df-sec); --mdc-icon-size:16px; } .scaleinfo ha-icon { color: var(--df-primary); flex:none; margin-top:1px; } .scaleinfo p { margin:0 0 6px; }

.alctl { gap:8px; } .alctl .alrow .ash { width:72px; flex:none; } .alhint { margin-left:auto; font-size:12px; color: var(--df-sec); text-align:right; } .allead { margin:0 0 6px; }
.scaleres { margin:0; font-size:13px; font-weight:500; }
.scaleq { display:flex; flex-direction:column; gap:8px; padding-top:8px; border-top:1px solid var(--df-div); }
/* Buildings & floors (the structure editor) */
.stcard { display:flex; flex-direction:column; gap:4px; border:1px solid var(--df-div); border-radius:12px; padding:12px; margin-top:12px; }
.sthd { display:flex; align-items:center; gap:12px; padding-bottom:8px; border-bottom:1px solid var(--df-div); margin-bottom:4px; }
.sthd .ast { flex:1; display:flex; flex-direction:column; }
.sthd .ast b { font-size:16px; font-weight:600; }
.sthd .ast small { font-size:12px; color: var(--df-sec); }
.sthd .asi.big { --mdc-icon-size:22px; color: var(--df-primary); }
.strow { display:flex; align-items:center; gap:12px; padding:8px; border-radius:8px; }
.strow.main { background: var(--df-tint); }
.strow.site { border:1px solid var(--df-div); border-radius:12px; padding:12px; }
.strow .rdlv { width:24px; height:24px; flex:none; display:flex; align-items:center; justify-content:center; border:1px solid var(--df-div); border-radius:4px; font-size:12px; font-weight:600; box-sizing:border-box; }
.strow .rdlv.ic { border:0; --mdc-icon-size:20px; color: var(--df-primary); }
.strow .stn { flex:1; min-width:0; display:flex; flex-direction:column; }
.strow .stn b { font-weight:500; }
.strow .stn small { font-size:12px; color: var(--df-sec); }
.stst.main { display:inline-flex; align-items:center; gap:4px; font-size:13px; color: var(--df-primary); --mdc-icon-size:16px; }
.stadd { display:flex; gap:8px; flex-wrap:wrap; padding-top:8px; }
.stadd .btn, .stnewb { display:inline-flex; align-items:center; gap:6px; --mdc-icon-size:16px; }
.stnewb { width:100%; justify-content:center; margin-top:12px; }
.stform { display:flex; flex-direction:column; gap:8px; padding:12px; border-radius:12px; background: var(--df-hover); border:1px solid var(--df-div); margin-top:4px; }
.stfacts { display:flex; justify-content:flex-end; gap:8px; }
.asrow.asinfo { cursor:default; }
.asrow.asinfo .asi, .asrow.asinfo b { color: var(--df-primary); }
.asrow.asinfo .ase { color: var(--df-ok); }
/* The Properties window */
.pmcard { display:flex; flex-direction:column; gap:12px; border:1px solid var(--df-div); border-radius:12px; padding:12px; }
.pmhd { display:flex; align-items:center; gap:12px; }
.pmhd .ast { display:flex; flex-direction:column; }
.pmhd .ast b { font-size:18px; font-weight:600; }
.pmhd .ast small { font-size:13px; color: var(--df-sec); }
.pmimg { width:72px; height:56px; border-radius:8px; object-fit:cover; flex:none; background: var(--df-tint); display:flex; align-items:center; justify-content:center; --mdc-icon-size:28px; color: var(--df-primary); }
.pmrows { display:flex; flex-direction:column; border-top:1px solid var(--df-div); padding-top:8px; }
.pmrows .asrow { display:flex; align-items:center; gap:10px; width:100%; padding:8px; border:0; background:transparent; border-radius:8px; font:inherit; font-size:14px; cursor:pointer; text-align:left; color: var(--primary-text-color); }
.pmrows .asrow:hover { background: var(--df-hover); }
.pmrows .asrow.danger { color: var(--error-color, #b3261e); }
/* A section heading (Settings & tools, the Dashboards dialog, the Properties window): one look. */
.ash { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); }
.rdtree .rdrow { display:flex; align-items:center; gap:8px; padding:4px 8px; border-radius:8px; font-size:14px; }
.rdtree .rdrow.on { background: var(--df-tint); }
.rdtree .rdlv { width:22px; height:22px; flex:none; display:flex; align-items:center; justify-content:center; border:1px solid var(--df-div); border-radius:4px; font-size:12px; font-weight:600; box-sizing:border-box; }
.rdtree .rdlv.ic { border:0; --mdc-icon-size:18px; color: var(--df-primary); }
.rdtree .rdn { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.rdtree .rdc { font-size:13px; color: var(--df-sec); }
.rddashes { display:flex; flex-direction:column; gap:8px; }
.rddash { display:flex; align-items:center; gap:12px; border:1px solid var(--df-div); border-radius:12px; padding:8px 12px; }
.rddash .ast { flex:1; display:flex; flex-direction:column; }
.rddash .ast small { font-size:12px; color: var(--df-sec); }
.rddash .asi.big { --mdc-icon-size:22px; color: var(--df-primary); }
.ready ha-icon { --mdc-icon-size:16px; }
.live { display:inline-flex; align-items:center; gap:6px; font-size:12px; font-weight:700; letter-spacing:.06em; color:#fff; background:#e53935; border-radius:12px; padding:3px 10px 3px 8px; }
.live i { width:8px; height:8px; border-radius:50%; background:#fff; animation: livepulse 1.4s ease-in-out infinite; }
@keyframes livepulse { 0%,100% { opacity:1; } 50% { opacity:.25; } }
summary { cursor:pointer; user-select:none; }
details.box summary { font-weight:500; }
.cardprev { min-height:300px; border-radius:12px; overflow:hidden; background: var(--primary-background-color); --dfc-chrome: 300px; }
.viewport.zoomed:not(.cross) { cursor: grab; }
.viewport.zoomed.panning { cursor: grabbing !important; }
.bx { position:absolute; width:26px; height:26px; margin:-13px 0 0 -13px; padding:0; border:0; background:transparent; display:flex; align-items:center; justify-content:center; cursor:grab; pointer-events:auto; touch-action:none; }
.bx::before { content:''; width:14px; height:14px; border-radius:3px; background: var(--df-card); border:2.5px solid var(--df-primary); box-shadow:0 1px 3px rgba(0,0,0,.25); }
.bx.sel::before { outline:2px solid var(--df-primary); outline-offset:3px; }
.bx .tip { position:absolute; bottom:24px; left:50%; transform:translateX(-50%); white-space:nowrap; background: rgba(28,28,28,.92); color:#fff; font-size:12px; padding:4px 8px; border-radius:6px; opacity:0; pointer-events:none; }
.bx:hover .tip, .bx.sel .tip { opacity:1; }
.bx.fade { opacity:.25; pointer-events:none; }
.side.dropout { outline: 3px dashed var(--error-color, #b3261e); outline-offset:-3px; position:relative; }
.side.dropout::after { content: attr(data-droptext); position:absolute; left:12px; right:12px; top:45%; text-align:center; padding:14px; border-radius:12px; background: color-mix(in srgb, var(--error-color, #b3261e) 12%, var(--df-card)); color: var(--error-color, #b3261e); font-weight:500; font-size:15px; box-shadow:0 6px 20px rgba(0,0,0,.18); pointer-events:none; z-index:30; }
.fx { border:1px solid var(--df-primary); border-left:1px solid var(--df-div); background: var(--df-card); border-radius:0 16px 16px 0; padding:6px 9px 6px 7px; font-size:13px; line-height:1; cursor:pointer; color: var(--df-sec); align-self:stretch; display:flex; align-items:center; }
.fx:hover { color: var(--error-color, #b3261e); background: var(--df-hover); }
.popall { display:flex; align-items:center; gap:4px; font-size:12px; color: var(--df-sec); }
.popall .link { font-size:12px; }
/* Search & filters toggle \u2014 a sliders icon, tinted while they show. */
.small.tgl { border-radius:8px; --mdc-icon-size:20px; }
.small.tgl.on { background: var(--df-tint); color: var(--df-primary); }
.hidchips { padding:4px 0 2px; }
.rmeta .hit { color: var(--df-primary); }
.details .chk { display:flex; align-items:center; gap:8px; font-size:13px; }
.details input.ent { font: inherit; font-size:13px; border:1px solid var(--df-div); border-radius:8px; padding:6px 8px; background: var(--df-card); color: inherit; width:100%; }
.details .parts { display:flex; flex-direction:column; gap:4px; }
.details .parts div { display:flex; align-items:center; gap:6px; }
.details .parts .link { font-size:12px; padding:0 4px; }
.dialog.stickyacts { padding-bottom:0; }
/* Step dialogs (wizards): fixed frame. Same top and height on every step; only the body scrolls. */
.modal.wizm { align-items:flex-start; padding-top:max(16px, 5vh); }
.dialog.wiz { height:min(700px, 90vh); max-height:none; overflow:hidden; padding-bottom:0; }
.dialog.wiz > :not(.propbody) { flex:none; }
.dialog.wiz > .propbody { flex:1; min-height:0; overflow:auto; margin:0 -20px; padding:0 20px 12px; }
.dialog.wiz > .acts { margin:0 -20px; padding:12px 20px 16px; border-top:1px solid var(--df-div); }
.dialog.stickyacts > .acts { position: sticky; bottom: 0; margin: 0 -20px; padding: 12px 20px 16px; background: var(--df-card); border-top: 1px solid var(--df-div); z-index: 2; }

/* 0.14.9.6: the right sidebar (sidebar handover, the user's images) */
.sidecol { position:relative; z-index:var(--z-side); }
.sgrip { position:absolute; left:-6px; top:0; bottom:0; width:8px; cursor:col-resize; z-index:6; }
.sgrip:hover { background: color-mix(in srgb, var(--df-primary) 25%, transparent); border-radius:4px; }
.side .stick { position:sticky; top:0; z-index:4; background: var(--df-card); border-radius:12px 12px 0 0; }
.sidehead { padding:12px 12px 8px; gap:8px; }
.sidehead .shrow { display:flex; align-items:center; gap:6px; }
.sidehead .shrow h2 { margin:0; font-size:17px; font-weight:600; }
.shico { color: var(--df-primary); display:flex; --mdc-icon-size:22px; }
.prog { display:flex; justify-content:space-between; font-size:13px; font-weight:500; }
.prog .ok { color: var(--df-ok); }
.prog .rem { color: var(--df-primary); }
.pbar { height:6px; border-radius:3px; background: var(--df-div); overflow:hidden; }
.pbar i { display:block; height:100%; background: var(--df-ok); border-radius:3px; }
button.newbar { width:calc(100% - 24px); border:0; cursor:pointer; text-align:left; color: inherit; font: inherit; --mdc-icon-size:20px; }
button.newbar ha-icon { color: var(--df-primary); }
.newbar .nb { flex:1; display:flex; flex-direction:column; }
.newbar .nb small { color: var(--df-sec); font-size:12px; }
.newbar .nbgo { color: var(--df-primary); font-weight:500; }
.sbox { display:flex; align-items:center; gap:6px; color: var(--df-sec); --mdc-icon-size:20px; }
.sbox .search { border-radius:18px; padding:8px 14px; }
.sscope { font-size:12px; color: var(--df-sec); }
.frow3 { display:grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap:6px; }
.frow3 .fbtn { min-width:0; justify-content:center; border-radius:10px; padding:6px 8px; gap:4px; --mdc-icon-size:16px; }
.frow3 .fbtn .fbl { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.frow3 .fbtn > :not(.fbl) { flex:none; }
.fmenu { gap:8px; }
.fmenu .fmh { display:flex; align-items:center; gap:8px; color: var(--df-primary); --mdc-icon-size:20px; }
.fmenu .fmh b { color: var(--primary-text-color); font-size:15px; }
.fmenu .fsel { display:flex; justify-content:space-between; border-bottom:1px solid var(--df-div); padding-bottom:6px; }
.fopts { display:flex; flex-direction:column; padding-bottom:52px; }
.fopt { display:flex; align-items:center; gap:10px; border:0; background:transparent; padding:7px 4px; border-radius:8px; cursor:pointer; font: inherit; font-size:14px; color: inherit; text-align:left; --mdc-icon-size:18px; }
.fopt:hover { background: var(--df-hover); }
.fopt ha-icon { color: var(--df-sec); }
.fck { width:20px; height:20px; border-radius:6px; border:1.5px solid var(--df-sec); display:flex; align-items:center; justify-content:center; flex:none; }
.fck.on { background: var(--df-primary); border-color: var(--df-primary); color:#fff; }
.fck svg { width:14px; height:14px; stroke:#fff; }
.fopt .fl2 { flex:1; }
.fopt .fcnt { font-size:13px; color: var(--df-sec); }
.fopt .okc { color: var(--df-ok); font-weight:700; margin-left:4px; }
.fnone { margin:4px; font-size:13px; color: var(--df-sec); }
.achips { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }
.achip { border:1px solid var(--df-primary); background: var(--df-tint); color: var(--df-primary); border-radius:14px; padding:3px 10px; font-size:12px; cursor:pointer; font: inherit; font-size:12px; }
.fres { font-size:12px; color: var(--df-sec); }
.grow { display:flex; align-items:center; gap:10px; font-size:13px; color: var(--df-sec); }
.grow .gby { display:flex; align-items:center; gap:6px; flex:1; }
.grow select { flex:1; font: inherit; font-size:13px; border:1px solid var(--df-div); border-radius:16px; padding:5px 10px; background: var(--df-card); color: var(--primary-text-color); }
.grow .afl { display:flex; align-items:center; gap:4px; white-space:nowrap; }
.lmwrap { position:relative; }
.lmenu { position:absolute; right:0; top:36px; z-index:30; min-width:240px; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,.2); padding:6px; display:flex; flex-direction:column; }
.lmenu button { display:flex; align-items:center; gap:10px; border:0; background:transparent; padding:9px 10px; border-radius:8px; cursor:pointer; font: inherit; font-size:14px; color: inherit; text-align:left; --mdc-icon-size:18px; }
.lmenu button:hover { background: var(--df-hover); }
.lmenu svg { width:18px; height:18px; }
.list .grp { border-bottom:1px solid var(--df-div); }
.list .ghead { position:static; cursor:default; padding:0 6px 0 0; gap:2px; background: transparent; border-bottom:0; }
.list .ghead.open { background: color-mix(in srgb, var(--primary-background-color) 50%, var(--df-card)); }
.gtog { flex:1; min-width:0; display:flex; align-items:center; gap:10px; border:0; background:transparent; padding:9px 6px 9px 12px; cursor:pointer; font: inherit; color: inherit; text-align:left; }
/* 0.15 #17: the chevron is the last thing on the row; only it turns (not the icons of the row's tools) */
.gchev { flex:none; width:28px; height:34px; border:0; background:transparent; display:flex; align-items:center; justify-content:center; cursor:pointer; padding:0; color: var(--df-sec); }
.gchev svg { width:14px; height:14px; transition: transform .15s; }
.ghead.open .gchev svg, .scut.open .gchev svg { transform: rotate(90deg); }
.gico { width:34px; height:34px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex:none; background: var(--primary-background-color); color: var(--df-sec); --mdc-icon-size:20px; }
.gico.ok { color: var(--df-ok); }
.gname { flex:1; min-width:0; display:flex; flex-direction:column; }
.gname b { font-size:14px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.gname small { font-size:12px; color: var(--df-sec); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.gcnt { font-size:13px; color: var(--df-primary); white-space:nowrap; }
.gcnt.ok { color: var(--df-ok); font-weight:700; }
.gacts { display:flex; align-items:center; }
.gauto, .gacts .gauto { color: var(--df-primary); --mdc-icon-size:18px; }
.gauto svg { width:18px; height:18px; }
.grp.sec .gname b { color: var(--df-sec); }
.grp .sub { padding-left:10px; }
.row { padding:0 4px 0 2px; }
.row .grip { width:18px; flex:none; color: var(--df-div); display:flex; justify-content:center; --mdc-icon-size:18px; cursor:grab; }
.row:hover .grip { color: var(--df-sec); }
.row .main { padding:7px 0; }
.rst { font-size:14px; font-weight:700; flex:none; padding:0 4px; }
.rst.ok { color: var(--df-ok); }
.rst.ap { color: var(--df-warn); }
.small.rtxtbtn { width:auto; border-radius:14px; padding:0 10px; font-size:12px; font-weight:500; color: var(--df-primary); }
.small.rgo { width:26px; font-size:20px; color: var(--df-sec); }
.mk.hov .ring, .mk.hov { outline: 3px solid color-mix(in srgb, var(--df-primary) 70%, transparent); outline-offset: 3px; z-index:9; }

/* 0.14.9.8: Measure panel, Rooms list, room inspector */
.mcount { font-size:13px; font-weight:600; color: var(--df-sec); }
.mcount.ok { color: var(--df-ok); }
.mlist { display:flex; flex-direction:column; gap:10px; padding: 4px 12px 14px; }
.mcard { display:flex; align-items:center; gap:12px; border:1px solid var(--df-div); border-radius:12px; padding:10px; }
.mcard .mic { width:58px; height:44px; flex:none; border-radius:10px; background: var(--df-tint); display:flex; align-items:center; justify-content:center; }
.mmini { width:44px; height:32px; }
.mmini rect { fill: color-mix(in srgb, var(--df-primary) 12%, transparent); stroke: color-mix(in srgb, var(--df-primary) 45%, transparent); stroke-width:1.2; }
.mmini path { stroke: var(--df-primary); stroke-width:2; fill:none; }
.mmini circle { fill: var(--df-card); stroke: var(--df-primary); stroke-width:1.6; }
.mcard .mtx { flex:1; min-width:0; display:flex; flex-direction:column; }
.mcard .mtx small { color: var(--df-sec); font-size:12px; }
.mcard .mtx b { font-size:22px; font-weight:600; }
.mcard .mnot { font-size:13px; color: var(--df-sec); }
.mcard.unset { border-style:dashed; }
.mdims { border-top:1px solid var(--df-div); padding-top:10px; display:flex; flex-direction:column; gap:8px; }
.mdims > small { color: var(--df-sec); font-size:12px; }
.mdgrid { display:grid; grid-template-columns: 28px 1fr; grid-template-rows: auto auto; gap:6px; }
.mdh, .mdv { display:flex; align-items:center; gap:6px; color: var(--df-primary); }
.mdh i { flex:1; height:0; border-top:2px solid var(--df-primary); position:relative; }
.mdh i:first-child::before, .mdh i:last-child::after { content:""; position:absolute; top:-6px; width:2px; height:10px; background: var(--df-primary); }
.mdh i:first-child::before { left:0; } .mdh i:last-child::after { right:0; }
.mdv { flex-direction:column; }
.mdv i { flex:1; width:0; border-left:2px solid var(--df-primary); }
.mdv b { writing-mode: vertical-rl; transform: rotate(180deg); }
.mdh b, .mdv b { font-size:15px; font-weight:600; white-space:nowrap; }
.mthumb { display:block; border:2px dashed color-mix(in srgb, var(--df-primary) 55%, transparent); border-radius:8px; overflow:hidden; background: var(--primary-background-color); }
.mthumb img { width:100%; height:100%; object-fit:fill; display:block; opacity:.85; }
.prog .cnt2 { color: var(--df-sec); font-weight:400; }
.rroom .rname.wrap { white-space:normal; overflow:visible; }
.rroom .okt { color: var(--df-ok); }
.shchip { display:flex; align-items:center; gap:2px; border:1px solid var(--df-div); background: var(--df-card); border-radius:10px; padding:3px 6px; cursor:pointer; color: var(--df-sec); font-size:13px; font-weight:700; --mdc-icon-size:16px; flex:none; }
.shchip.done { background: var(--df-ok-tint); color: var(--df-ok); border-color: transparent; }
.shchip.act { border-color: var(--df-primary); color: var(--df-primary); }
.ihint.sugg { background: var(--df-tint); border-radius:10px; padding:8px 10px; }
.ihint.sugg .btn { margin-top:6px; }
@media (max-width: 600px) {
  header h1 { display:none; }
  .toolbar { padding:6px 8px; }
  .step { padding:6px 9px; font-size:13px; }
  .guide { margin:6px 0 0; }
  .ovctl.scalectl { display:none; }
  .ready small { display:none; }
}
@media (max-width: 900px) {
  .body { flex-direction:column; padding: 0 8px 8px; gap:8px; }
  main { flex-direction:column; padding:8px 0 0; gap:8px; }
  .lcol { flex: 1 1 58%; }
  .sidecol { flex: 1 1 42%; margin:0; }
}
/* 0.14.9.9: counts "N left \xB7 \u2713 N \xB7 \u2298 N" */
.cnt3 { display:inline-flex; align-items:center; gap:4px; white-space:nowrap; font-size:13px; }
.cnt3 > i { font-style:normal; color: var(--df-sec); }
/* 0.15 #3 / #5\u2013#8: Device Explorer \u2014 views, progress, room rows, sections, shortcut cards */
.vnav { display:flex; gap:4px; padding:3px; border-radius:12px; background: color-mix(in srgb, var(--df-sec) 10%, var(--df-card)); }
.vnav > .vtab, .vnav > .vmwrap { flex:1 1 0; min-width:0; }
.vnav > .vmwrap:has(.vtab.on) { flex:0 0 auto; } /* the open More view keeps its whole label */
.vtab { min-width:0; height:32px; display:flex; align-items:center; justify-content:center; gap:5px; border:0; border-radius:9px; background:transparent; font: inherit; font-size:13px; font-weight:500; color: var(--primary-text-color); cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; padding:0 6px; }
.vtab:hover { background: var(--df-hover); }
.vtab.on { background: var(--df-card); color: var(--df-primary); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.vtab svg { width:12px; height:12px; flex:none; }
.vn { font-size:11.5px; color: var(--df-sec); font-weight:500; }
.vtab.on .vn { color: inherit; }
.vmwrap { display:flex; min-width:0; }
.vmwrap > .vtab { flex:1; }
.vmenu { right:0; left:auto; min-width:200px; }
.vmenu .vn { margin-left:auto; padding-left:12px; }
.vsub { display:flex; gap:6px; }
.vchip { display:inline-flex; align-items:center; gap:6px; height:28px; padding:0 10px; border-radius:14px; border:1px solid var(--df-div); background: var(--df-card); font: inherit; font-size:12.5px; cursor:pointer; color: var(--primary-text-color); }
.vchip.on { border-color: var(--st-ok); color: var(--st-ok); }
.vchip.ap.on { border-color: var(--st-ap); color: var(--st-ap); }
.dsh { display:inline-block; width:10px; height:10px; border-radius:50%; border:1.5px dashed var(--st-ap); box-sizing:border-box; flex:none; }
.prog .plk { border:0; background:none; padding:0; font: inherit; cursor:pointer; color: inherit; }
.prog .plk:hover { text-decoration: underline; }
.prog .plk.ok { color: var(--st-ok); } .prog .plk.ap { color: var(--st-ap); } .prog .plk.rem { color: var(--st-todo); }
.pbar { display:flex; background: color-mix(in srgb, var(--st-todo) 20%, var(--df-card)) !important; }
.pbar i { border-radius:0 !important; }
.pbar i.pok { background: var(--st-ok); }
.pbar i.pap { background: var(--st-ap); }
.frow3.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.newdot { display:inline-block; width:8px; height:8px; border-radius:50%; background: var(--df-primary); flex:none; }
.newbar .newdot { width:10px; height:10px; margin:0 5px; }
.newtag { display:inline-flex; align-items:center; gap:4px; }
.newtag .newdot { background:#fff; width:6px; height:6px; }
.cline { display:inline-flex; align-items:center; gap:10px; font-size:12.5px; }
.cline .cp { color: var(--st-ok); font-weight:600; }
.cline .ca { color: var(--st-ap); display:inline-flex; align-items:center; gap:4px; }
.cline .cn { color: var(--df-primary); }
.cline .cs { color: var(--st-skip); display:inline-flex; align-items:center; gap:3px; --mdc-icon-size:14px; }
.cline .ce { color: var(--st-else); display:inline-flex; align-items:center; gap:3px; --mdc-icon-size:14px; }
.cline .lk { cursor:pointer; border-radius:4px; }
.cline .lk:hover { text-decoration: underline; }
.lpill { font-size:12.5px; font-weight:500; color: var(--st-todo); background: color-mix(in srgb, var(--st-todo) 14%, transparent); border-radius:8px; padding:3px 8px; white-space:nowrap; }
.allok { font-size:12.5px; color: var(--st-ok); white-space:nowrap; }
.grp.room > .ghead .gname b { font-weight:500; }
.gsec .gsh { display:flex; align-items:center; padding:0 4px 0 14px; }
.gstog { flex:1; display:flex; align-items:center; gap:8px; border:0; background:transparent; padding:8px 4px; font: inherit; font-size:13px; color: inherit; cursor:pointer; --mdc-icon-size:16px; text-align:left; }
.gstog b { font-weight:500; flex:1; }
.gstog > svg { width:12px; height:12px; color: var(--df-sec); transition: transform .15s; }
.gstog[aria-expanded="true"] > svg { transform: rotate(90deg); }
.gsec.todo .gstog { color: var(--st-todo); }
.gsec.done .gstog ha-icon { color: var(--st-ok); }
.gsec + .gsec { border-top:1px solid color-mix(in srgb, var(--df-div) 60%, transparent); }
.rst.sk { color: var(--st-skip); --mdc-icon-size:18px; display:inline-flex; }
.rst.el { color: var(--st-else); --mdc-icon-size:18px; display:inline-flex; }
.rst.tp { color: var(--st-todo); --mdc-icon-size:18px; display:inline-flex; }
.rst.ap { display:inline-flex; align-items:center; }
.rst.ap .dsh { width:14px; height:14px; border-width:2px; }
.row.todo[data-dev] .main > .ico { background: color-mix(in srgb, var(--st-todo) 14%, var(--df-card)); }
.scuts { display:flex; flex-direction:column; gap:8px; padding:16px 12px 12px; }
.scut { display:flex; align-items:center; border-radius:12px; background: color-mix(in srgb, var(--df-sec) 9%, var(--df-card)); }
.scb { flex:1; min-width:0; display:flex; align-items:center; gap:12px; border:0; background:transparent; padding:10px 12px; font: inherit; color: inherit; text-align:left; cursor:pointer; --mdc-icon-size:22px; }
.scb > ha-icon { color: var(--df-sec); flex:none; }
.scut.done .scb > ha-icon { color: var(--st-ok); }
.scut.opts .scb > ha-icon { color: var(--df-warn); }
.scut .gchev { margin-right:6px; }
.scb .gname b { font-weight:500; }
.scb .tp { color: var(--st-todo); }
.scrows { margin-top:-4px; }
.cnt3 .cl { color: var(--df-primary); }
.cnt3 .cp { color: var(--df-ok); font-weight:600; }
.cnt3 .cs { color: var(--df-sec); display:inline-flex; align-items:center; gap:2px; --mdc-icon-size:14px; }
.cnt3.in { font-size:inherit; }
/* 0.14.9.9: group focus on the plan (faded, still visible, clickable, a drop target) */
.mk.gfade { opacity:.3; }
.mk.gfade:hover { opacity:.8; }
/* 0.14.9.9: the selected marker's name stays, in the selection colour */
.mk.sel .tip, .names-off .mk.sel .tip, :host(.stackon) .mk.sel .tip { opacity:1 !important; background: var(--df-primary); color:#fff; font-weight:600; box-shadow:0 2px 8px rgba(0,0,0,.25); }
.mk.tipbelow .tip { bottom:auto; top:38px; }
/* 0.14.9.9: legend card (Place devices only) */
.planfoot { display:block; color: var(--primary-text-color); font-size:13px; }
.lgcard { display:flex; align-items:stretch; gap:14px; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; padding:10px 14px; }
.lgleft { flex:1; min-width:0; display:flex; flex-direction:column; gap:8px; }
.lghd { display:flex; align-items:center; gap:8px; }
.lghd b { font-size:14px; }
.lghd .asi { width:28px; height:28px; }
.flip > svg { transform: rotate(180deg); }
.lginfo { width:20px; height:20px; border-radius:50%; border:1.5px solid var(--df-sec); background:transparent; color: var(--df-sec); font: italic 600 12px Georgia, serif; display:flex; align-items:center; justify-content:center; cursor:pointer; padding:0; flex:none; }
.lginfo:hover { border-color: var(--df-primary); color: var(--df-primary); }
.lgnone { font-size:12px; color: var(--df-sec); }
.lgcard:not(.open) .lghd .lgchips { flex-wrap:wrap; }
.lgbadge { min-width:16px; height:16px; border-radius:8px; color:#fff; font-size:10px; font-weight:600; display:inline-flex; align-items:center; justify-content:center; padding:0 3px; }
.lgbadge.bondc { background: var(--df-ok); }
.lgbadge.stk { background:#6b7280; }
.lgbadge.phc { background: var(--primary-text-color); color: var(--df-card); }
/* 0.14.9.11: marker guide (two groups, real markers) */
.mkhelp { max-width:680px !important; gap:0 !important; }
.mkgrp { display:flex; flex-direction:column; padding:8px 0 4px; }
.mkgrp + .mkgrp { border-top:1px solid var(--df-div); }
.mkgrp .ash { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); padding:4px 0 2px; }
.mkrow { display:flex; align-items:center; gap:14px; padding:6px 0; }
.mkrow .mkt { display:flex; flex-direction:column; gap:1px; min-width:0; }
.mkrow b { font-size:14px; font-weight:600; }
.mkrow small { font-size:13px; color: var(--df-sec); line-height:1.35; }
.mkrow small.mkhow { font-size:12px; font-style:italic; }
.mkrow .lgchips { margin-top:4px; }
.mkdemo { position:relative; height:44px; min-width:44px; flex:none; display:flex; align-items:center; justify-content:center; }
.mkdemo .mk { position:relative; margin:0; pointer-events:none; cursor:default; }
.mkdemo .mk .tip { display:none; }
.mkdemo .mk.sel .tip { display:block; opacity:1; bottom:auto; top:-12px; font-size:10px; padding:1px 6px; }
.mkdemo.few .mk { width:22px; height:22px; margin:0 -1px; }
.mkdemo.few .mk .ring { width:16px; height:16px; border-width:2px; --mdc-icon-size:10px; }
.mkpair { display:flex; align-items:center; gap:2px; flex:none; }
.mkarr { color: var(--df-sec); font-size:14px; padding:0 2px; }
.mkgrp.mkapp .mkrow > .mkdemo { width:96px; justify-content:center; }
.mkgrp.mkrel .mkpair { width:220px; justify-content:flex-start; gap:4px; }
.mkgrp.mkrel .mkdemo.few .mk { width:28px; height:28px; }
.mkgrp.mkrel .mkdemo.few .mk .ring { width:22px; height:22px; --mdc-icon-size:13px; }
.mkrow.selrow { padding-top:14px; }
.mkphv { display:flex; flex-direction:column; align-items:center; }
.mkphv small { font-size:11px; font-weight:600; color: var(--primary-text-color); margin-top:-2px; }
.lgchips { display:flex; flex-wrap:wrap; gap:6px; }
.lgchip { display:inline-flex; align-items:center; gap:6px; white-space:nowrap; padding:4px 10px; border-radius:999px; border:1px solid var(--df-div); background: var(--primary-background-color); color: var(--primary-text-color); font: inherit; font-size:13px; cursor:default; }
button.lgchip { cursor:pointer; }
button.lgchip:hover { border-color: var(--df-primary); }
.lgchip.on { border-color: var(--df-primary); background: color-mix(in srgb, var(--df-primary) 12%, transparent); }
.lgchip i { width:12px; height:12px; border-radius:50%; border:2.5px solid; flex:none; }
.lgright { display:flex; flex-direction:column; gap:6px; padding-left:14px; border-left:1px solid var(--df-div); min-width:150px; }
.lgcard:not(.open) { align-items:center; padding:6px 12px; }
.lgcard:not(.open) .lgleft { flex-direction:row; align-items:center; }
.lgcard:not(.open) .lghd { flex:1; min-width:0; }
.lgcard:not(.open) .lgchips { flex:1 1 auto; min-width:0; }
.lgcard:not(.open) .lgchip { padding:3px 10px 3px 4px; }  /* 0.14.9.12: names stay when collapsed */
/* 0.14.9.13: AI assistants */
.aidlg { max-width:680px !important; gap:12px !important; }
.aipic { display:grid; grid-template-columns: 1fr auto 1fr; align-items:center; gap:10px; padding:12px; border-radius:14px; background: color-mix(in srgb, var(--df-sec) 7%, var(--df-card)); }
.aipic .aiplan { width:100%; height:auto; max-height:150px; }
.aipic .air { stroke: color-mix(in srgb, var(--df-sec) 75%, transparent); stroke-width:3; }
.aipic .r1 { fill: color-mix(in srgb, #8b6fc9 18%, var(--df-card)); } .aipic .r2 { fill: color-mix(in srgb, #c8a96a 22%, var(--df-card)); }
.aipic .r3 { fill: color-mix(in srgb, #b49b78 20%, var(--df-card)); } .aipic .r4 { fill: color-mix(in srgb, #6aa6a0 20%, var(--df-card)); }
.aipic .ait { font: 500 9px sans-serif; fill: var(--df-sec); stroke:none; }
.aipic .airoute { fill:none; stroke: var(--df-primary); stroke-width:2.5; stroke-dasharray:5 4; }
.aiplanw { position:relative; }
.aimk { position:absolute; transform:translate(-50%,-50%); width:22px; height:22px; border-radius:50%; background: var(--df-card); border:2.5px solid var(--c); display:flex; align-items:center; justify-content:center; --mdc-icon-size:13px; color: var(--primary-text-color); box-shadow:0 1px 3px rgba(0,0,0,.2); }
.aimk.big { width:28px; height:28px; --mdc-icon-size:16px; }
.aidist { position:absolute; transform:translate(-50%,-50%); font-size:10px; font-weight:600; color: var(--df-primary); background: var(--df-card); border:1px solid color-mix(in srgb, var(--df-primary) 35%, transparent); border-radius:8px; padding:1px 5px; white-space:nowrap; }
.aia { display:flex; gap:6px; align-items:flex-start; text-align:left !important; --mdc-icon-size:16px; } .aia ha-icon { color: var(--df-primary); flex:none; }
.aipic .aiarr { font-size:28px; color: var(--df-primary); }
.aibot { display:flex; flex-direction:column; align-items:center; gap:6px; padding:10px; border-radius:12px; background: color-mix(in srgb, var(--df-primary) 8%, var(--df-card)); border:1px solid color-mix(in srgb, var(--df-primary) 20%, transparent); }
.aiboti { width:40px; height:40px; border-radius:12px; display:flex; align-items:center; justify-content:center; background: var(--df-primary); color:#fff; --mdc-icon-size:26px; }
.aiq, .aia { font-size:12px; line-height:1.35; text-align:center; padding:6px 10px; border-radius:10px; width:100%; box-sizing:border-box; }
.aiq { background: var(--df-card); } .aia { background: color-mix(in srgb, var(--df-primary) 14%, var(--df-card)); }
.aicap { grid-column: 1 / -1; text-align:center; font-size:13px; font-weight:500; }
.aishare { display:flex; align-items:center; gap:12px; padding:12px 14px; border-radius:12px; background: color-mix(in srgb, var(--df-sec) 8%, var(--df-card)); cursor:pointer; }
.aishare.on { background: color-mix(in srgb, var(--df-primary) 10%, var(--df-card)); }
.aishare .ast, .aipriv .ast, .aisech .ast, .airdy .ast { flex:1; min-width:0; display:flex; flex-direction:column; text-align:left; }
.aishare b, .aipriv b, .aisech b, .airdy b { font-size:14px; font-weight:600; }
.aishare small, .aipriv small, .aisech small, .airdy small { font-size:12px; color: var(--df-sec); }
.aishare input { position:absolute; opacity:0; pointer-events:none; }
.aisw { width:40px; height:22px; border-radius:11px; background: var(--df-div); position:relative; flex:none; transition: background .15s; }
.aisw::after { content:""; position:absolute; top:2px; left:2px; width:18px; height:18px; border-radius:50%; background:#fff; box-shadow:0 1px 2px rgba(0,0,0,.3); transition: left .15s; }
.aishare input:checked + .aisw { background: var(--df-primary); } .aishare input:checked + .aisw::after { left:20px; }
.aishare input:focus-visible + .aisw { outline:2px solid var(--df-primary); outline-offset:2px; }
.aih { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:600; --mdc-icon-size:18px; margin-top:4px; }
.aih ha-icon { color: var(--df-primary); }
.aihr { border-top:1px solid var(--df-div); padding-top:12px; }
.aigrid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.aicard { display:flex; flex-direction:column; gap:2px; padding:10px 12px; border-radius:12px; background: color-mix(in srgb, var(--df-sec) 6%, var(--df-card)); --mdc-icon-size:22px; }
.aicard ha-icon { color: var(--df-primary); margin-bottom:4px; }
.aicard b { font-size:14px; font-weight:600; } .aicard small { font-size:12px; color: var(--df-sec); }
.aiasks { display:flex; flex-direction:column; gap:6px; }
.aiask { display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:10px; font-size:13px; background: color-mix(in srgb, var(--df-primary) 7%, var(--df-card)); --mdc-icon-size:16px; }
.aiask ha-icon { color: var(--df-primary); }
.aipriv { display:flex; align-items:center; gap:12px; }
.aipi { width:38px; height:38px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex:none; --mdc-icon-size:22px; }
.aipi.loc { background: color-mix(in srgb, var(--df-ok) 14%, var(--df-card)); color: var(--df-ok); }
.aipi.cloud { background: color-mix(in srgb, #d97706 14%, var(--df-card)); color:#d97706; }
.aipriv small.warn { color:#b45309; }
.ainote { display:flex; align-items:center; gap:8px; padding:8px 12px; border-radius:10px; font-size:13px; background: color-mix(in srgb, var(--df-sec) 9%, var(--df-card)); --mdc-icon-size:18px; }
.aisec { border-top:1px solid var(--df-div); }
.aisech { display:flex; align-items:center; gap:12px; width:100%; border:0; background:transparent; padding:12px 0; cursor:pointer; color: var(--primary-text-color); font:inherit; --mdc-icon-size:22px; }
.aisech > ha-icon { color: var(--df-primary); }
.aisech svg { width:18px; height:18px; fill:none; stroke: var(--df-sec); stroke-width:2; }
.aisecb { display:flex; flex-direction:column; gap:4px; padding:10px 12px; margin-bottom:10px; border-radius:12px; background: color-mix(in srgb, var(--df-sec) 6%, var(--df-card)); }
.aisecb p { margin:0 0 6px; font-size:13px; } .aisecb > small { font-size:12px; color: var(--df-sec); margin-top:4px; }
.aisub { font-size:13px; font-weight:600; margin-top:4px; }
.airdy { display:flex; align-items:center; gap:10px; padding:6px 0; --mdc-icon-size:20px; }
.airdy > ha-icon { color: var(--df-primary); }
.aist { font-size:12px; font-weight:600; white-space:nowrap; border:0; background:transparent; font-family:inherit; }
.aist.ok { color: var(--df-ok); } .aist.warn { color:#b45309; cursor:pointer; border-radius:8px; padding:4px 8px; } .aist.warn:hover { background: color-mix(in srgb, #d97706 12%, transparent); }
.aiact { display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:13px; --mdc-icon-size:16px; }
.aiact code { font-size:13px; }
/* 0.14.9.9: Settings & tools */
.iconbtn.on { background: var(--df-hover); color: var(--df-primary); }
.menu.appset { width:360px; max-width:calc(100vw - 16px); padding:0; max-height:calc(100vh - 80px); overflow-y:auto; border-radius:16px; }
.appset .ashd { display:flex; align-items:center; gap:12px; padding:14px 14px 12px; border-bottom:1px solid var(--df-div); }
.appset .ast { flex:1; min-width:0; display:flex; flex-direction:column; text-align:left; }
.appset .ast b { font-size:14px; font-weight:600; }
.appset .ast small { font-size:12px; color: var(--df-sec); }
.asi { width:32px; height:32px; border-radius:9px; display:flex; align-items:center; justify-content:center; flex:none; color: var(--df-sec); --mdc-icon-size:20px; }
.asi.big { width:42px; height:42px; border-radius:12px; background: color-mix(in srgb, var(--df-primary) 14%, transparent); color: var(--df-primary); --mdc-icon-size:22px; }
.appset .assec { padding:8px 8px 6px; border-bottom:1px solid var(--df-div); display:flex; flex-direction:column; gap:4px; }
.appset .ash { font-size:11px; letter-spacing:.06em; text-transform:uppercase; color: var(--df-sec); padding:4px 8px 2px; }
.appset .asrow, .appset .ascard { display:flex; align-items:center; gap:10px; padding:8px; border-radius:10px; text-decoration:none; color: var(--primary-text-color); font-size:14px; }
.appset .asrow:hover { background: var(--df-hover); }
.appset .ase { display:flex; align-items:center; gap:6px; color: var(--df-sec); --mdc-icon-size:18px; }
.appset .ascard { background: color-mix(in srgb, var(--df-primary) 8%, transparent); margin:2px 0; padding:8px; }
.appset .ascard:hover { background: color-mix(in srgb, var(--df-primary) 14%, transparent); }
.appset .ase.plus { color: var(--df-primary); font-size:22px; font-weight:300; }
.asst { font-size:13px; color: var(--df-sec); }
.asst.ok { color: var(--df-ok); }
.asplus { font-size:22px; font-weight:300; line-height:1; color: var(--df-primary); }
.appset .asft { display:flex; align-items:center; gap:8px; padding:10px 16px 12px; font-size:12px; color: var(--df-sec); --mdc-icon-size:16px; }
.appset .asft span { flex:1; }
.appset .asft a { color: var(--df-sec); display:flex; }
.appset .asft a:hover { color: var(--primary-text-color); }
/* 0.14.9.9: Device inclusion */
.incdlg { max-width:760px !important; width:100%; }
.inchd { display:flex; align-items:center; gap:14px; padding-bottom:10px; border-bottom:1px solid var(--df-div); }
.inchd .ast { flex:1; display:flex; flex-direction:column; }
.inchd h2 { margin:0; }
.inchd small { color: var(--df-sec); font-size:13px; }
.incsec { padding:10px 0; border-bottom:1px solid var(--df-div); display:flex; flex-direction:column; gap:8px; }
.inch { display:flex; align-items:center; gap:8px; color: var(--df-primary); --mdc-icon-size:20px; }
.inch h3 { margin:0; font-size:15px; font-weight:600; color: var(--primary-text-color); }
.inch.tog { border:0; background:transparent; padding:0; font: inherit; cursor:pointer; text-align:left; width:100%; }
.inch.tog svg { width:16px; height:16px; color: var(--df-sec); }
/* 0.15.7: Integrations header: the title opens / closes; count, Select all, Clear and the chevron sit beside it */
.inch .intog { flex:1; width:auto; }
.inch .inchev { color: var(--df-sec); }
.inch .inchev svg { width:16px; height:16px; }
.fmenu .fsel { gap:12px; align-items:center; }
.fmenu .fsel .incn { font-size:12.5px; }
.ipop .ipb { white-space: pre-line; }
.incn { font-size:13px; color: var(--df-sec); }
.inch .link { font-size:13px; }
.incgrid { display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap:6px; }
.inctile, .incchip { position:relative; display:flex; align-items:center; gap:10px; border:1px solid var(--df-div); border-radius:12px; padding:7px 12px; cursor:pointer; background: var(--primary-background-color); color: var(--df-sec); --mdc-icon-size:20px; }
.inctile input, .incchip input { position:absolute; opacity:0; pointer-events:none; }
.inctile.on, .incchip.on { border-color: color-mix(in srgb, var(--df-primary) 45%, transparent); background: color-mix(in srgb, var(--df-primary) 9%, transparent); color: var(--primary-text-color); }
.inctile.on > ha-icon { color: var(--df-primary); }
.inctile:focus-within, .incchip:focus-within, .incsw:focus-within { outline:2px solid var(--df-primary); outline-offset:2px; }
.inctile .itn { flex:1; min-width:0; font-size:14px; }
.inctile .itc { font-size:12px; color: var(--df-sec); }
.itk { width:18px; height:18px; border-radius:5px; border:1.5px solid var(--df-div); display:flex; align-items:center; justify-content:center; color: var(--df-primary); flex:none; }
.on > .itk { border-color: var(--df-primary); }
.itk svg { width:12px; height:12px; stroke-width:3; }
.incchips { display:flex; flex-wrap:wrap; gap:6px; }
.incchip { border-radius:999px; padding:5px 10px; font-size:13px; gap:6px; }
.incchip .itk { border:0; width:auto; height:auto; }
.incsw { display:flex; align-items:center; gap:12px; cursor:pointer; padding:2px 0; position:relative; }
.incsw .ist { flex:1; display:flex; flex-direction:column; }
.incsw .ist b { font-weight:500; font-size:14px; }
.incsw .ist small { font-size:12px; color: var(--df-sec); }
.incsw input { position:absolute; opacity:0; pointer-events:none; }
.incsw .swt { width:40px; height:22px; border-radius:11px; background: var(--df-div); position:relative; flex:none; transition: background .15s; }
.incsw .swt::after { content:""; position:absolute; top:3px; left:3px; width:16px; height:16px; border-radius:50%; background:#fff; transition: left .15s; box-shadow:0 1px 2px rgba(0,0,0,.3); }
.incsw input:checked + .swt { background: var(--df-primary); }
.incsw input:checked + .swt::after { left:21px; }
.incsum { display:grid; grid-template-columns: 1fr 1fr; gap:10px; }
.inct { border-radius:12px; padding:8px 12px; background: var(--primary-background-color); display:grid; grid-template-columns:auto 1fr; align-items:center; column-gap:8px; color: var(--df-sec); --mdc-icon-size:20px; }
.inct small { grid-column: 1 / -1; }
.inct b { font-size:24px; line-height:1.1; color: var(--primary-text-color); }
.inct.ok { background: color-mix(in srgb, var(--df-ok) 12%, transparent); color: var(--df-ok); }
.inct.ok b { color: var(--df-ok); }
.incbar { height:6px; border-radius:3px; background: var(--df-div); overflow:hidden; }
.incbar i { display:block; height:100%; background: var(--df-ok); }
.incwhat { margin:0; font-size:13px; color: var(--df-sec); }
.incacts { display:flex; align-items:center; gap:8px; padding-top:10px; }
.recok { font-size:13px; color: var(--df-ok); }
@media (max-width: 600px) { .incgrid { grid-template-columns: 1fr; } .lgcard { flex-direction:column; } .lgright { border-left:0; padding-left:0; } }
/* 0.14.9.10: floor menu */
.appset .asbtns { display:grid; grid-template-columns:1fr 1fr; gap:8px; padding:4px 8px 6px; }
.appset .asbtns .btn { display:flex; align-items:center; justify-content:center; gap:6px; --mdc-icon-size:18px; padding:7px 8px; border:1px solid var(--df-div); border-radius:10px; background: transparent; color: var(--primary-text-color); font-weight:500; }
.appset .asbtns .btn ha-icon { color: var(--df-sec); }
.btn:disabled { opacity:.45; cursor:default; pointer-events:none; }
.appset .asbtns .btn:hover { background: var(--df-hover); }
.appset .asrow.danger, .appset .asrow.danger .asi { color: var(--error-color, #b3261e); }
.menu.flmenu .assec:last-child { border-bottom:0; }
/* 0.14.9.10: shared dialog sections (Floor settings, Frame, Robot) */
.fdlg .inchd, .dialog .inchd { margin-bottom:6px; }
.fsec { padding:10px 0; border-top:1px solid var(--df-div); display:flex; flex-direction:column; gap:6px; }
.fdlg .fsec.north { padding-bottom:16px; }
.fgrid { display:grid; grid-template-columns:1fr 1fr; gap:10px; align-items:end; }
.fgrid.three { grid-template-columns:1fr 1fr 90px; }
.fgrid.ceil { grid-template-columns:1fr 1fr 110px; }
.fgrid.three.ceil { grid-template-columns:1fr 1fr 80px 110px; }
.fgrid .f { min-width:0; }
@media (max-width: 640px) { .fgrid, .fgrid.three, .fgrid.ceil, .fgrid.three.ceil { grid-template-columns:1fr; } }
.drop.compact { flex-direction:row; justify-content:center; padding:12px 14px; min-height:56px; text-align:left; }
.drop.compact svg { width:22px; height:22px; flex:none; }
.drop.compact b { font-size:14px; }
.chosen.cur { background: color-mix(in srgb, var(--df-sec) 6%, transparent); }
.inchd + .fsec, .inchd + p + .fsec { border-top:0; padding-top:4px; }
.dialog.fdlg { gap:0; }
.dialog.fdlg > .acts { margin-top:4px; }
.fdlg .chosen { padding:6px; }
.fdlg .chosen img { width:96px; height:72px; }
.fsh { display:flex; align-items:center; gap:8px; color: var(--df-primary); --mdc-icon-size:20px; }
.fsh b { color: var(--primary-text-color); font-size:15px; font-weight:600; }
.fhelp { font-size:12px; color: var(--df-sec); margin:0; }
.fnote { font-size:13px; color: var(--df-sec); background: var(--primary-background-color); border-radius:10px; padding:8px 12px; display:flex; align-items:center; gap:8px; --mdc-icon-size:18px; }
.fnote.safe { background: color-mix(in srgb, var(--df-primary) 8%, transparent); color: var(--primary-text-color); }
.fnote.safe ha-icon { color: var(--df-primary); }
.pcards { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
.pcard { position:relative; display:flex; flex-direction:column; gap:4px; border:1px solid var(--df-div); border-radius:12px; padding:8px 10px; cursor:pointer; background: var(--df-card); }
.pcard input { position:absolute; opacity:0; pointer-events:none; }
.pcard.on { border:1.5px solid var(--df-primary); background: color-mix(in srgb, var(--df-primary) 8%, var(--df-card)); }
.pcard:focus-within { outline:2px solid var(--df-primary); outline-offset:2px; }
.pcard svg { width:100%; height:84px; }
.pcard .pradio { position:absolute; top:8px; right:8px; width:18px; height:18px; border-radius:50%; border:1.5px solid var(--df-div); background: var(--df-card); display:flex; align-items:center; justify-content:center; color:#fff; }
.pcard.on .pradio { background: var(--df-primary); border-color: var(--df-primary); }
.pcard .pradio svg { width:12px; height:12px; stroke-width:3; }
.pcard .pct { display:flex; flex-direction:column; }
.pcard .pct b { font-size:14px; font-weight:600; }
.pcard .pct small { font-size:12px; color: var(--df-sec); }
.pcard .pw, .pcard .pf { fill: color-mix(in srgb, #c8b89a 55%, var(--df-card)); stroke: var(--df-sec); stroke-width:3; }
.pcard .pl { stroke: var(--df-sec); stroke-width:3; }
.pcard .pw2 { fill: color-mix(in srgb, var(--df-sec) 45%, var(--df-card)); stroke: var(--df-sec); stroke-width:1.5; }
.pcard .pw3 { fill: color-mix(in srgb, var(--df-sec) 22%, var(--df-card)); stroke: var(--df-sec); stroke-width:1.5; }
.pcard .pa { fill: var(--df-card); stroke: var(--df-sec); stroke-width:1; }
.pcard .pb { fill: color-mix(in srgb, #7fa7c0 50%, var(--df-card)); }
.pcard .pc { fill: color-mix(in srgb, #a08465 70%, var(--df-card)); }
.pcard .pm { stroke: var(--df-primary); stroke-width:2.5; fill:none; }
.fnrow { display:flex; align-items:center; gap:16px; padding:6px 0 4px; }
.fnrow .f { align-self:center; }
.compass { width:120px; height:120px; flex:none; overflow:visible; stroke:none; fill:none; }
.compass .cr { fill: color-mix(in srgb, var(--df-primary) 6%, var(--df-card)); stroke: var(--df-div); stroke-width:1.5; }
.compass .ctk { stroke: var(--df-sec); stroke-width:1.5; opacity:.5; }
.compass .carw { cursor:pointer; }
.compass .carw .cb { fill: transparent; stroke:none; }
.compass .carw:hover .cb { fill: var(--df-hover); }
.compass .carw .ca { stroke: var(--df-sec); stroke-width:1.8; fill:none; stroke-linecap:round; stroke-linejoin:round; }
.compass .carw.on .cb { fill: var(--df-primary); }
.compass .carw.on .ca { stroke:#fff; }
.compass .cn { fill: var(--df-primary); }
.compass .cs { fill: color-mix(in srgb, var(--df-sec) 45%, var(--df-card)); }
.compass .cc { fill: var(--df-card); stroke: var(--df-sec); stroke-width:1.5; }
.compass .ct { font: 700 11px sans-serif; text-anchor:middle; dominant-baseline:central; fill: var(--df-primary); }
.compass.unset .cn { fill: color-mix(in srgb, var(--df-sec) 45%, var(--df-card)); }
/* 0.14.9.10: frame */
.frlab { position:absolute; transform:translate(-50%,-50%); background: var(--df-primary); color:#fff; font-size:12px; font-weight:600; padding:2px 8px; border-radius:999px; pointer-events:none; z-index:3; white-space:nowrap; }
.frgrid { display:flex; gap:16px; align-items:center; }
.frins { flex:1; display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; }
.frins input { width:100%; box-sizing:border-box; }
.frfoot { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; font-size:13px; }
.frfoot .chk { display:flex; align-items:center; gap:6px; }
/* 0.14.9.10: robot vacuums */
.rbtabs { width:fit-content; } /* 0.14.9.14: the steps' segmented look */
.rbmain { display:flex; gap:8px; }
.rbmain .btn, .rbtools .btn { --mdc-icon-size:18px; }
.rbaddw { position:relative; }
.rbaddl { position:absolute; left:0; top:calc(100% + 4px); z-index:5; min-width:240px; background: var(--df-card); border:1px solid var(--df-div); border-radius:12px; box-shadow:0 8px 24px rgba(0,0,0,.18); padding:4px; display:flex; flex-direction:column; }
.rbaddl .asrow { display:flex; align-items:center; gap:10px; padding:8px; border:0; background:transparent; border-radius:10px; font:inherit; cursor:pointer; text-align:left; color: var(--primary-text-color); }
.rbaddl .asrow:hover { background: var(--df-hover); }
.rbchip ha-icon { --mdc-icon-size:20px; color: var(--df-primary); }
.rbchip > span { display:flex; flex-direction:column; align-items:flex-start; gap:1px; }
.rbchip .stat { font-size:11px; gap:4px; } .rbchip .stat svg { width:13px; height:13px; stroke-width:2.2; }
.rbpic2 { display:flex; align-items:center; gap:12px; font-size:13px; color: var(--df-sec); }
.rbpic2 input { flex:1; }
.rbpace2 { display:flex; flex-direction:column; gap:4px; }
.rbpace2 .rbprow { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:6px 0; border-bottom:1px solid var(--df-div); }
.rbpace2 .rbprow.def { font-weight:600; }
.rbpace2 .rbpn { display:flex; align-items:center; gap:8px; --mdc-icon-size:18px; }
.rbpace2 select { font: inherit; font-size:13px; border:1px solid var(--df-div); border-radius:16px; padding:4px 10px; background: var(--df-card); color: var(--primary-text-color); }
`;
function glueShapes(shapes, ratio, tol = 4) {
  const ids = Object.keys(shapes).filter((k) => Array.isArray(shapes[k]) && shapes[k].length >= 3);
  const S = {};
  for (const k of ids) S[k] = shapes[k].map((p) => [p[0], p[1] / ratio, ...p.slice(2)]);
  const area = (P) => P.reduce((a, p, i) => a + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
  const edge = (P, i) => {
    if (Number(P[i][3])) return null;
    const A = P[i];
    const B = P[(i + 1) % P.length];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 0.2) return null;
    const u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
    const sgn = area(P) > 0 ? 1 : -1;
    return { i, A, B, L, u, n: [u[1] * sgn, -u[0] * sgn] };
  };
  let moved = 0;
  const pairs =  new Map();
  const strips = [];
  const lines = [];
  for (let p = 0; p < ids.length; p++) {
    for (let q = p + 1; q < ids.length; q++) {
      const PA = S[ids[p]];
      const PB = S[ids[q]];
      for (let i = 0; i < PA.length; i++) {
        for (let j = 0; j < PB.length; j++) {
          const a = edge(PA, i);
          const b = edge(PB, j);
          if (!a || !b) continue;
          if (Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) > 0.03) continue;
          if (a.n[0] * b.n[0] + a.n[1] * b.n[1] > -0.9) continue;
          const g = (a.A[0] - b.A[0]) * a.n[0] + (a.A[1] - b.A[1]) * a.n[1];
          if (g <= 0.01 || g > 25) continue;
          const t = (P) => P[0] * a.u[0] + P[1] * a.u[1];
          const [a0, a1] = [t(a.A), t(a.B)].sort((x, y) => x - y);
          const [b0, b1] = [t(b.A), t(b.B)].sort((x, y) => x - y);
          const ov = Math.min(a1, b1) - Math.max(a0, b0);
          if (ov <= 0.2) continue;
          const key = `${ids[p]}|${ids[q]}`;
          const mid = (Math.max(a0, b0) + Math.min(a1, b1)) / 2;
          const onA = [a.A[0] + a.u[0] * (mid - t(a.A)), a.A[1] + a.u[1] * (mid - t(a.A))];
          const onB = [b.A[0] + a.u[0] * (mid - t(b.A)), b.A[1] + a.u[1] * (mid - t(b.A))];
          const inside = (P, x, y) => {
            let c = false;
            for (let m = 0, n = P.length - 1; m < P.length; n = m++) {
              if (P[m][1] > y !== P[n][1] > y && x < (P[n][0] - P[m][0]) * (y - P[m][1]) / (P[n][1] - P[m][1]) + P[m][0]) c = !c;
            }
            return c;
          };
          const eps = 0.05;
          if (!inside(PB, onA[0] - a.n[0] * eps, onA[1] - a.n[1] * eps) || !inside(PA, onB[0] - b.n[0] * eps, onB[1] - b.n[1] * eps)) continue;
          if (g > tol) continue;
          const at = (E, sv) => [E.A[0] + a.u[0] * (sv - t(E.A)), E.A[1] + a.u[1] * (sv - t(E.A))];
          const s0 = Math.max(a0, b0);
          const s1 = Math.min(a1, b1);
          strips.push({ key, pts: [at(a, s0), at(a, s1), at(b, s1), at(b, s0)] });
          const ca = ov / a.L;
          const cb = ov / b.L;
          const shift = (P, e, d) => {
            for (const k of [e.i, (e.i + 1) % P.length]) P[k] = [P[k][0] - e.n[0] * d, P[k][1] - e.n[1] * d, ...P[k].slice(2)];
          };
          if (ca > 0.8 && cb > 0.8) {
            shift(PA, a, g / 2);
            shift(PB, b, g / 2);
            pairs.set(key, { a: ids[p], b: ids[q], how: "meet" });
          } else if (ca >= cb) {
            shift(PA, a, g);
            pairs.set(key, { a: ids[p], b: ids[q], how: "a" });
          } else {
            shift(PB, b, g);
            pairs.set(key, { a: ids[p], b: ids[q], how: "b" });
          }
          moved++;
          const ea = edge(PA, i);
          if (ea) {
            const at2 = (sv) => [ea.A[0] + a.u[0] * (sv - t(ea.A)), ea.A[1] + a.u[1] * (sv - t(ea.A))];
            const pb = edge(PB, j);
            const g2 = pb ? (ea.A[0] - pb.A[0]) * a.n[0] + (ea.A[1] - pb.A[1]) * a.n[1] : 1;
            if (Math.abs(g2) < 0.05) lines.push([at2(s0), at2(s1)]);
          }
        }
      }
    }
  }
  const out = {};
  for (const k of ids) out[k] = S[k].map((p) => [+p[0].toFixed(3), +(p[1] * ratio).toFixed(3), ...p.slice(2)]);
  const back = (P) => P.map(([x, y]) => [+x.toFixed(3), +(y * ratio).toFixed(3)]);
  return { shapes: out, moved, pairs: [...pairs.values()], strips: strips.map((x) => ({ key: x.key, pts: back(x.pts) })), lines: lines.map(back) };
}
function ptInPoly(x, y, poly, ratio = 1) {
  poly = dfFlatShape(poly, ratio) || [];
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function guessOpenAs(eid, hass, name) {
  const st = eid && hass && hass.states[eid];
  const dc = st && st.attributes.device_class || "";
  const n = `${eid || ""} ${name || ""} ${eid ? entName({ states: { [eid]: st } }, eid) : ""}`.toLowerCase();
  if (/shutter|roller|blind|rolet|\brola|ρολ|jalous|persian|store|tapparell|persiana/.test(n)) return "shutter";
  if (String(eid || "").startsWith("cover.")) return ["door", "garage", "gate"].includes(dc) ? "door" : dc === "window" ? "window" : "shutter";
  if (["door", "garage_door"].includes(dc)) return "door";
  return "window";
}
function entName(hass, e) {
  const st = hass && hass.states && hass.states[e];
  const fn = st && st.attributes && st.attributes.friendly_name;
  if (fn) return fn;
  const re = hass && hass.entities && hass.entities[e];
  if (re) {
    const dv = re.device_id && hass.devices && hass.devices[re.device_id];
    const dn = dv && (dv.name_by_user || dv.name);
    const en = re.name || "";
    if (dn || en) return [dn, en].filter(Boolean).join(" ");
  }
  return e;
}

function dfRoomIcon(name) {
  const n = String(name || "").toLowerCase();
  const by = [
    [/kitchen|κουζ|küche/, "mdi:silverware-fork-knife"],
    [/bath|μπάν|bad\b/, "mdi:shower"],
    [/wc|toilet|τουαλ/, "mdi:toilet"],
    [/living|σαλόν|wohn/, "mdi:sofa"],
    [/bed|υπνοδ|schlaf|room|δωμάτ|zimmer/, "mdi:bed"],
    [/entr|είσοδ|eingang|hall|διάδρ|corridor|flur/, "mdi:door"],
    [/balcon|μπαλκ|terrace|βεράντ/, "mdi:balcony"],
    [/garage|parking|γκαράζ|πάρκ/, "mdi:garage"],
    [/office|γραφ|büro|study/, "mdi:desk"],
    [/laundry|πλυντ|wasch/, "mdi:washing-machine"],
    [/garden|κήπ|garten/, "mdi:flower"],
    [/storage|αποθ|keller|cellar/, "mdi:archive"]
  ];
  const hit = by.find(([re]) => re.test(n));
  return hit ? hit[1] : "mdi:floor-plan";
}

var WHAT_ICON = {
  "lights:light": ["mdi:lightbulb", ["light"]],
  "plugs_switches:plug": ["mdi:power-socket-eu", ["switch", "light"]],
  "climate:ac": ["mdi:air-conditioner", ["climate"]],
  "climate:fan": ["mdi:fan", ["fan"]],
  "appliances:air_purifier": ["mdi:air-purifier", ["fan"]],
  "appliances:dehumidifier": ["mdi:air-humidifier", ["humidifier"]],
  "contacts:door": ["mdi:door", ["binary_sensor", "cover"]],
  "contacts:window": ["mdi:window-closed-variant", ["binary_sensor", "cover"]],
  "covers:shutter": ["mdi:window-shutter", ["cover"]],
  "contacts:garage": ["mdi:garage", ["cover", "binary_sensor"]],
  "security:lock": ["mdi:lock", ["lock"]],
  "motion:motion": ["mdi:motion-sensor", ["binary_sensor"]],
  "sensors:temp": ["mdi:thermometer", ["sensor"]],
  "security:alarm": ["mdi:shield-home", ["alarm_control_panel"]],
  "safety:smoke": ["mdi:smoke-detector-variant", ["binary_sensor"]],
  "cameras:camera": ["mdi:cctv", ["camera"]],
  "appliances:washer": ["mdi:washing-machine", []],
  "appliances:dryer": ["mdi:tumble-dryer", []],
  "appliances:dishwasher": ["mdi:dishwasher", []],
  "appliances:oven": ["mdi:stove", []],
  "appliances:fridge": ["mdi:fridge-outline", []],
  "appliances:coffee": ["mdi:coffee-maker-outline", []],
  "appliances:printer": ["mdi:printer-3d", []],
  "appliances:vacuum": ["mdi:robot-vacuum", ["vacuum"]],
  "appliances:mower": ["mdi:robot-mower", ["lawn_mower"]],
  "media:tv": ["mdi:television", ["media_player"]],
  "media:speaker": ["mdi:speaker", ["media_player"]],
  "network:router": ["mdi:router-wireless", []],
  "energy:meter": ["mdi:meter-electric", ["sensor"]],
  "energy:solar": ["mdi:solar-power", ["sensor"]],
  "energy:battery": ["mdi:home-battery", ["sensor"]],
  "moving:phone": ["mdi:cellphone", []],
  "moving:car": ["mdi:car", []],
  "garden:valve": ["mdi:valve", ["valve", "switch"]],
  "garden:plant": ["mdi:flower", ["plant", "sensor"]],
  "buttons:panel": ["mdi:tablet-dashboard", []],
  "buttons:remote": ["mdi:remote", ["event", "sensor", "binary_sensor", "button", "remote"]],
  "lights:wall_switch": ["mdi:light-switch", []],
  "plugs_switches:strip": ["mdi:power-socket-eu", []],
  "plugs_switches:relay": ["mdi:electric-switch", ["light"]],
  "security:doorbell": ["mdi:doorbell-video", []],
  "helpers:service": ["mdi:puzzle-outline", []],
  "helpers:room": ["mdi:home-search-outline", []],
  "network:bt_proxy": ["mdi:bluetooth-connect", []],
  "network:hub": ["mdi:hub-outline", []],
  "buttons:controller": ["mdi:tune-vertical-variant", []],
  "network:client": ["mdi:lan-connect", ["device_tracker"]],
  "appliances:printer_part": ["mdi:printer-3d-nozzle", []]
};
function dfWhatIcon(line, eid) {
  const wi = line && WHAT_ICON[line];
  return wi && !wi[1].includes(String(eid || "").split(".")[0]) ? wi[0] : null;
}

var DeviceFloorplanPanel = class extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.plans = [];
    this.devices = [];
    this.byId =  new Map();
    this.areas = [];
    this.areaById =  new Map();
    this.floors = [];
    this.skipped =  new Set();
    this.seen =  new Set();
    this.mainEntity = {};
    this.deviceOpts = {};
    this.partOf = {};
    this.setupDone = true;
    this.work = null;
    this._undo = [];
    this._redo = [];
    this._seenQueue =  new Set();
    this.s = {
      planId: lsGet("plan", null),
      tool: "place",
      guide: lsGet("guide", true),
      guideOpen: lsGet("guideOpen", false),
      more: lsGet("more", false),
      colorBy: lsGet("colorBy", "conn"),
      names: lsGet("names", "hover"),
      groupBy: lsGet("groupBy", "room"),
      allFloors: false,
      conn: [],
      type: [],
      status: [],
      newOnly: false,
      viewBy: {},
      q: "",
      pop: null,
      collapsed: {},
      sel: null,
      placing: null,
      placingRoom: null,
      queue: true,
      z: 1,
      tx: 0,
      ty: 0,
      fan: null,
      m1: null,
      m2: null,
      mh: null,
      ask: false,
      skipAuto: false,
      lenInput: "",
      flash: null,
      toast: null,
      dialog: null,
      save: "ok",
      loading: true,
      error: null,
      layersOpen: false,
      toolsOpen: lsGet("tools", true),
      sideHidden: lsGet("sideHidden", false),
      optsHidden: lsGet("optsHidden", false),
      sideW: lsGet("sideW", 360),
      placingBox: null,
      layers: lsGet("layers", { refs: true, rooms: true, devices: true }),
      refSel: null,
      refLen: "",
      menu: null,
      img: {}
    };
    this.mergedInto = {};
    this.templates = [];
    this._onKey = this._onKey.bind(this);
  }
  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._watchConn(hass);
    if (first) {
      this._init();
    } else this._hydrateSoon();
  }
  get hass() {
    return this._hass;
  }
  set narrow(v) {
    this._narrow = v;
  }
  set panel(_p) {
  }
  set route(_r) {
  }
  connectedCallback() {
    window.addEventListener("keydown", this._onKey);
    if (!window.__dfcPic) import(`${STATIC}/device-floorplan-card.js?v=${VERSION}`).then(() => this._render && this.work && this._render()).catch(() => {
    });
    if (this._vp && this._ro) this._ro.observe(this._vp.parentElement);
  }
  _watchConn(hass) {
    const conn = hass && hass.connection;
    if (!conn || typeof conn.addEventListener !== "function" || this._conn === conn) return;
    this._unwatchConn();
    this._conn = conn;
    this._onReady = () => {
      if (this.s.error) return this._reload();
      if (this.s.save === "err") {
        this.s.save = "busy";
        this._flushSave();
      }
    };
    conn.addEventListener("ready", this._onReady);
  }
  _unwatchConn() {
    if (this._conn && this._onReady && typeof this._conn.removeEventListener === "function") this._conn.removeEventListener("ready", this._onReady);
    this._conn = null;
    this._onReady = null;
  }
  disconnectedCallback() {
    this._unwatchConn();
    window.removeEventListener("keydown", this._onKey);
    if (this._ro) this._ro.disconnect();
    this._flushSave();
  }
  _reload() {
    this.s.error = null;
    this.s.loading = true;
    this._render();
    this._init();
  }
  _ws(type, extra = {}) {
    return this._hass.callWS({ type: `${WS}/${type}`, ...extra });
  }
  async _init() {
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><div class="app" id="app"></div>`;
    this._app = this.shadowRoot.getElementById("app");
    this._bindRoot();
    if (!customElements.get("ha-state-icon")) customElements.whenDefined("ha-state-icon").then(() => this._render());
    fetch(`${STATIC}/templates/templates.json?v=${VERSION}`).then((r) => r.json()).then((j) => {
      this.templates = j.templates || [];
      this._render();
    }).catch(() => {
    });
    try {
      await this._load();
      const params = new URLSearchParams(window.location.search);
      if (params.get("new")) this.s.newOnly = true;
    } catch (err) {
      this.s.error = errText(err);
    }
    this.s.loading = false;
    this._render();
    let seen = false;
    try {
      seen = window.localStorage.getItem("device_floorplan_intro_seen_v1") === "1";
    } catch (_e) {
      seen = false;
    }
    if (!seen && !this.s.error) this._showIntro();
  }
  async _showIntro() {
    try {
      await import(`${STATIC}/intro/device-floorplan-intro.js?v=${VERSION}`);
    } catch (_e) {
      return;
    }
    let el = this.shadowRoot.querySelector("device-floorplan-intro");
    if (el) el.remove();
    el = document.createElement("device-floorplan-intro");
    el.setAttribute("image-base", `${STATIC}/intro/`);
    el.style.cssText = "position:relative;z-index:var(--z-intro, 80)";
    el.setAttribute("guide-url", `${STATIC}/guide/sketch.html`);
    el.addEventListener("intro-action", (e) => {
      el.remove();
      const action = e.detail && e.detail.action;
      if (action === "later") return;
      this.s.form = { fromIntro: true, samplesFirst: action === "sample" };
      if (this.plans.length) this.s.dialog = { type: "create" };
      this._render();
    });
    this.shadowRoot.appendChild(el);
  }
  async _load() {
    const [st, dv] = await Promise.all([this._ws("state"), this._ws("devices")]);
    this._applyState(st);
    this._applyDevices(dv);
    if (!this.plans.find((p) => p.id === this.s.planId)) this.s.planId = this.plans[0] ? this.plans[0].id : null;
    this._openPlan(this.s.planId, true);
  }
  _applyState(st) {
    this.plans = st.plans.slice().sort((a, b) => this._planOrder(a) - this._planOrder(b));
    this.skipped = new Set(st.skipped);
    this.seen = new Set(st.seen);
    this.mainEntity = st.main_entity || {};
    this.deviceOpts = st.device_opts || {};
    this.setupDone = !!st.setup_done;
    this.aiShare = !!st.ai_share;
    this.property = st.property || null;
    this.backendVersion = st.version || null;
  }
  _planOrder(p) {
    if (p.kind === "floor") return -(p.level ?? 0) * 10;
    return 1e5 + (p.sort || 0);
  }
  _applyDevices(dv) {
    this.applSugg = dv.appliance_suggestions || [];
    this.areas = dv.areas;
    this.areaById = new Map(this.areas.map((a) => [a.area_id, a]));
    const loose = (dv.loose || []).map((e) => {
      const area = e.area_id ? this.areaById.get(e.area_id) : null;
      return {
        id: `entity:${e.entity_id}`,
        entity_id: e.entity_id,
        loose: true,
        name: e.name,
        manufacturer: null,
        model: null,
        area_id: e.area_id,
        area_name: area ? area.name : null,
        floor_id: area ? area.floor_id : null,
        integration: null,
        platform: e.platform,
        conns: [],
        virtual: false,
        group: e.group || "helpers",
        category: e.category || e.group || "helpers",
        physical: !!e.physical,
        main_entity: e.entity_id,
        entities: [],
        merged: [],
        parts: [],
        search: `${e.entity_id} ${e.name}`.toLowerCase()
      };
    });
    this.devices = dv.devices.concat(loose);
    this.byId = new Map(this.devices.map((d) => [d.id, d]));
    this.floors = (dv.floors || []).slice().sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
    this.mergedInto = dv.merged_into || {};
    this.partOf = dv.part_of || {};
  }
  _plan() {
    return this.plans.find((p) => p.id === this.s.planId) || null;
  }
  _openPlan(planId, initial = false) {
    if (!initial) this._flushSave();
    this.s.planId = planId;
    lsSet("plan", planId);
    const plan = this._plan();
    this.work = plan ? { positions: clone(plan.positions) || {}, anchors: clone(plan.anchors) || {}, refs: clone(plan.refs) || [], hidden_rooms: clone(plan.hidden_rooms) || [], bonds: clone(plan.bonds) || {}, bond_meta: clone(plan.bond_meta) || {}, phantoms: clone(plan.phantoms) || {}, shapes: clone(plan.shapes) || {} } : null;
    this._undo = [];
    this._redo = [];
    if (this._adoptSamePos) this._adoptSamePos();
    Object.assign(this.s, { sel: null, memberView: null, stack: null, itip: null, placing: null, placingRoom: null, fan: null, m1: null, m2: null, mh: null, ask: false, z: 1, g: 1, tx: 0, ty: 0, refSel: null, menu: null, layersOpen: false, imgFailed: null });
    if (!this.s.dialog) this.s.form = null;
    if (plan) {
      let dirty = false;
      const legacy = lsGet(`ignored_${plan.id}`, null);
      if (legacy && legacy.length && !this.work.hidden_rooms.length) {
        this.work.hidden_rooms = legacy.slice();
        dirty = true;
      }
      if (legacy) lsSet(`ignored_${plan.id}`, null);
      for (const [child, parent] of Object.entries({ ...this.mergedInto || {}, ...this.partOf || {} })) {
        if (this.work.positions[child]) {
          if (!this.work.positions[parent]) this.work.positions[parent] = this.work.positions[child];
          delete this.work.positions[child];
          dirty = true;
        }
      }
      if (dirty) setTimeout(() => this._scheduleSave(), 0);
      this._signImage(plan);
    }
    if (plan) this.s.tool = this._firstOpenStep();
  }
  _imageType() {
    const p = this._plan();
    return p ? p.image_type : "top";
  }
  _scopeFloor() {
    const p = this._plan();
    if (!p || p.kind !== "floor" || !p.floor_id || this.s.allFloors) return null;
    return p.floor_id;
  }
  _inScope(d) {
    const f = this._scopeFloor();
    if (!f) return true;
    return !d.area_id || !d.floor_id || d.floor_id === f;
  }
  _otherFloorPlan(d) {
    const p = this._plan();
    if (p && p.site && this.property) return this.plans.find((o) => o.id !== p.id && this._inHouse(o) && o.positions && o.positions[d.id]) || null;
    const src = this._containerSrc(p);
    if (src) return src.positions && src.positions[d.id] ? src : null;
    if (!p || p.kind !== "floor") return null;
    return this.plans.find((o) => o.id !== p.id && o.kind === "floor" && o.positions && o.positions[d.id]) || null;
  }
  _inHouse(o) {
    const pr = this.property;
    if (!pr || !o || o.site || this._linkedOf(o)) return false;
    return o.id === pr.main_plan || !!o.in_house;
  }
  _houseName() {
    return this.property && this.property.house_name || "House";
  }
  _linkedOf(o) {
    const b = (this.property && this.property.linked || []).find((x) => o && x.plan_id === o.id);
    return b ? b.building : null;
  }
  _buildings() {
    const out = [];
    for (const b of this.property && this.property.linked || []) {
      const p = this.plans.find((x) => x.id === b.plan_id);
      if (!p) continue;
      let g = out.find((x) => x.name === b.building);
      if (!g) out.push(g = { name: b.building, plans: [] });
      g.plans.push(p);
    }
    for (const g of out) g.plans.sort((a, b) => (b.level ?? 0) - (a.level ?? 0));
    return out;
  }
  _containerSrc(p) {
    const pr = this.property;
    if (!pr || pr.manage !== "site" || !p || p.id !== pr.main_plan) return null;
    return this.plans.find((o) => o.id === pr.site_plan) || null;
  }
  _elseName() {
    const p = this._plan();
    if (this._containerSrc(p)) return `On ${this._containerSrc(p).name}`;
    return p && p.site && this.property ? `In ${this._houseName()}` : "On another floor";
  }
  _status(d) {
    if (this.skipped.has(d.id)) return "skipped";
    const pos = this.work && this.work.positions[d.id];
    if (pos) return pos.approx ? "approx" : "placed";
    if (d.all_hidden) return "skipped";
    if (this._otherFloorPlan(d)) return "elsewhere";
    if (this._inHiddenRoom(d)) return "hiddenroom";
    return "unplaced";
  }
  _isNew(d) {
    return this.setupDone && !d.loose && !this.seen.has(d.id) && !d.virtual && !d.net_client;
  }
  _listable(d) {
    if (d.split) return !!(this.work && this.work.positions[d.id]);
    if (!d.loose || d.physical) return true;
    return !!(this.work && this.work.positions[d.id]) || !!this.s.q.trim();
  }
  _counted(d) {
    if (d.split) return false;
    return !d.loose || d.physical || !!(this.work && this.work.positions[d.id]);
  }
  _hay(d) {
    return `${d.name} ${d.area_name || ""} ${d.model || ""} ${d.manufacturer || ""} ${d.integration || ""} ${d.search || ""}`.toLowerCase();
  }
  _matchedEntity(d) {
    const q = this.s.q.trim().toLowerCase();
    if (!q || d.loose) return null;
    const own = `${d.name} ${d.area_name || ""} ${d.model || ""} ${d.manufacturer || ""} ${d.integration || ""}`.toLowerCase();
    if (own.includes(q)) return null;
    const e = (d.entities || []).find((x) => `${x.entity_id} ${x.name}`.toLowerCase().includes(q));
    if (e) return e.name || e.entity_id;
    const word = (d.search || "").split(" ").find((w) => w.includes(q));
    return word || null;
  }
  _roomsForPlan(withEmpty = false) {
    const f = this._scopeFloor();
    const counts = {};
    for (const d of this.devices) {
      if (d.loose && !d.physical || !d.area_id || this.skipped.has(d.id) || !this._inScope(d)) continue;
      counts[d.area_id] = (counts[d.area_id] || 0) + 1;
    }
    return this.areas.filter((a) => this._placedHere(a.area_id) || (withEmpty || counts[a.area_id]) && (!f || a.floor_id === f || !a.floor_id)).map((a) => {
      const mate = this._levelMates(this._plan()).find((p) => (p.anchors || {})[a.area_id] || (p.shapes || {})[a.area_id]);
      const away = f && a.floor_id && a.floor_id !== f ? (this.floors.find((x) => x.floor_id === a.floor_id) || {}).name || "another floor" : null;
      return { ...a, count: counts[a.area_id] || 0, pos: this.work ? this.work.anchors[a.area_id] : null, ignored: this._ignoredRooms().includes(a.area_id), mate: mate ? mate.name : null, away };
    });
  }
  _placedHere(aid) {
    return !!(this.work && ((this.work.anchors || {})[aid] || (this.work.shapes || {})[aid]));
  }
  _ignoredRooms() {
    return this.work && this.work.hidden_rooms || [];
  }
  _inHiddenRoom(d) {
    return !!(d.area_id && this.work && this.work.hidden_rooms.includes(d.area_id) && !this.work.positions[d.id]);
  }
  _signImage(plan) {
    if (!plan || !this._hass) return;
    this._signing = this._signing ||  new Set();
    for (const key of ["image_url", "image_fallback_url"]) {
      const url = plan[key];
      if (!url || this.s.img[url] || this._signing.has(url)) continue;
      this._signing.add(url);
      signUrl(this._hass, url).then((signed) => {
        this.s.img[url] = signed;
      }).catch(() => {
        this.s.img[url] = url;
      }).finally(() => {
        this._signing.delete(url);
        this._render();
      });
    }
  }
  _imgSrc(plan) {
    if (!plan || !plan.image_url) return null;
    if (this.s.imgFailed === plan.image_url && plan.image_fallback_url) return this.s.img[plan.image_fallback_url] || null;
    return this.s.img[plan.image_url] || null;
  }
  _scale() {
    const p = this._plan();
    if (!p || !p.width || !p.height || !this.work) return { x: null, y: null, refs: [] };
    const per = {};
    for (const r of this.work.refs) {
      const px = Math.hypot((r.bx - r.ax) * p.width / 100, (r.by - r.ay) * p.height / 100);
      if (px > 0) per[r.dir] = r.length / px;
    }
    const one = per.h || per.v || null;
    return { x: per.h || one, y: per.v || one, h: per.h, v: per.v, refs: this.work.refs };
  }
  _roomM2(aid) {
    const p = this._plan();
    const sc = this._scale();
    const sh = this.work && (this.work.shapes || {})[aid];
    if (!p || !sc.x || !sc.y || !Array.isArray(sh) || sh.length < 3) return "";
    const a = dfShapeArea(sh, this._ratio()) * (p.width / 100) * (p.height / 100) * sc.x * sc.y;
    if (!(a > 0)) return "";
    const us = this._hass && this._hass.config && this._hass.config.unit_system && this._hass.config.unit_system.length === "mi";
    const v = us ? a * 10.7639 : a;
    return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${us ? "ft\xB2" : "m\xB2"}`;
  }
  _distM(a, b) {
    const p = this._plan();
    const sc = this._scale();
    if (!sc.x || !p) return null;
    return Math.hypot((b.x - a.x) * p.width / 100 * sc.x, (b.y - a.y) * p.height / 100 * sc.y);
  }
  _matches(d, st) {
    const s = this.s;
    if (s.q.trim()) {
      if (!this._hay(d).includes(s.q.trim().toLowerCase())) return false;
      if (s.conn.length && !d.conns.some((c) => s.conn.includes(c))) return false;
      if (s.type.length && !s.type.some((t) => this._inType(d, t))) return false;
      return !s.status.length || s.status.includes(st) || s.status.includes("skipped") && st === "hiddenroom";
    }
    if (!this._listable(d)) return false;
    if (!this._inScope(d)) return false;
    if (s.conn.length && !d.conns.some((c) => s.conn.includes(c))) return false;
    if (s.type.length && !s.type.some((t) => this._inType(d, t))) return false;
    if (st === "hiddenroom" && !s.withHidden && !s.status.includes("hiddenroom")) return false;
    if (s.newOnly && !(this._isNew(d) && st !== "skipped")) return false;
    if (d.integration === "mobile_app" && !(d.category && (this.deviceOpts[d.id] || {}).category) && (st === "unplaced" || st === "new")) return false;
    if (s.status.length && !s.withHidden) {
      const ok = s.status.includes(st);
      if (!ok) return false;
    } else if (st === "skipped") return false;
    return true;
  }
  _markerMatch(d, st) {
    const s = this.s;
    if (this._fresh && this._fresh.has(d.id)) return true;
    if (s.q.trim()) return this._hay(d).includes(s.q.trim().toLowerCase());
    if (s.conn.length && !d.conns.some((c) => s.conn.includes(c))) return false;
    if (s.type.length && !s.type.some((t) => this._inType(d, t))) return false;
    const onPlan = s.status.filter((x) => x === "approx" || x === "placed");
    if (onPlan.length && !onPlan.includes(st)) return false;
    return true;
  }
  _filtering() {
    const s = this.s;
    return !!(s.conn.length || s.type.length || s.newOnly || s.q);
  }
  _snap() {
    return { positions: clone(this.work.positions), anchors: clone(this.work.anchors), refs: clone(this.work.refs), hidden_rooms: clone(this.work.hidden_rooms), bonds: clone(this.work.bonds || {}), bond_meta: clone(this.work.bond_meta || {}), phantoms: clone(this.work.phantoms || {}), shapes: clone(this.work.shapes || {}), skipped: [...this.skipped] };
  }
  _pushUndo(snap) {
    this._undo.push(snap || this._snap());
    if (this._undo.length > 50) this._undo.shift();
    this._redo = [];
  }
  _restore(snap) {
    const before = new Set(this.skipped);
    this.work.positions = snap.positions;
    this.work.anchors = snap.anchors;
    this.work.refs = snap.refs;
    this.work.hidden_rooms = snap.hidden_rooms || [];
    this.work.bonds = snap.bonds || {};
    this.work.bond_meta = snap.bond_meta || {};
    this.work.phantoms = snap.phantoms || {};
    this.work.shapes = snap.shapes || {};
    const after = new Set(snap.skipped);
    const nowSkipped = [...after].filter((x) => !before.has(x));
    const nowUnskipped = [...before].filter((x) => !after.has(x));
    this.skipped = after;
    if (nowSkipped.length) this._ws("devices/skip", { device_ids: nowSkipped, skipped: true }).catch((e) => this._saveError(e));
    if (nowUnskipped.length) this._ws("devices/skip", { device_ids: nowUnskipped, skipped: false }).catch((e) => this._saveError(e));
    this._scheduleSave();
  }
  _undoAct() {
    if (!this._undo.length || !this.work) return;
    const snap = this._undo.pop();
    this._redo.push(this._snap());
    this._restore(snap);
    this.s.toast = null;
    this._render();
  }
  _redoAct() {
    if (!this._redo.length || !this.work) return;
    const snap = this._redo.pop();
    this._undo.push(this._snap());
    this._restore(snap);
    this._render();
  }
  _change(fn, snap) {
    if (!this.work) return;
    this._pushUndo(snap);
    fn();
    this._scheduleSave();
    this._render();
  }
  _scheduleSave() {
    this.s.save = "busy";
    clearTimeout(this._saveT);
    this._saveT = setTimeout(() => this._flushSave(), 600);
    this._renderSave();
  }
  async _flushSave() {
    clearTimeout(this._saveT);
    this._saveT = null;
    const plan = this._plan();
    if (!plan || !this.work || this.s.save !== "busy") return;
    const bonds = {};
    for (const [k, v] of Object.entries(this.work.bonds || {})) {
      const m = v.filter((id) => this.work.positions[id]);
      if (m.length >= 2) bonds[k] = m;
    }
    this.work.bonds = bonds;
    const bondMeta = {};
    for (const [k, v] of Object.entries(this.work.bond_meta || {})) if (bonds[k]) bondMeta[k] = v;
    this.work.bond_meta = bondMeta;
    const phantoms = {};
    for (const [k, v] of Object.entries(this.work.phantoms || {})) phantoms[k] = { ...v, members: (v.members || []).filter((id) => this.work.positions[id]) };
    this.work.phantoms = phantoms;
    const body = { plan_id: plan.id, positions: this.work.positions, anchors: this.work.anchors, refs: this.work.refs, hidden_rooms: this.work.hidden_rooms, bonds, bond_meta: bondMeta, phantoms, shapes: this.work.shapes || {} };
    try {
      const res = await this._ws("plan/update", body);
      Object.assign(plan, { positions: res.positions, anchors: res.anchors, refs: res.refs, hidden_rooms: res.hidden_rooms, bonds: res.bonds || {}, bond_meta: res.bond_meta || {}, phantoms: res.phantoms || {}, shapes: res.shapes || {}, frame_eff: res.frame_eff || {} });
      if (this._saveT === null && this.s.save === "busy") this.s.save = "ok";
    } catch (err) {
      this._saveError(err);
    }
    this._renderSave();
  }
  _saveError(err) {
    this.s.save = "err";
    this.s.saveErr = errText(err);
    this._renderSave();
  }
  _markSeen(ids) {
    for (const id of ids) if (!this.seen.has(id)) this._seenQueue.add(id);
    if (!this._seenQueue.size) return;
    clearTimeout(this._seenT);
    this._seenT = setTimeout(() => {
      const list = [...this._seenQueue];
      this._seenQueue.clear();
      list.forEach((id) => this.seen.add(id));
      this._ws("devices/seen", { device_ids: list }).catch(() => {
      });
    }, 800);
  }
  async _setSkipped(ids, skipped) {
    ids.forEach((id) => skipped ? this.skipped.add(id) : this.skipped.delete(id));
    this._markSeen(ids);
    try {
      await this._ws("devices/skip", { device_ids: ids, skipped });
    } catch (err) {
      this._saveError(err);
    }
  }
  _toast(text, withUndo = true) {
    this.s.toast = { text, undo: withUndo };
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => {
      this.s.toast = null;
      this._renderToast();
    }, 9e3);
    this._renderToast();
  }
  _stepsDone() {
    const plan = this._plan();
    if (!plan || !this.work) return [false, false, false];
    const angled = plan.image_type === "angled";
    const done1 = angled || this.work.refs.length > 0 || lsGet(`skip1_${plan.id}`, false);
    const rooms = this._roomsForPlan();
    const done2 = rooms.length > 0 && rooms.every((r) => r.pos || r.ignored);
    let left = 0;
    let inScope = 0;
    for (const d of this.devices) {
      if (!this._inScope(d) || !this._counted(d)) continue;
      const st = this._status(d);
      if (st !== "skipped" && st !== "hiddenroom") inScope++;
      if (st === "unplaced" || st === "approx") left++;
    }
    return [done1, done2, inScope > 0 && left === 0];
  }
  _firstOpenStep() {
    const plan = this._plan();
    if (!plan) return "place";
    const [d1, d2] = this._stepsDone();
    if (!d1) return "measure";
    if (!d2) return "rooms";
    return "place";
  }
  _glueState() {
    const sh = this.work && this.work.shapes || {};
    const key = JSON.stringify(sh);
    if (!this._glueC || this._glueC.key !== key) this._glueC = { key, res: glueShapes(sh, this._ratio()) };
    return this._glueC.res;
  }
  _gluePending() {
    return !!(this.work && this._glueState().moved);
  }
  _areaName(id) {
    return (this.areaById.get(id) || {}).name || id;
  }
  _setTool(tool) {
    if (tool === "measure" && this._imageType() === "angled") return;
    if (tool === "place" && this._gluePending()) {
      this._toast("Glue the Rooms first (step 2)", false);
      return;
    }
    Object.assign(this.s, { tool, roomHl: null, rmenu: null, m1: null, m2: null, mh: null, ask: false, placing: null, placingRoom: null, pop: null, refSel: null, fan: null, z: 1, g: 1, tx: 0, ty: 0 });
    this._render();
  }
};

Object.assign(DeviceFloorplanPanel.prototype, {
  _render() {
    if (this._openFor !== this.s.sel) {
      this._openFor = this.s.sel;
      this.s.whatOpen = null;
      this.s.idWhy = null;
      this.s.idRun = null;
    }
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(() => this._renderNow());
  },
  _dzApply() {
    const d = this.s.dialog;
    for (const st of this.shadowRoot.querySelectorAll(".frstage")) {
      if (!d) continue;
      let dz = st.querySelector(":scope > .dz");
      if (!dz) {
        dz = document.createElement("div");
        dz.className = "dz";
        while (st.firstChild) dz.appendChild(st.firstChild);
        st.appendChild(dz);
        const ctl = document.createElement("div");
        ctl.className = "dzctl";
        ctl.innerHTML = `<button data-act="dzz" data-v="out" aria-label="Zoom the view out" title="Zoom the view out (nothing changes size)">\u2212</button><span></span><button data-act="dzz" data-v="in" aria-label="Zoom the view in" title="Zoom the view in (nothing changes size)">+</button><button data-act="dzz" data-v="fit" aria-label="Fit the view" title="Fit the view">Fit</button>`;
        st.appendChild(ctl);
      }
      this._dzShow(st);
    }
  },
  _dzState() {
    const d = this.s.dialog;
    if (!d) return null;
    d._vz = d._vz || { z: 1, tx: 0, ty: 0 };
    return d._vz;
  },
  _dzShow(st) {
    const v = this._dzState();
    const dz = st && st.querySelector(":scope > .dz");
    if (!v || !dz) return;
    dz.style.transform = `translate(${v.tx}%, ${v.ty}%) scale(${v.z})`;
    const lab = st.querySelector(".dzctl span");
    if (lab) lab.textContent = `${Math.round(v.z * 100)}%`;
  },
  _dzTo(st, z, vx = 50, vy = 50) {
    const v = this._dzState();
    if (!v) return;
    z = clamp(z, 1, 8);
    const px = (vx - v.tx) / v.z;
    const py = (vy - v.ty) / v.z;
    const lim = (t) => clamp(t, 100 * (1 - z), 0);
    Object.assign(v, { z, tx: lim(vx - px * z), ty: lim(vy - py * z) });
    this._dzShow(st);
  },
  _dzPan(st, dxPct, dyPct) {
    const v = this._dzState();
    if (!v || v.z <= 1) return;
    const lim = (t) => clamp(t, 100 * (1 - v.z), 0);
    v.tx = lim(v.tx + dxPct);
    v.ty = lim(v.ty + dyPct);
    this._dzShow(st);
  },
  _spinDown(e) {
    const box = e.target.closest && e.target.closest("[data-spinbox]");
    if (!box) return false;
    const body = this._bodyRec(this.s.sel);
    if (!body || !body.pic || !body.pic.hl) return false;
    e.preventDefault();
    const pt = box.querySelector(".spinpt");
    let ox = body.pic.hl.ox ?? 50;
    let oy = body.pic.hl.oy ?? 50;
    const at = (ev) => {
      const r = box.getBoundingClientRect();
      ox = Math.round(clamp((ev.clientX - r.left) / r.width * 100, 0, 100) * 10) / 10;
      oy = Math.round(clamp((ev.clientY - r.top) / r.height * 100, 0, 100) * 10) / 10;
      pt.style.left = `${ox}%`;
      pt.style.top = `${oy}%`;
    };
    at(e);
    const up = () => {
      window.removeEventListener("pointermove", at);
      window.removeEventListener("pointerup", up);
      this._change(() => body.pic.hl = { ...body.pic.hl, ox, oy });
    };
    window.addEventListener("pointermove", at);
    window.addEventListener("pointerup", up);
    return true;
  },
  _dzDown(e) {
    const st = e.target.closest && e.target.closest(".frstage");
    if (!st || e.pointerType !== "touch") return;
    this._dzPts = this._dzPts ||  new Map();
    this._dzPts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this._dzPts.size !== 2) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    this._dzPinch = true;
    const mid = (P) => ({ x: (P[0].x + P[1].x) / 2, y: (P[0].y + P[1].y) / 2, d: Math.hypot(P[0].x - P[1].x, P[0].y - P[1].y) || 1 });
    let last = mid([...this._dzPts.values()]);
    const move = (ev) => {
      if (!this._dzPts.has(ev.pointerId)) return;
      this._dzPts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const now = mid([...this._dzPts.values()]);
      const r = st.getBoundingClientRect();
      const v = this._dzState();
      this._dzTo(st, v.z * (now.d / last.d), (now.x - r.left) / r.width * 100, (now.y - r.top) / r.height * 100);
      this._dzPan(st, (now.x - last.x) / r.width * 100, (now.y - last.y) / r.height * 100);
      last = now;
    };
    const up = (ev) => {
      this._dzPts.delete(ev.pointerId);
      if (this._dzPts.size < 2) {
        this._dzPinch = false;
        this._dzPts.clear();
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  },
  _dzRect(st) {
    const dz = st && st.querySelector(":scope > .dz");
    return (dz || st).getBoundingClientRect();
  },
  _renderNow() {
    if (!this._app) return;
    this._syncSplit();
    requestAnimationFrame(() => this._fitPop());
    const sideEl = this.shadowRoot.querySelector(".sidecol");
    if (sideEl && !this._lastSel && this.s.sel) this._listScroll = sideEl.scrollTop;
    const scroll = sideEl && this._lastSel === this.s.sel ? sideEl.scrollTop : !this.s.sel ? this._listScroll || 0 : 0;
    this._lastSel = this.s.sel;
    const focused = this.shadowRoot.activeElement;
    const focusId = focused && focused.id;
    const caret = focused && focused.selectionStart;
    const vsTop = (this.shadowRoot.getElementById("vscroll") || {}).scrollTop || 0;
    const tabsL = (this.shadowRoot.querySelector(".tabs") || {}).scrollLeft || 0;
    const KEEP = ".modal, .modal .dialog, .welcome, .welcome .dialog, .menu.appset, .menu.flmenu, .layerpop, .mkhelp";
    const path = (e) => {
      const p = [];
      for (let x = e; x && x !== this._app; x = x.parentElement) p.unshift([...x.parentElement.children].indexOf(x));
      return p.join("/");
    };
    const keep =  new Map();
    for (const r of this.shadowRoot.querySelectorAll(KEEP)) for (const e of [r, ...r.querySelectorAll("*")]) if (e.scrollTop) keep.set(path(e), [e.className, e.scrollTop]);
    this._app.innerHTML = this._html();
    if (keep.size) for (const r of this.shadowRoot.querySelectorAll(KEEP)) for (const e of [r, ...r.querySelectorAll("*")]) {
      const k = keep.get(path(e));
      if (k && k[0] === e.className) e.scrollTop = k[1];
    }
    this._fitHeader();
    const tabsEl = this.shadowRoot.querySelector(".tabs");
    if (tabsEl) {
      tabsEl.scrollLeft = tabsL;
      const on = tabsEl.querySelector(".tabwrap.on, .tab.on");
      if (on) {
        const r = tabsEl.getBoundingClientRect();
        const t = on.getBoundingClientRect();
        if (t.left < r.left) tabsEl.scrollLeft -= r.left - t.left + 8;
        else if (t.right > r.right - 24) tabsEl.scrollLeft += t.right - (r.right - 24) + 8;
      }
    }
    this._vp = this.shadowRoot.querySelector(".viewport");
    if (this._vp) {
      if (!this._ro) this._ro = new ResizeObserver(() => this._sizeViewport());
      this._ro.disconnect();
      this._ro.observe(this._vp.parentElement);
      this._sizeViewport();
      if (vsTop) this._vp.parentElement.scrollTop = vsTop;
      const img = this.shadowRoot.getElementById("planimg");
      const plan = this._plan();
      if (img && plan && plan.image_fallback_url && this.s.imgFailed !== plan.image_url) {
        img.addEventListener("error", () => {
          this.s.imgFailed = plan.image_url;
          this._render();
        }, { once: true });
      }
    }
    this._bindBrandIcons();
    this._dzApply();
    if (window.__dfcAlignAnims) window.__dfcAlignAnims(this.shadowRoot);
    this._hydrateCardPreview();
    const side2 = this.shadowRoot.querySelector(".sidecol");
    if (side2) side2.scrollTop = scroll;
    if (side2) this._bindSide(side2);
    const foot = this.shadowRoot.querySelector(".lgcard");
    if (foot) this._bindLegend(foot);
    if (focusId) {
      const el = this.shadowRoot.getElementById(focusId);
      if (el) {
        el.focus({ preventScroll: true });
        if (caret != null && el.setSelectionRange) try {
          el.setSelectionRange(caret, caret);
        } catch (_e) {
        }
      }
    }
    if (this._focusSec && !this._gesture) {
      const h = this.shadowRoot.querySelector(`.ish[data-key="${this._focusSec}"]`);
      this._focusSec = null;
      if (h) {
        h.focus({ preventScroll: true });
        h.scrollIntoView({ block: "nearest" });
      }
    }
    if (this._scrollOpts) {
      this._scrollOpts = false;
      const g = this.shadowRoot.querySelector(".grp.opts");
      if (g) g.scrollIntoView({ block: "start" });
    }
    if (this._fromRow && !this.s.sel) {
      const r = this.shadowRoot.querySelector(`.row[data-dev="${CSS.escape(this._fromRow)}"] .main`);
      this._fromRow = null;
      if (r) {
        r.focus({ preventScroll: true });
        r.scrollIntoView({ block: "nearest" });
      }
    }
    this._hydrate();
  },
  _bindLegend(card) {
    const testOf = (k) => {
      if (!k) return null;
      if (k === "two") return (d) => d.conns.length > 1;
      if (k === "bond") return (d) => !!this._bondOf(d.id) || !!(d.parts && d.parts.length);
      if (k === "stack" || k === "ph") return null;
      if (k.startsWith("c:")) return (d) => (d.conns.length ? d.conns : ["other"]).slice(0, 2).includes(k.slice(2));
      const want = k.slice(2);
      return (d) => {
        const p = this.work && this.work.positions[d.id];
        return !!p && (want === "approx" ? !!p.approx : !p.approx);
      };
    };
    card.addEventListener("mouseover", (e) => {
      const c = e.target.closest("[data-lg]");
      const k = c ? c.dataset.lg : null;
      if (k === (this._hovLg || null)) return;
      this._hovLg = k;
      this._hovLegend = testOf(k);
      this._renderOverlay();
    });
    card.addEventListener("mouseleave", () => {
      if (!this._hovLg) return;
      this._hovLg = null;
      this._hovLegend = null;
      this._renderOverlay();
    });
  },
  _bindSide(side) {
    const grip = side.querySelector(".sgrip");
    if (grip) grip.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const x0 = e.clientX;
      const w0 = side.getBoundingClientRect().width;
      const move = (ev) => {
        const w = clamp(w0 + (x0 - ev.clientX), 320, 560);
        side.style.flexBasis = `${w}px`;
        side.style.width = `${w}px`;
        this.s.sideW = Math.round(w);
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        lsSet("sideW", this.s.sideW);
        this._sizeViewport();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
    const mark = (id, on) => {
      const lead = id && this.work && this.work.positions[id] ? this._bondLeader(id) || id : id;
      const layer = this.shadowRoot.getElementById("layer");
      if (!layer || !lead) return;
      for (const m of layer.querySelectorAll(`[data-mk="${CSS.escape(lead)}"],[data-cluster="${CSS.escape(lead)}"]`)) m.classList.toggle("hov", on);
    };
    side.addEventListener("mouseover", (e) => {
      const gh = e.target.closest(".ghead[data-room], .row.rroom[data-room]");
      const room = gh ? gh.dataset.room : null;
      const gk0 = e.target.closest(".ghead[data-gk]");
      const gk = gk0 ? gk0.dataset.gk : null;
      if (room !== (this._hovRoom || null) || gk !== (this._hovGroup || null)) {
        this._hovRoom = room;
        this._hovGroup = gk;
        this._renderOverlay();
      }
      const r = e.target.closest(".row[data-dev]");
      const id = r ? r.dataset.dev : null;
      if (id === this._hovRow) return;
      mark(this._hovRow, false);
      this._hovRow = id;
      mark(id, true);
    });
    side.addEventListener("mouseleave", () => {
      mark(this._hovRow, false);
      this._hovRow = null;
      if (this._hovRoom || this._hovGroup) {
        this._hovRoom = null;
        this._hovGroup = null;
        this._renderOverlay();
      }
    });
  },
  _fitHeader() {
    const h = this.shadowRoot && this.shadowRoot.querySelector("header");
    const t = h && h.querySelector(".tabs");
    if (!t) return;
    const cut = () => t.scrollWidth > t.clientWidth + 1;
    h.classList.remove("two", "cut");
    if (cut()) h.classList.add("two");
    if (cut()) h.classList.add("cut");
  },
  _sizeViewport() {
    this._fitHeader();
    const plan = this._plan();
    if (!this._vp || !plan) return;
    const canvas = this._vp.parentElement;
    const ratio = plan.width && plan.height ? plan.width / plan.height : 1.6;
    const availW = Math.max(120, canvas.clientWidth - 8);
    const availH = Math.max(120, canvas.clientHeight - 8);
    const w0 = Math.min(availW, availH * ratio);
    this._gMax = Math.max(1, (availW - 16) / w0);
    const g = Math.min(this.s.g || 1, this._gMax);
    this.s.g = g;
    canvas.classList.toggle("grown", g > 1.001);
    const w = w0 * g;
    this._vp.style.width = `${Math.round(w)}px`;
    this._vp.style.height = `${Math.round(w / ratio)}px`;
    const prevW = this._vpW;
    this._layout();
    if (prevW && Math.abs(prevW - this._vpW) > 2) {
      clearTimeout(this._resizeT);
      this._resizeT = setTimeout(() => this._renderOverlay(true), 120);
    }
  },
  _renderSave() {
    const el = this.shadowRoot.getElementById("save");
    if (el) el.outerHTML = this._saveHtml();
    const u = this.shadowRoot.querySelector('[data-act="undo"]');
    const r = this.shadowRoot.querySelector('[data-act="redo"]');
    if (u) u.disabled = !this._undo.length;
    if (r) r.disabled = !this._redo.length;
  },
  _renderToast() {
    const old = this.shadowRoot.getElementById("toast");
    if (old) old.remove();
    if (!this.s.toast) return;
    this._app.insertAdjacentHTML("beforeend", this._toastHtml());
  },
  _hydrateSoon() {
    if (this._hydT) return;
    this._hydT = setTimeout(() => {
      this._hydT = null;
      this._hydrate();
    }, 1500);
  },
  _hydrate() {
    if (!this._hass) return;
    if (this.s.dialog && this.s.dialog.type === "prop") this._propMap();
    const ip = this.shadowRoot.querySelector("ha-icon-picker[data-dlgicon]");
    if (ip && this.s.dialog) {
      ip.hass = this._hass;
      ip.value = this.s.dialog.icon;
      if (!ip._dfb) {
        ip._dfb = true;
        ip.addEventListener("value-changed", (e) => {
          if (this.s.dialog) this.s.dialog.icon = e.detail.value || "mdi:floor-plan";
        });
      }
    }
    const prev = this.shadowRoot.querySelector("#cardprev > device-floorplan-card");
    if (prev) prev.hass = this._hass;
    const states = this._hass.states || {};
    for (const el of this.shadowRoot.querySelectorAll("[data-ent]")) {
      const ent = el.dataset.ent;
      const so = states[ent];
      el.hass = this._hass;
      if (so) {
        el.stateObj = so;
        if (el.tagName === "HA-STATE-ICON") el.icon = void 0;
      } else {
        el.stateObj = void 0;
        el.icon = el.dataset.fallback;
      }
    }
  },
  _avatarHtml(d) {
    if (!d.integration) return `<span class="ico av">${this._iconHtml(d)}</span>`;
    const dark = this._hass && this._hass.themes && this._hass.themes.darkMode;
    const fb = (GROUPS[d.category || d.group] || GROUPS.other)[1];
    return `<span class="ico av" title="${esc(d.integration)}"><img class="brand" alt="" loading="lazy" referrerpolicy="no-referrer" data-fallback="${fb}" src="${BRANDS}/${encodeURIComponent(d.integration)}/${dark ? "dark_icon" : "icon"}.png"></span>`;
  },
  _bindBrandIcons() {
    for (const img of this.shadowRoot.querySelectorAll("img.brand:not([data-b])")) {
      img.dataset.b = "1";
      const swap = () => {
        const span = img.parentElement;
        if (span) span.innerHTML = `<ha-icon icon="${img.dataset.fallback}"></ha-icon>`;
      };
      if (img.complete && img.naturalWidth === 0) swap();
      else img.addEventListener("error", swap, { once: true });
    }
  },
  async _hydrateCardPreview() {
    const box = this.shadowRoot.getElementById("cardprev");
    if (!box || box.firstChild) return;
    if (!customElements.get("device-floorplan-card")) {
      try {
        await import(`${STATIC}/device-floorplan-card.js?v=${VERSION}`);
      } catch (_e) {
        box.textContent = "Could not load the card.";
        return;
      }
    }
    if (box.firstChild) return;
    await this._flushSave();
    const card = document.createElement("device-floorplan-card");
    card.setConfig({ type: "custom:device-floorplan-card", plan: this.s.planId });
    card.hass = this._hass;
    box.appendChild(card);
  },
  _stat(kind, text, tip = "") {
    const ic = kind === "ok" ? SVG.okring : `<span class="stati">${kind === "warn" ? "!" : ""}</span>`;
    return `<span class="stat ${kind}"${tip ? ` title="${esc(tip)}"` : ""}>${ic}<span>${esc(text)}</span></span>`;
  },
  _scaleStat() {
    const sc = this._scale();
    const n = (this.work && this.work.refs || []).length;
    if (!sc.x) return this._stat("off", "Not measured");
    const d = sc.h && sc.v ? Math.abs(sc.h - sc.v) / ((sc.h + sc.v) / 2) : 0;
    if (d > 0.05) return this._stat("warn", `Horizontal and vertical differ by ${Math.round(d * 100)} %: the picture may be stretched`, "Measure again with longer lines, or Fix proportions");
    if (n === 1) return this._stat("warn", `Scale set \xB7 add a ${sc.h ? "vertical" : "horizontal"} measurement`);
    return this._stat("ok", "Scale set \xB7 horizontal + vertical");
  },
  _iconHtml(d) {
    if (d.demoIcon) return `<ha-icon icon="${d.demoIcon}"></ha-icon>`;
    if (d.split && d.as && d.as !== "other") return `<ha-icon icon="${{ light: "mdi:lightbulb", switch: "mdi:toggle-switch-variant", fan: "mdi:fan" }[d.as]}"></ha-icon>`;
    const fb = (GROUPS[d.category || d.group] || GROUPS.other)[1];
    const ent = this.mainEntity[d.id] || d.main_entity;
    if (!d.split && !d.loose && this._whatDetected) {
      const det = this._whatDetected(d);
      const v = this._whatCur(this.deviceOpts[d.id], det) || det;
      const wi = dfWhatIcon(v, ent);
      if (wi) return `<ha-icon icon="${wi}"></ha-icon>`;
    }
    if (ent && customElements.get("ha-state-icon")) return `<ha-state-icon data-ent="${esc(ent)}" data-fallback="${fb}"></ha-state-icon>`;
    return `<ha-icon icon="${fb}"></ha-icon>`;
  },
  _html() {
    this._ipop = "";
    const h = this._html0();
    return this._ipop ? h + this._ipop : h;
  },
  _html0() {
    const s = this.s;
    if (s.loading) return `<div class="welcome"><p>Loading\u2026</p></div>`;
    if (s.error) return `${this._headerHtml(true)}<div class="welcome"><div class="dialog"><h2>Could not load</h2><p class="err">${esc(s.error)}</p><div class="acts"><button class="btn primary" data-act="reload">Try again</button></div></div></div>`;
    if (!this.plans.length) return `${this._headerHtml(true)}<div class="welcome">${this._planFormHtml("create", true)}</div>${this._modalHtml()}${this._menuHtml()}`;
    if (!this.setupDone) return `${this._headerHtml(true)}${this._setupHtml()}`;
    const p = this._plan();
    const noImage = p && !p.image_url;
    const vcmp = (x, y) => {
      const A = String(x).split(/[^0-9]+/).filter(Boolean).map(Number), B = String(y).split(/[^0-9]+/).filter(Boolean).map(Number);
      for (let i = 0; i < Math.max(A.length, B.length); i++) if ((A[i] || 0) !== (B[i] || 0)) return (A[i] || 0) - (B[i] || 0);
      return 0;
    };
    const restart = !this.backendVersion || this.backendVersion === VERSION ? "" : vcmp(this.backendVersion, VERSION) > 0 ? `<div class="restartbar">${this._stat("warn", RELOAD_MSG)} <button class="btn" data-act="pagereload">Reload page</button></div>` : `<div class="restartbar">${this._stat("warn", RESTART_MSG)}</div>`;
    return `${this._headerHtml(false)}${restart}<div class="body"><div class="lcol">${noImage ? "" : this._toolbarHtml()}${this._guideHtml()}
      <main>${this._planHtml()}</main></div>${noImage ? "" : this._sideHtml()}</div>${this._toastHtml()}${this._modalHtml()}${this._menuHtml()}`;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _headerHtml(bare) {
    const menu = this._narrow ? `<button class="menu-btn" data-act="menu" aria-label="Menu"><ha-icon icon="mdi:menu"></ha-icon></button>` : `<span style="width:8px"></span>`;
    const more = `<button class="iconbtn ${this.s.menu && this.s.menu.type === "app" ? "on" : ""}" data-act="appmenu" aria-label="Settings & tools" title="Settings & tools">${SVG.gear}</button>`;
    const title = `<h1><img class="logo" src="${STATIC}/logo.png" alt="" onerror="this.remove()">Device Floorplan <small class="ver" title="Device Floorplan version">v${VERSION}</small></h1>`;
    if (bare) return `<header>${menu}${title}<div class="hdr-right">${more}</div></header>`;
    const house = this._houseFloors();
    const tabOf = (p, label) => {
      const on = p.id === this.s.planId;
      return `<span class="tabwrap ${on ? "on" : ""}"><button class="tab ${on ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}">${label}</button>
          <button class="tabmenu" data-act="tabmenu" data-id="${esc(p.id)}" aria-label="Options \u2013 ${esc(p.name)}" title="Options \u2013 ${esc(p.name)}">${SVG.dots}</button>${this._planHasNew(p) ? `<span class="tabdot" title="New devices to place"></span>` : ""}</span>`;
    };
    let lead = "";
    if (house) {
      const site = this.plans.find((p) => p.id === this.property.site_plan);
      const cur = house.find((p) => p.id === this.s.planId);
      const shown = cur || house.find((p) => p.id === this.property.main_plan) || house[0];
      const open = this.s.menu && this.s.menu.type === "house";
      const dot = house.some((p) => this._planHasNew(p)) ? `<span class="tabdot" title="New devices to place"></span>` : "";
      const bchip = (g) => {
        const bcur = g.plans.find((p) => p.id === this.s.planId);
        const bshown = bcur || g.plans[g.plans.length - 1];
        const many = g.plans.length > 1;
        const bdot = g.plans.some((p) => this._planHasNew(p)) ? `<span class="tabdot" title="New devices to place"></span>` : "";
        return `<span class="tgsep" aria-hidden="true"></span><span class="tabwrap ${bcur ? "on" : ""}"><button class="tab ${bcur ? "on" : ""}" ${many ? `data-act="bldmenu" data-b="${esc(g.name)}" aria-haspopup="true"` : `data-act="plan" data-id="${esc(bshown.id)}"`} title="${esc(g.name)}"><ha-icon icon="mdi:office-building-outline"></ha-icon>${esc(g.name)}${many ? ` \xB7 ${esc(bshown.name)}${SVG.down}` : ""}</button>${bcur ? `<button class="tabmenu" data-act="tabmenu" data-id="${esc(bcur.id)}" aria-label="Options \u2013 ${esc(bcur.name)}" title="Options \u2013 ${esc(bcur.name)}">${SVG.dots}</button>` : ""}${bdot}</span>`;
      };
      lead = `<span class="tabgroup" role="group" aria-label="${esc(this.property.name || "Property")}">${site ? tabOf(site, `<ha-icon icon="dfp:property"></ha-icon>${esc(this.property.name || site.name)}`) : ""}<span class="tgsep" aria-hidden="true"></span>
        <span class="tabwrap house ${cur ? "on" : ""}"><button class="tab ${cur ? "on" : ""}" data-act="housemenu" aria-haspopup="true" aria-expanded="${open}" title="The floors of your house"><ha-icon icon="mdi:home-outline"></ha-icon>${esc(this._houseName())} \xB7 ${esc(shown.name)}${SVG.down}</button>${cur ? `<button class="tabmenu" data-act="tabmenu" data-id="${esc(cur.id)}" aria-label="Floor options \u2013 ${esc(cur.name)}" title="Floor options \u2013 ${esc(cur.name)}">${SVG.dots}</button>` : ""}${dot}</span>${this._buildings().map(bchip).join("")}</span><span class="tabsep" aria-hidden="true"></span>`;
    }
    const tabs = lead + this.plans.filter((p) => !house || p.id !== this.property.site_plan && !house.includes(p) && !this._linkedOf(p)).map((p) => {
      const on = p.id === this.s.planId;
      const lvl = p.kind === "floor" && p.level != null ? `<small title="Level ${p.level}">${p.level}</small>` : p.kind === "view" ? `<small>${p.site ? "Site" : "View"}</small>` : "";
      const dot = this._planHasNew(p) ? `<span class="tabdot" title="New devices to place"></span>` : "";
      return `<span class="tabwrap ${on ? "on" : ""}"><button class="tab ${on ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}">${esc(p.name)}${lvl}</button>
          <button class="tabmenu" data-act="tabmenu" data-id="${esc(p.id)}" aria-label="Floor options \u2013 ${esc(p.name)}" title="Floor options \u2013 ${esc(p.name)}">${SVG.dots}</button>${dot}</span>`;
    }).join("");
    const placed = this.work ? Object.keys(this.work.positions).length : 0;
    const firstReady = placed && !this._readySeen;
    if (placed) this._readySeen = true;
    const onDash = this._dashHas();
    const ready = onDash ? `<button class="btn ok ready" data-act="ready" title="Your dashboards with this ${this._dashScope().prop ? "property" : "plan"}"><ha-icon icon="mdi:view-dashboard-outline"></ha-icon>Dashboards</button>` : placed ? `<button class="btn ok ready ${firstReady ? "anim" : ""}" data-act="ready" title="See what you get and add it to a dashboard">${SVG.check}I'm ready</button>` : "";
    return `<header>${menu}${title}
      <nav class="tabs" aria-label="Plans">${tabs}<button class="tab new" data-act="newplan">+ New plan</button></nav>
      <button class="iconbtn tabsall ${this.s.menu && this.s.menu.type === "plans" ? "on" : ""}" data-act="planlist" aria-label="All plans" title="All plans">${SVG.down}</button>
      <div class="hdr-right">
        ${this._saveHtml()}${ready}
        <button class="iconbtn" data-act="undo" aria-label="Undo" title="Undo (Ctrl/Cmd+Z)" ${this._undo.length ? "" : "disabled"}>${SVG.undo2}</button>
        <button class="iconbtn" data-act="redo" aria-label="Redo" title="Redo (Ctrl/Cmd+Shift+Z)" ${this._redo.length ? "" : "disabled"}>${SVG.redo2}</button>${more}
      </div></header>`;
  },
  _houseFloors() {
    if (!this.property || !this.property.done) return null;
    const f = this.plans.filter((p) => this._inHouse(p));
    return f.length ? f.sort((a, b) => (b.level ?? 0) - (a.level ?? 0)) : null;
  },
  _houseMenuHtml(style, b) {
    const g = b ? this._buildings().find((x) => x.name === b) : null;
    const fl = g ? g.plans : this._houseFloors() || [];
    const title = g ? g.name : this._houseName();
    const rows = fl.map((p) => `<button class="asrow ${p.id === this.s.planId ? "on" : ""}" data-act="plan" data-id="${esc(p.id)}" role="menuitem"><span class="asi lvl">${p.level ?? "\u2013"}</span><span class="ast"><b>${esc(p.name)}</b>${p.id === this.property.main_plan ? "<small>Main floor</small>" : ""}</span><span class="ase">${p.id === this.s.planId ? SVG.check : ""}</span></button>`).join("");
    return `<div class="menu appset plansmenu" style="${style}" role="menu" aria-label="${esc(title)}"><div class="assec"><div class="ash">${esc(title)} \xB7 ${fl.length} floor${fl.length === 1 ? "" : "s"}</div>${rows}</div></div>`;
  },
  _appMenuHtml(style) {
    const has = this.plans.length > 0;
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub, end = chev) => `<button class="asrow" data-act="${act}" role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${end}</span></button>`;
    const chip = (on, a, b) => `<span class="asst ${on ? "ok" : ""}">${on ? a : b}</span>`;
    const card = (act, icon, title, sub) => `<button class="ascard" data-act="${act}" role="menuitem"><span class="asi big"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b><small>${sub}</small></span><span class="ase plus">+</span></button>`;
    const sec = (name, body) => body ? `<div class="assec"><div class="ash">${name}</div>${body}</div>` : "";
    const prop = this.property;
    let propRow = "";
    if (has && !prop) propRow = item("property", "dfp:property", "Build your property", "Connect your buildings and floorplans", '<span class="asplus">+</span>');
    else if (has && !prop.done) propRow = item("property", "dfp:property", "Property", `${esc(prop.name || "Your property")} \xB7 setup not finished`);
    else if (has) {
      const { nb, nf } = this._propCounts();
      propRow = item("property", "dfp:property", "Property", `${esc(prop.name || "Your property")} \xB7 ${nb} building${nb === 1 ? "" : "s"} \xB7 ${nf} floor${nf === 1 ? "" : "s"}`);
    }
    const editor = propRow + (has && this.setupDone ? item("whatplan", "mdi:filter-outline", "Device inclusion", (({ all, inc }) => `${inc} of ${all} devices included \xB7 ${all - inc} skipped`)(this._inclCounts())) : "") + (has ? item("aidlg", "mdi:robot-outline", "AI assistants", "Spatial information and AI access", `${chip(this.aiShare, "Enabled", "Off")}${chev}`) : "");
    const dash = has ? card("newdash", "mdi:view-dashboard-outline", "Floorplan Dashboard", "For desktops and wall panels") + card("newmob", "mdi:cellphone", "Mobile dashboard", "Portrait & landscape experience") : "";
    const help = item("showintro", "mdi:play-circle-outline", "Show introduction", "") + (has ? item("mkhelp", "mdi:map-legend", "Understanding device markers", "") : "") + (has ? item("guide", "mdi:map-marker-path", "Step-by-step guide", "", `${chip(this.s.guide, "On", "Off")}`) : "") + `<a class="asrow" href="${DOCS}" target="_blank" rel="noopener" role="menuitem"><span class="asi"><ha-icon icon="mdi:book-open-variant"></ha-icon></span><span class="ast"><b>Documentation</b></span><span class="ase"><ha-icon icon="mdi:open-in-new"></ha-icon></span></a>`;
    return `<div class="menu appset" style="${style}" role="menu" aria-label="Settings & tools">
      <div class="ashd"><span class="asi big"><ha-icon icon="mdi:cog-outline"></ha-icon></span><span class="ast"><b>Device Floorplan</b><small>Settings & tools</small></span><button class="small" data-act="menux" aria-label="Close">\u2715</button></div>
      ${sec("Editor settings", editor)}${sec("Create a dashboard", dash)}${sec("Help & guidance", help)}
      <div class="asft"><ha-icon icon="mdi:information-outline"></ha-icon><span>Device Floorplan v${VERSION}</span><a href="https://github.com/JohnKotrolos/ha-device-floorplan" target="_blank" rel="noopener" title="GitHub" aria-label="Device Floorplan on GitHub"><ha-icon icon="mdi:github"></ha-icon></a></div></div>`;
  },
  _planHasNew(p) {
    if (!p.floor_id || !this.setupDone) return false;
    return this.devices.some((d) => d.floor_id === p.floor_id && this._isNew(d) && !this.skipped.has(d.id) && !(p.positions && p.positions[d.id]));
  },
  _menuHtml() {
    const m = this.s.menu;
    if (!m) return "";
    const style = `left:${Math.round(m.x)}px;top:${Math.round(m.y)}px`;
    if (m.type === "app") return this._appMenuHtml(style);
    if (m.type === "house") return this._houseMenuHtml(style);
    if (m.type === "bld") return this._houseMenuHtml(style, m.b);
    if (m.type === "plans") {
      const rows = this.plans.map((p2) => `<button class="asrow ${p2.id === this.s.planId ? "on" : ""}" data-act="plan" data-id="${esc(p2.id)}" role="menuitem"><span class="asi"><ha-icon icon="${p2.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline"}"></ha-icon></span><span class="ast"><b>${esc(p2.name)}</b><small>${p2.kind === "floor" && p2.level != null ? `Level ${p2.level}` : p2.kind === "view" ? "View" : "Floor"}</small></span></button>`).join("");
      return `<div class="menu appset plansmenu" style="${style}" role="menu" aria-label="All plans"><div class="assec"><div class="ash">All plans</div>${rows}</div></div>`;
    }
    const p = this.plans.find((x) => x.id === m.id);
    if (!p) return "";
    const pr = this.property && this.property.done ? this.property : null;
    if (pr && p.id === pr.site_plan) return this._propMenuHtml(p, style);
    const inProp = !!(pr && (this._inHouse(p) || this._linkedOf(p)));
    const isView = p.kind !== "floor";
    const idx = this.plans.indexOf(p);
    const canL = isView && idx > 0 && this.plans[idx - 1].kind !== "floor";
    const canR = isView && idx < this.plans.length - 1;
    const fl = p.floor_id && this.floors.find((x) => x.floor_id === p.floor_id);
    const lvl = fl && fl.level != null ? ` \xB7 Level ${fl.level}` : "";
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub = "", extra = "") => `<button class="asrow" data-act="${act}" ${extra} role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${chev}</span></button>`;
    const sec = (name, body) => body ? `<div class="assec"><div class="ash">${name}</div>${body}</div>` : "";
    const what = isView ? "plan" : "floor";
    const isMainP = !!(this.property && this.property.done && p.id === this.property.main_plan);
    const img = p.image_url ? (this._laterFloor(p) && !isMainP ? item("alignplan", "mdi:layers-triple-outline", `Align with ${esc(this._laterFloor(p).name)}`, `Line it up with ${esc(this._laterFloor(p).name)}`) : item("frameplan", "mdi:crop-free", isView ? "Frame the plan" : "Frame the house", "Space around the plan on the cards")) + `<div class="asbtns"><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="3" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-left-variant"></ha-icon>90\xB0 left</button><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="1" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-right-variant"></ha-icon>90\xB0 right</button></div>` : "";
    const tools = this._planToolsHtml(p, what);
    const mgmt = isView && !inProp ? `<div class="asbtns"><button class="btn" data-act="moveplan" data-dir="-1" ${canL ? "" : "disabled"}>\u2190 Move left</button><button class="btn" data-act="moveplan" data-dir="1" ${canR ? "" : "disabled"}>Move right \u2192</button></div>` : "";
    let propSec = "";
    let crumb = `${isView ? "Plan" : "Floor"} settings & tools${lvl}`;
    if (inProp) {
      const isMain = p.id === pr.main_plan;
      const bname = this._linkedOf(p);
      const main = this.plans.find((x) => x.id === pr.main_plan) || {};
      const aligned = isMain ? !!(p.on_site_eff || p.on_site) : null;
      const follows = !isMain && !bname && p.frame_eff && p.frame_eff.ref;
      crumb = `${esc(pr.name || "Property")} / ${esc(bname || this._houseName())}${p.level != null ? ` \xB7 Level ${p.level}` : ""}`;
      propSec = (bname ? "" : isMain ? `<div class="asrow asinfo" role="menuitem" aria-disabled="true"><span class="asi"><ha-icon icon="mdi:star"></ha-icon></span><span class="ast"><b>Main floor</b><small>Spatial reference for ${esc(this._houseName())}</small></span><span class="ase"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span></div>` : item("stmainfloor", "mdi:star-outline", "Set as main floor", `Use as ${esc(this._houseName())}'s alignment reference`, `data-id="${esc(p.id)}"`)) + (bname ? "" : isMain ? p.cut_from && p.cut_from === pr.site_plan ? `<div class="asrow asinfo" role="menuitem" aria-disabled="true"><span class="asi"><ha-icon icon="mdi:crop-free"></ha-icon></span><span class="ast"><b>Spatial alignment</b><small>Cut from ${esc(this._siteName())} \xB7 lined up automatically</small></span><span class="ase"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span></div>` : item("propstep", "mdi:crop-free", "Spatial alignment", aligned ? `<span class="okt">Aligned to ${esc(this._siteName())}</span>` : "Not aligned yet \xB7 line it up on the site plan", 'data-k="align"') : item("alignplan", "mdi:link-variant", "Spatial alignment", p.align_check ? "Check alignment \xB7 the main floor changed" : follows ? `<span class="okt">Follows ${esc(main.name || "the main floor")}</span>` : `Not aligned yet \xB7 line it up with ${esc(main.name || "the main floor")}`)) + item("propstep", "mdi:office-building-outline", "Buildings &amp; floors", "Manage the property's buildings and floors", 'data-k="floors"') + (isMain ? "" : item("propremove", "mdi:link-variant-off", "Remove from property", `Keep it as its own ${what}`));
    } else if (pr) {
      propSec = item("propadd", "dfp:property", "Add to property\u2026", `A floor of the house, or another building of ${esc(pr.name || "the property")}`);
    }
    const head = `<span class="ast"><b>${esc(p.name)}</b><small>${crumb}</small></span>`;
    const img2 = inProp && p.id !== pr.main_plan && !this._linkedOf(p) ? img.replace(/<button class="asrow" data-act="(alignplan|frameplan)"[\s\S]*?<\/button>/, "") : img;
    return `<div class="menu appset flmenu" style="${style}" role="menu" aria-label="${isView ? "Plan" : "Floor"} options">
      <div class="ashd"><span class="asi big"><ha-icon icon="${isView ? "mdi:map-outline" : "mdi:layers-outline"}"></ha-icon></span>${head}<button class="small" data-act="menux" aria-label="Close">\u2715</button></div>
      ${inProp ? sec("Property", propSec) : ""}
      ${sec("House", this._mainRefRow(p))}
      ${sec("General", item("settings", "mdi:cog-outline", `${isView ? "Plan" : "Floor"} settings`, isView ? "Name, kind, image, perspective and orientation" : "Name, HA floor, image and perspective"))}
      ${sec("Image tools", img2)}${sec(isView ? "Plan tools" : "Floor tools", tools)}${sec("Order", mgmt)}
      ${!inProp && pr ? sec("Property", propSec) : ""}
      <div class="assec"><button class="asrow danger" data-act="askdelete" role="menuitem"><span class="asi"><ha-icon icon="mdi:trash-can-outline"></ha-icon></span><span class="ast"><b>Delete ${what}\u2026</b><small>The ${what}, its image and device positions</small></span><span class="ase">${chev}</span></button></div></div>`;
  },
  _planToolsHtml(p, what) {
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub) => `<button class="asrow" data-act="${act}" role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b><small>${sub}</small></span><span class="ase">${chev}</span></button>`;
    return (p.image_url && this._rbVacuums().length ? `<button class="ascard" data-act="robotdlg" role="menuitem"><span class="asi"><ha-icon icon="mdi:robot-outline"></ha-icon></span><span class="ast"><b>Robots</b><small>Map alignment, operating areas &amp; activity</small></span><span class="ase">${chev}</span></button>` : "") + (p.image_url ? item("dupchoice", "mdi:content-copy", `Duplicate ${what}`, `Copy the entire ${what} or a selected region`) : "") + item("export", "mdi:download-outline", `Export ${what}`, p.site ? "Site plan or the complete property \xB7 image, JSON, CSV or AI description" : "Image, JSON, CSV or AI description");
  },
  _propCounts() {
    const nb = 1 + this._buildings().length;
    const nf = (this._houseFloors() || []).length + this._buildings().reduce((t, g) => t + g.plans.length, 0);
    return { nb, nf };
  },
  _siteName() {
    return (this.property && this.plans.find((x) => x.id === this.property.site_plan) || {}).name || "the site plan";
  },
  _propRowsHtml() {
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub, extra = "") => `<button class="asrow" data-act="${act}" ${extra} role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${chev}</span></button>`;
    return item("propstep", "mdi:cog-outline", "Property settings", "Name and location", 'data-k="name"') + item("propstep", "mdi:office-building-outline", "Buildings &amp; floors", "Manage buildings and their floorplans", 'data-k="floors"') + item("propstep", "mdi:crop-free", "Building alignment", (() => {
      const m = this.plans.find((x) => x.id === (this.property || {}).main_plan);
      return m && m.cut_from && m.cut_from === (this.property || {}).site_plan ? `<span class="okt">Cut from ${esc(this._siteName())} \xB7 lined up automatically</span>` : "Position and align the house on the site plan";
    })(), 'data-k="align"') + (this._propCut() ? this.property.manage === "move" ? item("sitedisp", "mdi:layers-outline", "Site plan display", "The house devices on the site plan") : "" : item("sitedisp", "mdi:layers-outline", "Site plan display", "House overlay and the house devices on the site plan"));
  },
  _propMenuHtml(p, style) {
    const pr = this.property;
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    const item = (act, icon, title, sub, extra = "") => `<button class="asrow" data-act="${act}" ${extra} role="menuitem"><span class="asi"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><span class="ase">${chev}</span></button>`;
    const sec = (name, body) => body ? `<div class="assec"><div class="ash">${name}</div>${body}</div>` : "";
    const { nb, nf } = this._propCounts();
    const turn = p.image_url ? `<div class="asbtns"><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="3" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-left-variant"></ha-icon>90\xB0 left</button><button class="btn" data-act="pturn" data-id="${esc(p.id)}" data-q="1" ${this.s.turning ? "disabled" : ""}><ha-icon icon="mdi:rotate-right-variant"></ha-icon>90\xB0 right</button></div>` : "";
    return `<div class="menu appset flmenu" style="${style}" role="menu" aria-label="Property options">
      <div class="ashd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><b>${esc(pr.name || "Property")}</b><small>Property \xB7 ${nb} building${nb === 1 ? "" : "s"} \xB7 ${nf} floor${nf === 1 ? "" : "s"}</small></span><button class="small" data-act="menux" aria-label="Close">\u2715</button></div>
      ${sec("Property", this._propRowsHtml())}
      ${sec("Site plan tools", item("settings", "mdi:map-outline", "Site plan settings", "Name, image, perspective and orientation") + (p.image_url ? item("frameplan", "mdi:crop-free", "Frame the plan", "Space around the site plan on the cards") : "") + turn + this._planToolsHtml(p, "plan"))}
      <div class="assec"><button class="asrow danger" data-act="propstartover" role="menuitem"><span class="asi"><ha-icon icon="mdi:link-variant-off"></ha-icon></span><span class="ast"><b>Dissolve property\u2026</b><small>Remove the property grouping; every floorplan stays</small></span><span class="ase">${chev}</span></button></div></div>`;
  },
  _saveHtml() {
    const s = this.s;
    const keep = `<span class="svk" aria-hidden="true">${SVG.okring}Saved</span>`;
    if (s.save === "busy") return `<span class="save busy" id="save" role="status"><span>Saving\u2026</span>${keep}</span>`;
    if (s.save === "err") return `<button class="save err" id="save" data-act="saveretry" title="${esc(s.saveErr)} \xB7 click to try again">Not saved: ${esc(s.saveErr || "error")} \xB7 Retry</button>`;
    return `<span class="save" id="save" role="status" title="All changes saved"><span>${SVG.okring}Saved</span>${keep}</span>`;
  },
  _mainRefRow(p) {
    if (this.property || !p || p.kind !== "floor" || !p.frame_eff || !p.frame_eff.ref) return "";
    if (p.frame_eff.ref === p.id) return `<div class="asrow asinfo" role="menuitem" aria-disabled="true"><span class="asi"><ha-icon icon="mdi:star"></ha-icon></span><span class="ast"><b>Main floor</b><small>Spatial reference for the house</small></span><span class="ase"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span></div>`;
    return `<button class="asrow" data-act="setmainref" data-id="${esc(p.id)}" role="menuitem"><span class="asi"><ha-icon icon="mdi:star-outline"></ha-icon></span><span class="ast"><b>Set as main floor</b><small>Use as the house's alignment reference</small></span><span class="ase"><ha-icon icon="mdi:chevron-right"></ha-icon></span></button>`;
  },
  _toolbarHtml() {
    const plan = this._plan();
    if (!plan) return "";
    const [d1, d2, d3] = this._stepsDone();
    const angled = plan.image_type === "angled";
    const gluePend = this._gluePending();
    const step = (id, n, label, done, off) => `<button class="step ${this.s.tool === id ? "on" : ""}" data-act="tool" data-tool="${id}" ${off ? `disabled title="${off === "glue" ? "Glue the Rooms first (step 2)" : "Not available for angled images"}"` : ""}><span class="num ${done && !(id === "rooms" && gluePend) ? "done" : ""}">${done && !(id === "rooms" && gluePend) ? "\u2713" : n}</span>${label}</button>`;
    let calib = "";
    if (this.s.tool === "measure" && !angled) {
      const sc = this._scale();
      const stretched = sc.h && sc.v && Math.abs(sc.h - sc.v) / ((sc.h + sc.v) / 2) > 0.05;
      if (this.s.sideHidden) calib = this._scaleStat();
      if (stretched) calib += `<button class="btn primary" data-act="fixprop" title="Stretch the plan to its true shape, using both measurements. Everything placed stays in its place.">Fix proportions</button>`;
      if (plan.orig_size) calib += `<button class="btn" data-act="resetprop" title="Back to the picture's own shape">Reset proportions</button>`;
      const ref = this._laterFloor(plan);
      if (sc.x && ref) calib += `<button class="btn ${plan.align && "x" in plan.align ? "" : "primary"}" data-act="alignplan">${SVG.glue}Align with ${esc(ref.name)}</button>`;
    }
    if (this.s.tool === "rooms") {
      const gs = this._glueState();
      if (this.s.glued) calib = `<span class="gluebar"><b>${this.s.glued} edge${this.s.glued > 1 ? "s" : ""} glued</b> \xB7 check the plan<button class="btn" data-act="glueundo">Undo</button><button class="btn primary" data-act="glueok">Looks good</button></span>`;
      else if (gs.moved) calib = `<button class="btn primary" data-act="glue" title="Overlapping Rooms meet on one line; gaps stay walls">${SVG.glue}Glue Rooms \xB7 ${gs.pairs.length} overlap${gs.pairs.length > 1 ? "s" : ""}</button>`;
      else if (this.s.sideHidden && Object.values(this.work.shapes || {}).filter((sh) => Array.isArray(sh) && sh.length >= 3).length > 1) calib = this._stat("ok", "All overlapping rooms are glued");
    }
    let placing = "";
    const pd = this.s.placing && this.byId.get(this.s.placing);
    if (pd || this.s.placingRoom) {
      const name = pd ? pd.name : (this.areaById.get(this.s.placingRoom) || {}).name || (EPTS[this.s.placingRoom] || [])[0];
      placing = `<span class="placing">Placing <b>${esc(name)}</b> \xB7 click on the plan to place it
        <label><input type="checkbox" data-act="queue" ${this.s.queue ? "checked" : ""}>then the next one</label>
        ${pd && this.s.sel !== pd.id ? `<button data-act="placingdetails">Details</button>` : ""}<button data-act="stopplace">Stop (Esc)</button></span>`;
    }
    const guideLink = `<button class="iconbtn guidelink ${this.s.guide ? "on" : ""}" data-act="guide" aria-pressed="${!!this.s.guide}" aria-label="${this.s.guide ? "Hide" : "Show"} the step-by-step guide" title="${this.s.guide ? "Hide" : "Show"} the step-by-step guide"><ha-icon icon="mdi:help-circle-outline"></ha-icon></button>`;
    let auto = "";
    if (this.s.tool === "place") {
      const n = this._autoTargets().length;
      if (n) auto = `<button class="btn primary autobtn" data-act="autoplace" title="Places the ${n} device${n > 1 ? "s" : ""}${this._filtering() ? " shown in the list" : ""} not yet on the plan whose room is marked (approximate: drag them to where they really are)"><ha-icon icon="mdi:auto-fix"></ha-icon>Auto-place ${n}${this._filtering() ? " shown" : ""}</button>`;
    }
    return `<div class="toolbar"><div class="steps" role="group" aria-label="Steps">
      ${step("measure", 1, "Measure", d1, angled)}<span class="stepsep" aria-hidden="true">\u203A</span>${step("rooms", 2, "Mark rooms", d2)}<span class="stepsep" aria-hidden="true">\u203A</span>${step("place", 3, "Place devices", d3, gluePend ? "glue" : false)}</div>
      ${auto}${calib}${placing}${guideLink}${this.s.sideHidden ? `<button class="iconbtn sidebtn" data-act="sidehide" aria-pressed="false" title="Show the side panel" aria-label="Show the side panel">${SVG.panel}</button>` : ""}</div>`;
  },
  _guideHtml() {
    const plan = this._plan();
    if (!this.s.guide || !plan) return "";
    if (!plan.image_url) {
      return this._guideBox("1", false, "Add your floorplan image", "Upload a picture of this floor: a plan seen from above works best, but an angled 3D view works too. PNG, JPG or WebP.", "", "");
    }
    const [d1, d2, d3] = this._stepsDone();
    const t = this.s.tool;
    if (t === "measure") {
      const acts = d1 ? `<button class="btn ok" data-act="tool" data-tool="rooms">Next: mark rooms \u2192</button>` : `<button class="btn" data-act="skip1">Skip this step</button>`;
      return this._guideBox(d1 ? "\u2713" : "1", d1, "Step 1 of 3 \xB7 Measure (optional)", "Tell the plan how big your home really is. Click the start and the end of something you know, like a wall or a door, then type its real length.", "Best accuracy: one horizontal and one vertical measurement; the second one starts with an estimate from the first. Drag the ends of a line to adjust it, click its label to change the length or delete it. Drawing a new one in the same direction replaces the old one. Esc or \u2715 cancels a line you're drawing. You can skip this step; placing devices works without it.", acts);
    }
    if (t === "rooms") {
      const rooms = this._roomsForPlan();
      const pinned = rooms.filter((r) => r.pos || r.ignored).length;
      const anyAreas = this._roomsForPlan(true).length > 0;
      const tip = !rooms.length ? anyAreas ? "Your rooms are listed, but no device is assigned to them yet: open a device in HA and choose its area, then come back. Or skip this step and place devices by hand." : "None of your devices has an area yet. Assign each device to an area in its device page, then come back: rooms appear here. Or skip this step and place devices by hand." : d2 ? `All ${rooms.length} rooms are on the plan. You can still drag a pin to adjust it.` : `${pinned} of ${rooms.length} rooms on the plan. "Done" appears when all of them are placed.`;
      const areaLinks = !rooms.length ? `<a class="btn" href="/config/areas/dashboard" target="_self">${anyAreas ? "Open areas" : "Create areas"}</a><a class="btn" href="https://www.home-assistant.io/docs/organizing/areas/" target="_blank" rel="noopener">How areas work${SVG.ext}</a>` : "";
      const gp = this._gluePending();
      const acts = areaLinks + (d2 || !rooms.length ? `<button class="btn ok" data-act="tool" data-tool="place" ${gp ? 'disabled title="Glue the Rooms first"' : ""}>Done, place devices \u2192</button>` : "");
      const tip2 = gp ? `${tip} ${this._glueState().pairs.length} overlap${this._glueState().pairs.length > 1 ? "s" : ""} to glue before placing devices.` : tip;
      return this._guideBox(d2 && !gp ? "\u2713" : "2", d2 && !gp, "Step 2 of 3 \xB7 Mark rooms", "Your rooms from HA are listed on the right. Drag each one onto the plan and drop it in the middle of that room, or click a room and then click on the plan. Auto-place uses them to put each device in the right room. Rooms that are not on this plan: hide them with the eye button, their devices leave the list. Shape draws a Room's outline, roughly is enough: where two Rooms are open to each other (open plan, a corridor, a doorway) let them overlap a little, where there is a wall leave a small gap. Glue then makes overlapping Rooms meet on one line, so they are properly connected; gaps stay walls.", tip2, acts);
    }
    let left = 0;
    let approx = 0;
    let inScope = 0;
    for (const d of this.devices) {
      if (!this._inScope(d) || !this._counted(d)) continue;
      const st = this._status(d);
      if (st !== "skipped") inScope++;
      if (st === "unplaced") left++;
      else if (st === "approx") approx++;
    }
    if (!inScope) {
      const fl = this.floors.find((f) => f.floor_id === plan.floor_id);
      return this._guideBox("3", false, "No devices on this floor yet", `Devices show up here when their HA area is on ${fl ? fl.name : "this floor"}. To place devices from other floors here, tick \u201CDevices from all floors\u201D in the list.`, "", "");
    }
    if (d3) return this._guideBox("\u2713", true, "All devices are on the plan", "Everything is saved automatically. Press \u201CI'm ready\u201D at the top to put the plan on a dashboard. You can come back any time; new devices you add to HA show up here marked New.", "", "");
    return this._guideBox("3", false, "Step 3 of 3 \xB7 Place devices", "Click a device in the Device Explorer, then click on the plan to place it \u2014 or press Auto-place to put them all near their room's pin at once. The tabs choose what you see: To place (still to do), Placed, All, or More (other floors, skipped); Type and Connection narrow it further. Open a room to work through its devices, or use its wand to auto-place only that room. Get the spot right; icons and looks can be changed later in the dashboard card.", `Dashed amber rings are approximate: drag them to the exact spot or confirm them. ${left} to place \xB7 ${approx} approximate. Don't want a device on the plan? Skip it (Advanced in its panel). Can't find one? Type its name or entity id in the search.`, "");
  },
  _guideBox(step, done, title, text, tip, acts) {
    const open = this.s.guideOpen;
    const first = String(text).split(/(?<=[.!?])\s/)[0];
    return `<div class="guide ${open ? "open" : ""}"><span class="badge ${done ? "done" : ""}">${step}</span>
      <div class="txt"><div class="t1">${esc(title)}</div><div class="t2">${esc(open ? text : first)}</div>${open && tip ? `<div class="t3">${esc(tip)}</div>` : ""}</div>
      ${acts ? `<div class="acts">${acts}</div>` : ""}${first !== text || tip ? `<button class="small guidetog" data-act="guidetog" aria-expanded="${!!open}" aria-label="${open ? "Less" : "More"}" title="${open ? "Less" : "More"}"><span class="${open ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>` : ""}</div>`;
  },
  _planHtml() {
    const plan = this._plan();
    if (!plan) return "";
    const names = this.s.names === "always" ? "names-always" : this.s.names === "off" ? "names-off" : "";
    const cross = this.s.placing || this.s.placingRoom || this.s.placingBox || this.s.tool === "measure";
    const grab = this.s.z > 1 || (this.s.g || 1) > 1 ? "zoomed" : "";
    if (!plan.image_url) {
      return `<section class="plancard" style="overflow:auto"><div style="max-width:640px;margin:0 auto;width:100%;display:flex;flex-direction:column;gap:12px;padding:8px 0">
        <h2 style="margin:0;font-size:18px;font-weight:500">Add the floorplan image for \u201C${esc(plan.name)}\u201D</h2>
        ${this._imageChooserHtml("canvas")}</div></section>`;
    }
    const src = this._imgSrc(plan);
    const fadeRefs = this._layer("refs") === "faded" ? "fade-refs" : "";
    return `<section class="plancard" aria-label="Floorplan">
      <div class="canvas" id="canvas">
        <div class="vscroll" id="vscroll"><div class="viewport ${cross ? "cross" : ""} ${grab} ${names}" data-vp>
          <div class="stage" id="stage">${src ? `<img src="${esc(src)}" alt="" draggable="false" id="planimg">` : ""}${this._houseOvHtml(plan)}
            <svg class="ov ${fadeRefs}" viewBox="0 0 1000 1000" preserveAspectRatio="none" id="ovsvg">${this._svgOverlay()}</svg></div>
          <div class="layer ${this.s.nightPrev && this.s.tool === "place" ? "nightp" : ""}" id="layer">${this._overlayHtml()}</div>
        </div></div>
        ${this._canvasCtlHtml()}${this._shapeBoxHtml()}
      </div>
      ${this._containerSrc(plan) ? `<div class="contbar"><ha-icon icon="mdi:information-outline"></ha-icon><span>The rooms and devices of ${esc(plan.name)} are placed and edited on ${esc(this._containerSrc(plan).name)}. Its card shows them here, as its own.</span><button class="btn" data-act="plan" data-id="${esc(this._containerSrc(plan).id)}">Open ${esc(this._containerSrc(plan).name)}</button></div>` : ""}
      ${this.s.imgFailed === plan.image_url && plan.image_fallback_url ? `<div class="warnbox" style="margin:0">The original image (${esc(plan.image_url)}) was not found, so the saved copy is shown. <button class="link" data-act="replaceimg">Choose the image again</button></div>` : ""}
      ${this._footHtml()}
    </section>`;
  },
  _houseOvHtml(plan) {
    const pr = this.property;
    if (!plan.site || !pr || !pr.main_plan) return "";
    const m = this.plans.find((o) => o.id === pr.main_plan);
    const b = m && m.on_site_eff;
    const src = m && this._imgSrc(m);
    if (m && !src) this._signImage(m);
    if (!b || !src) return "";
    const dots = this.plans.filter((o) => o === m || this._inHouse(o) && o.ref_box).map((o) => {
      const r = o === m ? { x: 0, y: 0, w: 100, h: 100 } : o.ref_box;
      return Object.values(o.positions || {}).filter((q) => q && q.x != null).map((q) => `<i class="${o === m ? "" : "up"}" style="left:${r.x + q.x * r.w / 100}%;top:${r.y + q.y * r.h / 100}%"></i>`).join("");
    }).join("");
    if (pr.manage === "site") return "";
    return `<div class="houseov" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%;transform:translate(-50%,-50%) rotate(${b.a}deg)"><img src="${esc(src)}" alt="" draggable="false">${dots}</div>`;
  },
  _layer(name) {
    const own = { measure: "refs", rooms: "rooms", place: "devices" }[this.s.tool] || "devices";
    if (name === own) return "full";
    if (name === "refs" && this._imageType() === "angled") return "off";
    if (name === "devices" && this.s.tool === "rooms") return this.s.layers.roomdev === true ? "faded" : "off";
    return this.s.layers[name] === false ? "off" : "faded";
  },
  _canvasCtlHtml() {
    const s = this.s;
    const plan = this._plan();
    const sc = this._scale();
    let scale = "";
    if (sc.x && plan.image_type !== "angled" && this._layer("refs") !== "off") {
      const pxPerM = 1 / sc.x;
      const vpW = this._vpW || 800;
      const metres = [0.5, 1, 2, 5, 10, 20].find((m) => m * pxPerM / plan.width * vpW * s.z > 60) || 20;
      const px = metres * pxPerM / plan.width * vpW * s.z;
      scale = `<div class="ovctl scalectl" id="scalectl"><div class="scalebar" id="scalebar" style="width:${Math.round(px)}px" data-m="${metres}"><span>${metres} m</span><span></span></div></div>`;
    }
    const own = { measure: "refs", rooms: "rooms", place: "devices" }[s.tool] || "devices";
    const ICON = { devices: "mdi:map-marker-outline", roomdev: "mdi:map-marker-outline", bonds: "mdi:link-variant", phantoms: "dfp:phantom", lightshapes: "mdi:lightbulb-outline", others: "mdi:filter-outline", rooms: "mdi:view-grid-outline", roomshapes: "mdi:pentagon-outline", refs: "mdi:ruler", legend: "mdi:map-legend" };
    const OPT_IN = ["lightshapes", "roomdev"];
    const isOn = (key) => key === own || (OPT_IN.includes(key) ? s.layers[key] === true : s.layers[key] !== false);
    let nShown = 0;
    let nOn = 0;
    let dflt = true;
    const row = (key, label, sub = false, parentOff = false) => {
      const locked = key === own;
      const on = isOn(key);
      nShown++;
      if (on && !parentOff) nOn++;
      if (!locked && on !== !OPT_IN.includes(key)) dflt = false;
      const dis = locked || parentOff;
      return `<button class="lrow ${sub ? "sub" : ""} ${on && !parentOff ? "" : "off"} ${locked ? "locked" : ""}" data-act="layer" data-key="${key}" ${dis ? "disabled" : ""} aria-pressed="${on}">${sub ? '<span class="lcon" aria-hidden="true">\u21B3</span>' : ""}<span class="lico"><ha-icon icon="${ICON[key]}"></ha-icon></span><span class="l">${label}${locked ? "<small>Current editing step \xB7 always shown</small>" : ""}</span><span class="eye"><ha-icon icon="${on && !parentOff ? "mdi:eye-outline" : "mdi:eye-off-outline"}"></ha-icon></span></button>`;
    };
    const w = this.work || {};
    const hasShapes = Object.keys(w.shapes || {}).length > 0;
    const hasRefs = plan.image_type !== "angled";
    const roomsOff = s.tool !== "rooms" && s.layers.rooms === false;
    const devOff = s.tool === "rooms" ? s.layers.roomdev !== true : s.tool !== "place" && s.layers.devices === false;
    const L = [];
    const sec = (rows) => rows.length && L.push(`<div class="lpsec">${rows.join("")}</div>`);
    const refs = () => hasRefs && sec([row("refs", "Measurements")]);
    const rooms = (shapes) => sec([row("rooms", "Rooms"), ...shapes && hasShapes ? [row("roomshapes", "Room shapes", true, roomsOff)] : []]);
    const devices = (kids) => {
      const r = [row(s.tool === "rooms" ? "roomdev" : "devices", "Devices")];
      if (kids) {
        const anyBond = Object.keys(w.bonds || {}).length || this.devices.some((d) => d.parts && d.parts.length && (w.positions || {})[d.id]);
        if (anyBond) r.push(row("bonds", "Bonds", true, devOff));
        if (Object.keys(w.phantoms || {}).length) r.push(row("phantoms", "Phantoms", true, devOff));
        if (Object.keys(w.positions || {}).some((id) => this.byId.get(id) && this._isLight(id))) r.push(row("lightshapes", "Light shapes", true, devOff));
        if (this._filtering && this._filtering()) r.push(row("others", "Devices outside the filter", true, devOff));
      }
      sec(r);
    };
    if (s.tool === "measure") {
      refs();
      rooms(false);
      devices(false);
    } else if (s.tool === "rooms") {
      rooms(true);
      refs();
      devices(false);
    } else {
      devices(true);
      rooms(true);
      refs();
      sec([row("legend", "Legend")]);
    }
    const vsel = (act, icon, label, opts, v) => `<label class="lvsel"><span><ha-icon icon="${icon}"></ha-icon>${label}</span><select data-act="${act}">${opts.map(([k, t]) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
    const view = s.tool === "place" ? `<div class="lpsec lview"><div class="lvh">View</div>${vsel("colorby", "mdi:palette-outline", "Colour by", [["conn", "Connection"], ["status", "Status"], ["none", "None"]], s.colorBy)}${vsel("names", "mdi:tag-outline", "Names", [["hover", "On hover"], ["always", "Always"], ["off", "Off"]], s.names)}</div>` : "";
    const pop = `<div class="layerpop" role="dialog" aria-label="Layers"><div class="lpophd"><span class="asi big"><ha-icon icon="mdi:layers-outline"></ha-icon></span><span class="ast"><b>Layers</b><small>Choose what appears on the plan</small></span>${this._tip("layers", ["Layers", "The layer of the step you are in is always shown in full. Other layers show faded; hide them with the eye. Your choice is remembered."])}</div>
      ${L.join("")}${view}<div class="lft"><span>${nOn} of ${nShown} layers visible</span>${dflt ? "" : `<button class="link" data-act="layerreset"><ha-icon icon="mdi:restore"></ha-icon>Reset view</button>`}</div></div>`;
    const phBtn = s.tool === "place" ? `<button class="ovbtn ${String(s.sel || "").startsWith("ph:") ? "on" : ""}" data-act="phnew" aria-label="Add phantom" title="Add phantom: one combined value from several devices"><ha-icon icon="dfp:phantom-plus"></ha-icon></button>` : "";
    const layers = `<div class="ovctl layerctl">${this._extraCtlHtml ? this._extraCtlHtml() : ""}${phBtn}<div class="lwrap"><button class="ovbtn ${s.layersOpen ? "open" : ""}" data-act="layers" aria-label="Layers" title="Layers: what the plan shows" aria-expanded="${s.layersOpen}">${SVG.layers}</button>
      ${s.layersOpen ? pop : ""}</div></div>`;
    const zoom = `<div class="ovctl zoomctl"><div class="zoom"><button data-act="zoomout" aria-label="Zoom out">\u2212</button><span id="zl">${Math.round((s.g || 1) * s.z * 100)}%</span><button data-act="zoomin" aria-label="Zoom in">+</button><button class="fit" data-act="zoomfit">Fit</button></div></div>`;
    return scale + layers + zoom;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _nightOn() {
    return !!(this.s.nightPrev && this.s.tool === "place");
  },
  _hlRooms() {
    const s = this.s;
    const out =  new Set();
    if (s.tool === "rooms") {
      if (s.roomHl) out.add(s.roomHl);
      if (this._hovRoom) out.add(this._hovRoom);
      return out;
    }
    if (s.tool === "place" && s.sel && this.work) {
      if (s.inspRoom && s.inspRoom.sel === s.sel) out.add(s.inspRoom.aid);
      if (this.work.positions[s.sel] && this._isOpen("pos")) {
        const r = this._spotRoom(s.sel);
        if (r) out.add(r);
      }
    }
    if (s.tool !== "place" || s.groupBy !== "room") return out;
    for (const [k, v] of Object.entries(s.collapsed || {})) if (k.startsWith("room:") && v === false) out.add(k.slice(5));
    if (s.roomOnly) out.add(s.roomOnly);
    if (this._hovRoom) out.add(this._hovRoom);
    return out;
  },
  _focusIds() {
    const s = this.s;
    if (s.tool !== "place" || !this.work || s.q.trim()) return null;
    let test = null;
    if (this._hovLegend) test = this._hovLegend;
    else if (this._hovGroup) test = (d) => this._gkey(d) === this._hovGroup;
    else {
      const pre = `${s.groupBy}:`;
      const keys = new Set(Object.entries(s.collapsed || {}).filter(([k, v]) => v === false && k.startsWith(pre)).map(([k]) => k.slice(pre.length)));
      if (!keys.size) return null;
      test = (d) => keys.has(this._gkey(d));
    }
    const ids =  new Set();
    for (const d of this.devices) if (this.work.positions[d.id] && test(d)) ids.add(d.id);
    if (s.sel) ids.add(s.sel);
    return ids;
  },
  _workSvg() {
    let out = this._lightSvg();
    if (this.work && this.s.tool === "place" && !this.s.shapeEdit && this.s.layers.roomshapes !== false && this._layer("rooms") !== "off") {
      const hl = this._hlRooms();
      for (const [aid, sp0] of Object.entries(this.work.shapes || {})) {
        const c = this._roomCol(aid);
        const pts = (dfFlatShape(sp0, this._ratio()) || []).map((p) => `${p[0] * 10},${p[1] * 10}`).join(" ");
        out += hl.has(aid) ? `<polygon points="${pts}" fill="${c}" fill-opacity=".25" stroke="${c}" stroke-opacity=".95" stroke-width="3" vector-effect="non-scaling-stroke"/>` : `<polygon points="${pts}" fill="${c}" fill-opacity=".08" stroke="${c}" stroke-opacity=".85" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`;
      }
    }
    return out;
  },
  _svgOverlay() {
    const parts = [this._nightOn() ? "" : this._workSvg()];
    const lr = this._layer("refs");
    if (this.work && lr !== "off") {
      this.work.refs.forEach((r, i) => {
        const on = lr === "full" && this.s.refSel === i;
        parts.push(`<line class="ref" x1="${r.ax * 10}" y1="${r.ay * 10}" x2="${r.bx * 10}" y2="${r.by * 10}" stroke="var(--df-primary)" stroke-width="${on ? 3.5 : 2}" ${lr === "full" ? "" : 'stroke-dasharray="6 4"'} vector-effect="non-scaling-stroke"/>`);
      });
    }
    if (this.s.tool === "measure" && this.s.m1) {
      const b = this.s.m2 || this.s.mh || this.s.m1;
      parts.push(`<line id="mline" x1="${this.s.m1.x * 10}" y1="${this.s.m1.y * 10}" x2="${b.x * 10}" y2="${b.y * 10}" stroke="#c2410c" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`);
    }
    if (this.work && (this.s.tool === "rooms" && this.s.layers.roomshapes !== false || this.s.shapeEdit)) {
      const hl = this.s.shapeEdit ?  new Set() : this._hlRooms();
      for (const [aid, sp0] of Object.entries(this.work.shapes || {})) {
        if (aid === this.s.shapeEdit) continue;
        const c = this._roomCol(aid);
        const on = hl.has(aid);
        const fo = !hl.size ? ".38" : on ? ".55" : ".14";
        parts.push(`<polygon points="${(dfFlatShape(sp0, this._ratio()) || []).map((p) => `${p[0] * 10},${p[1] * 10}`).join(" ")}" fill="${c}" fill-opacity="${fo}" stroke="${c}" stroke-width="${on ? 3 : 1.5}" vector-effect="non-scaling-stroke"/>`);
      }
    }
    if (this.work && this.s.tool === "rooms" && !this.s.shapeEdit) {
      if (this.s.glued && this.s.glueLines) {
        for (const [A, B] of this.s.glueLines) parts.push(`<line class="glline" x1="${A[0] * 10}" y1="${A[1] * 10}" x2="${B[0] * 10}" y2="${B[1] * 10}" vector-effect="non-scaling-stroke"/>`);
      } else {
        for (const st of this._glueState().strips || []) parts.push(`<polygon class="glstrip ${this.s.glueFocus === st.key ? "focus" : ""}" points="${st.pts.map((q) => `${q[0] * 10},${q[1] * 10}`).join(" ")}" vector-effect="non-scaling-stroke"/>`);
      }
    }
    if (this.work && this.s.shapeEdit && (this.work.shapes || {})[this.s.shapeEdit]) {
      const sp = this.work.shapes[this.s.shapeEdit];
      const R = this._ratio();
      const pts = (dfFlatShape(sp, R) || []).map((p) => `${p[0] * 10},${p[1] * 10}`).join(" ");
      parts.push(`<polygon points="${pts}" fill="rgba(255,255,255,.28)" stroke="none"/>`);
      sp.forEach((p, i) => {
        const q = sp[(i + 1) % sp.length];
        const side = [[p[0], p[1]], ...Number(p[3]) ? dfArcPts([p[0], p[1] / R], [q[0], q[1] / R], Number(p[3])).map((v) => [v[0], v[1] * R]) : [], [q[0], q[1]]];
        parts.push(`<polyline points="${side.map((v) => `${v[0] * 10},${v[1] * 10}`).join(" ")}" fill="none" stroke="#b3261e" stroke-width="2" vector-effect="non-scaling-stroke"/>`);
        parts.push(`<line class="she" data-she="${i}" style="cursor:${Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? "ns-resize" : "ew-resize"}" x1="${p[0] * 10}" y1="${p[1] * 10}" x2="${q[0] * 10}" y2="${q[1] * 10}" stroke="transparent" stroke-width="14" vector-effect="non-scaling-stroke"><title>Drag to move this wall</title></line>`);
      });
    }
    const sel = this.s.sel && this.work && this.work.positions[this.s.sel];
    const phSel = String(this.s.sel || "").startsWith("ph:") && this.work && (this.work.phantoms || {})[this.s.sel.slice(3)];
    if (phSel) for (const m of phSel.members || []) {
      const q = this.work.positions[m];
      if (q) parts.push(`<line x1="${phSel.x * 10}" y1="${phSel.y * 10}" x2="${q.x * 10}" y2="${q.y * 10}" stroke="var(--primary-text-color)" stroke-width="1.4" stroke-dasharray="4 4" opacity=".7" vector-effect="non-scaling-stroke"/>`);
    }
    const ctrl0 = sel && this.s.sel ? sel.of || this.s.sel : null;
    const ctrl = ctrl0 && !(this.s.partsHide || {})[ctrl0] ? ctrl0 : null;
    if (ctrl && this.work.positions[ctrl]) {
      const dp = this.work.positions[ctrl];
      const one = sel && sel.of ? this.s.sel : null;
      for (const k of this._splitSpots(ctrl)) {
        const q = this.work.positions[k];
        const strong = !one || one === k;
        const xy = `x1="${dp.x * 10}" y1="${dp.y * 10}" x2="${q.x * 10}" y2="${q.y * 10}"`;
        parts.push(`<line ${xy} stroke="#fff" stroke-opacity="${strong ? 0.7 : 0.3}" stroke-width="${strong ? 4.5 : 3.5}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
        parts.push(`<line ${xy} stroke="var(--df-parts)" stroke-opacity="${strong ? 1 : 0.4}" stroke-width="${strong ? 2.2 : 1.5}" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
      }
    }
    const selD = this.s.sel && this.byId.get(this.s.sel);
    if (sel && selD) for (const o of selD.placed_twice_with || []) {
      const q = this.work.positions[o];
      if (q) parts.push(`<line x1="${sel.x * 10}" y1="${sel.y * 10}" x2="${q.x * 10}" y2="${q.y * 10}" stroke="#9e9e9e" stroke-width="2.2" stroke-dasharray="0.1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
    }
    const selB = this.s.sel && this._bondOf(this.s.sel);
    if (sel && selB) for (const m of selB[1]) {
      const q = m !== this.s.sel && this.work.positions[m];
      if (q && q.box) parts.push(`<line x1="${sel.x * 10}" y1="${sel.y * 10}" x2="${q.box.x * 10}" y2="${q.box.y * 10}" stroke="var(--df-primary)" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`);
    }
    if (sel && sel.box) parts.push(`<line x1="${sel.x * 10}" y1="${sel.y * 10}" x2="${sel.box.x * 10}" y2="${sel.box.y * 10}" stroke="var(--df-primary)" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`);
    if (this._fanLines) for (const l of this._fanLines) parts.push(`<line x1="${l[0] * 10}" y1="${l[1] * 10}" x2="${l[2] * 10}" y2="${l[3] * 10}" stroke="var(--df-primary)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`);
    return parts.join("");
  },
  _ringVars(d) {
    if (this.s.colorBy === "status") {
      const st = this._status(d);
      const c = st === "approx" ? "var(--st-ap)" : "var(--st-ok)";
      return { c1: c, c2: null };
    }
    if (this.s.colorBy === "none") return { c1: "var(--df-sec)", c2: null };
    const c1 = (CONN[d.conns[0]] || CONN.other).color;
    const c2 = d.conns[1] ? (CONN[d.conns[1]] || CONN.other).color : null;
    return { c1, c2 };
  },
  _visibleMarkers() {
    const out = [];
    if (!this.work) return out;
    for (const [id, pos] of Object.entries(this.work.positions)) {
      const d = this.byId.get(id);
      if (!d || this.skipped.has(id) || this._bondLeader(id) !== id) continue;
      const st = pos.approx ? "approx" : "placed";
      const b = this._bondOf(id);
      if (this.s.layers.bonds === false && (b || d.parts && d.parts.length) && !(b ? b[1].includes(this.s.sel) : this.s.sel === id)) continue;
      const match = b ? b[1].some((m) => this.byId.get(m) && this._markerMatch(this.byId.get(m), st)) : this._markerMatch(d, st);
      if (!match && !(b ? b[1].includes(this.s.sel) : this.s.sel === id)) continue;
      out.push({ d, pos, z: pos.z || 0 });
    }
    out.sort((a, b) => b.z - a.z);
    return out;
  },
  _dimMarkers() {
    if (!this.work || !this._filtering() || this.s.layers.others === false) return [];
    const out = [];
    for (const [id, pos] of Object.entries(this.work.positions)) {
      const d = this.byId.get(id);
      if (!d || this.skipped.has(id) || this.s.sel === id || this._bondLeader(id) !== id) continue;
      const b = this._bondOf(id);
      if (b ? b[1].some((m) => this.byId.get(m) && this._markerMatch(this.byId.get(m), pos.approx ? "approx" : "placed")) : this._markerMatch(d, pos.approx ? "approx" : "placed")) continue;
      out.push({ d, pos });
    }
    return out;
  },
  _clusters() {
    const vis = this._visibleMarkers();
    const vpW = this._vpW || 800;
    const vpH = this._vpH || 500;
    const z = this.s.z;
    const clusters = [];
    for (const m of vis) {
      const c = clusters.find((c2) => Math.hypot((c2.x - m.pos.x) * z * vpW / 100, (c2.y - m.pos.y) * z * vpH / 100) < 20);
      if (c) c.m.push(m);
      else clusters.push({ x: m.pos.x, y: m.pos.y, m: [m] });
    }
    for (const c of clusters) if (c.m.length > 1 && c.m.every((m) => typeof m.pos.h === "number")) c.m.sort((a, b) => b.pos.h - a.pos.h);
    return clusters;
  },
  _overlayHtml() {
    const s = this.s;
    const parts = [];
    this._fanLines = [];
    const lRooms = this._layer("rooms");
    const lDev = this._layer("devices");
    const lRefs = this._layer("refs");
    if (this.work && s.shapeEdit && (this.work.shapes || {})[s.shapeEdit]) {
      const pts = this.work.shapes[s.shapeEdit];
      pts.forEach((p, i) => {
        parts.push(`<span class="shc" data-shc="${i}" data-x="${p[0]}" data-y="${p[1]}" title="Drag to move this corner \xB7 double-click to remove it"></span>`);
        const q = pts[(i + 1) % pts.length];
        const m = dfSideMid(p, q, this._ratio());
        parts.push(`<span class="shp ${Number(p[3]) ? "bent" : ""}" data-shp="${i}" data-x="${m[0]}" data-y="${m[1]}" title="Click: add a corner here \xB7 drag sideways: bend this wall (back to the line: straight)">+</span>`);
      });
    }
    if (this.work) {
      if (this._eSrc === void 0 && this._hass) {
        this._eSrc = null;
        this._hass.callWS({ type: "energy/get_prefs" }).then((p) => {
          const has = (t) => (p.energy_sources || []).some((x) => x.type === t);
          this._eSrc = has("solar") || has("battery");
          this._eHas = { __energy_panel: true, __energy_source: has("solar"), __energy_battery: has("battery") };
          const st = (t, keys) => (p.energy_sources || []).filter((x) => x.type === t).flatMap((x) => keys.flatMap((k) => k === "flow_from" ? (x.flow_from || []).map((f) => f.stat_energy_from) : [x[k]]));
          this._eStats = { __energy_panel: st("grid", ["stat_energy_from", "flow_from"]).filter(Boolean), __energy_source: st("solar", ["stat_energy_from"]).filter(Boolean), __energy_battery: st("battery", ["stat_energy_from", "stat_energy_to"]).filter(Boolean) };
          this._render();
        }).catch(() => this._eSrc = false);
      }
      for (const [eid, [lbl, tip]] of Object.entries(EPTS)) {
        const pos = this.work.anchors[eid];
        if (pos) parts.push(`<span class="pin epin ${eid === "__energy_panel" ? "" : eid === "__energy_battery" ? "bat" : "src"}" data-pin="${eid}" data-x="${pos.x}" data-y="${pos.y}" title="${esc(`${lbl}: ${tip}`)}"><ha-icon icon="${EPT_ICON[eid]}"></ha-icon></span>`);
      }
    }
    const hlR = this._hlRooms();
    if (this.work && (lRooms !== "off" || s.placingRoom)) {
      for (const [aid, pos] of Object.entries(this.work.anchors)) {
        if (aid.startsWith("__energy_")) continue;
        const a = this.areaById.get(aid);
        if (lRooms === "full" || s.placingRoom) {
          parts.push(`<span class="pin" data-pin="${esc(aid)}" data-x="${pos.x}" data-y="${pos.y}" title="Drag into the middle of the room">${SVG.pin}${esc(a ? a.name : aid)}</span>`);
        } else {
          const ring = hlR.has(aid) && !(this.work.shapes || {})[aid] ? ` style="opacity:1;box-shadow:0 0 0 3px ${this._roomCol(aid)}"` : "";
          parts.push(`<span class="pin lbl fade" data-x="${pos.x}" data-y="${pos.y}"${ring}>${esc(a ? a.name : aid)}</span>`);
        }
      }
    }
    this._foc = null;
    this._seen = { stack: false, ph: false };
    if (lDev !== "off") {
      const fade = lDev === "full" ? "" : "fade";
      this._foc = fade ? null : this._focusIds();
      for (const m of this._dimMarkers()) parts.push(this._markerHtml(m.d, m.pos.x, m.pos.y, "fade"));
      for (const c of this._clusters()) {
        if (c.m.length === 1) {
          parts.push(this._markerHtml(c.m[0].d, c.m[0].pos.x, c.m[0].pos.y, fade));
          continue;
        }
        const front = c.m[0];
        if (s.fan === front.d.id && !fade) {
          const r = 34;
          const vpW = this._vpW || 800;
          const vpH = this._vpH || 500;
          c.m.forEach((m, i) => {
            const a = -Math.PI / 2 + i * 2 * Math.PI / c.m.length;
            const fx = c.x + Math.cos(a) * r * 100 / (vpW * s.z);
            const fy = c.y + Math.sin(a) * r * 100 / (vpH * s.z);
            this._fanLines.push([c.x, c.y, fx, fy]);
            parts.push(this._markerHtml(m.d, fx, fy));
          });
          continue;
        }
        if (!fade) this._seen.stack = true;
        parts.push(this._clusterHtml(c, front, fade));
        if (s.stack === front.d.id && !fade) parts.push(this._stackPopHtml(c));
      }
      for (const [id, pos] of Object.entries(this.work.positions)) {
        const d = this.byId.get(id);
        if (!pos.box || !d || this.skipped.has(id)) continue;
        parts.push(`<button class="bx ${fade} ${s.sel === id ? "sel" : ""}" data-box="${esc(id)}" data-x="${pos.box.x}" data-y="${pos.box.y}" aria-label="${esc(this._bondOf(id) ? `${d.name}: placed apart from its bond` : `Split device: box of ${d.name}`)}" ${fade ? 'tabindex="-1"' : ""}><span class="tip">${esc(this._bondOf(id) ? `${d.name} \xB7 placed apart (Network, Health)` : `${d.name} \xB7 box / radio`)}</span></button>`);
      }
      if (s.sel && this.work.positions[s.sel] && !fade && this._isLight(s.sel)) parts.push(this._shapeHandles(this._shape(s.sel)));
      if (s.sel && this.work.positions[s.sel] && !fade && this._climateEnt(s.sel) && this._canCool(this._climateEnt(s.sel))) {
        const c = this._air(s.sel);
        if (c.type === "cone") {
          const g = airGeom(c, this._ratio());
          parts.push(`<span class="ahd" data-ah="1" data-x="${g.e1[0]}" data-y="${g.e1[1]}" title="Drag: one end of the AC unit"></span><span class="ahd" data-ah="2" data-x="${g.e2[0]}" data-y="${g.e2[1]}" title="Drag: the other end of the AC unit"></span><span class="ahd" data-ah="r" data-x="${g.tip[0]}" data-y="${g.tip[1]}" title="Drag: how far the air flows (and to which side)"></span>`);
        }
      }
      const PR = window.__dfcPic;
      let picCss = false;
      const bodies = [...Object.entries(this.work.positions), ...Object.entries(this.work.phantoms || {}).map(([k, v]) => [`ph:${k}`, v])];
      for (const [pid, p] of bodies) {
        if (!p.pic || !Number.isFinite(p.x)) continue;
        const url = this._picUrl(p.pic.src);
        if (!url) continue;
        const isSel = pid === this._bodyId(s.sel);
        let inner = this._picThumb(p.pic.src, p.pic.tint);
        if (PR) {
          const pv = isSel ? s.picPrev || "on" : "on";
          const st = pv === "hl" ? "on" : pv;
          const look = (p.pic.looks || {})[st] || PIC_DEF[st];
          const hl = pv === "hl" && p.pic.hl && p.pic.hl.look ? p.pic.hl : null;
          inner = look === "hidden" ? "" : PR.html({ p: { ...p.pic, w: 100, r: 0 }, url, look, hl, x: 50, y: 50 });
          if (!picCss) parts.push(`<style>${PR.css}</style>`);
          picCss = true;
        }
        parts.push(`<span class="pici ${PR ? "pr" : ""} ${isSel ? "sel" : ""} ${fade}" data-x="${p.x}" data-y="${p.y}" data-w="${p.pic.w}" style="aspect-ratio:${p.pic.ar};transform:translate(-50%,-50%) rotate(${p.pic.r || 0}deg)">${inner}</span>`);
        if (isSel && fade === "") for (const h of this._picHandles(p)) parts.push(`<span class="${h.k === "rot" ? "prh" : "pch"}" data-pich="${h.k}" data-x="${h.x}" data-y="${h.y}" title="${h.k === "rot" ? "Drag to turn the picture (Shift: 15\xB0 steps)" : "Drag to resize the picture"}"></span>`);
      }
      const tb = s.sel && this._bodyId(s.sel);
      const tbr = tb && this._bodyRec(tb);
      if (tbr && !fade && tbr.touch) {
        const p = tbr;
        const { w, h } = p.touch;
        parts.push(`<span class="tza" data-x="${p.x - w / 2}" data-y="${p.y - h / 2}" data-w="${w}" data-h="${h}"></span><span class="lhd" data-th="1" data-x="${p.x + w / 2}" data-y="${p.y + h / 2}" title="Drag to size the touch area to the device drawn in your plan"></span>`);
      }
      if (s.sel && this.work.positions[s.sel] && !fade && this._openingEnt(s.sel) && this.work.positions[s.sel].opening && this.work.positions[s.sel].opening.x1 != null) {
        const o = this.work.positions[s.sel].opening;
        parts.push(`<span class="ohd" data-oh="1" data-x="${o.x1}" data-y="${o.y1}" title="Drag: one end of the opening (Alt: free angle)"></span><span class="ohd" data-oh="2" data-x="${o.x2}" data-y="${o.y2}" title="Drag: the other end of the opening (Alt: free angle)"></span>`);
      }
      if (s.layers.phantoms !== false || String(s.sel).startsWith("ph:")) {
        for (const [pid, ph] of Object.entries(this.work.phantoms || {})) {
          if (!fade) this._seen.ph = true;
          const n = (ph.members || []).filter((m) => this.work.positions[m]).length;
          parts.push(this._phantomHtml(pid, ph, n, fade));
        }
      }
      for (const id of this._missingIds()) {
        const pos = this.work.positions[id];
        parts.push(`<button class="mk missing ${fade} ${s.sel === id ? "sel" : ""}" data-mk="${esc(id)}" data-x="${pos.x}" data-y="${pos.y}" style="--c1:var(--df-sec)" aria-label="Device removed from Home Assistant"><span class="ring">?</span><span class="tip">Device removed from Home Assistant</span></button>`);
      }
    }
    if ((s.placing || s.placingRoom || s.placingBox) && s.hover) {
      const pb = s.placingBox ? s.placingBox.split("|") : null;
      const d = (s.placing || pb) && this.byId.get(s.placing || pb[0]);
      const name = d ? pb ? `${d.name} \xB7 ${pb[1] || "box / radio"}` : d.name : (this.areaById.get(s.placingRoom) || {}).name || (EPTS[s.placingRoom] || [])[0];
      parts.push(`<span class="ghost" id="ghost" data-x="${s.hover.x}" data-y="${s.hover.y}"><span class="c"></span><span class="n">${esc(name)}</span></span>`);
    }
    if (this.work && lRefs !== "off") {
      this.work.refs.forEach((r, i) => {
        const mx = (r.ax + r.bx) / 2;
        const my = (r.ay + r.by) / 2;
        if (lRefs === "full") {
          parts.push(`<span class="rh" data-rh="${i}" data-end="a" data-x="${r.ax}" data-y="${r.ay}" title="Drag to adjust"></span><span class="rh" data-rh="${i}" data-end="b" data-x="${r.bx}" data-y="${r.by}" title="Drag to adjust"></span>`);
          parts.push(`<span class="reflbl edit ${s.refSel === i ? "on" : ""}" data-refl="${i}" data-x="${mx}" data-y="${my}" title="Click to change or delete \xB7 drag to move">${r.length.toFixed(2)} m \xB7 ${r.dir === "h" ? "horizontal" : "vertical"}</span>`);
          if (s.refSel === i) {
            parts.push(`<div class="refpop" id="refpop" data-x="${mx}" data-y="${my}"><span>${r.dir === "h" ? "Horizontal" : "Vertical"}</span>
              <label>Length <input id="reflen" inputmode="decimal" value="${esc(s.refLen)}"> m</label>
              <button data-act="refsave">${SVG.check}Save</button><button class="del" data-act="refdel" title="Delete this measurement" aria-label="Delete this measurement">${SVG.trash}</button></div>`);
          }
        } else {
          parts.push(`<span class="reflbl fade" data-x="${mx}" data-y="${my}">${r.length.toFixed(2)} m</span>`);
        }
      });
    }
    if (s.tool === "measure" && s.m1) {
      const end = s.m2 || s.mh || s.m1;
      parts.push(`<span class="mh" data-mh="a" data-x="${s.m1.x}" data-y="${s.m1.y}"></span>`);
      if (s.m2) parts.push(`<span class="mh" data-mh="b" data-x="${s.m2.x}" data-y="${s.m2.y}"></span>`);
      parts.push(`<div class="mbox" id="mbox" data-x="${(s.m1.x + end.x) / 2}" data-y="${(s.m1.y + end.y) / 2}">${this._mboxInner()}</div>`);
    }
    parts.push(this._fxHtml());
    return parts.join("");
  },
  _fitPop() {
    const lp = this.shadowRoot && this.shadowRoot.querySelector(".layerpop");
    const cv = lp && lp.closest(".canvas");
    if (lp && cv) lp.style.maxHeight = `${Math.max(160, cv.getBoundingClientRect().bottom - lp.getBoundingClientRect().top - 10)}px`;
    const ip = this.shadowRoot && this.shadowRoot.querySelector(".ipop");
    if (ip) {
      const btn = this.shadowRoot.querySelector(".itip.on");
      if (!btn) return;
      const b = btn.getBoundingClientRect();
      const h = ip.offsetHeight;
      ip.style.left = `${Math.max(8, Math.min(window.innerWidth - ip.offsetWidth - 8, b.right - ip.offsetWidth))}px`;
      ip.style.top = `${b.bottom + 6 + h > window.innerHeight ? Math.max(8, b.top - h - 6) : b.bottom + 6}px`;
    }
    const pop = this.shadowRoot && this.shadowRoot.querySelector(".side .pop");
    const side = pop && pop.closest(".sidecol");
    if (!pop || !side) return;
    const room = side.getBoundingClientRect().bottom - pop.getBoundingClientRect().top - 10;
    pop.style.maxHeight = `${Math.max(160, room)}px`;
  },
  _syncSplit() {
    if (!this.work || !this.byId) return;
    for (const [key, pos] of Object.entries(this.work.positions)) {
      if (!pos.of || !key.startsWith("entity:")) continue;
      const old = this.byId.get(key);
      if (old && old.split && old.as === (pos.as || "")) continue;
      const eid = key.slice(7);
      const dev = this.byId.get(pos.of);
      const ent = dev && (dev.entities || []).find((e) => e.entity_id === eid);
      const item = {
        id: key,
        entity_id: eid,
        loose: true,
        split: true,
        of: pos.of,
        as: pos.as || "",
        name: ent && ent.name !== eid && ent.name || entName(this._hass, eid),
        manufacturer: null,
        model: null,
        area_id: dev ? dev.area_id : null,
        area_name: dev ? dev.area_name : null,
        floor_id: dev ? dev.floor_id : null,
        integration: null,
        conns: [],
        virtual: false,
        group: pos.as === "light" || eid.startsWith("light.") ? "lights" : pos.as === "fan" ? "climate" : "plugs_switches",
        physical: false,
        main_entity: eid,
        entities: [],
        merged: [],
        parts: [],
        search: eid
      };
      if (old) this.devices = this.devices.filter((x) => x !== old);
      this.devices.push(item);
      this.byId.set(key, item);
    }
  },
  _switchables(d) {
    return (d.entities || []).filter((e) => !e.other && ["light", "switch", "cover", "fan", "climate", "valve"].includes(e.domain));
  },
  _splitSpots(devId) {
    if (!this.work) return [];
    return Object.entries(this.work.positions).filter(([k, p]) => p.of === devId && k.startsWith("entity:")).map(([k]) => k);
  },
  _missingIds() {
    if (!this.work) return [];
    return Object.keys(this.work.positions).filter((id) => !this.byId.has(id) && !this.mergedInto[id] && !this.partOf[id]);
  },
  _markerHtml(d, x, y, fade = "") {
    const s = this.s;
    const pos = this.work.positions[d.id];
    const v = this._ringVars(d);
    const b = this._bondOf(d.id);
    const members = b ? b[1].filter((m) => this.work.positions[m]) : [d.id];
    const selHere = members.includes(s.sel);
    const auto = !b && d.parts && d.parts.length ? d.parts.length + 1 : 0;
    const gf = this._foc && !fade && !members.some((m) => this._foc.has(m)) ? "gfade" : "";
    const cls = ["mk", fade, gf, v.c2 ? "two" : "", pos && pos.approx ? "approx" : "", selHere ? "sel" : "", members.includes(s.flash) ? "flash" : "", b || auto ? "bond" : "", y < 9 ? "tipbelow" : ""].join(" ");
    const names = members.map((m) => (this.byId.get(m) || {}).name || m);
    const bname = b ? this._bondName(b) : "";
    const tip = b ? `<b>${esc(bname)}</b> \xB7 bonded${this._shortNames(names).map((n) => `<br>${esc(n)}`).join("")}` : esc(d.name) + (auto ? ` \xB7 bonded \xD7${auto}` : "");
    return `<button class="${cls}" data-mk="${esc(d.id)}" data-x="${x}" data-y="${y}" style="--c1:${v.c1};--c2:${v.c2 || "transparent"}" aria-label="${esc(b ? `Bonded: ${bname} (${names.join(", ")})` : d.name)}" ${fade ? 'tabindex="-1"' : ""}>
      <span class="ring">${b && this._bondMeta(b[0]).icon ? `<ha-icon icon="${esc(this._bondMeta(b[0]).icon)}"></ha-icon>` : this._iconHtml(d)}</span>${b ? `<span class="count bondc">\xD7${members.length}</span>` : auto ? `<span class="count bondc">\xD7${auto}</span>` : ""}<span class="tip ${b ? "multi" : ""}">${tip}${pos && pos.approx ? " \xB7 approx" : ""}</span></button>`;
  },
  _clusterHtml(c, front, fade = "") {
    const s = this.s;
    const anySel = c.m.some((m) => m.d.id === s.sel);
    const v = this._ringVars(front.d);
    const names = c.m.map((m) => m.d.name).join(" \xB7 ");
    const gf = this._foc && !c.m.some((m) => this._foc.has(m.d.id)) ? "gfade" : "";
    const selD = anySel && c.m.find((m) => m.d.id === s.sel);
    return `<button class="mk ${fade} ${gf} ${anySel ? "sel" : ""} ${v.c2 ? "two" : ""} ${front.pos.approx ? "approx" : ""} ${c.y < 9 ? "tipbelow" : ""}" data-cluster="${esc(front.d.id)}" data-x="${c.x}" data-y="${c.y}" style="--c1:${v.c1};--c2:${v.c2 || "transparent"}" aria-label="${esc(c.m.length + " devices: " + names)}" ${fade ? 'tabindex="-1"' : ""}>
          <span class="ring">${this._iconHtml(front.d)}</span><span class="count stk">${c.m.length}</span><span class="tip">${esc(selD ? selD.d.name : names)}</span></button>`;
  },
  _phantomHtml(pid, ph, n, fade = "") {
    const sel = this.s.sel === `ph:${pid}`;
    return `<button class="mk ph ${n < 2 ? "empty" : ""} ${sel ? "sel" : ""} ${fade && !sel ? "fade" : ""}" data-ph="${esc(pid)}" data-x="${ph.x}" data-y="${ph.y}" aria-label="${esc(`Phantom: ${ph.name || "Phantom"}`)}"><span class="ring"><ha-icon icon="${esc(ph.icon || "dfp:phantom")}"></ha-icon></span>${n ? `<span class="count phc">${n}</span>` : ""}<span class="tip">${esc(`Phantom \xB7 ${ph.name || "Phantom"}${n < 2 ? " \xB7 drag devices onto it" : ""}`)}</span></button>`;
  },
  _stackPopHtml(c) {
    const rows = c.m.map((m) => `<button class="si" data-act="stackpick" data-id="${esc(m.d.id)}"><span class="ico">${this._iconHtml(m.d)}</span>${esc(this._bondOf(m.d.id) ? this._bondName(this._bondOf(m.d.id)) : m.d.name)}</button>`).join("");
    return `<div class="stackpop" data-x="${c.x}" data-y="${c.y}" role="dialog" aria-label="Devices on this spot"><div class="sh">${c.m.length} on this spot \xB7 not bonded<button class="link" data-act="stackfan" data-id="${esc(c.m[0].d.id)}">Spread out to drag</button></div>${rows}</div>`;
  },
  _mboxInner() {
    const s = this.s;
    const end = s.m2 || s.mh;
    if (!end) return "";
    const dir = this._dirOf(s.m1, end);
    const sc = this._scale();
    const missingDir = this.work.refs.length === 1 && this.work.refs[0].dir !== dir;
    const ask = !!s.m2 && (!sc.x || s.ask || missingDir && !s.skipAuto);
    const straight = this._isStraight(s.m1, end);
    if (ask) {
      return `<span>${dir === "h" ? "Horizontal" : "Vertical"}${straight ? " \u2713" : ""}</span>
        <label>Real length <input id="lenin" inputmode="decimal" placeholder="metres" value="${esc(s.lenInput)}" title="${sc.x ? "Estimate from your other measurement: type the real length" : "Type the real length in metres"}"> m</label>
        <button data-act="setscale">Set scale</button>${sc.x ? `<button class="lk" data-act="justmeasure">Just measure</button>` : ""}<button class="x" data-act="cancelline" title="Discard this line (Esc)" aria-label="Discard this line">\u2715</button>`;
    }
    const x = s.m2 ? `<button class="x" data-act="cancelline" title="Discard this line (Esc)" aria-label="Discard this line">\u2715</button>` : "";
    if (!sc.x) return `<span>${dir === "h" ? "Horizontal" : "Vertical"}${straight ? " \u2713" : ""}</span>${x}`;
    const m = this._distM(s.m1, end);
    return `<b>${m.toFixed(2)} m</b>${straight ? `<span>${dir === "h" ? "horizontal \u2713" : "vertical \u2713"}</span>` : ""}${s.m2 ? `<button class="lk" data-act="usescale">Use as scale</button>` : ""}${x}`;
  },
  _dirOf(a, b) {
    const p = this._plan();
    const dx = Math.abs((b.x - a.x) * p.width / 100);
    const dy = Math.abs((b.y - a.y) * p.height / 100);
    return dx >= dy ? "h" : "v";
  },
  _isStraight(a, b) {
    return Math.abs(a.x - b.x) < 1e-6 || Math.abs(a.y - b.y) < 1e-6;
  },
  _snapPoint(a, b, shift) {
    if (shift || !a) return b;
    const p = this._plan();
    const dx = (b.x - a.x) * p.width / 100;
    const dy = (b.y - a.y) * p.height / 100;
    const ang = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI);
    if (ang < 3 || ang > 177) return { x: b.x, y: a.y };
    if (Math.abs(ang - 90) < 3) return { x: a.x, y: b.y };
    return b;
  },
  _footHtml() {
    const s = this.s;
    if (s.tool !== "place" || !this.work || s.layers.legend === false) return "";
    const cb = s.colorBy;
    const used =  new Set();
    let two = false;
    let approx = false;
    let placed = false;
    let bond = false;
    for (const [id, pos] of Object.entries(this.work.positions)) {
      const d = this.byId.get(id);
      if (!d || this.skipped.has(id) || this._bondLeader(id) !== id) continue;
      if (pos.approx) approx = true;
      else placed = true;
      if (d.conns[1]) two = true;
      if (this._bondOf(id) || d.parts && d.parts.length) bond = true;
      for (const c of d.conns.slice(0, 2)) used.add(CONN[c] ? c : "other");
      if (!d.conns.length) used.add("other");
    }
    const seen = this._seen || {};
    const chip = (lg, swatch, label) => `<span class="lgchip" data-lg="${lg}" title="${esc(label)}">${swatch}<span class="lgl">${esc(label)}</span></span>`;
    const ring = (st) => `<i style="${st}"></i>`;
    const badge = (cls, t) => `<b class="lgbadge ${cls}">${t}</b>`;
    const out = [];
    if (cb === "conn") {
      for (const c of CONN_ORDER) if (used.has(c)) out.push(chip(`c:${c}`, ring(`border-color:${CONN[c].color}`), CONN[c].label));
      if (two) out.push(chip("two", ring("border-color:#2563eb;box-shadow:0 0 0 2px var(--df-card),0 0 0 4px #7c3aed"), "Two connections"));
    } else if (cb === "status" && placed) out.push(chip("s:placed", ring("border-color:var(--st-ok)"), "Confirmed"));
    if (approx) out.push(chip("s:approx", ring(`border-style:dashed;border-color:${cb === "status" ? "var(--st-ap)" : "var(--df-sec)"}`), "Approximate"));
    const mk = [];
    if (bond && s.layers.bonds !== false) mk.push(chip("bond", badge("bondc", "\xD72"), "Bonded"));
    if (seen.stack) mk.push(chip("stack", badge("stk", "2"), "Same spot"));
    if (seen.ph) mk.push(chip("ph", badge("phc", "2"), "Phantom"));
    const all = out.concat(mk);
    const open = s.legendOpen === true;
    return `<div class="planfoot"><div class="lgcard ${open ? "open" : ""}">
      <div class="lgleft"><div class="lghd"><span class="asi"><ha-icon icon="mdi:map-legend"></ha-icon></span><b>Legend</b><button class="lginfo" data-act="mkhelp" aria-label="Understanding device markers" title="Understanding device markers">i</button>
        ${!open && all.length ? `<div class="lgchips">${all.join("")}</div>` : ""}<span style="flex:1"></span>${all.length ? `<button class="small" data-act="lgtog" aria-expanded="${open}" aria-label="${open ? "Collapse" : "Expand"} the legend"><span class="${open ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>` : `<span class="lgnone">Nothing to explain on this plan</span>`}</div>
        ${open && all.length ? `<div class="lgchips">${all.join("")}</div>` : ""}</div>
      </div></div>`;
  },
  _mkDemo(build, colorBy = "conn") {
    const s = this.s;
    const keep = { work: this.work, byId: this.byId, sel: s.sel, colorBy: s.colorBy, flash: s.flash, foc: this._foc, skipped: this.skipped };
    const byId =  new Map();
    this.work = { positions: {}, bonds: {}, bond_meta: {}, phantoms: {} };
    this.byId = byId;
    this.skipped =  new Set();
    this._foc = null;
    Object.assign(s, { sel: null, colorBy, flash: null });
    const dev = (id, conns, extra = {}) => {
      const d = { id, name: extra.name || "Router", conns, icon: "mdi:router-wireless", main_entity: null, parts: [], ...extra };
      byId.set(id, d);
      this.work.positions[id] = { x: 50, y: 50, ...extra.approx ? { approx: true } : {} };
      return d;
    };
    try {
      return build(dev);
    } catch (_e) {
      return "";
    } finally {
      Object.assign(s, { sel: keep.sel, colorBy: keep.colorBy, flash: keep.flash });
      this.work = keep.work;
      this.byId = keep.byId;
      this.skipped = keep.skipped;
      this._foc = keep.foc;
    }
  },
  _mkHelpHtml() {
    const box = (h, cls = "") => `<span class="mkdemo ${cls}">${h.replace(/ data-(mk|cluster|ph)="[^"]*"/g, "").replace(/<button /g, '<span role="img" ').replace(/<\/button>/g, "</span>")}</span>`;
    const one = (conns, icon, extra = {}, sel = false, cb = "conn") => box(this._mkDemo((dev) => {
      const d = dev("demo", conns, { demoIcon: icon, ...extra });
      if (sel) this.s.sel = "demo";
      return this._markerHtml(d, 50, 50);
    }, cb));
    const bond = (n) => box(this._mkDemo((dev) => {
      const ids = Array.from({ length: n }, (_, i) => dev(`b${i}`, ["zigbee"], { name: "Ceiling lamp", demoIcon: "mdi:lightbulb" }).id);
      this.work.bonds = { lamp: ids };
      this.work.bond_meta = { lamp: { name: "Ceiling lamp", icon: "mdi:ceiling-light" } };
      return this._markerHtml(this.byId.get(ids[0]), 50, 50);
    }));
    const stack = (icons) => box(this._mkDemo((dev) => {
      const m = icons.map((ic, i) => ({ d: dev(`s${i}`, ["network"], { demoIcon: ic }), pos: this.work.positions[`s${i}`] }));
      return this._clusterHtml({ m, x: 50, y: 50 }, m[0]);
    }));
    const ph = (n) => box(this._mkDemo(() => this._phantomHtml("demo", { name: "House power", icon: "mdi:flash", x: 50, y: 50 }, n)));
    const small = (icons, conns = ["network"], join = "") => box(this._mkDemo((dev) => icons.map((ic, i) => this._markerHtml(dev(`m${i}`, conns, { demoIcon: ic }), 50, 50)).join(join)), "few");
    const sign = (t) => `<span class="mkarr" aria-hidden="true">${t}</span>`;
    const chips = CONN_ORDER.filter((c) => CONN[c]).map((c) => `<span class="lgchip"><i style="border-color:${CONN[c].color}"></i><span class="lgl">${esc(CONN[c].label)}</span></span>`).join("");
    const row = (m, t, d, how = "", extra = "", cls = "") => `<div class="mkrow ${cls}">${m}<span class="mkt"><b>${t}</b><small>${d}</small>${how ? `<small class="mkhow">${how}</small>` : ""}${extra}</span></div>`;
    const plugs = ["mdi:power-socket-eu", "mdi:power-socket-eu", "mdi:power-socket-eu"];
    const stChips = `<span class="lgchip"><i style="border-color:var(--st-ok)"></i><span class="lgl">Confirmed</span></span><span class="lgchip"><i style="border-color:var(--st-ap);border-style:dashed"></i><span class="lgl">Approximate</span></span>`;
    const isSt = this.s.colorBy === "status";
    const connRow = row(one(["network"], "mdi:router-wireless"), "Connection type", `The ring colour shows how the device connects.${isSt ? " Switch Colour by to Connection to colour the rings this way." : ""}`, "", `<span class="lgchips">${chips}</span>`);
    const statusRow = row(one(["network"], "mdi:router-wireless", {}, false, "status"), "Status", `The ring colour shows if the position is confirmed or still approximate.${isSt ? "" : " Switch Colour by to Status to colour the rings this way."}`, "", `<span class="lgchips">${stChips}</span>`);
    return `<div class="modal" data-act="modalbg"><div class="dialog stickyacts mkhelp" role="dialog" aria-modal="true" aria-label="Understanding device markers">
      <div class="inchd"><span class="asi big"><ha-icon icon="mdi:information-outline"></ha-icon></span><span class="ast"><h2>Understanding device markers</h2><small>A visual guide to your floorplan</small></span><button class="small" data-act="dlgx" aria-label="Close">\u2715</button></div>
      <div class="mkgrp mkapp"><div class="ash">Marker appearance</div>
      ${this.s.colorBy === "status" ? statusRow + connRow : connRow + statusRow}
      ${row(one(["matter", "network"], "mdi:lightbulb"), "Two connections", "Two rings: the device uses two connections, e.g. a Matter device that also runs on Wi-Fi.")}
      ${row(one(["zigbee"], "mdi:thermometer", { approx: true }, false, "status"), "Approximate position", "Placed automatically in its room (dashed amber ring). Drag it to where it really is, or confirm it.")}
      ${row(one(["network"], "mdi:router-wireless", {}, true), "Selected device", "Its name stays on the plan while its inspector is open.", "", "", "selrow")}</div>
      <div class="mkgrp mkrel"><div class="ash">Device relationships</div>
      ${row(`<span class="mkpair">${small(["mdi:lightbulb", "mdi:lightbulb", "mdi:lightbulb"], ["zigbee"])}${sign("\u2192")}${bond(3)}</span>`, "Bonded devices", "Several devices or sensors representing one device on the plan, shown as one marker. E.g. three bulbs of one ceiling lamp, or a 3D printer with its filament unit.", "To create one, drag a device onto another (2 or more).")}
      ${row(`<span class="mkpair">${stack(["mdi:hub", "mdi:router-wireless", "mdi:switch"])}${sign("\u21C4")}${small(["mdi:hub", "mdi:router-wireless", "mdi:switch"])}</span>`, "Same spot (stacked devices)", "Separate devices placed on the same spot; they stay separate. E.g. a hub and a router on one shelf. Click to fan them out.", "Happens when you drop a device on another and choose Keep separate.")}
      ${row(`<span class="mkpair">${small(plugs, ["zigbee"], sign("+"))}${sign("=")}<span class="mkphv">${ph(3)}<small>1.2 kW</small></span></span>`, "Phantom", "A marker you add that combines several devices into one value. E.g. \u201CHouse power\u201D: the sum of all plugs, or the average of three temperature sensors.", "Add one with the ghost button on the plan. The devices stay where they are.")}</div>
      <div class="acts"><button class="btn" data-act="dlgx">Close</button></div>
    </div></div>`;
  },
  _shapeBoxHtml() {
    const aid = this.s.shapeEdit;
    if (!aid || !this.work || !(this.work.shapes || {})[aid]) return "";
    const a = this.areaById.get(aid);
    const anc = (this.work.anchors || {})[aid];
    const where = this.s.shapeBox ? `left:${this.s.shapeBox.x}px;top:${this.s.shapeBox.y}px` : anc && anc.x < 50 ? "right:12px;top:60px" : "left:12px;top:12px";
    const open = this.s.shConn ?? lsGet("shConn", null) ?? !lsGet("shConnSeen", false);
    const chip = (icon, t, tip) => `<span class="shchip" title="${tip}"><ha-icon icon="${icon}"></ha-icon>${t}</span>`;
    return `<div class="shbox" id="shbox" style="${where}"><div class="shhd" data-shgrip="1" title="Drag to move this panel"><span class="shgr" aria-hidden="true">\u22EE\u22EE</span><span class="asi"><ha-icon icon="mdi:vector-polygon"></ha-icon></span><span class="ast"><b>${esc(a ? a.name : aid)}</b><small>Room shape${this._roomM2(aid) ? ` \xB7 <span id="shm2">${this._roomM2(aid)}</span>` : ""}</small></span></div>
      <div class="shgest">${chip("mdi:arrow-all", "Corner", "Drag a corner to move it")}${chip("mdi:arrow-expand-vertical", "Wall", "Drag a wall to move it")}${chip("mdi:plus-circle-outline", "Add", "Click + on a wall to add a corner")}${chip("mdi:vector-curve", "Bend", "Drag + sideways to bend a wall into an arc; drag it back to the line to make it straight")}${chip("mdi:minus-circle-outline", "Double-click", "Double-click a corner to remove it")}${chip("mdi:angle-acute", "Alt = free angle", "Edges snap straight; hold Alt for a free angle")}</div>
      <div class="aisec shconn"><button class="aisech" data-act="shconn" aria-expanded="${open}"><ha-icon icon="mdi:link-variant"></ha-icon><span class="ast"><b>Room connections</b><small>Open spaces, doorways and walls</small></span><span class="${open ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>${open ? this._connGuideHtml(true) : ""}</div>
      <div class="shacts"><button class="btn" data-act="shapereset" title="Back to a rectangle around the room's pin"><ha-icon icon="mdi:restore"></ha-icon>Reset</button><button class="btn danger" data-act="shapedel" title="Remove this room's shape"><ha-icon icon="mdi:trash-can-outline"></ha-icon>Remove</button><span style="flex:1"></span><button class="btn primary" data-act="shapedone">Done</button></div></div>`;
  },
  _shapeRect(aid) {
    const p = (this.work.anchors || {})[aid] || { x: 50, y: 50 };
    const w = 12, h = 14;
    return [[clamp(p.x - w, 0, 100), clamp(p.y - h, 0, 100)], [clamp(p.x + w, 0, 100), clamp(p.y - h, 0, 100)], [clamp(p.x + w, 0, 100), clamp(p.y + h, 0, 100)], [clamp(p.x - w, 0, 100), clamp(p.y + h, 0, 100)]];
  },
  _shapeSnap(pts, i, p, alt) {
    if (alt) return p;
    const n = pts.length;
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const vpW = this._vpW || 800;
    const vpH = this._vpH || 500;
    const z = this.s.z || 1;
    const tol = 9;
    let { x, y } = p;
    let snapped = false;
    for (const q of [prev, next]) {
      if (Math.abs((x - q[0]) * vpW * z) / 100 < tol) {
        x = q[0];
        snapped = true;
      }
      if (Math.abs((y - q[1]) * vpH * z) / 100 < tol) {
        y = q[1];
        snapped = true;
      }
    }
    this._shSnapped = snapped;
    return { x, y };
  },
  _centerAnchors() {
    const plan = this._plan();
    if (!plan || !this.work || plan.anchors_centered || !this._vpW || !this._vpH) return;
    plan.anchors_centered = true;
    const z = this.s.z || 1;
    const names = Object.keys(this.work.anchors);
    if (names.length) {
      for (const aid of names) {
        const a = this.areaById && this.areaById.get(aid);
        const w = String(a ? a.name : aid).length * 6.8 + 30;
        const p = this.work.anchors[aid];
        p.x = clamp(p.x + (w / 2 - 7) * 100 / (this._vpW * z), 0, 100);
        p.y = clamp(p.y - 11 * 100 / (this._vpH * z), 0, 100);
      }
    }
    this._ws("plan/update", { plan_id: plan.id, anchors: this.work.anchors, anchors_centered: true }).catch(() => {
    });
    if (names.length) requestAnimationFrame(() => this._render());
  },
  _layout() {
    if (!this._vp) return;
    const r = this._vp.getBoundingClientRect();
    this._vpW = r.width;
    this._vpH = r.height;
    this._centerAnchors();
    const { z, tx, ty } = this.s;
    const stage = this.shadowRoot.getElementById("stage");
    if (stage) stage.style.transform = `translate(${tx}%, ${ty}%) scale(${z})`;
    const layer = this.shadowRoot.getElementById("layer");
    if (layer) {
      for (const el of layer.children) {
        if (el.dataset.x === void 0) continue;
        el.style.left = `${tx + Number(el.dataset.x) * z}%`;
        el.style.top = `${ty + Number(el.dataset.y) * z}%`;
        if (el.dataset.w) {
          el.style.width = `${Number(el.dataset.w) * z}%`;
          if (el.dataset.h) el.style.height = `${Number(el.dataset.h) * z}%`;
        }
      }
    }
    if (window.__dfcPic) window.__dfcPic.sizeFlow(this.shadowRoot);
    const zl = this.shadowRoot.getElementById("zl");
    if (zl) zl.textContent = `${Math.round((this.s.g || 1) * z * 100)}%`;
    const cr = this._vp.parentElement.getBoundingClientRect();
    const vr = { left: Math.max(r.left, cr.left), right: Math.min(r.right, cr.right), top: Math.max(r.top, cr.top), bottom: Math.min(r.bottom, cr.bottom) };
    for (const id of ["mbox", "refpop"]) {
      const el = this.shadowRoot.getElementById(id);
      if (!el) continue;
      el.style.marginLeft = "0px";
      el.style.marginTop = "0px";
      const b = el.getBoundingClientRect();
      if (b.left < vr.left + 4) el.style.marginLeft = `${vr.left + 4 - b.left}px`;
      else if (b.right > vr.right - 4) el.style.marginLeft = `${vr.right - 4 - b.right}px`;
      if (b.top < vr.top + 4) el.style.marginTop = `${vr.top + 4 - b.top}px`;
      else if (b.bottom > vr.bottom - 4) el.style.marginTop = `${vr.bottom - 4 - b.bottom}px`;
    }
    const pops = this.shadowRoot.querySelectorAll(".stackpop");
    this.classList.toggle("stackon", pops.length > 0);
    for (const el of pops) {
      el.classList.remove("up");
      el.style.marginLeft = "0px";
      el.style.maxHeight = "";
      let b = el.getBoundingClientRect();
      const below = vr.bottom - 4 - b.top;
      const above = b.top - 52 - (vr.top + 4);
      const need = b.height;
      if (need > below && above > below) {
        el.classList.add("up");
        el.style.maxHeight = `${Math.max(120, Math.min(need, above))}px`;
      } else if (need > below) el.style.maxHeight = `${Math.max(120, below)}px`;
      b = el.getBoundingClientRect();
      if (b.left < vr.left + 4) el.style.marginLeft = `${vr.left + 4 - b.left}px`;
      else if (b.right > vr.right - 4) el.style.marginLeft = `${vr.right - 4 - b.right}px`;
    }
  },
  _centerOn(x, y, nz = 2.5) {
    const s = this.s;
    nz = clamp(nz, 1, 6);
    const lim = (v) => clamp(v, 100 * (1 - nz), 0);
    Object.assign(s, { z: nz, tx: lim(50 - x * nz), ty: lim(50 - y * nz) });
    this._layout();
  },
  _zt() {
    return (this.s.g || 1) * this.s.z;
  },
  _zoomTo(total, vx, vy) {
    const s = this.s;
    total = clamp(Math.round(total * 1e3) / 1e3, 0.25, 6);
    const sc = this._vp && this._vp.parentElement;
    if (sc && this._gMax > 1.001) {
      const r = this._vp.getBoundingClientRect();
      const cr = sc.getBoundingClientRect();
      if (vx == null) vx = ((Math.max(r.left, cr.left) + Math.min(r.right, cr.right)) / 2 - r.left) / r.width * 100;
      if (vy == null) vy = ((Math.max(r.top, cr.top) + Math.min(r.bottom, cr.bottom)) / 2 - r.top) / r.height * 100;
      const sx = r.left + vx / 100 * r.width;
      const sy = r.top + vy / 100 * r.height;
      const px = (vx - s.tx) / s.z;
      const py = (vy - s.ty) / s.z;
      const ng = total <= 1 ? 1 : Math.min(this._gMax, total);
      if (Math.abs(ng - (s.g || 1)) > 1e-3) {
        Object.assign(s, { g: ng, z: 1, tx: 0, ty: 0 });
        this._sizeViewport();
        const r2 = this._vp.getBoundingClientRect();
        sc.scrollTop += r2.top + py / 100 * r2.height - sy;
      }
      const r3 = this._vp.getBoundingClientRect();
      vx = (sx - r3.left) / r3.width * 100;
      vy = (sy - r3.top) / r3.height * 100;
      total /= ng;
      if (total > 1) {
        const lim = (v) => clamp(v, 100 * (1 - total), 0);
        Object.assign(s, { z: total, tx: lim(vx - px * total), ty: lim(vy - py * total) });
      } else {
        const c = (100 - 100 * total) / 2;
        Object.assign(s, { z: total, tx: c, ty: c });
      }
      this._layout();
      clearTimeout(this._zoomT);
      this._zoomT = setTimeout(() => this._render(), 160);
      return;
    }
    const nz = total;
    if (vx == null) vx = 50;
    if (vy == null) vy = 50;
    if (nz <= 1) {
      const c = (100 - 100 * nz) / 2;
      Object.assign(s, { z: nz, tx: c, ty: c });
    } else {
      const x = (vx - s.tx) / s.z;
      const y = (vy - s.ty) / s.z;
      const lim = (v) => clamp(v, 100 * (1 - nz), 0);
      Object.assign(s, { z: nz, tx: lim(vx - x * nz), ty: lim(vy - y * nz) });
    }
    this._layout();
    clearTimeout(this._zoomT);
    this._zoomT = setTimeout(() => this._render(), 160);
  },
  _pt(e) {
    const r = this._vp.getBoundingClientRect();
    const vx = (e.clientX - r.left) / r.width * 100;
    const vy = (e.clientY - r.top) / r.height * 100;
    return { x: clamp((vx - this.s.tx) / this.s.z, 0.5, 99.5), y: clamp((vy - this.s.ty) / this.s.z, 0.5, 99.5), vx, vy };
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _sideHtml() {
    let inner;
    let det = "";
    if (this.s.tool === "rooms") inner = this._roomsSideHtml();
    else if (this.s.tool === "measure" && this._imageType() !== "angled") inner = this._measureSideHtml();
    else {
      inner = this._devicesSideHtml();
      det = this._detailsHtml();
    }
    if (this.s.sideHidden) return "";
    const w = clamp(Number(this.s.sideW) || 360, 320, 560);
    return `<div class="sidecol" style="flex-basis:${w}px;width:${w}px"><div class="sgrip" data-grip="1" title="Drag to make the side panel wider or narrower" aria-hidden="true"></div>${det ? `<section class="selcard" aria-label="Selected device">${det}</section>` : inner}</div>`;
  },
  _measureSideHtml() {
    const sc = this._scale();
    const refs = this.work ? this.work.refs : [];
    const mini = (dir) => dir === "h" ? '<svg viewBox="0 0 44 32" class="mmini"><rect x="8" y="5" width="28" height="22" rx="3"/><path d="M3 16h38"/><circle cx="3" cy="16" r="2.4"/><circle cx="41" cy="16" r="2.4"/></svg>' : '<svg viewBox="0 0 44 32" class="mmini"><rect x="8" y="5" width="28" height="22" rx="3"/><path d="M22 1v30"/><circle cx="22" cy="2.6" r="2.4"/><circle cx="22" cy="29.4" r="2.4"/></svg>';
    const row = (dir, label) => {
      const i = refs.findIndex((r) => r.dir === dir);
      if (i < 0) return `<div class="mcard unset"><span class="mic">${mini(dir)}</span><span class="mtx"><small>${label}</small><span class="mnot">Not set \xB7 draw one on the plan</span></span></div>`;
      return `<div class="mcard" data-refrow="${i}"><span class="mic">${mini(dir)}</span><span class="mtx"><small>${label}</small><b>${refs[i].length.toFixed(2)} m</b></span>
        <button class="small" data-act="refedit" data-i="${i}" title="Change length" aria-label="Change ${label.toLowerCase()} length">${SVG.edit}</button>
        <button class="small" data-act="refdel" data-i="${i}" title="Delete" aria-label="Delete ${label.toLowerCase()} measurement">${SVG.trash}</button></div>`;
    };
    let warn = "";
    if (sc.h && sc.v) {
      const diff = Math.abs(sc.h - sc.v) / ((sc.h + sc.v) / 2);
      if (diff > 0.05) warn = "";
    }
    const plan = this._plan();
    const src = this._imgSrc(plan);
    const dims = sc.x && plan.width ? `<div class="mdims"><small>Calculated image dimensions</small>
      <div class="mdgrid"><span></span><span class="mdh"><i></i><b>${(plan.width * sc.x).toFixed(1)} m</b><i></i></span>
      <span class="mdv"><i></i><b>${(plan.height * sc.y).toFixed(1)} m</b><i></i></span><span class="mthumb" style="aspect-ratio:${plan.width} / ${plan.height}">${src ? `<img src="${esc(src)}" alt="">` : ""}</span></div></div>` : "";
    const done = refs.length === 2;
    return `<aside class="side" aria-label="Measurements"><div class="sidehead">
        <div class="shrow"><span class="shico"><ha-icon icon="mdi:ruler"></ha-icon></span><h2>Measurements</h2>${this._tip("measure")}<span style="flex:1"></span><span class="mcount ${done ? "ok" : ""}">${refs.length}/2</span></div>
        <div class="shstat">${this._scaleStat()}</div></div>
      <div class="mlist">${row("h", "Horizontal")}${row("v", "Vertical")}${warn}${dims}</div></aside>`;
  },
  _roomsSideHtml() {
    const s = this.s;
    const allRooms = this._roomsForPlan(true);
    const rooms = allRooms.filter((r) => r.count && !(r.ignored && !r.pos));
    const hidden = allRooms.filter((r) => r.ignored && !r.pos);
    const empty = allRooms.filter((r) => !r.count && !(r.ignored && !r.pos));
    const left = rooms.filter((r) => !r.pos && !r.mate).length;
    const shapes = this.work.shapes || {};
    const tile = (r) => {
      const c = this._roomCol(r.area_id);
      const ai = this._roomIco(r.area_id, r.name);
      return `<span class="gico" style="color:${c};background:color-mix(in srgb, ${c} 16%, transparent)"><ha-icon icon="${esc(ai)}"></ha-icon></span>`;
    };
    const rc =  new Map();
    for (const d of this.devices) {
      if (!d.area_id || !this._inScope(d) || !this._counted(d) || d.loose && !d.physical) continue;
      const c = rc.get(d.area_id) || { left: 0, placed: 0, skipped: 0 };
      const st = this._status(d);
      if (st === "skipped") c.skipped++;
      else if (st === "unplaced") c.left++;
      else if (st !== "hiddenroom") c.placed++;
      rc.set(d.area_id, c);
    }
    const devOn = s.layers.roomdev === true;
    const roomRow = (r) => {
      const on = !!r.pos;
      const active = s.placingRoom === r.area_id;
      const shp = !!shapes[r.area_id];
      const m2 = shp ? this._roomM2(r.area_id) : "";
      const state = on ? `On plan${m2 ? ` \xB7 ${m2}` : ""}` : active ? "Click on the plan" : r.mate ? `On ${esc(r.mate)}` : "Drag to the plan";
      const c = rc.get(r.area_id);
      const cnt = !devOn ? "" : c && (c.left || c.placed || c.skipped) ? ` \xB7 ${this._cntHtml(c.left, c.placed, c.skipped, true)}` : r.count ? "" : " \xB7 no devices yet";
      const hl = s.roomHl === r.area_id;
      const menu = s.rmenu === r.area_id ? `<div class="lmenu" role="menu">
          ${on ? `<button role="menuitem" data-act="unpin" data-id="${esc(r.area_id)}"><ha-icon icon="mdi:map-marker-remove-outline"></ha-icon>Take the pin off the plan\u2026</button>` : ""}
          ${shp ? `<button role="menuitem" data-act="rshapedel" data-id="${esc(r.area_id)}"><ha-icon icon="mdi:vector-polygon"></ha-icon>Remove the shape\u2026</button>` : ""}</div>` : "";
      return `<div class="row rroom ${on ? "done" : "todo"} ${active || hl ? "sel" : ""}" draggable="true" data-room="${esc(r.area_id)}">
        <span class="grip" aria-hidden="true"><ha-icon icon="mdi:drag-vertical"></ha-icon></span>
        <button class="main" data-act="${on ? "roomhl" : "pickroom"}" data-id="${esc(r.area_id)}" title="${esc(on ? `${r.name}: show it on the plan` : r.name)}" ${on ? `aria-pressed="${hl}"` : ""}>${tile(r)}
          <span class="rtxt"><span class="rname wrap">${esc(r.name)}</span><span class="rmeta">${r.away ? `On ${esc(r.away)} in Home Assistant \xB7 ` : ""}<span class="${on ? "okt" : ""}">${state}</span>${cnt}</span></span></button>
        ${on ? `<button class="shchip ${shp ? "done" : ""} ${s.shapeEdit === r.area_id ? "act" : ""}" data-act="shapeedit" data-id="${esc(r.area_id)}" title="${shp ? "Edit the room's shape" : "Draw the room's shape: its lights stay inside"}" aria-label="${shp ? "Edit" : "Draw"} the shape of ${esc(r.name)}"><ha-icon icon="mdi:vector-polygon"></ha-icon>${shp ? "\u2713" : ""}</button>` : ""}
        <button class="small eyeon" data-act="ignore" data-id="${esc(r.area_id)}" title="Hide: not on this plan" aria-label="Hide ${esc(r.name)}: not on this plan">${SVG.eye}</button>
        ${on || shp ? `<span class="lmwrap"><button class="small" data-act="rmenu" data-id="${esc(r.area_id)}" aria-label="More for ${esc(r.name)}" aria-expanded="${s.rmenu === r.area_id}">\u22EE</button>${menu}</span>` : `<span class="lmwrap nomenu" aria-hidden="true"></span>`}</div>`;
    };
    const hiddenRow = (r) => `<div class="row rroom done faded"><span class="grip"></span><span class="main" style="cursor:default">${tile(r)}<span class="rtxt"><span class="rname wrap">${esc(r.name)}</span><span class="rmeta">hidden \xB7 its ${r.count} device${r.count === 1 ? "" : "s"} are out of the list</span></span></span>
        <button class="small rtxtbtn" data-act="unignore" data-id="${esc(r.area_id)}" title="Show it on this plan again">Show</button></div>`;
    const sorted = rooms.slice().sort((a, b) => (a.pos || a.mate ? 1 : 0) - (b.pos || b.mate ? 1 : 0) || a.name.localeCompare(b.name));
    const grp = (key, icon, name, sub, rowsHtml) => {
      const open = s.collapsed[key] === false;
      return `<div class="grp sec">${this._gheadHtml(key, open, { icon: `<span class="gico"><ha-icon icon="${icon}"></ha-icon></span>`, name, sub })}${open ? rowsHtml() : ""}</div>`;
    };
    const scope = this._plan().floor_id && this._plan().kind === "floor" ? "on this floor" : "with devices";
    const gs = this._glueState();
    const nShapes = Object.values(shapes).filter((sh) => Array.isArray(sh) && sh.length >= 3).length;
    const pairTxt = (x) => `${esc(this._areaName(x.a))} / ${esc(this._areaName(x.b))}`;
    const howTxt = (x) => x.how === "meet" ? `${pairTxt(x)}: meet in the middle` : `${esc(this._areaName(x.how === "a" ? x.a : x.b))} moves onto ${esc(this._areaName(x.how === "a" ? x.b : x.a))}'s edge`;
    let glue = "";
    if (s.glued && s.glueLog) glue = `<div class="gluebox"><b>Glued</b>${s.glueLog.map((x) => `<span>\xB7 ${howTxt(x)}</span>`).join("")}<span>Gaps (walls) stayed as they were. Check the plan, then Looks good or Undo (top).</span></div>`;
    else if (gs.moved) glue = `<div class="gluebox"><b>Glue Rooms ${this._tip("glue")}</b>${gs.pairs.map((x) => `<button class="link gluepair" data-act="gluefocus" data-k="${esc(`${x.a}|${x.b}`)}">\xB7 ${howTxt(x)}</button>`).join("")}</div>`;
    else if (nShapes > 1) glue = `<div class="shstat">${this._stat("ok", "All overlapping rooms are glued")}</div>`;
    const mates = this._levelMates(this._plan());
    const lvl = scope === "with devices" && (this.floors || []).length && this._plan().kind === "floor" ? `<p class="lvlhint">Showing all rooms. Link this plan to a Home Assistant floor (\u22EE \u2192 Floor) to see only its rooms.</p>` : "";
    const head = `<div class="sidehead">
        <div class="shrow"><span class="shico"><ha-icon icon="mdi:view-grid-outline"></ha-icon></span><h2>Rooms ${scope}</h2>${this._tip("rooms", mates.length ? ["Rooms", `${TIP_TEXT.rooms[1]} Rooms already on ${mates.map((p) => p.name).join(", ")} are marked; drag one here too if it is on both.`] : null)}</div>
        <div class="prog"><span class="${left ? "rem" : "ok"}">${left ? `${left} to place` : "\u2713 All placed"}</span><span class="cnt2">${allRooms.length} room${allRooms.length === 1 ? "" : "s"}</span></div>${glue}${lvl}
        <label class="incsw roomdevsw" title="Devices show faded here, so the rooms stay in front and markers can't be moved by mistake. Place devices in step 3."><ha-icon icon="mdi:map-marker-outline"></ha-icon><span class="ist"><b>Show devices</b><small>Markers and placement counts</small></span><input type="checkbox" role="switch" data-act="roomdev" ${devOn ? "checked" : ""}><span class="swt" aria-hidden="true"></span></label></div>`;
    const list = sorted.map(roomRow).join("") + (hidden.length ? grp("rooms:hidden", "mdi:eye-off-outline", "Hidden rooms", `${hidden.length} \xB7 not on this plan`, () => hidden.map(hiddenRow).join("")) : "") + (empty.length ? grp("rooms:empty", "mdi:view-grid-outline", "Empty rooms", `${empty.length} \xB7 no devices assigned yet`, () => empty.slice().sort((a, b) => a.name.localeCompare(b.name)).map(roomRow).join("")) : "");
    return `<aside class="side" aria-label="Rooms" data-droptext="Drop to take the pin off the plan"><div class="stick">${head}</div>
      <div class="list">${list || `<p style="padding:14px;margin:0;font-size:13px;color:var(--df-sec)">No rooms yet${this._scopeFloor() ? " on this floor" : ""}. Rooms come from HA areas. <a href="/config/areas/dashboard" target="_self">Create areas</a> \xB7 <a href="https://www.home-assistant.io/docs/organizing/areas/" target="_blank" rel="noopener">How areas work \u2197</a></p>`}</div></aside>`;
  },
  _devicesSideHtml() {
    const s = this.s;
    this._headCache = null;
    const searching = !!s.q.trim();
    const scoped = this.devices.filter((d) => this._inScope(d) && this._counted(d));
    if (s.viewPlan !== s.planId) {
      s.viewPlan = s.planId;
      const left0 = scoped.some((d) => this._status(d) === "unplaced" && (!d.loose || d.physical));
      s.status = s.viewBy[s.planId] || (s.tool === "place" && left0 ? ["unplaced"] : []);
    }
    const all = searching ? this.devices : scoped;
    const statuses = new Map(all.map((d) => [d.id, this._status(d)]));
    for (const d of scoped) if (!statuses.has(d.id)) statuses.set(d.id, this._status(d));
    const active = scoped.filter((d) => !["skipped", "hiddenroom", "elsewhere"].includes(statuses.get(d.id)) && (!d.loose || d.physical));
    const left = active.filter((d) => statuses.get(d.id) === "unplaced").length;
    const done = active.length - left;
    const apx = active.filter((d) => statuses.get(d.id) === "approx").length;
    let shown = all.filter((d) => this._matches(d, statuses.get(d.id)));
    const q0 = s.q.trim().toLowerCase();
    const sCands = searching ? all.filter((d) => this._hay(d).includes(q0) && (!s.conn.length || d.conns.some((c) => s.conn.includes(c))) && (!s.type.length || s.type.some((t) => this._inType(d, t)))) : [];
    const sOk = sCands.filter((d) => !["skipped", "hiddenroom", "elsewhere"].includes(statuses.get(d.id)));
    const sCount = { left: sOk.filter((d) => statuses.get(d.id) === "unplaced").length, done: sOk.filter((d) => statuses.get(d.id) !== "unplaced").length, apx: sOk.filter((d) => statuses.get(d.id) === "approx").length };
    this._sAll = sCands.length;
    if (s.roomOnly && !searching) shown = shown.filter((d) => d.area_id === s.roomOnly);
    this._shownOrder = [];
    const newCount = scoped.filter((d) => this._isNew(d) && statuses.get(d.id) !== "skipped").length;
    const plan = this._plan();
    const fbtn = (key, label, icon) => {
      const n = s[key].filter((x) => x !== "__none__").length;
      const on = s[key].length > 0;
      return `<button class="fbtn ${on ? "act" : ""} ${s.pop === key ? "open" : ""}" data-act="pop" data-key="${key}" aria-expanded="${s.pop === key}" aria-haspopup="true" title="${label}"><ha-icon icon="${icon}"></ha-icon><span class="fbl">${label}</span>${n ? `<span class="cnt">${n}</span>` : ""}${SVG.down}</button>`;
    };
    const pop = s.pop ? this._fmenuHtml(s.pop, scoped, statuses) : "";
    const chips = [];
    if (s.newOnly) chips.push(`<button class="achip" data-act="newx">New only \xD7</button>`);
    if (s.roomOnly) chips.push(`<button class="achip" data-act="gonlyx">Only ${esc((this.areaById.get(s.roomOnly) || {}).name || "this room")} \xD7</button>`);
    const filtering = chips.length > 0 || s.type.length > 0 || s.conn.length > 0;
    const achips = filtering && !searching ? `<div class="achips">${chips.join("")}<span class="fres">${shown.length} device${shown.length === 1 ? "" : "s"}</span><button class="link" data-act="clearf">Clear all</button></div>` : "";
    const unplacedShown = shown.filter((d) => (!d.loose || d.physical) && statuses.get(d.id) === "unplaced");
    const menu = s.listMenu ? `<div class="lmenu" role="menu">
        ${filtering && unplacedShown.length ? `<button role="menuitem" data-act="skipall">${SVG.skip}Skip the ${unplacedShown.length} shown not on the plan</button>` : ""}
        <button role="menuitem" data-act="whatplan"><ha-icon icon="mdi:filter-outline"></ha-icon>Device inclusion\u2026<span class="vn">${this._inclCounts().inc} of ${this._inclCounts().all}</span></button>
        ${this._identAll().length ? `<button role="menuitem" data-act="idreview"><ha-icon icon="mdi:line-scan"></ha-icon>Device suggestions<span class="vn">${this._identAll().length}</span></button>` : ""}
        ${s.optsHidden ? `<button role="menuitem" data-act="optsshow"><ha-icon icon="mdi:flash"></ha-icon>Show overlay points</button>` : ""}</div>` : "";
    const newBar = newCount && !s.newOnly ? `<button class="newbar" data-act="shownew"><span class="newdot" aria-hidden="true"></span><span class="nb"><b>${newCount} new device${newCount > 1 ? "s" : ""}</b><small>Since your last visit</small></span><span class="nbgo">Review \u203A</span></button>` : "";
    const grp = `<label class="gby">Group by <select data-act="groupby"><option value="room" ${s.groupBy === "room" ? "selected" : ""}>Room</option><option value="type" ${s.groupBy === "type" ? "selected" : ""}>Type</option><option value="conn" ${s.groupBy === "conn" ? "selected" : ""}>Connection</option></select></label>${plan.kind === "floor" && plan.floor_id ? `<label class="afl"><input type="checkbox" data-act="allfloors" ${s.allFloors ? "checked" : ""}> All floors</label>` : ""}`;
    const hidChips = s.toolsOpen ? "" : this._hiddenChipsHtml(plan);
    const controls = s.toolsOpen ? `<div class="controls">
        <label class="sbox"><ha-icon icon="mdi:magnify"></ha-icon><input class="search" id="q" type="search" placeholder="Name, room, model or entity\u2026" value="${esc(s.q)}" aria-label="Search devices and entities"></label>
        ${searching ? `<div class="sscope">Searching all floors</div>` : ""}${`<div class="frow3 two">${fbtn("type", "Type", "mdi:shape-outline")}${fbtn("conn", "Connection", "mdi:wifi")}</div>${pop}${achips}<div class="grow">${grp}</div>`}</div>` : "";
    const total = done + left;
    const pc = (n) => total ? n / total * 100 : 0;
    const lk = (v, cls, txt) => `<button class="plk ${cls}" data-act="view" data-v="${v}">${txt}</button>`;
    const progTxt = apx ? `<span>${lk("placed", "ok", `${done - apx} confirmed`)} \xB7 ${lk("approx", "ap", `${apx} approximate`)}</span>` : `<span>${lk("placed", "ok", `${done} placed`)}</span>`;
    const head = `<div class="sidehead">
        <div class="shrow"><span class="shico"><ha-icon icon="mdi:map-marker-outline"></ha-icon></span><h2>Device Explorer</h2>${this._tip("place")}<span style="flex:1"></span>
          <span class="lmwrap"><button class="small" data-act="listmenu" aria-label="Device Explorer menu" aria-expanded="${!!s.listMenu}" title="Device Explorer menu">\u22EF</button>${menu}</span>
          <button class="small" data-act="sidehide" title="Hide the side panel" aria-label="Hide the side panel">${SVG.panel}</button>
          <button class="small tgl ${s.toolsOpen ? "on" : ""}" data-act="tools" title="${s.toolsOpen ? "Hide search and filters" : "Show search and filters"}" aria-label="${s.toolsOpen ? "Hide search and filters" : "Show search and filters"}" aria-pressed="${s.toolsOpen}"><ha-icon icon="mdi:tune-variant"></ha-icon></button></div>
        ${total ? `<div class="prog" title="${total} included devices${s.allFloors ? "" : " on this floor"} \xB7 skipped devices and other floors are not counted">${progTxt}<span class="rem">${left ? lk("unplaced", "rem", `${left} to place`) : "all placed"}</span></div><div class="pbar" role="progressbar" aria-valuenow="${Math.round(pc(done))}" aria-valuemin="0" aria-valuemax="100"><i class="pok" style="width:${pc(done - apx)}%"></i>${apx ? `<i class="pap" style="width:${pc(apx)}%"></i>` : ""}</div>` : ""}
        ${searching ? this._viewNavHtml(sCands, statuses, sCount) : this._viewNavHtml(scoped, statuses, { left, done, apx })}</div>`;
    const ov = this._overlayPts(searching);
    const skippedDevs = searching || s.status.length || s.roomOnly ? [] : scoped.filter((d) => ["skipped", "hiddenroom"].includes(statuses.get(d.id)) && (!d.loose || d.physical));
    return `<aside class="side" aria-label="Device Explorer" data-droptext="Drop to remove from plan">
      <div class="stick">${head}${hidChips}${newBar}${this._identBarHtml()}${ov.need}${controls}</div>
      <div class="list">${this._listHtml(shown, statuses)}${this._doneCard || skippedDevs.length || ov.group ? `<div class="scuts">${this._doneCard || ""}${this._skippedGroupHtml(skippedDevs)}${ov.group}</div>` : ""}</div></aside>`;
  },
  _roomIco(areaId, name) {
    const a = this._hass && this._hass.areas && this._hass.areas[areaId];
    return a && a.icon || dfRoomIcon(name || (this.areaById.get(areaId) || {}).name);
  },
  _view() {
    const st = this.s.status;
    if (!st.length) return "all";
    if (st.includes("skipped")) return "skipped";
    if (st.includes("placed")) return "placed";
    return st[0] === "unplaced" ? "unplaced" : st[0];
  },
  _viewNavHtml(scoped, statuses, { left, done, apx }) {
    const s = this.s;
    const v = this._view();
    const n = (test) => scoped.filter((d) => (!d.loose || d.physical) && test(statuses.get(d.id))).length;
    const nElse = n((x) => x === "elsewhere");
    const nSkip = n((x) => x === "skipped" || x === "hiddenroom");
    const more = [["elsewhere", this._elseName(), nElse, "mdi:layers-outline"], ["skipped", "Skipped", nSkip, "mdi:eye-off-outline"]].filter((m) => m[2] || v === m[0]);
    const inMore = more.find((m) => m[0] === v);
    const tab = (key, label, cnt, on) => `<button class="vtab ${on ? "on" : ""}" role="tab" aria-selected="${on}" data-act="view" data-v="${key}">${label}${cnt != null ? `<span class="vn">${cnt}</span>` : ""}</button>`;
    const menu = s.vmore ? `<div class="lmenu vmenu" role="menu">${more.map(([k, l, c, ic]) => `<button role="menuitem" data-act="view" data-v="${k}"><ha-icon icon="${ic}"></ha-icon>${l}<span class="vn">${c}</span></button>`).join("")}</div>` : "";
    const moreBtn = more.length ? `<span class="lmwrap vmwrap"><button class="vtab ${inMore ? "on" : ""}" data-act="vmore" aria-haspopup="true" aria-expanded="${!!s.vmore}">${inMore ? `${inMore[1]}<span class="vn">${inMore[2]}</span>` : "More"}${SVG.down}</button>${menu}</span>` : "";
    const sub = (v === "placed" || v === "approx") && apx ? `<div class="vsub"><button class="vchip ${v === "placed" ? "on" : ""}" data-act="view" data-v="placed">All placed \xB7 ${done}</button><button class="vchip ap ${v === "approx" ? "on" : ""}" data-act="view" data-v="approx"><span class="dsh" aria-hidden="true"></span>Approximate \xB7 ${apx}</button></div>` : "";
    return `<div class="vnav" role="tablist" aria-label="Device Explorer views">${tab("all", "All", null, v === "all")}${tab("unplaced", "To place", left, v === "unplaced")}${tab("placed", "Placed", done, v === "placed" || v === "approx")}${moreBtn}</div>${sub}`;
  },
  _whatHead(d) {
    const c = this._headCache || (this._headCache =  new Map());
    if (c.has(d.id)) return c.get(d.id);
    const det = this._whatDetected(d);
    const v = this._whatCur(this.deviceOpts[d.id], det) || det;
    const cat = String(v).split(":")[0];
    const h = WHAT.find(([, o]) => o.some(([k]) => k === v)) || WHAT.find(([, o]) => o.some(([k]) => k === `${cat}:`)) || WHAT.find(([, o]) => o.some(([k]) => k.startsWith(`${cat}:`))) || WHAT[WHAT.length - 1];
    c.set(d.id, h[0]);
    return h[0];
  },
  _hiddenChipsHtml(plan) {
    const s = this.s;
    const few = (arr, lab) => {
      const v = arr.filter((x) => x !== "__none__").map(lab);
      return v.length > 2 ? `${v.slice(0, 2).join(", ")} +${v.length - 2}` : v.join(", ");
    };
    const c = [];
    const chip = (act, txt) => c.push(`<button class="achip" data-act="${act}" title="Remove this condition">${esc(txt)} \xD7</button>`);
    if ((s.q || "").trim()) chip("qx", `\u201C${s.q.trim()}\u201D`);
    if (s.type.length) chip("typex", `Type: ${few(s.type, (x) => x) || "none"}`);
    if (s.conn.length) chip("connx", `Connection: ${few(s.conn, (x) => (CONN[x] || {}).label || x) || "none"}`);
    if (s.allFloors && plan && plan.kind === "floor" && plan.floor_id) chip("allflx", "All floors");
    if (s.newOnly) chip("newx", "New only");
    if (s.roomOnly) chip("gonlyx", `Only ${(this.areaById.get(s.roomOnly) || {}).name || "this room"}`);
    if (!c.length) return "";
    return `<div class="achips hidchips">${c.join("")}${c.length > 1 ? `<button class="link" data-act="clearall">Clear all</button>` : ""}</div>`;
  },
  _fmenuHtml(key, scoped, statuses) {
    const s = this.s;
    const counted = scoped.filter((d) => !["skipped", "hiddenroom"].includes(statuses.get(d.id)));
    const prog = (test) => {
      const items = counted.filter((d) => (!d.loose || d.physical) && test(d));
      const left = items.filter((d) => statuses.get(d.id) === "unplaced").length;
      return { n: items.length, left };
    };
    let opts = [];
    let title = "";
    let icon = "";
    if (key === "type") {
      title = "Device type";
      icon = "mdi:shape-outline";
      opts = WHAT.map(([h]) => [h, h, `<ha-icon icon="${WHAT_HEAD_ICON[h] || "mdi:shape-outline"}"></ha-icon>`, prog((d) => this._whatHead(d) === h)]).filter((o) => o[3].n || s.type.includes(o[0]));
      const q = (s.ftq || "").trim().toLowerCase();
      if (q) opts = opts.filter((o) => o[1].toLowerCase().includes(q));
    } else if (key === "conn") {
      title = "Connection";
      icon = "mdi:wifi";
      opts = CONN_ORDER.map((c) => [c, CONN[c].label, `<span class="dot" style="background:${CONN[c].color}"></span>`, prog((d) => d.conns.includes(c))]).filter((o) => o[3].n || s.conn.includes(o[0]));
    } else {
      title = "Status";
      icon = "mdi:filter-outline";
      opts = STATUSES.map(([k, l]) => [k, l, "", { n: scoped.filter((d) => k === "new" ? this._isNew(d) && statuses.get(d.id) !== "skipped" : statuses.get(d.id) === k).length, left: -1 }]).filter((o) => o[3].n || s.status.includes(o[0]));
    }
    const list = s[key];
    const isOn = (v) => !list.length || list.includes(v);
    const rows = opts.map(([v, label, ico, p]) => {
      const on = isOn(v);
      const cnt = p.left === -1 || p.left ? `${p.n}` : `${p.n}<span class="okc" title="All placed">\u2713</span>`;
      return `<button class="fopt" role="menuitemcheckbox" aria-checked="${on}" data-act="fchk" data-key="${key}" data-val="${esc(v)}"><span class="fck ${on ? "on" : ""}">${on ? SVG.check : ""}</span>${ico}<span class="fl2">${esc(label)}</span><span class="fcnt">${cnt}</span></button>`;
    }).join("");
    const all = opts.map((o) => o[0]).join("|");
    return `<div class="pop fmenu" role="menu" data-all="${esc(all)}"><div class="fmh"><ha-icon icon="${icon}"></ha-icon><b>${title}</b></div>
      ${key === "type" ? `<input class="search" id="ftq" type="search" placeholder="Find type\u2026" value="${esc(s.ftq || "")}" aria-label="Find type">` : ""}
      <div class="fsel"><span class="incn">${opts.filter((o) => isOn(o[0])).length} of ${opts.length} selected</span><span style="flex:1"></span><button class="link" data-act="popall">Select all</button><button class="link" data-act="popnone">Clear</button></div>
      <div class="fopts">${rows || `<p class="fnone">Nothing to choose.</p>`}</div>
      <button class="btn primary fdone" data-act="closepop">Done</button></div>`;
  },
  _eReal(role) {
    return this._eReals(role)[0] || null;
  },
  _eReals(role) {
    const out = [];
    for (const stat of (this._eStats || {})[role] || []) {
      const en = this._hass && this._hass.entities && this._hass.entities[stat];
      const d = en && en.device_id && this.byId.get(en.device_id) || this.byId.get(`entity:${stat}`);
      if (d && !out.includes(d)) out.push(d);
    }
    return out;
  },
  _energyPtsHtml(placed) {
    if (!this.work) return [];
    const need = [];
    const tag = (k) => `<span class="ico av eptag ${k === "__energy_panel" ? "" : k === "__energy_battery" ? "bat" : "src"} dummy"><ha-icon icon="${EPT_ICON[k]}"></ha-icon></span>`;
    const ok = this._stat("ok", "on plan");
    const rows = [];
    for (const k of Object.keys(EPTS)) {
      const reals = this._eReals(k);
      const dummyOn = !!this.work.anchors[k];
      if (!(this._eHas || {})[k] && !dummyOn && !reals.length) continue;
      const role = EPTS[k][0];
      const lead = reals[0];
      if (lead && !dummyOn) {
        const st = this._status(lead);
        const on = st !== "unplaced";
        if (!on) need.push(role);
        if (on === placed) rows.push(this._rowHtml(lead, st, { role, title: EPTS[k][1] }));
      } else {
        const rname = lead ? lead.name : "";
        const rep = lead && dummyOn ? `<button class="rep" data-act="ereplace" data-id="${k}" title="Put ${esc(rname)} where this point is, and remove the point">Replace with ${esc(rname)}</button>` : "";
        if (!dummyOn) need.push(role);
        if (dummyOn === placed) rows.push(`<div class="row ${dummyOn ? "done" : "todo"} ${this.s.placingRoom === k ? "sel" : ""}"><button class="main" data-act="pickroom" data-id="${k}" title="${esc(EPTS[k][1])}">${tag(k)}<span class="rtxt"><span class="rname">${esc(role)}</span><span class="rmeta"><span>${dummyOn ? "a point you set \xB7 drag to move" : "click, then click its spot"}</span></span></span>${dummyOn ? ok : ""}</button>${rep}</div>`);
      }
      const panelAt = lead && this.work.positions[lead.id] ? lead : null;
      for (const m of k === "__energy_panel" ? reals.slice(1) : []) {
        const st = this._status(m);
        const bonded = !!(panelAt && this._bondOf(m.id) && this._bondOf(m.id) === this._bondOf(panelAt.id));
        if (bonded !== placed) continue;
        const btn = bonded ? "" : panelAt ? `<button class="rep" data-act="ebond" data-id="${esc(m.id)}" title="Seat it at the panel: one marker, it stays a full device">Bond to the panel</button>` : `<span class="rep note">Bond to the panel once the panel is placed</span>`;
        rows.push(this._rowHtml(m, bonded ? "placed" : st === "placed" ? "unplaced" : st, { role: `${role} \xB7 grid meter`, title: EPTS[k][1], after: btn }));
      }
    }
    this._eNeed = need;
    return rows;
  },
  _overlayPts(searching) {
    if (!this.work) return { need: "", group: "" };
    const todo = this._energyPtsHtml(false);
    const need = (this._eNeed || []).slice();
    const done = this._energyPtsHtml(true);
    const all = todo.concat(done);
    if (!all.length) return { need: "", group: "" };
    const s = this.s;
    const q = s.q.trim().toLowerCase();
    const hidden = s.optsHidden && !todo.length && !(searching && /energy|panel|solar|battery|meter|overlay/.test(q));
    const needHtml = need.length && !searching ? `<button class="newbar ovneed" data-act="optsopen"><ha-icon icon="mdi:flash"></ha-icon><span class="nb"><b>Energy overlay needs: ${esc(need.join(" \xB7 "))}</b><small>Where its flow lines start</small></span><span class="nbgo">Place \u203A</span></button>` : "";
    if (hidden) return { need: needHtml, group: "" };
    const key = "opts:all";
    const open = searching || s.collapsed[key] === false;
    const x = !todo.length ? `<button class="small" data-act="optshide" title="Hide from the list (\u22EF \u2192 Show overlay points brings them back)" aria-label="Hide overlay points from the list">\u2715</button>` : "";
    const group = this._scutHtml("group", key, "mdi:flash", "Overlay points", `Energy \xB7 ${done.length} on the plan${todo.length ? ` \xB7 <span class="tp">${todo.length} to place</span>` : ""}`, { cls: `opts ${open ? "open" : ""}`, extra: x, expanded: open }) + (open ? `<div class="scrows">${all.join("")}</div>` : "");
    return { need: needHtml, group };
  },
  _gkey(d) {
    const g = this.s.groupBy;
    if (d.split) return g === "room" ? this._spotRoom(d.id) || "__none" : g === "conn" ? ((this.byId.get(d.of) || {}).conns || [])[0] || "other" : this._whatHead(this.byId.get(d.of) || d);
    return d.loose && !d.physical ? "__loose" : g === "conn" ? d.conns[0] || "other" : g === "type" ? this._whatHead(d) : d.area_id || "__none";
  },
  _cntHtml(left, placed, skipped, inline = false) {
    const parts = [];
    const tip = [];
    const add = (n, html, word) => {
      if (!n) return;
      parts.push(html);
      tip.push(`${n} ${word}`);
    };
    add(left, `<span class="cl">${left} left</span>`, "to place");
    add(placed, `<span class="cp">\u2713 ${placed}</span>`, "placed");
    add(skipped, `<span class="cs"><ha-icon icon="mdi:eye-off-outline"></ha-icon>${skipped}</span>`, "skipped");
    if (!parts.length) return "";
    return `<span class="${inline ? "cnt3 in" : "gcnt cnt3"}" title="${tip.join(" \xB7 ")}">${parts.join('<i aria-hidden="true">\xB7</i>')}</span>`;
  },
  _gheadHtml(key, open, { icon = "", name, count = "", sub = "", extra = "", cls = "", room = "", gk = "" }) {
    return `<div class="ghead ${open ? "open" : ""} ${cls}"${room ? ` data-room="${esc(room)}"` : ""}${gk ? ` data-gk="${esc(gk)}"` : ""}><button class="gtog" data-act="group" data-key="${esc(key)}" data-open="${open ? 1 : 0}" aria-expanded="${open}">${icon}<span class="gname"><b>${esc(name)}</b>${sub ? `<small>${sub}</small>` : ""}</span>${count}</button>${extra}<button class="gchev" data-act="group" data-key="${esc(key)}" data-open="${open ? 1 : 0}" aria-expanded="${open}" aria-label="${open ? "Close" : "Open"} ${esc(name)}">${SVG.chev}</button></div>`;
  },
  _scutHtml(act, v, icon, name, line, { cls = "", extra = "", expanded = null } = {}) {
    return `<div class="scut ${cls}"><button class="scb" data-act="${act}" data-v="${esc(v)}" data-key="${esc(v)}" data-open="${expanded ? 1 : 0}"${expanded != null ? ` aria-expanded="${expanded}"` : ""}><ha-icon icon="${icon}"></ha-icon><span class="gname"><b>${esc(name)}</b><small>${line}</small></span></button>${extra}<button class="gchev" data-act="${act}" data-v="${esc(v)}" data-key="${esc(v)}" data-open="${expanded ? 1 : 0}" tabindex="-1" aria-hidden="true">${SVG.chev}</button></div>`;
  },
  _skippedGroupHtml(devs) {
    if (!devs.length) return "";
    return this._scutHtml("view", "skipped", "mdi:eye-off-outline", "Skipped devices", `${devs.length} excluded from placement \xB7 nothing changes in Home Assistant`);
  },
  _listHtml(shown, statuses) {
    const s = this.s;
    if (!shown.length && s.q.trim() && s.status.length && this._sAll) return `<p style="padding:20px 14px;margin:0;font-size:14px;color:var(--df-sec)">Nothing in this view \xB7 <button class="link" data-act="view" data-v="all">${this._sAll} in All</button></p>`;
    if (!shown.length) return `<p style="padding:20px 14px;margin:0;font-size:14px;color:var(--df-sec)">${s.q.trim() ? `Nothing found for \u201C${esc(s.q.trim())}\u201D. Try part of the name or the entity id (e.g. <i>dryer</i> or <i>binary_sensor.</i>).` : "No devices match."} ${this._filtering() || s.roomOnly ? '<button class="link" data-act="clearall">Clear search and filters</button>' : ""}</p>`;
    const groups =  new Map();
    const keyOf = (d) => this._gkey(d);
    const nameOf = (k) => k === "__loose" ? "Entities without a device" : s.groupBy === "conn" ? (CONN[k] || CONN.other).label : s.groupBy === "type" ? k : k === "__none" ? "No area assigned" : (this.areaById.get(k) || {}).name || k;
    for (const d of shown) {
      const k = keyOf(d);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(d);
    }
    const rank = { unplaced: 0, approx: 1, elsewhere: 2, placed: 3, hiddenroom: 4, skipped: 5 };
    const skipN =  new Map();
    if (!s.status.length) {
      for (const d of this.devices) if (this.skipped.has(d.id) && this._inScope(d) && this._counted(d) && (!d.loose || d.physical)) skipN.set(keyOf(d), (skipN.get(keyOf(d)) || 0) + 1);
    }
    const arr = [...groups.entries()].map(([k, items]) => {
      items.sort((a, b) => rank[statuses.get(a.id)] - rank[statuses.get(b.id)] || a.name.localeCompare(b.name));
      const todo = items.filter((d) => statuses.get(d.id) === "unplaced").length;
      return { k, name: nameOf(k), items, todo };
    });
    arr.sort((a, b) => (a.k === "__loose") - (b.k === "__loose") || (a.k === "__none") - (b.k === "__none") || b.todo - a.todo || a.name.localeCompare(b.name));
    const searching = !!s.q.trim();
    const one = arr.length === 1;
    const sections = !searching && !s.status.length;
    const newOf = (d) => this._isNew(d) && statuses.get(d.id) !== "skipped";
    const groupHtml = (g) => {
      const key = `${s.groupBy}:${g.k}`;
      const open = searching || one ? true : s.collapsed[key] === false;
      const room = s.groupBy === "room" && !g.k.startsWith("__");
      const stOf = (d) => statuses.get(d.id);
      const cnt = (st) => g.items.filter((d) => !d.split && stOf(d) === st).length;
      const nOk = cnt("placed");
      const nAp = cnt("approx");
      const nEl = cnt("elsewhere");
      const nHid = cnt("hiddenroom");
      const nNew = g.items.filter(newOf).length;
      const nSk = Math.max(skipN.get(g.k) || 0, cnt("skipped"));
      const elsN = this._plan() && this._plan().site ? "in the house" : "on another floor";
      const line = [
        nOk ? `<span class="cp">\u2713 ${nOk}</span>` : "",
        nAp ? `<span class="ca" title="${nAp} approximate"><i class="dsh" aria-hidden="true"></i>${nAp}</span>` : "",
        nNew ? `<span class="cn">${nNew} new</span>` : "",
        nEl ? `<span class="ce" title="${nEl} ${elsN}"><ha-icon icon="mdi:layers-outline"></ha-icon>${nEl}</span>` : "",
        nSk ? `<span class="cs lk" role="link" tabindex="0" data-act="skipview" data-id="${esc(g.k)}" title="${nSk} skipped \xB7 show them"><ha-icon icon="mdi:eye-off-outline"></ha-icon>${nSk}</span>` : "",
        nHid ? `<span class="cs" title="${nHid} in a hidden room">${nHid} in a hidden room</span>` : ""
      ].filter(Boolean).join("");
      const right = g.todo ? `<span class="lpill">${g.todo} left</span>` : g.items.some((d) => ["placed", "approx"].includes(stOf(d))) ? `<span class="allok">All placed</span>` : "";
      let icon = "";
      if (room) {
        const c = this._roomCol(g.k);
        icon = `<span class="gico" style="color:${c};background:color-mix(in srgb, ${c} 16%, transparent)"><ha-icon icon="${esc(this._roomIco(g.k, g.name))}"></ha-icon></span>`;
      } else if (s.groupBy === "type" && !g.k.startsWith("__")) icon = `<span class="gico"><ha-icon icon="${WHAT_HEAD_ICON[g.k] || "mdi:shape-outline"}"></ha-icon></span>`;
      else if (s.groupBy === "conn" && !g.k.startsWith("__")) icon = `<span class="gico"><span class="dot" style="background:${(CONN[g.k] || CONN.other).color}"></span></span>`;
      else icon = `<span class="gico"><ha-icon icon="${g.k === "__loose" ? "mdi:code-braces" : "mdi:help-circle-outline"}"></ha-icon></span>`;
      let extra = "";
      if (open && room) {
        const m = s.gmenu === g.k ? `<div class="lmenu" role="menu">
            <button role="menuitem" data-act="gonly" data-id="${esc(g.k)}"><ha-icon icon="mdi:filter-outline"></ha-icon>Show only this room</button>
            <button role="menuitem" data-act="gshape" data-id="${esc(g.k)}"><ha-icon icon="mdi:vector-polygon"></ha-icon>${this.work && (this.work.shapes || {})[g.k] ? "Edit the room shape" : "Draw the room shape"}</button></div>` : "";
        const pinned = this.work && this.work.anchors[g.k];
        const tools = g.todo ? `${pinned ? `<button class="small gauto" data-act="gauto" data-id="${esc(g.k)}" title="Auto-place the ${g.todo} not on the plan inside ${esc(g.name)}" aria-label="Auto-place in ${esc(g.name)}"><ha-icon icon="mdi:auto-fix"></ha-icon></button>` : ""}<button class="small" data-act="gskip" data-id="${esc(g.k)}" title="Skip the ${g.todo} not on the plan in ${esc(g.name)} (nothing changes in Home Assistant)" aria-label="Skip the ${g.todo} not on the plan in ${esc(g.name)}">${SVG.skip}</button>` : "";
        extra = `<span class="gacts">${tools}<span class="lmwrap"><button class="small" data-act="gmenu" data-id="${esc(g.k)}" aria-label="More for ${esc(g.name)}" aria-expanded="${s.gmenu === g.k}">\u22EF</button>${m}</span></span>`;
      }
      let rows = "";
      if (open) {
        const rowsOf = (list) => {
          list.forEach((d) => this._shownOrder.push(d.id));
          return list.map((d) => this._rowHtml(d, stOf(d))).join("");
        };
        if (sections) {
          const todoL = g.items.filter((d) => stOf(d) === "unplaced");
          const doneL = g.items.filter((d) => stOf(d) !== "unplaced");
          const sec = (k, ic, label, list) => {
            if (!list.length) return "";
            const sk = `${key}:${k}`;
            const so = s.collapsed[sk] !== true;
            return `<div class="gsec ${k}"><div class="gsh"><button class="gstog" data-act="group" data-key="${esc(sk)}" data-open="${so ? 0 : 1}" aria-expanded="${so}"><ha-icon icon="${ic}"></ha-icon><b>${label}</b><span class="vn">${list.length}</span>${SVG.chev}</button></div>${so ? rowsOf(list) : ""}</div>`;
          };
          rows = sec("todo", "mdi:map-marker-outline", "To place", todoL) + sec("done", "mdi:check-circle-outline", "Placed", doneL);
        } else rows = rowsOf(g.items);
      }
      return `<div class="grp ${room ? "room" : ""}">${this._gheadHtml(key, open, { icon, name: g.name, sub: line ? `<span class="cline">${line}</span>` : "", count: right, extra, room: room ? g.k : "", gk: g.k })}${rows}</div>`;
    };
    const fold = !searching && !s.status.length && !one;
    const doneG = fold ? arr.filter((g) => !g.todo && !g.k.startsWith("__")) : [];
    const todoG = arr.filter((g) => !doneG.includes(g));
    const out = todoG.map(groupHtml).join("");
    this._doneCard = "";
    if (doneG.length) {
      const key = "done:groups";
      const open = s.collapsed[key] === false;
      this._doneCard = this._scutHtml("group", key, "mdi:check-circle-outline", "Completed groups", `${doneG.length} group${doneG.length > 1 ? "s" : ""} \xB7 all placed`, { cls: `done ${open ? "open" : ""}`, expanded: open }) + (open ? `<div class="scrows">${doneG.map(groupHtml).join("")}</div>` : "");
    }
    return out;
  },
  _rowHtml(d, st, ep) {
    const s = this.s;
    let bat = "";
    if (d.battery_entity && this._hass && this._hass.states[d.battery_entity]) {
      const v = Number(this._hass.states[d.battery_entity].state);
      if (!Number.isNaN(v)) bat = `<span class="badge ${v <= 15 ? "bat-low" : "bat"}">${Math.round(v)}%</span>`;
    }
    const other = st === "elsewhere" ? this._otherFloorPlan(d) : null;
    const stat = {
      unplaced: this.s.placing === d.id ? "" : `<span class="rst tp" title="To place: click it, then click on the plan"><ha-icon icon="mdi:map-marker-outline"></ha-icon></span>`,
      placed: `<span class="rst ok" title="On the plan \xB7 confirmed">\u2713</span>`,
      approx: `<span class="rst ap" title="Approximate: drag it to the exact spot"><i class="dsh"></i></span>`,
      skipped: `<span class="rst sk" title="Skipped \xB7 nothing changes in Home Assistant"><ha-icon icon="mdi:eye-off-outline"></ha-icon></span>`,
      hiddenroom: `<span class="rst sk" title="Its room is hidden on this plan"><ha-icon icon="mdi:eye-off-outline"></ha-icon></span>`,
      elsewhere: `<span class="rst el" title="${esc(this._plan() && this._plan().site ? `In ${this._houseName()} \xB7 ${(other || {}).name || ""}` : `On ${(other || {}).name || "another floor"}`)}"><ha-icon icon="mdi:layers-outline"></ha-icon></span>`
    }[st] || "";
    const isNew = this._isNew(d) && st !== "skipped" ? `<span class="badge newtag"><i class="newdot"></i>New</span>` : "";
    const done = ["placed", "approx", "elsewhere", "skipped", "hiddenroom"].includes(st);
    const area = (s.groupBy !== "room" || s.q.trim()) && d.area_name ? `<span>${esc(d.area_name)}</span>` : "";
    const hitName = this._matchedEntity(d);
    const hitEnt = hitName && (d.entities || []).find((x) => x.name === hitName || x.entity_id === hitName);
    const hitSpot = hitEnt && this.work && this.work.positions[`entity:${hitEnt.entity_id}`];
    const hit = hitName ? `<span class="hit">${esc(hitName)} \xB7 ${hitSpot ? "placed where it acts" : hitEnt && this._switchables(d).includes(hitEnt) && this.work && this.work.positions[d.id] ? "part of this device \xB7 can sit where it acts" : "part of this device"}</span>` : "";
    const ent = d.loose ? `<span>${esc(d.entity_id)}</span>` : "";
    const rb = this.work && this.work.positions[d.id] && this._bondOf(d.id);
    const parts = d.parts && d.parts.length ? `<span style="color:var(--df-ok)">\u{1F517} Bonded \xD7${d.parts.length + 1}</span>` : rb ? `<span style="color:var(--df-ok)" title="${esc(this._bondName(rb))}">\u{1F517} Bonded</span>` : "";
    const kind = d.loose ? "" : [(CONN[(d.conns || [])[0]] || {}).label, this._whatHead(d)].filter(Boolean).join(" \xB7 ");
    const prt = !d.loose && this.work && this.work.positions[d.id] ? this._partsOf(d) : null;
    const nP = prt ? this._splitSpots(d.id).length : 0;
    const ofDev = d.split ? this.byId.get(d.of) : null;
    const partsLn = prt ? `<span style="color:var(--df-parts)">\u2442 ${nP ? `${prt.length} parts \xB7 ${nP} placed` : `${prt.length} controllable parts`}</span>` : ofDev ? `<span style="color:var(--df-parts)">\u2442 part of ${esc(ofDev.name)}</span>` : "";
    const meta = (ep ? `<span>${esc(ep.role)}</span>` : kind ? `<span>${esc(kind)}</span>` : "") + isNew + bat + area + parts + partsLn + ent + hit;
    const drag = st !== "skipped";
    let act = "";
    if (!ep) {
      if (st === "skipped") act = `<button class="small rtxtbtn" data-act="rowunskip" data-id="${esc(d.id)}" title="Put it back on the list">Restore</button>`;
      else if (st === "hiddenroom" && d.area_id) act = `<button class="small rtxtbtn" data-act="unignore" data-id="${esc(d.area_id)}" title="Show its room on this plan again">Show room</button>`;
      else if (st === "elsewhere" && other) act = `<button class="small rtxtbtn" data-act="plan" data-id="${esc(other.id)}" title="Open ${esc(other.name)}">Open ${esc(other.name)}</button>`;
    }
    const faded = st === "skipped" || st === "hiddenroom";
    return `<div class="row ${done ? "done" : "todo"} ${faded ? "faded" : ""} ${s.sel === d.id || s.placing === d.id ? "sel" : ""}" draggable="${drag ? "true" : "false"}" data-dev="${esc(d.id)}">
      ${drag ? `<span class="grip" aria-hidden="true"><ha-icon icon="mdi:drag-vertical"></ha-icon></span>` : `<span class="grip"></span>`}
      <button class="main" data-act="pick" data-id="${esc(d.id)}" title="${esc(ep ? ep.title : this._pl(d))}">${ep ? `<span class="ico av">${this._iconHtml(d)}</span>` : this._avatarHtml(d)}
        <span class="rtxt"><span class="rname">${esc(this._pl(d))}</span>${meta ? `<span class="rmeta">${meta}</span>` : ""}</span>${stat}</button>
      ${act}<button class="small rgo" data-act="selid" data-id="${esc(d.id)}" title="Open its settings" aria-label="Open ${esc(d.name)}">\u203A</button>${ep && ep.after || ""}</div>`;
  },
  _realW() {
    const p = this._plan();
    const sc = this._scale();
    return sc.x && p && p.width ? sc.x * p.width : null;
  },
  _defaultShape(type, lamp = true) {
    const W = this._realW();
    const m = (v, pct) => W ? v / W * 100 : pct;
    if (type === "spot") return lamp ? { type, r: m(0.8, 3.5) } : { type, r: m(0.5, 2.2) };
    if (type === "strip") return { type, r: m(0.5, 2.5) };
    if (type === "screen") return { type, r: m(2.5, 10), a: 20 };
    if (type === "drum") return { type, r: m(0.25, 1.4) };
    if (type === "line") return { type, r: 0 };
    if (type === "panel") return { type, w: m(1.2, 6) };
    if (type === "wall") return { type, r: m(1.2, 5), a: 90 };
    if (type === "none") return { type };
    return { type: "bulb", r: m(1.5, 6) };
  },
  _inType(d, t) {
    if (WHAT_HEAD_ICON[t]) return this._whatHead(d) === t;
    if ((d.category || d.group) === t) return true;
    return t === "lights" && !d.category && !d.split && (d.entities || []).some((x) => x.domain === "light");
  },
  _ownLights(d) {
    const spots = new Set(this._splitSpots(d.id).map((k) => k.slice(7)));
    return (d.entities || []).filter((x) => x.domain === "light" && !spots.has(x.entity_id));
  },
  _climateEnt(id) {
    const d = this.byId.get(id);
    if (!d) return null;
    if (d.split || d.loose) return String(d.entity_id || "").startsWith("climate.") ? d.entity_id : null;
    const spots = new Set(this._splitSpots(d.id).map((k) => k.slice(7)));
    const e = (d.entities || []).find((x) => x.domain === "climate" && !spots.has(x.entity_id));
    return e ? e.entity_id : null;
  },
  _canCool(eid) {
    const st = eid && this._hass && this._hass.states[eid];
    const modes = st && st.attributes.hvac_modes || [];
    return modes.includes("cool") || modes.includes("heat_cool") || modes.includes("dry") || modes.includes("fan_only");
  },
  _air(id) {
    const pos = this.work.positions[id];
    if (!pos) return null;
    const W = this._realW();
    const R = this._ratio();
    const d = this.byId.get(id);
    let a = 90;
    const anc = d && d.area_id && this.work.anchors[d.area_id];
    if (anc && (Math.abs(anc.x - pos.x) > 0.5 || Math.abs(anc.y - pos.y) > 0.5)) a = Math.round(Math.atan2((anc.y - pos.y) / R, anc.x - pos.x) * 180 / Math.PI);
    const def = { a, r: W ? 2 / W * 100 : 10, s: 60, L: W ? 0.8 / W * 100 : 4 };
    if (pos.air && pos.air.type === "none") return { type: "none", ...def, x: pos.x, y: pos.y };
    return { type: "cone", ...def, ...pos.air || {}, x: pos.x, y: pos.y, auto: !pos.air };
  },
  _airKeep(c) {
    const o = { a: c.a, r: c.r, s: c.s };
    if (c.x1 != null) Object.assign(o, { x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2 });
    return o;
  },
  _airSvg(c, sel) {
    if (!c || c.type === "none") return "";
    const g = airGeom(c, this._ratio());
    const f = (q) => `${(q[0] * 10).toFixed(1)},${(q[1] * 10).toFixed(1)}`;
    return `<polygon points="${f(g.e1)} ${f(g.f1)} ${f(g.f2)} ${f(g.e2)}" fill="rgba(79,163,255,${sel ? ".16" : ".07"})" stroke="#4fa3ff" stroke-width="${sel ? 2 : 1.2}" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/><line x1="${(g.e1[0] * 10).toFixed(1)}" y1="${(g.e1[1] * 10).toFixed(1)}" x2="${(g.e2[0] * 10).toFixed(1)}" y2="${(g.e2[1] * 10).toFixed(1)}" stroke="#4fa3ff" stroke-width="${sel ? 4 : 2.5}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _isecItem() {
    const s = this.s;
    const sel = String(s.sel || "");
    if (sel.startsWith("ph:")) return sel;
    const b = sel && this.work && this.work.positions[sel] && this._bondOf(sel);
    return b && s.memberView !== sel ? `bond:${b[0]}` : sel;
  },
  _isOpen(key, def = false) {
    const it = this._isecItem();
    const o = (this.s.isecs || {})[it];
    if (o && key in o) return o[key];
    if (key === "pos" && this._placedNow && this._placedNow.has(it)) return true;
    return def;
  },
  _setOpen(keys, on) {
    const it = this._isecItem();
    const cur = (this.s.isecs || {})[it] || {};
    this.s.isecs = { ...this.s.isecs || {}, [it]: { ...cur, ...Object.fromEntries(keys.map((k) => [k, on])) } };
  },
  _openSec(key) {
    if (!this._isOpen(key)) this._setOpen([key], true);
    this._focusSec = key;
  },
  _isec(key, { title, sum, icon, body, cls = "", def = false }) {
    const open = this._isOpen(key, def);
    const inner = open ? typeof body === "function" ? body() : body : "";
    return `<section class="isec ${cls} ${open ? "open" : ""}"><button class="ish" data-act="isec" data-key="${key}" aria-expanded="${open}"><span class="isi"><ha-icon icon="${icon}"></ha-icon></span><span class="ist"><b>${esc(title)}</b>${sum ? `<small>${esc(sum)}</small>` : ""}</span><span class="ichev">${SVG.down}</span></button>${open ? `<div class="isb">${inner}</div>` : ""}</section>`;
  },
  _ihead({ back = "", icon, name, sub, chips = "", what = "", quick = [], primary = [], hint = "" }) {
    const keys = ["pos", "show", "light", "air", "open", "looks", "mobile", "adv", "bond", "ph"];
    const anyOpen = keys.some((k) => this._isOpen(k));
    return `<div class="ihd">${back}
      <div class="top"><span class="ico iico">${icon}</span><div style="flex:1;min-width:0">${name}<div class="sub">${sub}</div></div>
      <button class="small" data-act="iall" data-v="${anyOpen ? "0" : "1"}" title="${anyOpen ? "Collapse all" : "Expand all"}" aria-label="${anyOpen ? "Collapse all" : "Expand all"}">${anyOpen ? "\u229F" : "\u229E"}</button>
      <button class="small" data-act="desel" title="Back to the list" aria-label="Back to the list">${SVG.close}</button></div>
      ${chips ? `<div class="ichips">${chips}</div>` : ""}${what}
      ${primary.length || quick.length ? `<div class="acts">${primary.join("")}${quick.join("")}</div>` : ""}${hint}</div>`;
  },
  _ifoot(left = [], right = []) {
    if (!left.length && !right.length) return "";
    return `<div class="ift">${left.join("")}<span style="flex:1"></span>${right.join("")}</div>`;
  },
  _ichip(text, cls = "", tip = "") {
    return tip ? `<span class="ichipw"><span class="ichip ${cls}">${esc(text)}</span>${this._tip(tip)}</span>` : `<span class="ichip ${cls}">${esc(text)}</span>`;
  },
  _whatDetected(d) {
    if (!d) return "other:";
    const appl = this._applType(d.id);
    if (appl) return `appliances:${appl}`;
    if (d.ident && !d.pinned && !d.loose && !d.split && d.ident.line) return this._identWhat(d);
    if (PRINTER_INTS.includes(d.integration)) return "appliances:printer";
    const cat = d.category_auto || d.group || "other";
    const ents = d.loose || d.split ? [d.entity_id] : (d.entities || []).map((e) => e.entity_id);
    const doms = new Set(ents.map((e) => String(e || "").split(".")[0]));
    const dcs = new Set(ents.map((e) => {
      const st = this._hass && this._hass.states[e];
      return st && st.attributes ? st.attributes.device_class : null;
    }).filter(Boolean));
    const pick = (sub) => `${cat}:${sub}`;
    switch (cat) {
      case "lights":
        return pick("light");
      case "plugs_switches":
        return pick("plug");
      case "climate":
        return doms.has("fan") && !doms.has("climate") ? pick("fan") : doms.has("humidifier") ? "appliances:dehumidifier" : doms.has("climate") || doms.has("water_heater") ? pick("ac") : pick("");
      case "covers":
        return dcs.has("garage") || dcs.has("gate") ? "contacts:garage" : pick("shutter");
      case "contacts":
        return dcs.has("garage_door") ? pick("garage") : dcs.has("window") ? pick("window") : dcs.has("door") || dcs.has("opening") ? pick("door") : pick("");
      case "security":
        return doms.has("lock") ? pick("lock") : doms.has("alarm_control_panel") ? pick("alarm") : pick("");
      case "safety":
        return pick("smoke");
      case "cameras":
        return pick("camera");
      case "media":
        return dcs.has("tv") ? pick("tv") : dcs.has("speaker") ? pick("speaker") : pick("");
      case "motion":
        return pick("motion");
      case "sensors":
        return dcs.has("temperature") || dcs.has("humidity") ? pick("temp") : pick("");
      case "moving":
        return d.integration === "mobile_app" ? pick("phone") : doms.has("lock") && doms.has("device_tracker") ? pick("car") : pick("");
      case "network":
        return pick("router");
      case "buttons":
        return pick("remote");
      case "garden":
        return doms.has("valve") ? pick("valve") : d.integration === "plant" ? pick("plant") : pick("");
      default:
        return pick("");
    }
  },
  _whatCur(o, det = "") {
    if (!o || !o.category && !o.appliance && !o.kind) return "";
    const cat = o.category || (o.appliance ? "appliances" : "");
    if (o.kind === "other") return `${cat}:`;
    const exact = `${cat}:${o.appliance || o.kind || ""}`;
    if ((o.appliance || o.kind) && WHAT_LABEL[exact]) return exact;
    if (String(det).startsWith(`${cat}:`) && WHAT_LABEL[det]) return det;
    return Object.keys(WHAT_LABEL).find((k) => k.startsWith(`${cat}:`)) || exact;
  },
  _whatLabel(v) {
    if (WHAT_LABEL[v]) return WHAT_LABEL[v];
    const cat = String(v).split(":")[0];
    return WHAT_LABEL[`${cat}:`] || (GROUPS[cat] || GROUPS.other)[0];
  },
  _whatHtml(d, optKey) {
    const det = this._whatDetected(d);
    let cur = this._whatCur(this.deviceOpts[optKey], det);
    const pos = this.work && this.work.positions[optKey];
    if (!cur && pos && AS_CAT[pos.as] && !this._applType(optKey)) cur = this._whatCur({ category: AS_CAT[pos.as] }, det);
    const groups = WHAT.map(([h, opts]) => `<optgroup label="${esc(h)}">${opts.map(([v, l]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</optgroup>`).join("");
    const first = d && d.ident_improve ? `<option value="" ${cur ? "" : "selected"}>${esc(this._whatLabel(det))} (current)</option><option value="ident:accept">Detected: ${esc(this._whatLabel(this._identWhat(d)))}</option>` : `<option value="" ${cur ? "" : "selected"}>Detected: ${esc(this._whatLabel(det))}</option>`;
    return `<label class="iwhat"><span>What is it? ${this._tip("what")}</span><select data-act="what" data-key="${esc(optKey)}">${first}${groups}</select></label>`;
  },
  _sumPos(st, pos) {
    const s = { placed: "Confirmed", approx: "Approximate", unplaced: "Not on the plan", hiddenroom: "Room hidden", skipped: "Skipped", elsewhere: this._elseName() }[st] || "";
    if (!pos) return s;
    const pre = { 0: "Floor", 0.8: "Desk", 1.5: "Wall", 2.2: "High on the wall", 2.6: "Ceiling" };
    const d = this.byId.get(this.s.sel);
    const am = { floor: 0, desk: 0.8, wall: 1.5, high: 2.2, ceiling: Number((this._plan() || {}).ceiling || 2.6) }[d && !pos.h_off && !this._bondOf(d.id) ? d.mount : ""];
    const h = typeof pos.h === "number" ? `${pre[pos.h] ? `${pre[pos.h]} ` : ""}${pos.h} m` : am != null ? `${pre[am] || "Ceiling"} ${am} m \xB7 automatic` : "height not set";
    return [s, h].filter(Boolean).join(" \xB7 ");
  },
  _sumShow(rec) {
    if (!rec) return "";
    if (rec.pic) {
      const nm = rec.pic.src.startsWith("lib:") ? picName(rec.pic.src.slice(4)) : "Your own picture";
      return `Picture \xB7 ${nm} \xB7 ${rec.pic.w}% \xB7 ${rec.pic.r || 0}\xB0`;
    }
    return rec.touch ? "Touch area" : "Icon";
  },
  _sumLight(id) {
    const s = this._shape(id);
    if (!s) return "";
    const L = { bulb: "Bulb", spot: "Spot", strip: "Strip", panel: "Panel", wall: "Wall lamp", xmas: "Christmas lights", screen: "Screen glow", drum: "Drum", line: "Line", none: "None" };
    const xm = s.type === "xmas" ? [{ line: "Line", scatter: "Scattered", spiral: "Spiral", rings: "Rings" }[s.lay || "line"], { steady: "Steady", twinkle: "Twinkle", chase: "Chase", flash: "Flash" }[s.fx || "steady"]].filter(Boolean) : [];
    const g = !this._isTv(id) && this._glowKind(id);
    if (g === "none_appl") return "Off";
    const kind = g ? [{ washer: "Washer", dryer: "Dryer", dishwasher: "Dishwasher" }[g]] : [];
    return [...kind, L[s.type] || s.type, ...xm].join(" \xB7 ") + (s.auto ? " \xB7 automatic" : "");
  },
  _sumAir(id) {
    const eid = this._climateEnt(id);
    if (!eid) return "";
    if (!this._canCool(eid)) return "Warm glow while heating";
    const c = this._air(id);
    return c.type === "none" ? "None" : `Air flow \xB7 ${c.s <= 40 ? "Narrow" : c.s >= 80 ? "Wide" : "Normal"}`;
  },
  _sumOpen(id) {
    const as = this._openAs(id);
    return `${{ door: "Door", window: "Window", shutter: "Shutter" }[as] || "Opening"} \xB7 ${this._openGeo(id) ? "drawn" : "not drawn yet"}`;
  },
  _sumLooks(rec) {
    const p = rec && rec.pic;
    if (!p) return "";
    const lk = p.looks || {};
    const nm = (k) => (PIC_LOOKS.find(([v]) => v === (lk[k] || PIC_DEF[k])) || [, ""])[1].replace(" picture", "").replace(" outline", "");
    const hl = p.hl ? ` \xB7 ${{ glow: "Glow", breathing: "Breathing", pulse: "Breathing", flow: "Flow", tint: "Tint", sparkle: "Sparkle", spin: "Spin" }[p.hl.look] || "Highlight"}` : "";
    return `${nm("on")} / ${nm("off")} / ${nm("un")}${hl}`;
  },
  _sumMobile(rec) {
    if (!rec) return "";
    const v = rec.mobile_pic || (rec.photo ? "photo" : rec.pic ? "plan" : "icon");
    return { photo: "Own picture", plan: "Plan picture", icon: "Icon" }[v];
  },
  _secPos(d, st, pos, extra = "") {
    const id = d.id;
    let stack = "";
    const cl = pos && this._clusters().find((c) => c.m.some((m) => m.d.id === id));
    if (cl && cl.m.length > 1) {
      const others = cl.m.filter((m) => m.d.id !== id).map((m) => m.d.name).join(", ");
      const same = cl.m.filter((m) => m.d.id !== id && this._canBond(id, m.d.id));
      const byH = cl.m.every((m) => typeof m.pos.h === "number");
      stack = `<div class="note">Same spot as ${esc(others)} \xB7 not bonded ${this._tip("stack")}<br>${byH ? `<span style="color:var(--df-sec)">Order follows the mounting height (highest on top).</span>` : `<button class="link" data-act="front">Bring to front</button><button class="link" data-act="back">Send to back</button>${this._tip("front")}`}${same.length ? `<br><button class="link" data-act="bondask" data-id="${esc(same[0].d.id)}">Bond with ${esc(same[0].d.name)}\u2026</button>` : ""}</div>`;
    }
    const rooms = Object.values(this.work && this.work.shapes || {}).some((sh) => Array.isArray(sh) && sh.length >= 3);
    const snap = pos && rooms ? (() => {
      if (!this._wallSpot(this.s.sel)) return `<span class="acts"><button class="btn" disabled title="Already on the edge of its Room">${SVG.magnet}Snap to wall</button><span class="onwall">${SVG.check}On the wall</span>${this._tip("snap")}</span>`;
      const n = this._stackOf(this.s.sel).length;
      return `<span class="acts"><button class="btn" data-act="snapwall" title="${n > 1 ? `Move all ${n} devices at this spot onto the nearest edge of their Room` : "Move it onto the nearest edge of its Room"}">${SVG.magnet}Snap to wall</button>${this._tip("snap")}</span>`;
    })() : "";
    return this._isec("pos", { title: "Position & placement", sum: this._sumPos(st, pos), icon: "mdi:map-marker-outline", body: () => `${this._heightHtml(d, pos)}${snap}${stack}${extra}` });
  },
  _secBody(d, rec, bond = false, effects = "") {
    if (!rec) return "";
    const out = [];
    out.push(this._isec("show", {
      title: "On the plan it shows",
      sum: this._sumShow(rec),
      icon: "mdi:image-outline",
      body: () => this._showHtml(d, rec, bond)
    }));
    if (rec.pic) out.push(this._isec("looks", { title: "State & visibility", sum: this._sumLooks(rec), icon: "mdi:eye-outline", body: () => this._picMainHtml(d, rec, bond, "looks") }));
    if (effects) out.push(effects);
    out.push(this._isec("mobile", { title: "Picture on the Mobile card", sum: this._sumMobile(rec), icon: "dfp:mobile", body: () => this._photoHtml(rec, d, bond) }));
    return out.join("");
  },
  _secEffects(d, lightOnly = false) {
    const out = [];
    const L = this._lightSectionHtml(d);
    if (L) {
      const tv = this._isTv(d.id);
      const appl = !tv && this._glowKind(d.id);
      out.push(this._isec("light", { title: tv ? "TV glow on the plan" : appl ? "Machine glow on the plan" : "Light on the plan", sum: this._sumLight(d.id), icon: tv ? "mdi:television" : appl ? "mdi:washing-machine" : "mdi:lightbulb-on-outline", cls: "amber", body: L }));
    }
    const A = this._airSectionHtml(d);
    if (A) out.push(this._isec("air", { title: "Air flow on the plan", sum: this._sumAir(d.id), icon: "mdi:air-conditioner", body: A }));
    if (lightOnly) return out.join("");
    const O = this._openSectionHtml(d);
    if (O) out.push(this._isec("open", { title: "Opening on the plan", sum: this._sumOpen(d.id), icon: "mdi:window-open-variant", body: O }));
    return out.join("");
  },
  _detailsHtml() {
    const s = this.s;
    if (String(s.sel || "").startsWith("ph:")) return this._phantomCardHtml(s.sel.slice(3));
    const sb = s.sel && this.work && this.work.positions[s.sel] && this._bondOf(s.sel);
    if (sb && s.memberView !== s.sel) return this._bondCardHtml(sb);
    if (s.sel && !this.byId.has(s.sel) && this.work && this.work.positions[s.sel]) return this._removedHtml();
    const d = s.sel && this.byId.get(s.sel);
    if (!d) return "";
    const st = this._status(d);
    const onPlan = st === "placed" || st === "approx";
    const pos = onPlan ? this.work.positions[d.id] : null;
    const kind = d.split ? "split" : d.loose ? "loose" : "device";
    const seenBy = (d.merged_info || []).filter((m) => m.router && m.integration).map((m) => this._intName(m.integration));
    const conns = (d.conns || []).map((c) => `<span class="ichip" ${c === "network" && seenBy.length ? `title="Seen by ${esc([...new Set(seenBy)].join(", "))}"` : ""} style="color:${(CONN[c] || CONN.other).color};background:color-mix(in srgb, ${(CONN[c] || CONN.other).color} 14%, transparent)">${(CONN[c] || CONN.other).label}</span>`).join("");
    const stChip = { placed: ["\u2713 Confirmed", "ok"], approx: ["\u25CC Approximate", "ap"], unplaced: ["Not on the plan yet", "tp"], hiddenroom: ["Its room is hidden on this plan", ""], skipped: ["Skipped \xB7 nothing changes in HA", ""], elsewhere: [`${this._plan() && this._plan().site ? "In House \xB7" : "On"} ${(this._otherFloorPlan(d) || {}).name || "another floor"}`, "el"] }[st] || ["", ""];
    const bnd0 = this._bondOf(d.id);
    const phIn = Object.values(this.work && this.work.phantoms || {}).filter((ph) => (ph.members || []).includes(d.id));
    const roomId = onPlan ? kind === "device" || d.physical ? d.area_id || this._spotRoom(d.id) : this._spotRoom(d.id) : null;
    let chips = (roomId ? this._roomChip(roomId, d.id) : "") + (st === "placed" ? this._stat("ok", "Confirmed") : st === "approx" ? `<span class="ichipw">${this._stat("warn", "Approximate")}${this._tip("approx")}</span>` : this._ichip(stChip[0], stChip[1])) + conns;
    const about = this._aboutLine(kind === "split" ? this.byId.get(d.of) || d : d);
    if (phIn.length && onPlan) chips += `<span class="ichipw"><span class="ichip">Part of phantom ${phIn.map((ph) => esc(ph.name || "Phantom")).join(", ")}</span>${this._tip("phantom")}</span>`;
    const zmem = kind === "device" ? this._zhaGroupsOf(d) : null;
    const zAll = zmem && zmem.every((m) => bnd0 && bnd0[1].includes(m));
    if (zmem) chips += `<span class="ichipw"><span class="ichip" title="${esc(zmem.map((m) => (this.byId.get(m) || {}).name || m).join(", "))}">ZHA group of ${zmem.length}${zAll ? " \xB7 bonded" : ""}</span>${this._tip("zha")}</span>`;
    const primary = [];
    if (st === "approx") primary.push(`<button class="btn primary" data-act="confirm">Confirm position</button>`);
    const grabbed = this.s.placing === d.id && (st === "unplaced" || st === "hiddenroom");
    if (grabbed) primary.push(`<span class="grabbed">${this._stat("tp", "Ready to place \xB7 click on the plan to place it")}<button class="link" data-act="stopplace">Stop</button></span>`);
    else if (st === "unplaced" || st === "hiddenroom") primary.push(`<button class="btn primary" data-act="placeit">${d.loose ? "Add to plan" : "Place on plan"}</button>`);
    if (st === "elsewhere") primary.push(`<button class="btn primary" data-act="movehere">Move to this floor</button>`);
    if (st === "skipped") primary.push(`<button class="btn outline" data-act="unskip">Add to plan</button>`);
    const mainEnt = this.mainEntity[d.id] || d.main_entity || d.entity_id;
    const mainName = mainEnt && this._hass && this._hass.states[mainEnt] && this._hass.states[mainEnt].attributes.friendly_name || d.name;
    const quick = [`<button class="btn" data-act="info" data-id="${esc(d.id)}" title="Home Assistant's More info for ${esc(mainName)}: controls and history">${SVG.info}More info</button>`];
    if (kind === "device") quick.push(`<button class="btn" data-act="devpage" title="Open this device in Home Assistant's settings">Device page${SVG.ext}</button>`);
    const ofPlan = kind === "split" && !(this.work && this.work.positions[d.of]) ? this.plans.find((p) => p.id !== this.s.planId && p.positions && p.positions[d.of]) : null;
    if (kind === "split") quick.push(ofPlan ? `<button class="btn" data-act="plan" data-id="${esc(ofPlan.id)}">Open ${esc(ofPlan.name)}</button>` : `<button class="btn" data-act="selid" data-id="${esc(d.of)}">Go to ${esc((this.byId.get(d.of) || {}).name || "device")}</button>`);
    if (onPlan) quick.push(`<button class="btn" data-act="locate" data-id="${esc(d.id)}" title="Show it on the plan">${SVG.locate}Locate</button>`);
    if (zmem && !zAll && onPlan) quick.push(`<button class="btn" data-act="zhabond">Bond them as one marker</button>`);
    const bnd = this._bondOf(d.id);
    const back = bnd && onPlan ? `<button class="link back" data-act="bondback">\u2039 Back to bond \u201C${esc(this._bondName(bnd))}\u201D</button>` : "";
    const dev = kind === "split" ? this.byId.get(d.of) : null;
    const sub = kind === "split" && !ofPlan ? esc([dev ? dev.name : "", this._partIndex(d)].filter(Boolean).join(" \xB7 ")) : kind === "split" ? `${esc(d.entity_id)} \xB7 ${ofPlan ? `split from ${esc(dev ? dev.name : "a device")} \xB7 on ${esc(ofPlan.name)}` : `part of ${esc(dev ? dev.name : "a device")}`} ${this._tip("splitpart")}` : kind === "loose" ? `${esc(d.entity_id)} \xB7 entity without a device ${this._tip("loose")}` : onPlan ? "" : esc([d.area_name || "No area", d.manufacturer, d.model].filter(Boolean).join(" \xB7 "));
    const name = d.parts && d.parts.length && onPlan ? `<input class="nmin" id="devlabel" value="${esc(this._pl(d))}" placeholder="${esc(d.name)}" aria-label="Name on the plan" maxlength="60" ${about ? `title="${esc(about)}"` : ""}>` : `<div class="nm" ${about ? `title="${esc(about)}"` : ""}>${esc(d.name)}</div>`;
    let conn = "";
    if (kind === "device") {
      const kids = this.devices.filter((x) => !x.loose && x.via === d.id);
      const hub = d.via && this.byId.get(d.via);
      const bits = [];
      if (hub) bits.push(`Connected through <button class="link" style="padding:0" data-act="selid" data-id="${esc(hub.id)}">${esc(hub.name)}</button>`);
      if (kids.length) bits.push(s.kidsOpen === d.id ? `${kids.length} device${kids.length > 1 ? "s connect" : " connects"} through it: ${kids.map((k) => esc(k.name)).join(", ")} <button class="link" style="padding:0" data-act="kidsopen">less</button>` : `<button class="link" style="padding:0" data-act="kidsopen" title="Show their names">${kids.length} device${kids.length > 1 ? "s connect" : " connects"} through it \u24D8</button>`);
      if (bits.length) conn = `<div class="ihint">${bits.join(" \xB7 ")}</div>`;
    }
    const hint = (st === "unplaced" || st === "hiddenroom" ? `<div class="ihint">${grabbed ? "Or drag it from the list. Skip it (Advanced) if you don't want it on the plan." : "Place it, or drag it from the list. Skip it (Advanced) if you don't want it on the plan."}</div>` : "") + conn;
    let sugg = "";
    if (kind === "loose" && onPlan) {
      const nm = String(d.name || "").trim().toLowerCase();
      const bondNow = this._bondOf(d.id);
      const like = nm.length >= 3 ? this.devices.filter((x) => !x.loose && x.id !== d.id && !this.skipped.has(x.id) && String(x.name || "").toLowerCase().startsWith(`${nm} `) && !(bondNow && bondNow[1].includes(x.id))).slice(0, 4) : [];
      if (like.length) sugg = `<div class="ihint sugg">Looks like one thing: <b>${like.map((x) => esc(x.name)).join(", ")}</b>${this._tip("bond")}<br><button class="btn" data-act="bondsugg" data-ids="${esc(like.map((x) => x.id).join(","))}">Bond them as one marker</button></div>`;
    }
    const wc = kind === "device" || kind === "loose" && d.physical ? this._whatCompact(d, d.id) : { chip: "", row: "" };
    const ctx = [this._ctxLine(d)];
    if (d.parts && d.parts.length) ctx.push(`<button class="link" style="padding:0" data-act="isec" data-key="adv">${d.parts.length + 1} linked devices \xB7 1 marker on the plan</button>`);
    for (const o of d.placed_twice_with || []) {
      const od = this.byId.get(o);
      if (od) ctx.push(`<span>Placed twice: ${esc(od.name)} is the same device ${this._tip("samedevice")}</span> <button class="link" style="padding:0" data-act="keepone" data-id="${esc(o)}">Keep one marker</button>`);
    }
    const ctxHtml = ctx.filter(Boolean).length ? `<div class="ictx">${ctx.filter(Boolean).join(" \xB7 ")}</div>` : "";
    const head = this._ihead({ back, icon: this._iconHtml(d), name: name + wc.chip, sub, chips: chips + ctxHtml, what: wc.row, quick, primary, hint: hint + sugg });
    const secs = [];
    const partsSec = kind === "device" && onPlan ? this._partsSecHtml(d) : "";
    if (partsSec) secs.push(partsSec, `<div class="ilabel">Controller settings</div>`);
    if (kind === "split" && !ofPlan) secs.push(this._controlledByHtml(d), `<div class="ilabel">Part settings</div>`);
    if (onPlan) {
      secs.push(this._secPos(d, st, pos));
      if (!bnd) secs.push(this._secBody(d, pos, false, this._secEffects(d)));
      else secs.push(this._secEffects(d));
    }
    const adv = [];
    const advSum = [];
    if (kind === "split") {
      if (!d.entity_id.startsWith("light.")) {
        adv.push(`<label class="fl">Acts as<select data-act="splitas"><option value="">${esc(d.entity_id.split(".")[0])} (as in Home Assistant)</option>${[["light", "Light"], ["switch", "Switch"], ["fan", "Fan"], ["other", "Other"]].map(([k, l]) => `<option value="${k}" ${d.as === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>`);
        advSum.push(d.as ? `Acts as ${d.as}` : "Acts as in Home Assistant");
      }
    }
    if (kind === "device") {
      if (d.parts && d.parts.length) {
        adv.push(`<div class="note parts"><div class="bh"><span class="bcount">\xD7${d.parts.length + 1}</span><b>Bonded automatically</b>${this._tip("autobond")}</div>
          ${d.parts.map((p) => `<div class="prow"><span class="pn"><b title="${esc(p.name)}">${esc(p.name)}</b>${p.model ? `<small>${esc(p.model)}</small>` : ""}</span><button class="btn" data-act="partown" data-id="${esc(p.id)}">Unbond</button></div>`).join("")}</div>`);
        advSum.push(`Auto-bonded ${d.parts.length + 1}`);
      } else if (d.part_override === "own") {
        adv.push(`<div class="irow"><span class="rowl">Unbonded: shown as its own device ${this._tip("autobond")}</span><button class="btn" data-act="partauto" data-id="${esc(d.id)}">Bond automatically again</button></div>`);
        advSum.push("Unbonded");
      }
      if (onPlan && !partsSec) {
        const sw = this._switchables(d);
        const spots = this._splitSpots(d.id);
        if (sw.length) {
          const open = spots.length || s.splitOpen === d.id;
          if (!open) adv.push(`<span class="acts"><button class="btn" data-act="splitopen">Place a part elsewhere</button>${this._tip("split")}</span>`);
          else {
            const rows = sw.map((e) => {
              const key = `entity:${e.entity_id}`;
              const placed = spots.includes(key);
              const placing = s.placingBox === `${d.id}|${e.entity_id}`;
              const nm = (e.name && e.name !== e.entity_id ? e.name : null) || entName(this._hass, e.entity_id);
              const btn = placed ? `${this._stat("ok", "placed")}<button class="small" data-act="locate" data-id="${esc(key)}" title="Show on plan" aria-label="Show on plan">${SVG.locate}</button><button class="small" data-act="splitdel" data-id="${esc(key)}" title="Show with the device (no own marker; Undo brings it back)" aria-label="Show with the device"><ha-icon icon="mdi:call-merge"></ha-icon></button>` : placing ? `<span style="font-size:12px">Click on the plan\u2026</span><button class="link" data-act="boxcancel">Cancel</button>` : `<button class="link" data-act="splitplace" data-id="${esc(e.entity_id)}">Place where it acts</button>`;
              return `<div class="srow"><span class="snm" title="${esc(e.entity_id)}">${esc(nm)}</span>${btn}</div>`;
            }).join("");
            adv.push(`<div class="note split"><div><b>Device parts (split)</b> ${this._tip("split")}</div>${rows}</div>`);
          }
          advSum.push(spots.length ? `Split: ${spots.length} part${spots.length === 1 ? "" : "s"} placed` : "Can be split");
        }
      }
      const infoOf = (id) => (d.merged_info || []).find((m) => m.id === id);
      for (const t of d.also_as || []) {
        const m = infoOf(t);
        const where = m ? `${esc(m.name)}${m.integration ? ` (${esc(this._intName(m.integration))})` : ""}` : esc(t);
        adv.push(`<div class="irow"><span class="rowl">Also in Home Assistant as: ${where} ${this._tip("samedevice")}</span><button class="btn" data-act="mergeoff" data-id="${esc(t)}">Separate</button></div>`);
        advSum.push("Same device");
      }
      for (const o of d.kept_apart_from || []) {
        const od = this.byId.get(o);
        adv.push(`<div class="irow"><span class="rowl">Kept apart from <b>${esc(od ? od.name : o)}</b> (same MAC) ${this._tip("samedevice")}</span><button class="btn" data-act="mergeon" data-id="${esc(o)}">Treat as the same device</button></div>`);
        advSum.push("Kept apart");
      }
      if (about) adv.push(`<div class="irow"><span class="rowl">Device</span><span class="ivr">${esc(about)}</span></div>`);
      if (d.ident && !d.split && !d.loose) adv.push(this._identBlockHtml(d));
      if (st !== "skipped") {
        adv.push(`<span class="acts"><button class="btn" data-act="skipone">Skip this device</button>${this._tip("skip")}</span>`);
        if (d.integration) {
          const same = this.devices.filter((x) => !x.loose && x.integration === d.integration && !this.skipped.has(x.id) && !(this.work && this.work.positions[x.id]));
          if (same.length > 1) adv.push(`<button class="link" style="align-self:flex-start;padding:0" data-act="skipint" data-int="${esc(d.integration)}">Skip all ${same.length} not on the plan from ${esc(this._intName(d.integration))}</button>`);
        }
        advSum.push("Skip");
      }
    }
    if (adv.length) secs.push(this._isec("adv", { title: "Advanced", sum: advSum.join(" \xB7 "), icon: "mdi:tune-variant", body: adv.join("") }));
    const left = [];
    const right = [];
    if (kind === "split") right.push(`<button class="btn" data-act="splitdel" data-id="${esc(d.id)}" title="This stops having its own marker and shows at the device's spot again (Undo brings it back)"><ha-icon icon="mdi:call-merge"></ha-icon>Show with the device</button>`);
    else if (onPlan) right.push(`<button class="btn danger" data-act="remove">${partsSec ? "Remove controller from plan" : "Remove from plan"}</button>`);
    return `<div class="details insp">${head}<div class="ibody">${secs.join("")}</div>${this._ifoot(left, right)}</div>`;
  },
  _removedHtml() {
    const cand = this.devices.filter((x) => this._inScope(x) && ["unplaced", "hiddenroom"].includes(this._status(x)));
    const head = this._ihead({ icon: `<span style="font-weight:700">?</span>`, name: `<div class="nm">Device removed from Home Assistant</div>`, sub: "This spot belonged to a device that no longer exists, for example after re-pairing it." });
    const body = `<label class="fl">Replace with (keeps this spot)<select data-act="replacedev"><option value="">Choose a device\u2026</option>${cand.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}${x.area_name ? ` \xB7 ${esc(x.area_name)}` : ""}</option>`).join("")}</select></label>`;
    return `<div class="details insp">${head}<div class="ibody">${body}</div>${this._ifoot([], [`<button class="btn danger" data-act="remove">Remove from plan</button>`])}</div>`;
  }
});

var OWN_HANDLED = ["cameras", "climate", "media", "appliances"];
var PART_DOMAINS = ["light", "switch", "cover", "fan", "valve"];
Object.assign(DeviceFloorplanPanel.prototype, {
  _whatOf(d) {
    if (!d) return "other:";
    const det = this._whatDetected(d);
    return this._whatCur(this.deviceOpts[d.id], det) || det;
  },
  _ownHandled(d) {
    return !!d && !d.split && !d.loose && OWN_HANDLED.includes(String(this._whatOf(d)).split(":")[0]);
  },
  _whatCompact(d, optKey) {
    const cur = this._whatCur(this.deviceOpts[optKey], this._whatDetected(d));
    const v = cur || this._whatDetected(d);
    const known = !!cur || !/^other:|:$/.test(v);
    if (!known || this.s.whatOpen === optKey) return { chip: "", row: this._whatHtml(d, optKey) + this._identHtml(d) };
    const dot = d && d.ident_improve ? `<span class="iddot" aria-label="A better type was detected"></span>` : "";
    return { chip: `<button class="whatchip" data-act="whatopen" data-id="${esc(optKey)}" title="What is it? Change it">${dot}${esc(this._whatLabel(v))}<ha-icon class="wpen" icon="mdi:pencil-outline" aria-hidden="true"></ha-icon></button>`, row: this._identHtml(d) };
  },
  _identHtml(d) {
    if (!d || !d.ident || d.split || d.loose || !d.ident_improve) return "";
    const was = this._whatDetected(d), to = this._identWhat(d);
    const conf = { high: "High", medium: "Medium" }[d.ident.confidence] || "";
    return `<button class="newbar insb" data-act="idgoadv" data-id="${esc(d.id)}"><span class="newdot" aria-hidden="true"></span><span class="nb"><b>Suggested type: ${esc(this._whatLabel(to))}</b><small>${esc(this._whatLabel(was))} \u2192 ${esc(this._whatLabel(to))}${conf ? ` \xB7 ${conf}` : ""}</small></span><span class="nbgo">Review \u203A</span></button>`;
  },
  _identBlockHtml(d) {
    if (!d || !d.ident || d.split || d.loose) return "";
    const s = this.s;
    const opts = this.deviceOpts[d.id] || {};
    const src = opts.category ? "your type" : d.pinned ? "kept from before" : "detected";
    const open = s.idWhy === d.id;
    const sug = d.ident_improve ? this._identRowHtml(d, null, open ? "all" : "", true) : "";
    const why = !d.ident_improve ? `<button class="link" data-act="idwhy" data-id="${esc(d.id)}" aria-expanded="${open}">Why ${esc(this._whatLabel(this._identWhat(d)))}? ${open ? "\u25B4" : "\u25BE"}</button>${open ? this._identWhyShort(d.ident.reasons || [], true) : ""}` : "";
    const r = s.idRun && s.idRun.id === d.id ? s.idRun : null;
    const res = r ? `<div class="idres">${r.same ? `${SVG.check}Ran just now: still <b>${esc(r.now)}</b> (${esc(r.conf)})` : `Ran just now: now looks like <b>${esc(r.now)}</b> (was ${esc(r.was)})`}</div>` : "";
    return `<div class="idblock"><div class="idbh">Identification</div>
      <div class="idnow"><span>Now</span><b>${esc(this._whatLabel(this._whatOf(d)))}</b><small>(${src})</small></div>
      ${sug ? `<div class="idsugh">Suggested</div>${sug}` : why}
      <div class="idrun"><button class="btn" data-act="idagain" data-id="${esc(d.id)}" title="Work out again what this device is, from everything Home Assistant knows now. Nothing changes without your OK.">Run identification again</button></div>${res}</div>`;
  },
  _identWhyHtml(d) {
    const id = d.ident;
    const conf = { high: ["High", "ok"], medium: ["Medium", "warn"], ambiguous: ["Ambiguous", "off"] }[id.confidence] || ["", "off"];
    const effects = d.ident_improve ? this._identEffects(d) : [];
    const sf = id.stands_for ? `<div class="idr"><ha-icon icon="mdi:information-outline" aria-hidden="true"></ha-icon>Its name points to the ${esc(id.stands_for.label.toLowerCase())}: it stays a ${esc((id.label || "").toLowerCase())}; the appliance comes with an appliance suggestion</div>` : "";
    const hw = id.hardware ? `<div class="idr"><ha-icon icon="mdi:chip" aria-hidden="true"></ha-icon>Hardware: ${esc(id.hardware)} \xB7 on the plan it stands for the ${esc((id.represents || "").toLowerCase())}</div>` : "";
    return `<div class="idwhy"><div class="idwh"><b>${esc(id.label || id.kind)}</b><span class="idconf ${conf[1]}">${conf[0]} confidence</span></div>${hw}${sf}
      ${(id.reasons || []).map((r) => `<div class="idr"><ha-icon icon="mdi:check" aria-hidden="true"></ha-icon>${esc(r)}</div>`).join("")}
      ${effects.length ? `<div class="idfx">What changes: ${effects.map(esc).join(" \xB7 ")}</div>` : ""}
      <div class="idft"><ha-icon icon="mdi:shield-check-outline" aria-hidden="true"></ha-icon>${d.ident_improve ? "Position, look and parts are kept." : "Not right? Pick what it is above."}${id.dkb ? `<span style="flex:1"></span><span title="Device Knowledge Base version">DKB ${esc(id.dkb)}</span>` : ""}</div></div>`;
  },
  _identWhat(d) {
    const l = d.ident && d.ident.line;
    if (!l || !l.endsWith(":")) return l;
    return this._whatDetected({ ...d, category_auto: d.ident.category, ident: null, pinned: false });
  },
  _identEffects(d, icon = true) {
    const was = d.category_auto, to = d.ident.category;
    const out = [];
    const cycles = ["washer", "dryer", "dishwasher", "oven", "coffee", "printer"].includes((this._identWhat(d) || "").split(":")[1]);
    if (to === "appliances" && was !== "appliances" && cycles) out.push("Adds machine status");
    if (to !== was) out.push(`Listed under ${(GROUPS[to] || GROUPS.other)[0]}`);
    const ph = { lights: "Lights", climate: "Comfort", contacts: "Security", motion: "Security", cameras: "Security", appliances: "Appliances", media: "Media" };
    const fan = (d.entities || []).some((e) => e.domain === "fan" || e.domain === "humidifier");
    const grp = (c) => fan && c !== "lights" ? "Comfort" : c === "sensors" ? null : ph[c] || "Other";
    const cam = (d.entities || []).some((e) => e.domain === "camera");
    if (grp(was) && grp(to) && grp(was) !== grp(to)) out.push(`Moves from ${grp(was)} to ${grp(to)} on the Mobile card${cam && grp(was) === "Security" ? " \xB7 its camera stays in Security" : ""}`);
    const notHouse =  new Set(["appliances", "media", "moving", "computers"]);
    const doors = (d.entities || []).some((e) => e.domain === "binary_sensor" && ["door", "window", "opening", "garage_door"].includes(e.dc));
    if (doors && notHouse.has(to) && !notHouse.has(was)) out.push("Its doors stop counting as house openings");
    const ent = this.mainEntity[d.id] || d.main_entity;
    if (icon && dfWhatIcon(this._identWhat(d), ent) !== dfWhatIcon(this._whatDetected(d), ent)) out.push("New icon");
    return out;
  },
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
  _identList() {
    return this.devices.filter((d) => d.ident_improve && !d.loose && !this.skipped.has(d.id));
  },
  _applList() {
    const bonded = new Set(Object.values(this.work && this.work.bonds || {}).flat());
    return (this.applSugg || []).filter((a) => a.members.every((m) => this.byId.get(m) && !this.skipped.has(m)) && !a.members.some((m) => bonded.has(m)) && !(a.type === "kind" && (this.deviceOpts[a.members[0]] || {}).appliance));
  },
  _identAll() {
    return [...this._identList().map((d) => ({ k: `d:${d.id}`, conf: d.ident.confidence, d })), ...this._applList().map((a) => ({ k: `a:${a.key}`, conf: a.confidence, a }))];
  },
  _identBarHtml() {
    const all = this._identAll();
    if (!all.length) return "";
    const dis = new Set(lsGet("iddis", []));
    if (all.every((x) => dis.has(this._identDisKey(x)))) return "";
    const n = (k2, one, many) => k2 ? `${k2} ${k2 > 1 ? many : one}` : "";
    const t = all.filter((x) => x.d).length, b = all.filter((x) => x.a && x.a.type === "bond").length, k = all.filter((x) => x.a && x.a.type === "kind").length;
    const sub = [n(t, "type change", "type changes"), n(b, "possible bond", "possible bonds"), n(k, "appliance look", "appliance looks")].filter(Boolean).join(" \xB7 ");
    return `<div class="newbar idbanner"><button class="idmain" data-act="idreview"><ha-icon class="idico" icon="mdi:line-scan" aria-hidden="true"></ha-icon><span class="nb"><b>${all.length} device suggestion${all.length > 1 ? "s" : ""}</b><small>${esc(sub)}</small></span><span class="nbgo">Review \u203A</span></button><button class="small idx" data-act="iddismiss" title="Dismiss \xB7 it stays in the \u22EF menu next to Device Explorer" aria-label="Dismiss \xB7 it stays in the \u22EF menu next to Device Explorer">${SVG.close}</button></div>`;
  },
  _identDisKey(x) {
    return x.d ? `${x.d.id}:${x.d.ident.line}` : `a:${x.a.key}`;
  },
  _identSel(dlg) {
    if (!dlg.sel) dlg.sel = {};
    return dlg.sel;
  },
  _identIcon(line, cat) {
    return dfWhatIcon(line, null) || (GROUPS[cat] || GROUPS.other)[1];
  },
  _confPill(c) {
    const m = { high: ["High", "ok"], medium: ["Medium", "warn"] }[c];
    return m ? `<span class="idconf ${m[1]}">${m[0]}</span>` : "";
  },
  _identActs(k, open, act, id, label, title) {
    return `<span class="idacts"><button class="link" data-act="idwhy2" data-id="${esc(k)}" aria-expanded="${!!open}">Why ${open ? "\u25B4" : "\u25BE"}</button><button class="btn small2 idkeepb" data-act="${act}" data-id="${esc(id)}" title="${esc(title)}">${label}</button></span>`;
  },
  _identExampleHtml() {
    const d = { id: "__example", name: "YI Dome", pinned: true, category_auto: "computers", entities: [], ident: { category: "cameras", line: "cameras:camera", confidence: "high", reasons: [] } };
    const row = this._identRowHtml(d, {}, false).replace(/<span class="idchips">[\s\S]*?<\/span>(?=\s*<\/span><\/div>$)/, "").replace(/data-act=/g, "data-ex=").replace(/<(input|button)\b/g, '<$1 disabled tabindex="-1"');
    return `<span class="idex"><span class="idexh">How to read a suggestion</span>
      <span class="idexrow" aria-hidden="true">${row}</span>
      <span class="idexl"><b>\u2460</b> <b>Before \u203A Now:</b> the old and the new type</span>
      <span class="idexl"><b>\u2461</b> <b>Why \u25BE:</b> what the suggestion is based on</span>
      <span class="idexl"><b>\u2462</b> <b>Tick it, then Accept</b> \xB7 or <b>Keep current</b> to say no</span></span>`;
  },
  _identRowHtml(d, sel, open, insp = false) {
    const id = d.ident;
    const was = this._whatDetected(d), to = this._identWhat(d);
    const [l1, l2] = this._whatLabel(was) === this._whatLabel(to) ? [(GROUPS[d.category_auto] || GROUPS.other)[0], (GROUPS[id.category] || GROUPS.other)[0]] : [this._whatLabel(was), this._whatLabel(to)];
    const fx = this._identEffects(d, false);
    const two = id.hardware ? ` (on a ${esc(id.hardware.toLowerCase())})` : "";
    const k = `d:${d.id}`;
    const acts = insp ? `<span class="idacts"><button class="link" data-act="idwhy" data-id="${esc(d.id)}" aria-expanded="${!!open}">Why ${open ? "\u25B4" : "\u25BE"}</button><button class="btn small2 idkeepb" data-act="idkeep" data-id="${esc(d.id)}" title="Keep ${esc(this._whatLabel(was))}; this suggestion is not offered again">Keep current</button><button class="btn primary small2 idkeepb" data-act="idaccept" data-id="${esc(d.id)}">Accept</button></span>` : this._identActs(k, open, "idkeep", d.id, "Keep current", `Keep ${this._whatLabel(was)}; this suggestion is not offered again`);
    return `<div class="idrow2${insp ? " insp2" : ""}">${insp ? "" : `<label class="idck"><input type="checkbox" data-act="idsel" data-id="${esc(k)}"${sel[k] ? " checked" : ""} aria-label="Select ${esc(d.name)}"></label>`}
      <span class="idicons" aria-hidden="true"><ha-icon icon="${this._identIcon(was, d.category_auto)}"></ha-icon><span>\u203A</span><ha-icon class="to" icon="${this._identIcon(to, id.category)}"></ha-icon></span>
      <span class="idn"><span class="idt">${insp ? "" : `<span class="idnm"><b>${esc(d.name)}</b>${this._confPill(id.confidence)}</span>`}${acts}</span>
        <small>${esc(l1)} \u2192 <b>${esc(l2)}</b>${two}${!insp && d.area_name ? ` \xB7 ${esc(d.area_name)}` : ""}${insp ? ` ${this._confPill(id.confidence)}` : ""}</small>
        ${fx.length ? `<span class="idchips">${fx.map((f) => `<span class="idchip${/^Leaves/.test(f) ? " amber" : ""}">${esc(f)}</span>`).join("")}</span>` : ""}
        ${open ? this._identWhyShort(id.reasons || [], open === "all") : ""}</span></div>`;
  },
  _identWhyShort(reasons, all) {
    if (!reasons.length) return "";
    const list = all ? reasons : reasons.slice(0, 1);
    return `<span class="idwhy2">${list.map((r) => `<span class="idr${/^Also looks like/.test(r) ? " alt" : ""}"><ha-icon icon="${/^Also looks like/.test(r) ? "mdi:approximately-equal" : "mdi:check"}" aria-hidden="true"></ha-icon>${esc(r)}</span>`).join("")}${!all && reasons.length > 1 ? `<button class="link" data-act="idwhyall">details</button>` : ""}</span>`;
  },
  _applRowHtml(a, sel, open) {
    const k = `a:${a.key}`;
    const ic = this._identIcon(`appliances:${a.appliance}`, "appliances");
    const mem = a.members.map((m) => {
      const d = this.byId.get(m);
      const line = d.ident ? d.ident.line : "";
      return `<span class="idmem"><ha-icon icon="${this._identIcon(line, d.ident ? d.ident.category : d.category)}" aria-hidden="true"></ha-icon>${esc(d.name)} <small>${esc(d.ident ? d.ident.label : "")}</small></span>`;
    }).join("");
    const bond = a.type === "bond";
    const title = bond ? `${esc(a.name)} \xB7 ${esc(a.label)}` : `Show ${esc(a.name)} as a ${esc(a.label.toLowerCase())}?`;
    const sub = bond ? `${a.members.length} devices, one marker \xB7 the appliance shows its state` : `It stays a plug; on the plan it looks and acts like the ${esc(a.label.toLowerCase())}`;
    return `<div class="idrow2"><label class="idck"><input type="checkbox" data-act="idsel" data-id="${esc(k)}"${sel[k] ? " checked" : ""} aria-label="Select ${esc(a.name)}"></label>
      <span class="idicons" aria-hidden="true"><ha-icon class="to" icon="${bond ? "mdi:link-variant" : ic}"></ha-icon></span>
      <span class="idn"><span class="idt"><span class="idnm"><b>${title}</b>${this._confPill(a.confidence)}</span>${this._identActs(k, open, "idnot", a.key, bond ? "Not together" : "Keep as a plug", bond ? "These devices are not one appliance; not suggested again" : "Keep it a plug; not suggested again")}</span>
        <small>${sub}</small>
        <span class="idmems">${mem}</span>
        ${open ? this._identWhyShort(a.why || [], open === "all") : ""}</span></div>`;
  },
  _identSummary(chosen) {
    const ds = chosen.filter((x) => x.d), bs = chosen.filter((x) => x.a && x.a.type === "bond"), ks = chosen.filter((x) => x.a && x.a.type === "kind");
    const parts = [];
    if (ds.length) {
      const lists = ds.filter((x) => x.d.category_auto !== x.d.ident.category).length;
      parts.push(`${ds.length} device${ds.length > 1 ? "s" : ""} change type${lists === ds.length ? " and list" : lists ? ` (${lists} change list)` : ""}`);
    }
    const mv = ds.filter((x) => this._identEffects(x.d, false).some((f) => /on the Mobile card/.test(f))).length;
    if (mv) parts.push(`${mv} move${mv > 1 ? "" : "s"} group on the Mobile card`);
    if (bs.length) parts.push(`${bs.length} bond${bs.length > 1 ? "s" : ""} (one marker each)`);
    if (ks.length) parts.push(`${ks.length} plug${ks.length > 1 ? "s" : ""} shown as appliance${ks.length > 1 ? "s" : ""}`);
    return parts.join(" \xB7 ");
  },
  _identSecHead(icon, title, sec, rows, sel) {
    const on = rows.filter((x) => sel[x.k]).length;
    return `<div class="inch idsech2"><ha-icon icon="${icon}"></ha-icon><h3>${title}</h3><span style="flex:1"></span><span class="incn">${on} of ${rows.length} selected</span><button class="link" data-act="idsecall" data-id="${sec}">Select all</button><button class="link" data-act="idsecnone" data-id="${sec}">Clear</button></div>`;
  },
  _identReviewHtml(wrap) {
    const dlg = this.s.dialog;
    const all = this._identAll();
    const sel = this._identSel(dlg);
    const ids = all.filter((x) => x.d), appl = all.filter((x) => x.a);
    const why = (k) => dlg.why === k ? dlg.whyAll ? "all" : "one" : "";
    const byCat =  new Map();
    for (const x of ids) {
      const c = x.d.ident.category;
      if (!byCat.has(c)) byCat.set(c, []);
      byCat.get(c).push(x.d);
    }
    const sec1 = [...byCat.entries()].map(([c, ds]) => `<div class="idgh">${esc((GROUPS[c] || GROUPS.other)[0])} <span>${ds.length}</span></div>${ds.map((d) => this._identRowHtml(d, sel, why(`d:${d.id}`))).join("")}`).join("");
    const sec2 = appl.map((x) => this._applRowHtml(x.a, sel, why(x.k))).join("");
    const chosen = all.filter((x) => sel[x.k]);
    const n = chosen.length;
    const confirm2 = dlg.confirm && n ? `<div class="idconfirm"><b>Accept ${n} suggestion${n > 1 ? "s" : ""}?</b><span>${esc(this._identSummary(chosen))}</span><span class="idcfa"><button class="btn" data-act="idcancel">Cancel</button><button class="btn primary" data-act="idconfirm">Confirm</button></span></div>` : "";
    return wrap(`<div class="idhead"><ha-icon icon="mdi:line-scan" aria-hidden="true"></ha-icon><span><span class="idtitle"><h2>Review device suggestions</h2>${this._tip("devsugg")}</span><small>${all.length} suggestion${all.length === 1 ? "" : "s"} \xB7 Changes apply only after approval \xB7 Positions, custom appearance and parts are kept</small></span><button class="small" data-act="closedlg" aria-label="Close">${SVG.close}</button></div>
      <div class="idlist">
        ${sec1 ? `<div class="incsec idsec2">${this._identSecHead("mdi:shape-outline", "What your devices are", "d", ids, sel)}${sec1}</div>` : ""}
        ${sec2 ? `<div class="incsec idsec2">${this._identSecHead("mdi:link-variant", "Devices that work together", "a", appl, sel)}<p class="fhelp idsech">Each device keeps what it is; together they become the appliance you use.</p>${sec2}</div>` : ""}
        ${!sec1 && !sec2 ? `<p>Nothing to review.</p>` : ""}
      </div>
      ${confirm2}
      <div class="acts idfoot"><span class="idn2">${n} selected</span><span style="flex:1"></span>${all.length > 1 ? `<button class="btn" data-act="idaskall">Accept all ${all.length}</button>` : ""}<button class="btn primary" data-act="idask"${n ? "" : " disabled"}>Accept ${n} selected</button></div>`, 620);
  },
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
          if (lead) {
            for (const m of ms) if (m !== lead && this.work.positions[m]) this._moveTo(m, this.work.positions[lead].x, this.work.positions[lead].y, !!this.work.positions[lead].approx);
          }
          undo.bonds.push(bid);
        }
      });
    }
    for (const x of chosen.filter((y) => y.a && (y.a.type === "kind" || y.bid))) {
      const target = x.bid ? `bond:${x.bid}` : x.a.members[0];
      if (!x.bid && (this.deviceOpts[target] || {}).appliance) continue;
      await this._ws("devices/options", { device_id: target, ...x.bid ? { category: "appliances" } : {}, appliance: x.a.appliance }).catch((err) => this._saveError(err));
      undo.appl.push(target);
    }
    this.s.idUndo = undo;
    await this._reloadDevices();
    if (this.s.dialog === dlg && this._identAll().length) Object.assign(dlg, { sel: {}, confirm: false });
    else if (this.s.dialog === dlg) this.s.dialog = null;
    const n = undo.ids.length + undo.bonds.length + chosen.filter((y) => y.a && y.a.type === "kind").length;
    this.s.toast = null;
    this._toast(`${n} suggestion${n > 1 ? "s" : ""} applied \xB7 positions, look and parts are kept`, { act: "idundo" });
    this._render();
  },
  async _identUndo() {
    const u = this.s.idUndo;
    if (!u) return;
    this.s.idUndo = null;
    for (const id of u.ids) await this._ws("devices/options", { device_id: id, ident: "undo" }).catch((err) => this._saveError(err));
    for (const id of u.appl) await this._ws("devices/options", { device_id: id, appliance: null, ...id.startsWith("bond:") ? { category: null } : {} }).catch((err) => this._saveError(err));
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
    return a && a.name || aid || "";
  },
  _roomChip(aid, id) {
    if (!aid) return "";
    const nm = this._roomName(aid);
    const multi = this.plans.length > 1 && this._plan();
    const on = this.s.inspRoom && this.s.inspRoom.sel === id && this.s.inspRoom.aid === aid;
    const c = this._roomCol(aid);
    return `<button class="roomchip ${on ? "on" : ""}" data-act="inroom" data-id="${esc(aid)}" style="--rc:${c}" title="Show the room on the plan" aria-pressed="${!!on}"><ha-icon icon="${esc(this._roomIco(aid, nm))}"></ha-icon>${multi ? `${esc(this._plan().name)} \xB7 ` : ""}${esc(nm)}</button>`;
  },
  _ago(t) {
    const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 6e4));
    if (m < 1) return "just now";
    if (m < 60) return `${m} min ago`;
    const h = Math.round(m / 60);
    return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
  },
  _ctxLine(d) {
    const h = this._hass;
    if (!h || !d) return "";
    const e = d.split || d.loose ? d.entity_id : this.mainEntity[d.id] || d.main_entity;
    const st = e && h.states[e];
    if (!st) return "";
    const fmt = (x) => h.formatEntityState ? h.formatEntityState(x) : x.state;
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
      if (t != null) bits.push(`${t} ${h.config && h.config.unit_system && h.config.unit_system.temperature || "\xB0C"}`);
    } else if (["switch", "light", "fan"].includes(dom)) {
      const p = find("power");
      if (p) bits.push(fmt(p));
    } else if (["binary_sensor", "cover", "lock"].includes(dom)) {
      const b = find("battery");
      bits.push(this._ago(st.last_changed));
      if (b && dom !== "binary_sensor") bits.push(fmt(b));
    }
    return bits.filter(Boolean).join(" \xB7 ");
  },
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
  _partHome(eid, name) {
    const e = this._hass && this._hass.entities && this._hass.entities[eid];
    if (e && e.area_id && this.work.anchors[e.area_id]) return e.area_id;
    const nm = ` ${String(name || "").toLowerCase()} `;
    const rooms = [...this.areaById ? this.areaById.values() : []].filter((a) => this.work.anchors[a.area_id || a.id]).sort((x, y) => String(y.name).length - String(x.name).length);
    const idOf = (a) => a.area_id || a.id;
    const aliases = (a) => (this._hass && this._hass.areas && this._hass.areas[idOf(a)] && this._hass.areas[idOf(a)].aliases || a.aliases || []).map((x) => String(x).toLowerCase());
    const hit = rooms.find((a) => [String(a.name || "").toLowerCase(), ...aliases(a)].some((n) => n && nm.includes(` ${n} `)));
    if (hit) return idOf(hit);
    const TYPE =  new Set(["light", "lights", "lamp", "lamps", "ceiling", "shutter", "shutters", "spots", "spot", "pendant", "switch", "relay", "blind", "blinds", "cover", "socket", "plug", "outlet", "fan", "valve", "wall", "room", "strip", "led", "main", "door", "window"]);
    const words = nm.split(/[^a-z0-9\u00c0-\u024f\u0370-\u03ff]+/).filter((w) => w.length >= 4 && !TYPE.has(w));
    for (const w of words) {
      const m = rooms.filter((a) => String(a.name || "").toLowerCase().split(/[^a-z0-9\u00c0-\u024f\u0370-\u03ff]+/).includes(w));
      if (m.length === 1) return idOf(m[0]);
    }
    return null;
  },
  _placeAllParts(d) {
    const parts = this._partsOf(d) || [];
    const placed = new Set(this._splitSpots(d.id));
    const todo = parts.filter((e) => !placed.has(`entity:${e.entity_id}`));
    const byRoom =  new Map();
    let none = 0;
    for (const e of todo) {
      const aid = this._partHome(e.entity_id, this._partName(e));
      if (!aid) {
        none++;
        continue;
      }
      byRoom.set(aid, [...byRoom.get(aid) || [], e]);
    }
    let n = 0;
    this._change(() => {
      for (const [aid, list] of byRoom) {
        const spots = this._freeSpots(aid, list.length);
        list.forEach((e, i) => {
          const p = spots[i] || this.work.anchors[aid];
          if (!p) return;
          this.work.positions[`entity:${e.entity_id}`] = { x: Math.round(p.x * 1e3) / 1e3, y: Math.round(p.y * 1e3) / 1e3, of: d.id, approx: true };
          n++;
        });
      }
    });
    this._syncSplit();
    const msg = [`${n} part${n === 1 ? "" : "s"} placed in their rooms (approximate).`];
    if (none) msg.push(`${none} without a room: use Place where it acts.`);
    this._toast(msg.join(" "));
  },
  _aboutLine(d) {
    if (!d || !d.model && !d.manufacturer) return "";
    const what = d.model && d.manufacturer ? `${d.model} by ${d.manufacturer}` : d.model || d.manufacturer;
    return d.sw_version ? `${what} \xB7 firmware ${d.sw_version}` : what;
  },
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
        const where = placed ? esc(this._roomName(room) || "On the plan") : placing ? "Click on the plan\u2026" : "Not placed";
        const st = !placed ? "" : pos && pos.approx ? `<span class="pdot" title="Approximate: drag it to its exact spot"></span>` : `<ha-icon class="pok" icon="mdi:check-circle-outline" title="Placed"></ha-icon>`;
        const end = placed ? `<button class="small" data-act="selid" data-id="${esc(key)}" title="Open this part" aria-label="Open this part">\u203A</button>` : placing ? `<button class="link" data-act="boxcancel">Cancel</button>` : `<button class="link" data-act="splitplace" data-id="${esc(e.entity_id)}">Place</button>`;
        return `<div class="prt"><ha-icon class="pico" icon="${ico}"></ha-icon><span class="pmain"><span class="pnm" title="${esc(e.entity_id)}">${esc(this._partName(e))}<button class="small ren" data-act="entset" data-id="${esc(e.entity_id)}" title="Rename in Home Assistant (entity settings)" aria-label="Rename"><ha-icon icon="mdi:pencil-outline"></ha-icon></button></span><small>${where}</small></span>${st}${end}</div>`;
      }).join("");
      const more = parts.length > 8 ? `<button class="link pmore" data-act="partsall2" data-id="${esc(d.id)}">${all ? "Show fewer" : `Show all ${parts.length}`}</button>` : "";
      const left = parts.length - nPlaced;
      const hidden = !!(s.partsHide || {})[d.id];
      const foot = [];
      if (left) foot.push(`<button class="link" data-act="partsall" title="Place the parts that aren't on the plan near the room each one acts in (approximate)"><ha-icon icon="mdi:map-marker-outline"></ha-icon>Auto-place</button>`);
      foot.push(`<span style="flex:1"></span>`);
      if (nPlaced) foot.push(`<button class="link ${hidden ? "" : "on"}" data-act="partsconn" data-id="${esc(d.id)}" aria-pressed="${!hidden}" title="${hidden ? "Show" : "Hide"} the lines to the parts"><ha-icon icon="mdi:source-branch"></ha-icon>Connections</button>`);
      if (nPlaced) foot.push(`<button class="small" data-act="partsmenu" data-id="${esc(d.id)}" title="More" aria-label="More" aria-expanded="${s.partsMenu === d.id}">\u22EF</button>`);
      const menu = s.partsMenu === d.id && nPlaced ? `<div class="pmenu"><button class="link danger" data-act="partsoff">Take all parts off the plan\u2026</button></div>` : "";
      return `<p class="fhelp">Place each part where it acts. ${this._tip("split")}</p>${rows}${more}<div class="pfoot">${foot.join("")}</div>${menu}`;
    };
    return this._isec("parts", { title: "Device parts", sum, icon: "mdi:source-branch", cls: "prtsec", body });
  },
  _controlledByHtml(d) {
    const dev = this.byId.get(d.of);
    if (!dev) return "";
    const parts = this._partsOf(dev) || [];
    const room = this.work.positions[dev.id] ? this._spotRoom(dev.id) : dev.area_id;
    return `<div class="cby"><div class="cbyh">Controlled by</div><div class="cbyr"><span class="ico">${this._iconHtml(dev)}</span><span class="cbyn"><b>${esc(dev.name)}</b><small>${esc([this._roomName(room), `${parts.length} parts`].filter(Boolean).join(" \xB7 "))}</small></span>
      ${this.work.positions[dev.id] ? `<button class="small" data-act="locate" data-id="${esc(dev.id)}" title="Show on plan" aria-label="Show on plan">${SVG.locate}</button>` : ""}<button class="small" data-act="selid" data-id="${esc(dev.id)}" title="Open the controller" aria-label="Open the controller">\u203A</button></div>
      <button class="link" data-act="partsconn" data-id="${esc(dev.id)}">${(this.s.partsHide || {})[dev.id] ? "Show" : "Hide"} connection to controller</button></div>`;
  },
  _partIndex(d) {
    const dev = this.byId.get(d.of);
    const parts = dev && this._partsOf(dev) || [];
    const i = parts.findIndex((e) => e.entity_id === d.entity_id);
    return i >= 0 ? `Part ${i + 1} of ${parts.length}` : "";
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _bodyId(id) {
    if (String(id || "").startsWith("ph:")) return id;
    const b = id && this._bondOf(id);
    if (!b) return id;
    const P = this.work.positions;
    const ids = b[1].filter((m) => P[m]);
    return ids.find((m) => P[m].pic) || ids.find((m) => P[m].touch) || ids[0] || id;
  },
  _bodyRec(id) {
    const bid = this._bodyId(id);
    if (String(bid || "").startsWith("ph:")) return (this.work.phantoms || {})[bid.slice(3)] || null;
    return bid && this.work.positions[bid] || null;
  },
  _photoHtml(pos, d = null, bond = false) {
    const ph = pos.photo;
    const open = this.s.picGrid === "photo";
    const def = ph ? "photo" : pos.pic ? "plan" : "icon";
    const cur = pos.mobile_pic || def;
    const ico = d && !String(d.id).startsWith("ph:") && this.byId.get(d.id) ? this._iconHtml(this.byId.get(d.id)) : `<ha-icon icon="${esc(pos.icon || "dfp:phantom")}"></ha-icon>`;
    const tile = (v, label, inner) => `<button class="itile ${cur === v ? "on" : ""}" data-act="mobpic" data-v="${v}" aria-pressed="${cur === v}"><span class="itpv">${inner}</span>${label}</button>`;
    const tiles = [
      pos.pic ? tile("plan", "Plan picture", this._picThumb(pos.pic.src, pos.pic.tint)) : "",
      tile("icon", "Icon", ico),
      tile("photo", "Own picture", ph ? this._picThumb(ph) : `<span class="itplus">\uFF0B</span>`)
    ].join("");
    const row = ph && cur === "photo" ? `<span class="picprev"><span class="pict">${this._picThumb(ph)}</span><span style="flex:1">${esc(ph.startsWith("lib:") ? picName(ph.slice(4)) : "Your own picture")}</span><button class="btn" data-act="photogrid">${open ? "Close" : "Change"}</button><button class="btn" data-act="photooff">Remove</button></span>` : "";
    const help = bond ? "Used for this bonded group's tile on the Mobile dashboard/card. Your floorplan always shows the plan picture or the icon." : "Used on the device tiles of the Mobile dashboard/card. Your floorplan always shows the plan picture or the icon.";
    const noMob = this._hasMobile === false ? `<div class="ihint">You don't have a Mobile dashboard yet: <button class="link" style="padding:0" data-act="newmob">Create one</button></div>` : "";
    if (this._hasMobile === void 0) this._checkMobile();
    return `<div class="irow"><span class="rowl">Shows ${this._tip("mobile")}</span></div><div class="itiles">${tiles}</div>${row}${open ? this._picGridHtml(ph ? { src: ph } : null) : ""}<div class="ihint">${help}</div>${noMob}`;
  },
  async _checkMobile() {
    this._hasMobile = null;
    try {
      const list = await this._hass.callWS({ type: "lovelace/dashboards/list" }) || [];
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
      this._hasMobile = true;
    }
  },
  _showHtml(d, rec, bond = false) {
    const mode = rec.pic ? "pic" : rec.touch ? "touch" : "icon";
    const ico = String(d.id).startsWith("ph:") ? `<ha-icon icon="${esc(rec.icon || "dfp:phantom")}"></ha-icon>` : bond ? (() => {
      const b = this._bondOf(d.id);
      const m = b && this._bondMeta(b[0]);
      return m && m.icon ? `<ha-icon icon="${esc(m.icon)}"></ha-icon>` : this._iconHtml(d);
    })() : this._iconHtml(d);
    const tile = (v, act, label, inner) => `<button class="itile ${mode === v ? "on" : ""}" data-act="${act}" aria-pressed="${mode === v}"><span class="itpv">${inner}</span>${label}</button>`;
    const opening = !String(d.id).startsWith("ph:") && this.work.positions[d.id] && this._openingEnt(d.id);
    const touchTile = !opening || rec.touch ? tile("touch", "showtouch", "Touch area", `<span class="ittouch"></span>`) : "";
    const tiles = `<div class="itiles">${tile("icon", "showicon", "Icon", ico)}${tile("pic", "showpic", "Picture", rec.pic ? this._picThumb(rec.pic.src, rec.pic.tint) : `<span class="itplus">\uFF0B</span>`)}${touchTile}</div>`;
    const openNote = opening ? `<div class="ihint">${this._openGeo(d.id) ? "In Live: the bar you drew (Opening on the plan)." : "In Live it only shows while open; draw it in Opening on the plan to see it open or closed."} In Security, Health and the other overlays: what you pick here.</div>` : "";
    let body = "";
    if (mode === "pic") body = this._picMainHtml(d, rec, bond, "pic");
    else if (this.s.picGrid === true) body = this._picGridHtml(null);
    if (mode === "touch") body += `<div class="note amber">Drag the orange corner on the plan so the box covers the device drawn in your plan.</div>`;
    return `<div class="irow"><span class="rowl">Shows ${this._tip("show")}</span></div>${tiles}${openNote}${body}`;
  },
  _picMainHtml(d, pos, _bond = false, part = "") {
    if (this.s.picGridFor !== d.id) {
      this.s.picGrid = false;
      this.s.picGridFor = d.id;
    }
    if (!pos) return "";
    const p = pos.pic;
    const cur = p ? `<span class="picprev"><span class="pict">${this._picThumb(p.src, p.tint)}</span><span style="flex:1">${esc(p.src.startsWith("lib:") ? picName(p.src.slice(4)) : "Your own picture")}</span><button class="btn" data-act="picgrid">${this.s.picGrid === true ? "Close" : "Change"}</button></span>` : "";
    const grid = this.s.picGrid === true ? this._picGridHtml(p) : "";
    if (!p) return part === "looks" ? "" : grid;
    const lk = p.looks || {};
    const sel = (k, label) => `<label class="fl" style="flex:1">${label}<select data-act="piclook" data-k="${k}">${PIC_LOOKS.map(([v, l]) => `<option value="${v}" ${(lk[k] || PIC_DEF[k]) === v ? "selected" : ""}>${l}${PIC_DEF[k] === v ? " (default)" : ""}</option>`).join("")}</select></label>`;
    const lead = !String(d.id).startsWith("ph:") && this.work.positions[d.id] && this._isLight(d.id) ? this._lightLead(d.id) : null;
    const tree = lead && p.src.startsWith("lib:tree-") ? `<button class="btn" data-act="xtree">\u{1F384} Add lights on the tree</button>` : "";
    const picPart = `<div class="fl" style="display:flex;flex-direction:column;gap:8px">${cur}${grid}${tree}
      <div class="irow"><span>Size ${this._tip("size")} <b>${p.w} %</b> \xB7 Turn <b>${p.r || 0}\xB0</b></span><button class="link" data-act="picreset">Reset size &amp; turn</button></div>
      <div class="ihint">Drag a corner of the picture on the plan to resize it, the round handle above it to turn it (Shift: 15\xB0 steps).</div>
      <div class="irow"><label class="iswitch"><input type="checkbox" data-act="pictinton" ${p.tint ? "checked" : ""}><span>Tint ${this._tip("tint")}</span></label><input type="color" data-act="pictint" value="${esc(p.tint || "#9aa4ae")}" ${p.tint ? "" : "disabled"}></div>
      <span><button class="link sreset" data-act="picoff" title="Picture, size, turn and tint go back to none (its icon) \xB7 Undo brings them back"><ha-icon icon="mdi:restore"></ha-icon>Reset to default</button></span></div>`;
    if (part === "pic") return picPart;
    const looksPart = `<div class="fl" style="display:flex;flex-direction:column;gap:6px">
      <span class="rowl">Preview on the plan ${this._tip("looks")}</span>
      <div class="pvsw iseg">${[["on", "On"], ["off", "Off"], ["un", "Unavailable"], ...p.hl ? [["hl", "Highlight"]] : []].map(([v, l]) => `<button data-act="picprev" data-v="${v}" class="${(this.s.picPrev || "on") === v ? "on" : ""}">${l}</button>`).join("")}</div>
      <span class="rowl">How it looks on the card</span>
      <div class="ithree">${sel("on", "On")}${sel("off", "Off")}${sel("un", "Unavailable")}</div>
      <label class="fl"><span class="irow"><span class="rowl">Outline inset ${this._tip("inset")}</span><span style="color:var(--df-sec)">${p.inset ?? 4} % of the picture</span></span><input type="range" data-act="picnum" data-k="inset" min="0" max="20" step="1" value="${p.inset ?? 4}"></label>
      <label class="fl"><span>Highlight ${this._tip("hlcard")}</span><span style="display:flex;gap:8px;align-items:center"><select data-act="pichl">${[["", "None"], ["glow", "Glow (still)"], ["breathing", "Breathing glow (animated)"], ["flow", "Flow: a light runs around (animated)"], ["tint", "Tint (a second colour)"], ["sparkle", "Sparkle: twinkling dots (animated)"], ["spin", "Spin: the picture turns (a fan; animated)"]].map(([v, l]) => `<option value="${v}" ${(((p.hl || {}).look === "pulse" ? "breathing" : (p.hl || {}).look) || "") === v ? "selected" : ""}>${l}</option>`).join("")}</select>${p.hl ? `<input type="color" data-act="pichlcol" value="${esc(p.hl.color || "#2196f3")}">` : ""}</span></label>
      ${p.hl && p.hl.look === "spin" ? `<div class="fl" style="display:flex;flex-direction:column;gap:4px"><span>Spin centre <span style="color:var(--df-sec)">tap or drag onto the point it turns around (a fan's hub)</span></span><span class="spinbox" data-spinbox="1" style="aspect-ratio:${p.ar || 1}">${this._picThumb(p.src, p.tint)}<i class="spinpt" style="left:${p.hl.ox ?? 50}%;top:${p.hl.oy ?? 50}%"></i></span>${p.hl.ox != null || p.hl.oy != null ? `<button class="link" data-act="spinreset" style="align-self:flex-start">Back to the centre</button>` : ""}</div>` : ""}
      ${p.looks ? `<span style="display:flex;gap:6px"><button class="link sreset" data-act="piclookreset" title="On / Off / Unavailable looks, outline inset and highlight go back to their defaults \xB7 Undo brings them back"><ha-icon icon="mdi:restore"></ha-icon>Reset to default</button></span>` : ""}</div>`;
    if (part === "looks") return looksPart;
    return picPart + looksPart;
  },
  _picThumb(src, tint) {
    const url = this._picUrl(src);
    if (!url) return "";
    return `<img src="${esc(url)}" alt="" loading="lazy">${tint ? `<span class="ptint" style="background:${esc(tint)};-webkit-mask-image:url('${esc(url)}');mask-image:url('${esc(url)}')"></span>` : ""}`;
  },
  _picGridHtml(p) {
    const cur = p ? p.src : "";
    const tile = (src, label, del) => `<button class="ptile ${cur === src ? "on" : ""}" data-act="picpick" data-src="${esc(src)}" title="${esc(label)}"><span class="pict">${src ? this._picThumb(src) : `<ha-icon icon="mdi:cancel"></ha-icon>`}</span><span class="pl">${esc(label)}</span>${del ? `<span class="pdel" data-act="picdel" data-src="${esc(src)}" title="Delete this picture (no device uses it)">\xD7</span>` : ""}</button>`;
    if (!this._ownPics) {
      this._ownPics = [];
      this._ws("pictures/list").then((r) => {
        this._ownPics = r.pictures || [];
        this._render();
      }).catch(() => {
      });
    }
    const own = (this._ownPics || []).map((x) => tile(x.url, "Your picture", !x.used && x.url !== cur)).join("");
    const groups = Object.entries(PIC_LIB).map(([g, list]) => `<div class="pgh">${esc(g)}</div><div class="pgrid">${list.map((n) => tile(`lib:${n}`, picName(n))).join("")}</div>`).join("");
    return `<div class="pgwrap"><div class="pgrid">${tile("", "None (its icon)")}<button class="ptile" data-act="picup" title="A transparent PNG or WebP, max 2 MB"><span class="pict"><ha-icon icon="mdi:upload"></ha-icon></span><span class="pl">Upload your own</span></button></div>${own ? `<div class="pgh">Your pictures</div><div class="pgrid">${own}</div>` : ""}${groups}<input type="file" id="picfile" accept="image/png,image/webp" hidden></div>`;
  },
  _picUrl(src) {
    if (!src) return null;
    if (src.startsWith("lib:")) return `${STATIC}/pictures/${src.slice(4)}.webp`;
    this._picSigned = this._picSigned ||  new Map();
    if (this._picSigned.has(src)) return this._picSigned.get(src);
    this._picSigned.set(src, null);
    signUrl(this._hass, src).then((u) => {
      this._picSigned.set(src, u);
      this._renderOverlay();
    }).catch(() => {
    });
    return null;
  },
  _picDefaultW() {
    return Math.max(1, Math.round(36 / (this._vpW || 900) * 100 * 2) / 2);
  },
  async _setPic(id, src) {
    const pos = this._bodyRec(id);
    if (!pos) return;
    let traced = { ar: 1, outline: null };
    try {
      const url = src.startsWith("lib:") ? this._picUrl(src) : await signUrl(this._hass, src);
      traced = await tracePic(url);
    } catch (_e) {
    }
    this._change(() => {
      const old = pos.pic || {};
      pos.pic = { w: old.w || (pos.touch ? pos.touch.w : this._picDefaultW()), r: old.r || 0, inset: old.inset ?? 4, ...old.tint ? { tint: old.tint } : {}, ...old.looks ? { looks: old.looks } : {}, src, ar: traced.ar, ...traced.outline ? { outline: traced.outline } : {} };
      delete pos.touch;
    });
  },
  async _uploadPic(id, file) {
    if (!file) return;
    if (!["image/png", "image/webp"].includes(file.type)) return this._toast("Use a transparent PNG or WebP picture", false);
    try {
      const url = `/api/${WS}/upload?pic=1`;
      const init = { method: "POST", body: file, headers: { "Content-Type": file.type } };
      const resp = this._hass.fetchWithAuth ? await this._hass.fetchWithAuth(url, init) : await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${this._hass.auth.data.access_token}` } });
      if (!resp.ok) throw new Error(`Upload failed (${resp.status})`);
      const r = await resp.json();
      this._ownPics = null;
      const forPhoto = this.s.picGrid === "photo";
      this.s.picGrid = false;
      if (forPhoto) {
        const bp = this._bodyRec(id);
        if (bp) this._change(() => bp.photo = r.url);
      } else await this._setPic(id, r.url);
    } catch (err) {
      this._saveError(err);
    }
  },
  _mountTable() {
    const ceil = String((this._plan() || {}).ceiling || 2.6);
    return { floor: ["0", "Floor"], desk: ["0.8", "Desk"], wall: ["1.5", "Wall"], high: ["2.2", "High on the wall"], ceiling: [ceil, "Ceiling"] };
  },
  _heightOf(d, pos) {
    if (!pos) return null;
    if (Number.isFinite(pos.h)) return pos.h;
    const am = d && !this._bondOf(d.id) && d.mount && !pos.h_off && this._mountTable()[d.mount];
    return am ? Number(am[0]) : null;
  },
  _heightHtml(d, pos) {
    if (!pos || String(d.id).startsWith("ph:")) return "";
    const ceil = String((this._plan() || {}).ceiling || 2.6);
    const presets = [["0", "Floor"], ["0.8", "Desk"], ["1.5", "Wall"], ["2.2", "High on the wall"], [ceil, "Ceiling"]];
    const MOUNT = this._mountTable();
    const am = !this._bondOf(d.id) && d.mount && MOUNT[d.mount];
    const row = (which, v, label, tip) => {
      const known = v != null && presets.some(([pv]) => Number(pv) === v);
      const auto = which === "pos" && am && v == null && !pos.h_off;
      return `<label class="fl"><span>${label} ${this._tip(tip)}</span><span style="display:flex;gap:6px;align-items:center"><select data-hfor="${which}" style="flex:1">${which === "pos" && am ? `<option value="auto" ${auto ? "selected" : ""}>${am[1]} (${am[0]} m) \xB7 automatic</option>` : ""}<option value="" ${v == null && !auto ? "selected" : ""}>Not set</option>${presets.map(([pv, pl]) => `<option value="${pv}" ${known && Number(pv) === v ? "selected" : ""}>${pl} (${pv} m)</option>`).join("")}${v != null && !known ? `<option value="${v}" selected>Other (${v} m)</option>` : ""}</select><input type="number" data-hfor="${which}" min="0" max="10" step="0.1" value="${v == null ? "" : v}" placeholder="${which === "pos" && am && !pos.h_off ? am[0] : ""}" style="width:70px" aria-label="${esc(label)} in metres"> m</span></label>`;
    };
    const bond = this._bondOf(d.id);
    return `<div class="fl" style="display:flex;flex-direction:column;gap:4px">${row("pos", pos.h, bond ? "Mounting height of the bond" : "Mounting height", "height")}${pos.box ? row("box", pos.box.h, "Height of its box", "box") : ""}</div>`;
  },
  _airSectionHtml(d) {
    const eid = this.work.positions[d.id] && this._climateEnt(d.id);
    if (!eid) return "";
    if (!this._canCool(eid)) return `<div class="lsec air"><div class="lh">\u{1F525} Heating on the plan</div><div style="font-size:12px;color:var(--df-sec)">Heat only (radiator, underfloor): the card shows a soft warm glow here while it heats.</div></div>`;
    const c = this._air(d.id);
    const W = this._realW();
    const v = (pct) => W ? (pct * W / 100).toFixed(1) : pct.toFixed(1);
    const sp = c.s <= 40 ? "35" : c.s >= 80 ? "90" : "60";
    return `<div class="lsec air"><div class="lh">\u{1F32C} Air flow on the plan<small>${c.auto ? "automatic" : "set by you"}</small></div>
      <div class="lchips"><button class="${c.type === "cone" ? "on" : ""}" data-act="airtype" data-type="cone">Air flow</button><button class="${c.type === "none" ? "on" : ""}" data-act="airtype" data-type="none">None</button></div>
      ${c.type === "cone" ? `<div class="lsz"><label>Reach <input id="airr" inputmode="decimal" value="${v(c.r)}"></label>${W ? "m" : "% of the plan"}<label>Spread <select id="airs"><option value="35" ${sp === "35" ? "selected" : ""}>Narrow</option><option value="60" ${sp === "60" ? "selected" : ""}>Normal</option><option value="90" ${sp === "90" ? "selected" : ""}>Wide</option></select></label></div>` : ""}
      <div class="ihint">${c.type === "none" ? "No air flow on the card." : `Drag the end handles onto the AC unit, the third one for the reach. ${this._tip("air", ["Air flow on the plan", "Drag the two end handles onto the AC unit on the wall, and the third one to set how far the air reaches into the room. While cooling or heating, the card shows the air flowing (blue cool, orange heat), kept inside the room's shape."])}`}</div></div>`;
  },
  _openingEnt(id) {
    const d = this.byId.get(id);
    if (!d || !this._hass || (d.category || d.group) === "moving") return null;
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
  _openAs(id) {
    const pos = this.work.positions[id] || {};
    if (["door", "window", "shutter"].includes(pos.as)) return pos.as;
    return guessOpenAs(this._openingEnt(id), this._hass, (this.byId.get(id) || {}).name);
  },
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
    const twins = Object.keys(P).filter((k) => k !== base && !own(k) && this._openingEnt(k) && (P[k].opening && P[k].opening.link === base || !P[k].opening && Math.hypot(P[base].x - P[k].x, P[base].y - P[k].y) < 1.5));
    const n = twins.indexOf(id) + 1 || 1;
    let side = kind === "link" && pos.opening.side ? pos.opening.side : n % 2 ? 1 : -1;
    if (P[base].opening.swap) side = -side;
    return { geo: P[base].opening, side: side * Math.ceil(n / 2), kind, base, merged: !!(pos.opening && pos.opening.merge) };
  },
  _openSectionHtml(d) {
    if ((d.category || d.group) === "moving") return "";
    const pos = this.work.positions[d.id];
    const eid = pos && this._openingEnt(d.id);
    if (!eid) return "";
    const as = this._openAs(d.id);
    const g = this._openGeo(d.id);
    const nm = (k) => esc((this.byId.get(k) || {}).name || String(k).replace(/^entity:/, ""));
    const chips = [["door", "Door"], ["window", "Window"], ["shutter", "Shutter"]].map(([k, l]) => `<button class="${as === k ? "on" : ""}" data-act="openas" data-as="${k}">${l}</button>`).join("");
    const P0 = this.work.positions;
    const rollKey = g && g.kind === "own" ? d.id : g && g.merged ? g.base : null;
    const rollGeo = rollKey && P0[rollKey] && P0[rollKey].opening;
    const roll = rollGeo && rollGeo.roll ? rollGeo.roll : eid.startsWith("cover.") && this._hass && this._hass.states[eid] && this._hass.states[eid].attributes.current_position != null ? "roller" : "sliding";
    const what = as === "shutter" ? `a white bar for the part that is closed (open: nothing, closed: a full bar${roll === "roller" ? ", growing from the centre to both ends" : ", growing from the bar's first end"}); the room gets darker by day as it closes` : as === "window" ? "a light blue bar while open; a window always lets daylight in" : "a light blue bar while open, nothing while closed";
    const rollChips = as === "shutter" && rollGeo ? `<div class="lchips">${[["sliding", "Sliding"], ["roller", "Roller"]].map(([k, l]) => `<button class="${roll === k ? "on" : ""}" data-act="openroll" data-roll="${k}" data-key="${esc(rollKey)}">${l}</button>`).join("")}</div>` : "";
    let acts;
    let hint;
    if (g && g.kind === "own") {
      const twins = Object.keys(this.work.positions).filter((k) => k !== d.id && (this._openGeo(k) || {}).base === d.id);
      acts = `<button class="btn" data-act="opendel">\u2715 Remove the bar</button>${twins.length ? `<button class="btn" data-act="openswap">\u21C4 Switch side of ${twins.length === 1 ? nm(twins[0]) : "the twins"}</button>` : ""}`;
      hint = `Drag the two ends along the wall (they snap straight when nearly straight, and to other bars' ends; Alt: no snapping).${twins.length ? ` ${twins.map(nm).join(", ")} ${twins.length === 1 ? "sits" : "sit"} beside it and follow${twins.length === 1 ? "s" : ""}.` : " Put a second sensor of the same opening on this spot and it gets a twin bar beside this one."} On the card: ${what}.`;
    } else if (g) {
      const be = this._openingEnt(g.base) || "";
      const canMerge = eid.startsWith("cover.") !== be.startsWith("cover.");
      const mergeBtn = canMerge ? `<button class="btn" data-act="openmerge">${g.merged ? "Separate the bars" : "\u2295 Combine into one bar"}</button>` : "";
      if (g.merged) {
        acts = `${mergeBtn}<button class="btn" data-act="openownbar">\u270F Draw its own bar</button>`;
        hint = `One bar together with ${nm(g.base)}, driven by the shutter (daylight too). If the shutter says closed but the contact says open, the bar pulses orange-red.`;
      } else {
        acts = `<button class="btn" data-act="openswap">\u21C4 Switch side</button>${mergeBtn}<button class="btn" data-act="openownbar">\u270F Draw its own bar</button>`;
        hint = `${g.kind === "link" ? "Next to" : "Same spot as"} ${nm(g.base)}: same length, a few pixels beside its bar, and moves with it. On the card: ${what}.${canMerge ? " A shutter and a contact of the same opening? <b>Combine into one bar</b>." : ""}`;
      }
    } else {
      const P = this.work.positions;
      const near = Object.keys(P).filter((k) => k !== d.id && P[k].opening && P[k].opening.x1 != null && this._openingEnt(k)).map((k) => [k, Math.hypot((P[k].opening.x1 + P[k].opening.x2) / 2 - pos.x, (P[k].opening.y1 + P[k].opening.y2) / 2 - pos.y)]).sort((x, y) => x[1] - y[1]).slice(0, 4);
      acts = `<button class="btn" data-act="opendraw">\u270F Draw it on the plan</button>${near.length ? `<select data-act="openlink" aria-label="Next to another bar"><option value="">Next to\u2026</option>${near.map(([k]) => `<option value="${esc(k)}">${nm(k)}</option>`).join("")}</select>` : ""}`;
      hint = `Mark where the ${as} is: the card then shows ${what}, instead of a marker. Already a bar for this opening (the shutter, say)? Put this sensor on the same spot, or pick it under <b>Next to\u2026</b>.`;
    }
    const short = g && g.kind === "own" ? "Drag the two ends along the wall." : g ? `${g.merged ? "One bar with" : "Next to"} ${nm(g.base)}.` : `Not drawn yet: in Live it only shows while open.`;
    return `<div class="lsec opn"><div class="lchips">${chips}</div>${rollChips}
      <div class="iacts">${acts}</div>
      <div class="ihint">${short} On the card: ${what}. ${this._tip("open", ["Opening on the plan", hint.replace(/<[^>]+>/g, "")])}</div></div>`;
  },
  _isTv(id) {
    const pos = this.work && this.work.positions[id];
    if (pos && pos.light && pos.light.type === "screen") return true;
    const d = this.byId.get(id);
    if (!d || !this._hass) return false;
    const ents = d.split || d.loose ? [d.entity_id] : (d.entities || []).map((x) => x.entity_id);
    return ents.some((e) => String(e || "").startsWith("media_player.") && ((this._hass.states[e] || {}).attributes || {}).device_class === "tv");
  },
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
    if (/(^| )vacuum\./.test(t)) return "vacuum";
    if (/(^| )lawn_mower\./.test(t)) return "mower";
    const g = /dish|πιάτ|geschirr|lave-vaisselle|lavastoviglie|lavavajillas/.test(t) ? "dishwasher" : /dryer|tumble|στεγν|trockner|sèche|asciuga|secadora/.test(t) ? "dryer" : /wash|πλυντ|waschmaschine|lave-linge|lavatrice|lavadora/.test(t) ? "washer" : null;
    if (g && readings) return g;
    if (pos && pos.light && ["drum", "line"].includes(pos.light.type)) return "washer";
    return null;
  },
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
      if ((d.category || d.group) === "lights") return true;
      if (this._ownHandled(d)) return false;
      const e = this.mainEntity[d.id] || d.main_entity;
      const spots = new Set(this._splitSpots(d.id).map((k) => k.slice(7)));
      return e && e.startsWith("light.") && !spots.has(e) || this._ownLights(d).length > 0;
    });
  },
  _isLamp(id) {
    const b = this._bondOf(id);
    const ids = b ? b[1] : [id];
    return ids.some((m) => {
      const d = this.byId.get(m);
      if (!d) return false;
      if (d.split) return d.entity_id.startsWith("light.") || d.as === "light";
      if (d.loose) return String(d.entity_id || "").startsWith("light.");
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
    const s = pos.light && pos.light.type ? { ...this._defaultShape(pos.light.type, lamp), ...pos.light } : this._defaultShape(tv ? "screen" : appl && appl !== "none_appl" ? appl === "dishwasher" ? "line" : "drum" : lamp ? "bulb" : "none");
    if (s.type === "strip" && (s.x2 == null || s.y2 == null)) Object.assign(s, { x2: clamp(pos.x + 8, 0, 100), y2: pos.y });
    if (s.type === "line") {
      if (s.x1 == null) Object.assign(s, { x1: clamp(pos.x - 3, 0, 100), y1: pos.y });
      if (s.x2 == null) Object.assign(s, { x2: clamp(pos.x + 3, 0, 100), y2: pos.y });
    }
    if (s.type === "screen") {
      if (s.x1 == null) Object.assign(s, s.x2 != null ? { x1: pos.x, y1: pos.y } : { x1: clamp(pos.x - 3, 0, 100), y1: pos.y });
      if (s.x2 == null) Object.assign(s, { x2: clamp(pos.x + 3, 0, 100), y2: pos.y });
      const d = this.byId.get(lead);
      const anc = d && d.area_id && this.work.anchors[d.area_id];
      s.tx = anc ? anc.x : 50;
      s.ty = anc ? anc.y : 50;
    }
    if (s.type === "panel" && s.h == null) s.h = s.w * this._ratio();
    return { ...s, x: Number.isFinite(s.cx) ? s.cx : pos.x, y: Number.isFinite(s.cy) ? s.cy : pos.y, auto: !pos.light, lead };
  },
  _stackOf(id) {
    const p = this.work.positions[id];
    if (!p) return [id];
    return [id, ...Object.entries(this.work.positions).filter(([k, q]) => k !== id && q && Math.abs(q.x - p.x) < 0.01 && Math.abs(q.y - p.y) < 0.01).map(([k]) => k)];
  },
  _wallSpot(id) {
    const pos = id && this.work && this.work.positions[id];
    const shapes = Object.values(this.work && this.work.shapes || {}).filter((sh) => Array.isArray(sh) && sh.length >= 3);
    if (!pos || pos.x == null || !shapes.length) return null;
    const r = this._ratio();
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
    let [nx, ny] = best.n;
    const L = Math.hypot(nx, ny) || 1;
    nx /= L;
    ny /= L;
    const inset = 0.2;
    if (!ptInPoly(best.Q[0] + nx * inset, (best.Q[1] + ny * inset) * r, best.sh)) {
      nx = -nx;
      ny = -ny;
    }
    const x = +(best.Q[0] + nx * inset).toFixed(3);
    const y = +((best.Q[1] + ny * inset) * r).toFixed(3);
    if (Math.abs(x - pos.x) < 0.05 && Math.abs(y - pos.y) < 0.05) return null;
    return { x, y };
  },
  _zhaGroupsOf(d) {
    if (!d || !d.zha_group) return null;
    if (this._zg === void 0) {
      this._zg = null;
      this._hass.callWS({ type: "zha/groups" }).then((gs) => {
        this._zg = (gs || []).map((g2) => ({ name: String(g2.name || ""), members: (g2.members || []).map((m) => (m.device || {}).device_reg_id).filter(Boolean) }));
        this._render();
      }).catch(() => this._zg = []);
    }
    const g = (this._zg || []).find((x) => x.name.trim().toLowerCase() === String(d.name || "").trim().toLowerCase());
    return g ? g.members.filter((id) => this.byId.has(id) && id !== d.id) : null;
  },
  _houseRef(plan) {
    const id = plan && plan.frame_eff && plan.frame_eff.ref;
    return id ? this.plans.find((p) => p.id === id) || null : null;
  },
  _besidePlan(plan) {
    if (!plan || plan.kind !== "floor" || plan.level == null) return null;
    const first = this.plans.find((p) => p.kind === "floor" && p.level === plan.level);
    return first && first.id !== plan.id ? first : null;
  },
  _levelMates(plan) {
    if (!plan || plan.kind !== "floor" || plan.level == null) return [];
    return this.plans.filter((p) => p.id !== plan.id && p.kind === "floor" && p.level === plan.level);
  },
  _laterFloor(plan) {
    if (this._besidePlan(plan)) return null;
    const ref = this._houseRef(plan);
    if (ref) return ref.id !== plan.id ? ref : null;
    if (plan && plan.own) return null;
    if (!plan || plan.kind !== "floor") return null;
    return this.plans.find((p) => p.kind === "floor" && p.id !== plan.id && p.width) || null;
  },
  _measuredPlan(p) {
    if (!p || !p.width || !p.height) return false;
    return (p.refs || []).length > 0;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _alignDialog(plan) {
    const fe = plan.frame_eff || {};
    const b = fe.box;
    if (!b) return null;
    const x1 = b.x - fe.l * b.w / 100;
    const x2 = b.x + b.w + fe.r * b.w / 100;
    const y1 = b.y - fe.t * b.h / 100;
    const y2 = b.y + b.h + fe.b * b.h / 100;
    const padX = (x2 - x1) * 0.15;
    const padY = (y2 - y1) * 0.15;
    const d = { type: "align", plan: plan.id, ref: fe.ref, x: b.x, y: b.y, w: b.w, h: b.h, vis: !!(plan.align && plan.align.fit === "visual"), o: { x1: x1 - padX, x2: x2 + padX, y1: y1 - padY, y2: y2 + padY }, aspect: fe.aspect * ((x2 - x1 + 2 * padX) / (x2 - x1)) / ((y2 - y1 + 2 * padY) / (y2 - y1)) };
    const ref = this.plans.find((x) => x.id === fe.ref);
    if (ref && plan.width && ref.width && this._mpp(plan) && this._mpp(ref)) {
      const nat = this._alNat(plan, ref);
      const eye = d.vis && Math.abs(b.w / nat.w - 1) >= 5e-4;
      Object.assign(d, { measured: true, w0: nat.w, h0: nat.h, k: eye ? b.w / nat.w : 1, fit: eye ? "eye" : null, scaleOpen: !!eye, floorsFix: null, measureOther: false });
      d.scaleSnap = { k: d.k, fit: d.fit, floorsFix: null };
    }
    return d;
  },
  _alignHtml(d, wrap) {
    const p = this.plans.find((x) => x.id === d.plan);
    const ref = this.plans.find((x) => x.id === d.ref);
    if (!p || !ref) return "";
    const W = d.o.x2 - d.o.x1;
    const H = d.o.y2 - d.o.y1;
    const rect = (x, y, w, h) => `left:${(x - d.o.x1) / W * 100}%;top:${(y - d.o.y1) / H * 100}%;width:${w / W * 100}%;height:${h / H * 100}%`;
    const tipTxt = `${ref.name} is shown faintly underneath. Drag ${p.name} until the stairs or the outer walls sit on top of each other. ${this._measuredPlan(p) && this._measuredPlan(ref) ? "Both floors are measured, so one metre is equally long on both." : "Measure both floors to match their scale exactly."}`;
    const aligned = !!(p.align && "x" in p.align);
    const split = d.measured && d.scaleOpen;
    const handles = split ? ["tl", "tr", "bl", "br"].map((c) => `<i class="sch ${c}" data-sch="1"></i>`).join("") : "";
    const nm = (id) => (this.plans.find((x) => x.id === id) || {}).name || "";
    const why = this._propScaleWhy(d);
    const tb = (q, icon, label, title) => `<button class="btn" data-act="alturn" data-q="${q}" ${this.s.turning ? "disabled" : ""} title="${title}"><ha-icon icon="${icon}"></ha-icon>${label}</button>`;
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="mdi:layers-triple-outline"></ha-icon></span><span class="ast"><h2>Align ${esc(p.name)}</h2><small>Line up with ${esc(ref.name)} \xB7 drag until the stairs or outer walls match</small></span>${this._tip("align", ["Align floors", tipTxt])}<button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      <div class="shstat">${aligned ? this._stat("ok", `Aligned with ${ref.name}`) : this._stat("warn", "Not aligned yet (centred)")}</div>
      ${split ? '<div class="alsplit"><div class="alleft">' : ""}
      <div class="frstage alstage" id="alstage" style="--ar:${d.aspect}">
        <img class="alref" src="${esc(this._imgSrc(ref) || "")}" alt="" style="${rect(0, 0, 100, 100)}" draggable="false">
        <div class="alimgw" data-alimg="1" style="${rect(d.x, d.y, d.w, d.h)}"><img class="alimg" src="${esc(this._imgSrc(p) || "")}" alt="" draggable="false">${handles}</div>
      </div>
      <div class="stcard alctl">${this._scaleSizeRow(d)}
      <div class="alrow"><small class="fhelp">Drag the picture \xB7 arrow keys move it a little</small><span style="flex:1"></span>${tb(3, "mdi:rotate-left-variant", "90\xB0", "Turn this floor a quarter to the left, with everything placed on it")}${tb(1, "mdi:rotate-right-variant", "90\xB0", "Turn this floor a quarter to the right, with everything placed on it")}<button class="btn" data-act="alcentre" title="Back to the middle of ${esc(ref.name)}"><ha-icon icon="mdi:restore"></ha-icon>Reset to centre</button></div></div>
      ${split ? `</div>${this._propScaleHtml(d, nm)}</div>` : ""}
      <div class="acts">${why ? `<span class="alhint">${esc(why)}</span>` : ""}<button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="alsave" ${why ? `disabled title="${esc(why)}"` : ""}>Save</button></div>`, split ? 1040 : 820);
  },
  _alNat(p, ref) {
    const mp = this._mpp(p);
    const mr = this._mpp(ref);
    const ar = p.height / p.width * (ref.width / ref.height);
    if (mp && mr) {
      const w = p.width * mp / (ref.width * mr) * 100;
      return { w, h: w * ar };
    }
    const af = p.width / p.height;
    const an = ref.width / ref.height;
    return af > an ? { w: 100, h: 100 * an / af } : { w: 100 * af / an, h: 100 };
  },
  _mpp(p) {
    if (!p || !p.width || !p.height) return null;
    const refs = p.refs || [];
    const r = refs.find((x) => x.dir !== "v") || refs[0];
    if (!r) return null;
    const px = Math.hypot((r.bx - r.ax) * p.width / 100, (r.by - r.ay) * p.height / 100);
    return px > 0 && r.length > 0 ? r.length / px : null;
  },
  _rbVacuums() {
    return Object.keys(this._hass && this._hass.states || {}).filter((e) => e.startsWith("vacuum.") || e.startsWith("lawn_mower.")).sort();
  },
  _rbPaceName(p) {
    const rb = Object.keys(p && p.robots || {});
    const m = rb.filter((e) => e.startsWith("lawn_mower.")).length;
    if (!m) return "Cleaning frequency";
    return m === rb.length ? "Mowing frequency" : "Cleaning &amp; mowing frequency";
  },
  _rbIcon(eid) {
    return String(eid).startsWith("lawn_mower.") ? "mdi:robot-mower" : "mdi:robot-vacuum";
  },
  _rbSources(eid) {
    const obj = String(eid || "").split(".")[1] || "";
    const ents = this._hass.entities || {};
    const dev = (e) => (ents[e] || {}).device_id;
    const ownPic = (st) => /^image\./.test(st.entity_id) && !!dev(eid) && dev(st.entity_id) === dev(eid);
    const list = Object.values(this._hass.states).filter((st) => /^(camera|image|sensor|vacuum|lawn_mower)\./.test(st.entity_id) && st.attributes && (st.attributes.vacuum_position || st.attributes.robot_position || st.attributes.calibration_points) || ownPic(st)).map((st) => st.entity_id);
    const mine = (e) => Number(!!dev(eid) && dev(e) === dev(eid));
    return list.sort((a, b) => mine(b) - mine(a) || Number(b.includes(obj)) - Number(a.includes(obj)) || a.localeCompare(b));
  },
  _rbPicOp(d) {
    return Math.max(0, Math.min(100, Number((d || this.s.dialog || {}).op ?? 40)));
  },
  _rbPaceHtml(d) {
    const w = this.work || {};
    const hidden = new Set(w.hidden_rooms || []);
    const rooms = Object.keys(w.shapes || {}).filter((a) => !hidden.has(a) && (w.shapes[a] || []).length >= 3);
    const opts = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30];
    const every = (n) => Number(n) === 0 ? "never due" : `every ${Number(n) === 1 ? "day" : `${n} days`}`;
    const sel = (id, v, withDef) => `<select data-rbpace="${esc(id)}">${withDef ? `<option value="" ${v == null ? "selected" : ""}>Use floor default (${d.paceDef != null ? every(d.paceDef) : "not set"})</option>` : ""}${opts.map((n) => `<option value="${n}" ${Number(v) === n ? "selected" : ""}>Every ${n === 1 ? "day" : `${n} days`}</option>`).join("")}<option value="0" ${v != null && Number(v) === 0 ? "selected" : ""}>Never due</option></select>`;
    const icon = (a) => (this.areaById.get(a) || {}).icon || "mdi:texture-box";
    return `<div class="rbpace2"><p class="fhelp">For every robot on this ${(this._plan() || {}).kind === "view" ? "plan" : "floor"}: a room turns amber in the card's Cleaning view when it is due.</p>
      <div class="rbprow def"><span class="rbpn"><ha-icon icon="mdi:home-outline"></ha-icon>Floor default</span>${sel("*", d.paceDef, false)}</div>
      ${rooms.map((a) => `<div class="rbprow"><span class="rbpn"><ha-icon icon="${esc(icon(a))}" style="color:${this._roomCol(a)}"></ha-icon>${esc(this._areaName(a))}</span>${sel(a, d.pace[a], true)}</div>`).join("")}
      ${rooms.length ? "" : `<p class="fhelp">Draw the room shapes in Mark rooms to set a frequency per room.</p>`}</div>`;
  },
  _rbRatio() {
    const p = this._plan();
    return p && p.width && p.height ? p.width / p.height : 1.6;
  },
  _rbData(d) {
    this._rbRe = this._rbRe || (() => {
      const dd = this.s.dialog;
      if (!dd || dd.type !== "robot") return;
      if (!dd.picW) this._rbPic(dd);
      if (!dd.m) {
        this._rbAuto(dd);
        this._render();
        return;
      }
      const draw = this.shadowRoot && this.shadowRoot.getElementById("rbdraw");
      if (draw) draw.innerHTML = this._rbDraw(dd, this._rbData(dd));
    });
    return window.__dfcRobot.read(this._hass, d.eid, { source: d.source }, this._rbRe);
  },
  _rbName(e) {
    return ((this._hass.states[e] || {}).attributes || {}).friendly_name || e;
  },
  _robotDialog(plan, eid) {
    eid = eid || Object.keys(plan.robots || {})[0] || null;
    const cfg = eid && (plan.robots || {})[eid] || {};
    const d = { type: "robot", plan: plan.id, eid, source: cfg.source || (eid ? this._rbSources(eid)[0] : "") || "", m: cfg.m ? [...cfg.m] : null, seg: null, msg: cfg.m ? "" : eid ? "Reading the robot\u2026" : "", op: Number.isFinite(cfg.op) ? cfg.op : 40, pace: { ...plan.pace || {} }, paceDef: plan.pace_default ?? 7 };
    if (!eid) return d;
    this._rbPic(d);
    const done = () => {
      if (this.s.dialog !== d) return;
      if (!d.m) this._rbAuto(d);
      this._render();
    };
    this._hass.callWS({ type: "config/entity_registry/get", entity_id: eid }).then((e) => {
      const map = ((e && e.options || {}).vacuum || {}).area_mapping || {};
      const seg = {};
      for (const [area, segs] of Object.entries(map)) for (const sg of segs || []) seg[String(sg)] = area;
      d.seg = Object.keys(seg).length ? seg : null;
      done();
    }).catch(done);
    return d;
  },
  _rbPic(d) {
    d.picW = 0;
    const data = this._rbData(d);
    if (!data.pic || data.calib.length < 3) return;
    const im = new Image();
    im.onload = () => {
      [d.picW, d.picH] = data.svg ? [data.svg[2], data.svg[3]] : [im.naturalWidth, im.naturalHeight];
      if (d.guess && !this._rbData(d).rooms.length) this._rbFit(d);
      d.guess = false;
      const draw = this.s.dialog === d && this.shadowRoot.getElementById("rbdraw");
      if (draw) draw.innerHTML = this._rbDraw(d, this._rbData(d));
    };
    im.src = data.pic;
  },
  _rbPlanPt(area) {
    const sh = ((this.work || {}).shapes || {})[area];
    if (sh && sh.length >= 3) {
      const xs = sh.map((q) => q[0]);
      const ys = sh.map((q) => q[1]);
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
    }
    const an = ((this.work || {}).anchors || {})[area];
    return an ? { x: an.x, y: an.y } : null;
  },
  _rbAuto(d) {
    const R = window.__dfcRobot;
    const data = this._rbData(d);
    const ratio = this._rbRatio();
    const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9α-ω]/g, "");
    const nameOf = (a) => (this.areaById.get(a) || {}).name || a;
    const areas = [... new Set([...Object.keys((this.work || {}).anchors || {}), ...Object.keys((this.work || {}).shapes || {})])];
    const pairs = [];
    const used =  new Set();
    for (const r of data.rooms) {
      let area = d.seg && d.seg[r.id];
      const n = norm(r.name);
      if (!area && n) area = areas.find((a) => norm(nameOf(a)) === n) || (n.length >= 4 ? areas.find((a) => {
        const m = norm(nameOf(a));
        return m.length >= 4 && (m.includes(n) || n.includes(m));
      }) : null);
      if (!area || used.has(area) || !areas.includes(area)) continue;
      const pp = this._rbPlanPt(area);
      if (!pp) continue;
      used.add(area);
      pairs.push({ r: { x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 }, p: pp, name: nameOf(area) });
    }
    const fit = R.fit2(pairs, ratio);
    if (fit) {
      d.m = fit.m;
      const k = fit.sx / fit.sy;
      const sq = Math.abs(k - 1) > 0.015 ? ` Your plan is drawn ${Math.round(Math.abs(1 - k) * 100)}% ${k < 1 ? "narrower" : "wider"} than the robot measures it: allowed for.` : "";
      d.msg = `Matched ${pairs.length} rooms (${pairs.map((q) => q.name).join(", ")}).${sq} Check it, then fine-tune by hand if needed.`;
      return;
    }
    if (!d.m) {
      d.m = this._rbBox(data, ratio);
      d.guess = !d.picW;
      if (d.m && d.picW && !data.rooms.length) this._rbFit(d);
    }
    if (!d.m) d.msg = "No position or rooms from this map entity yet. Choose another map, or wait until the robot reports one.";
    else if (!data.rooms.length) d.msg = "This map has no rooms: drag it into place, then stretch and turn it.";
    else d.msg = `Couldn't match enough rooms (${pairs.length} found, 2 needed). ${d.seg ? "" : "Map the robot's rooms to areas in its settings (Map vacuum segments to areas), or "}line it up by hand.`;
  },
  _rbPts(d, data) {
    return [...data.rooms.flatMap((r) => [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y0 }, { x: r.x1, y: r.y1 }, { x: r.x0, y: r.y1 }]), data.dock, data.pos, ...data.lines.flat(), ...this._rbPicPts(d, data)].filter(Boolean);
  },
  _rbPicPts(d, data) {
    if (!d || !d.picW || data.calib.length < 3) return [];
    const [q1, q2, q3] = data.calib;
    const det = (q2.r.x - q1.r.x) * (q3.r.y - q1.r.y) - (q3.r.x - q1.r.x) * (q2.r.y - q1.r.y);
    if (Math.abs(det) < 1e-9) return [];
    const solve = (k) => {
      const b2 = q2.p[k] - q1.p[k];
      const b3 = q3.p[k] - q1.p[k];
      const a2 = (b2 * (q3.r.y - q1.r.y) - b3 * (q2.r.y - q1.r.y)) / det;
      const b4 = ((q2.r.x - q1.r.x) * b3 - (q3.r.x - q1.r.x) * b2) / det;
      return [a2, b4, q1.p[k] - a2 * q1.r.x - b4 * q1.r.y];
    };
    const [a, b, c] = solve("x");
    const [e, f, g] = solve("y");
    const id = a * f - b * e;
    if (Math.abs(id) < 1e-12) return [];
    const inv = (u, v) => ({ x: (f * (u - c) - b * (v - g)) / id, y: (a * (v - g) - e * (u - c)) / id });
    return [inv(0, 0), inv(d.picW, 0), inv(d.picW, d.picH), inv(0, d.picH)];
  },
  _rbFit(d) {
    const f = this._rbFrame(d, this._rbData(d));
    if (!f || !d.m) return;
    const w = f.x1 - f.x0;
    const h = f.y1 - f.y0;
    if (!(w > 0 || h > 0)) return;
    const k = Math.min(w > 0 ? 90 / w : Infinity, h > 0 ? 90 / h : Infinity);
    const cx = (f.x0 + f.x1) / 2;
    const cy = (f.y0 + f.y1) / 2;
    const m = d.m;
    d.m = [m[0] * k, m[1] * k, (m[2] - cx) * k + 50, m[3] * k, m[4] * k, (m[5] - cy) * k + 50];
  },
  _rbBox(data, ratio) {
    const pts = [...data.rooms.flatMap((r) => [{ x: r.x0, y: r.y0 }, { x: r.x1, y: r.y1 }]), data.dock, data.pos, ...data.lines.flat()].filter(Boolean);
    if (!pts.length) return null;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const c = data.calib;
    const fy = c.length >= 2 && Math.abs(c[1].r.y - c[0].r.y) + Math.abs(c[2] ? c[2].r.y - c[0].r.y : 0) > 0 ? Math.sign(((c[2] || c[1]).p.y - c[0].p.y) * ((c[2] || c[1]).r.y - c[0].r.y)) || -1 : -1;
    const k = x1 - x0 < 1e-6 && y1 - y0 < 1e-6 ? 0.01 : Math.min(x1 - x0 > 1e-6 ? 80 / (x1 - x0) : Infinity, y1 - y0 > 1e-6 ? 80 / ((y1 - y0) * ratio) : Infinity);
    const ky = fy * k * ratio;
    return [k, 0, 50 - k * (x0 + x1) / 2, 0, ky, 50 - ky * (y0 + y1) / 2];
  },
  _rbFrame(d, data) {
    const all = this._rbPts(d, data);
    if (!all.length || !d.m) return null;
    const q = all.map((p) => window.__dfcRobot.apply(d.m, p));
    const xs = q.map((p) => p.x);
    const ys = q.map((p) => p.y);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  },
  _rbOp(d, op, val) {
    if (!d.m) return;
    if (op === "fit") return this._rbFit(d);
    const ratio = this._rbRatio();
    const f = this._rbFrame(d, this._rbData(d)) || { x0: 50, y0: 50, x1: 50, y1: 50 };
    const c = [(f.x0 + f.x1) / 2 * ratio, (f.y0 + f.y1) / 2];
    const M = [d.m[0] * ratio, d.m[1] * ratio, d.m[2] * ratio, d.m[3], d.m[4], d.m[5]];
    const t = val * Math.PI / 180;
    const L = op === "rot" ? [Math.cos(t), -Math.sin(t), Math.sin(t), Math.cos(t)] : [-1, 0, 0, 1];
    const ap = (u, v) => [L[0] * u + L[1] * v, L[2] * u + L[3] * v];
    const [a0, a3] = ap(M[0], M[3]);
    const [a1, a4] = ap(M[1], M[4]);
    const [tx, ty] = ap(M[2] - c[0], M[5] - c[1]);
    d.m = [a0 / ratio, a1 / ratio, (tx + c[0]) / ratio, a3, a4, ty + c[1]];
  },
  _rbDraw(d, data) {
    if (!d.m) return "";
    const A = (p) => window.__dfcRobot.apply(d.m, p);
    const f = (v) => v.toFixed(2);
    let img = "";
    if (d.picW && data.calib.length >= 3) {
      const [q1, q2, q3] = data.calib;
      const det = (q2.r.x - q1.r.x) * (q3.r.y - q1.r.y) - (q3.r.x - q1.r.x) * (q2.r.y - q1.r.y);
      const solve = (k) => {
        const b2 = q2.p[k] - q1.p[k];
        const b3 = q3.p[k] - q1.p[k];
        const a = (b2 * (q3.r.y - q1.r.y) - b3 * (q2.r.y - q1.r.y)) / det;
        const b = ((q2.r.x - q1.r.x) * b3 - (q3.r.x - q1.r.x) * b2) / det;
        return [a, b, q1.p[k] - a * q1.r.x - b * q1.r.y];
      };
      if (Math.abs(det) > 1e-9) {
        const [c0, c1, c2] = solve("x");
        const [c3, c4, c5] = solve("y");
        const id = c0 * c4 - c1 * c3;
        if (Math.abs(id) > 1e-12) {
          const i0 = c4 / id;
          const i1 = -c1 / id;
          const i3 = -c3 / id;
          const i4 = c0 / id;
          const i2 = -(i0 * c2 + i1 * c5);
          const i5 = -(i3 * c2 + i4 * c5);
          const m = d.m;
          const T = [m[0] * i0 + m[1] * i3, m[0] * i1 + m[1] * i4, m[0] * i2 + m[1] * i5 + m[2], m[3] * i0 + m[4] * i3, m[3] * i1 + m[4] * i4, m[3] * i2 + m[4] * i5 + m[5]];
          img = `<image href="${esc(data.pic)}" width="${d.picW}" height="${d.picH}" preserveAspectRatio="none" opacity="${this._rbPicOp(d) / 100}" transform="matrix(${T[0]} ${T[3]} ${T[1]} ${T[4]} ${T[2]} ${T[5]})"></image>`;
        }
      }
    }
    let svg = "";
    let html = "";
    for (const r of data.rooms) {
      const c = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map(([x, y]) => A({ x, y }));
      svg += `<polygon points="${c.map((q) => `${f(q.x)},${f(q.y)}`).join(" ")}"></polygon>`;
      const m = A({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 });
      const nm = r.name && r.name !== r.id ? `${r.name} \xB7 ${r.id}` : `Room ${r.id}`;
      html += `<span class="rbname" style="left:${f(m.x)}%;top:${f(m.y)}%">${esc(nm)}</span>`;
    }
    for (const line of data.lines) {
      const step = Math.max(1, Math.ceil(line.length / 800));
      svg += `<polyline points="${line.filter((_p, i) => i % step === 0).map(A).map((q) => `${f(q.x)},${f(q.y)}`).join(" ")}"></polyline>`;
    }
    if (data.dock) {
      const q = A(data.dock);
      html += `<span class="rbdot dock" style="left:${f(q.x)}%;top:${f(q.y)}%" title="Dock">\u26A1</span>`;
    }
    if (data.pos) {
      const q = A(data.pos);
      html += `<span class="rbdot bot" style="left:${f(q.x)}%;top:${f(q.y)}%" title="Robot"></span>`;
    }
    const fr = this._rbFrame(d, data);
    if (fr) {
      const mx = (fr.x0 + fr.x1) / 2;
      const my = (fr.y0 + fr.y1) / 2;
      html += `<div class="rbframe" style="left:${f(fr.x0)}%;top:${f(fr.y0)}%;width:${f(fr.x1 - fr.x0)}%;height:${f(fr.y1 - fr.y0)}%"></div>`;
      const hs = { nw: [fr.x0, fr.y0], n: [mx, fr.y0], ne: [fr.x1, fr.y0], e: [fr.x1, my], se: [fr.x1, fr.y1], s: [mx, fr.y1], sw: [fr.x0, fr.y1], w: [fr.x0, my] };
      for (const [h, [x, y]] of Object.entries(hs)) html += `<i class="rbh ${h.length === 2 ? "c" : "e"}" data-h="${h}" style="left:${f(x)}%;top:${f(y)}%;cursor:${h}-resize" title="${h.length === 2 ? "Drag to resize" : "Drag to stretch or squeeze"}"></i>`;
    }
    return `<svg class="rbsvg" viewBox="0 0 100 100" preserveAspectRatio="none">${img}${svg}</svg>${html}`;
  },
  _robotHtml(d, wrap) {
    const p = this._plan();
    if (!p) return "";
    const robots = p.robots || {};
    const onPlan = Object.keys(robots);
    if (d.eid && !onPlan.includes(d.eid)) onPlan.push(d.eid);
    const others = this._rbVacuums().filter((e) => !onPlan.includes(e));
    const chips = onPlan.map((e) => `<button class="rbchip ${e === d.eid ? "on" : ""}" data-act="rbpick" data-eid="${esc(e)}"><ha-icon icon="${this._rbIcon(e)}"></ha-icon><span>${esc(this._rbName(e))}${robots[e] && robots[e].m ? this._stat("ok", "Aligned") : this._stat("warn", "Not aligned")}</span></button>`).join("");
    const add = others.length ? `<span class="rbaddw"><button class="btn" data-act="rbaddtog" aria-expanded="${!!d.addOpen}"><ha-icon icon="mdi:plus"></ha-icon>Add robot</button>${d.addOpen ? `<span class="rbaddl" role="menu">${others.map((e) => `<button class="asrow" role="menuitem" data-act="rbaddpick" data-eid="${esc(e)}"><span class="asi"><ha-icon icon="${this._rbIcon(e)}"></ha-icon></span><span class="ast"><b>${esc(this._rbName(e))}</b></span></button>`).join("")}</span>` : ""}</span>` : "";
    const tipTxt = "Robot vacuums and robot lawn mowers. The card shows each robot where it really is while it cleans or mows, with its path. This needs an integration that reports the robot's position on its own map: for vacuums Xiaomi Cloud Map Extractor, Dreame Vacuum, Roborock Custom Map, Valetudo (MQTT), AnyVac, Ecovacs (Home Assistant's own integration: its map picture)\u2026; for a mower, any integration that does the same. A mower that only reports GPS (latitude and longitude) can't be lined up here yet: that comes with a map as the site plan's background. Auto-align lines the robot's map up when its rooms or areas match yours. By hand: drag the map into place, drag the sides of its frame to stretch or squeeze it, drag a corner to resize it, and use the buttons to turn or mirror it.";
    const tab = this.s.rbTab === "pace" && d.eid ? "pace" : "align";
    const head = `<div class="inchd"><span class="asi big"><ha-icon icon="mdi:robot-outline"></ha-icon></span><span class="ast"><h2>Robots</h2><small>${esc(p.name)} \xB7 Cleaning overlay</small></span>${this._tip("robot", ["Robots", tipTxt])}<button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>`;
    const bar = `<div class="rbbar">${chips}${add}</div>`;
    if (!d.eid) {
      const none = this._rbVacuums().length ? "No robot on this plan yet. Add one to line its map up with your plan." : "There is no robot vacuum or lawn mower in Home Assistant.";
      return wrap(`${head}${bar}<p class="rbempty">${onPlan.length ? "Choose a robot above." : none}</p><div class="acts"><button class="btn" data-act="closedlg">Close</button></div>`, 880);
    }
    const tabs = `<div class="steps rbtabs" role="tablist"><button role="tab" class="step ${tab === "align" ? "on" : ""}" aria-selected="${tab === "align"}" data-act="rbtab" data-v="align">Map alignment</button><button role="tab" class="step ${tab === "pace" ? "on" : ""}" aria-selected="${tab === "pace"}" data-act="rbtab" data-v="pace">${this._rbPaceName(p)}</button></div>`;
    const foot = `<div class="acts">${robots[d.eid] ? `<button class="btn danger" data-act="rbdel" style="margin-right:auto">Remove from plan</button>` : ""}<button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="rbsave">Save</button></div>`;
    if (tab === "pace") return wrap(`${head}${tabs}${this._rbPaceHtml(d)}${foot}`, 880);
    const data = this._rbData(d);
    const srcs = this._rbSources(d.eid);
    if (d.source && !srcs.includes(d.source)) srcs.unshift(d.source);
    const btn = (op, v, label, title) => `<button class="btn" data-act="rbop" data-op="${op}" data-v="${v}" title="${title}" ${d.m ? "" : "disabled"}>${label}</button>`;
    const aligned = !!(robots[d.eid] && robots[d.eid].m);
    return wrap(`${head}${tabs}${bar}
      <div class="rbrow"><label class="f">Robot map entity<select id="rbsrc">${srcs.length ? srcs.map((e) => `<option value="${esc(e)}" ${e === d.source ? "selected" : ""}>${esc(this._rbName(e))}</option>`).join("") : `<option value="">No map entity found</option>`}</select></label></div>
      <div class="shstat">${aligned ? this._stat("ok", "Map aligned with the floorplan") : this._stat("warn", "Not aligned yet: Auto-align, or line it up by hand")}</div>
      <div class="frstage rbstage" id="rbstage" style="--ar:${this._rbRatio()}"><img src="${esc(this._imgSrc(p) || "")}" alt="" style="left:0;top:0;width:100%;height:100%" draggable="false"><div id="rbdraw">${this._rbDraw(d, data)}</div></div>
      ${d.msg ? `<div class="frvals"><span>${esc(d.msg)}</span></div>` : ""}
      ${!d.source ? `<p class="rbp">No map: the robot can still be saved. Place it on the plan in the Editor; the card shows it there, and its rooms count as cleaned when you start them from the card (vacuum.clean_area).</p>` : !data.dock ? `<p class="rbp">The map shows no dock: place the robot on the plan in the Editor, and that spot is its dock.</p>` : ""}
      <div class="rbmain"><button class="btn primary" data-act="rbauto" ${data.rooms.length ? "" : 'disabled title="The robot reports no rooms"'}><ha-icon icon="mdi:auto-fix"></ha-icon>Auto-align from rooms</button>${btn("fit", 0, '<ha-icon icon="mdi:fit-to-screen-outline"></ha-icon>Fit to plan', "Make the whole map fit inside your plan")}</div>
      <div class="aisec"><button class="aisech" data-act="aisec" data-k="manual" aria-expanded="${!!d.manual}"><ha-icon icon="mdi:tune-variant"></ha-icon><span class="ast"><b>Manual alignment</b><small>Turn, nudge or mirror the robot's map \xB7 drag it on the plan</small></span><span class="${d.manual ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>
        ${d.manual ? `<div class="aisecb"><div class="rbtools">${btn("rot", -90, '<ha-icon icon="mdi:rotate-left-variant"></ha-icon>90\xB0', "Turn left")}${btn("rot", -1, '<ha-icon icon="mdi:rotate-left-variant"></ha-icon>1\xB0', "Turn a little left")}${btn("rot", 1, '<ha-icon icon="mdi:rotate-right-variant"></ha-icon>1\xB0', "Turn a little right")}${btn("rot", 90, '<ha-icon icon="mdi:rotate-right-variant"></ha-icon>90\xB0', "Turn right")}${btn("flip", 0, '<ha-icon icon="mdi:flip-horizontal"></ha-icon>Mirror', "Mirror")}</div>
        ${data.pic && data.calib.length >= 3 ? `<label class="rbpic2"><span>Map overlay opacity</span><input type="range" id="rbpicop" min="0" max="100" step="5" value="${this._rbPicOp(d)}"></label>` : ""}</div>` : ""}</div>
      <div class="fnote safe"><ha-icon icon="mdi:shield-check-outline"></ha-icon>The robot's original map is never modified.</div>
      ${foot}`, 880);
  },
  _frameDialog(plan) {
    const f = plan.frame || {};
    const v = (k) => Number(f[k]) || 0;
    return { type: "frame", t: v("t"), r: v("r"), b: v("b"), l: v("l"), linked: v("t") === v("r") && v("r") === v("b") && v("b") === v("l") };
  },
  _frameGeom(d) {
    const k = 0.6;
    return { x1: 20 - d.l * k, x2: 80 + d.r * k, y1: 20 - d.t * k, y2: 80 + d.b * k };
  },
  _frameHtml(d, wrap) {
    const p = this._plan();
    const ratio = p && p.width && p.height ? p.width / p.height : 1.6;
    const g = this._frameGeom(d);
    const v = (k) => `${d[k] > 0 ? "+" : ""}${Math.round(d[k])} %`;
    const lab = (k, st) => `<span class="frlab" data-frlab="${k}" style="${st}">${v(k)}</span>`;
    const inp = (k, name) => `<label class="f">${name} (%)<input type="number" data-frin="${k}" value="${Math.round(d[k])}" min="-45" max="33" step="1"></label>`;
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="mdi:crop-free"></ha-icon></span><span class="ast"><h2>${p && p.kind === "floor" ? "Frame the house" : "Frame the plan"}</h2><small>Space around the plan on the dashboard cards</small></span>${this._tip("frame", ["Frame the plan", "Drag the dashed lines: outwards adds space around the plan (room for labels and buttons), inwards trims empty margin. Every dashboard card uses this frame unless it sets its own."])}<button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      <div class="frstage" id="frstage" style="--ar:${ratio}">
        <img src="${esc(this._imgSrc(p) || "")}" alt="" style="left:20%;top:20%;width:60%;height:60%" draggable="false">
        <div class="frbox" style="left:${g.x1}%;top:${g.y1}%;width:${g.x2 - g.x1}%;height:${g.y2 - g.y1}%"></div>
        <div class="frl v" data-frl="l" style="left:${g.x1}%" title="Left"></div><div class="frl v" data-frl="r" style="left:${g.x2}%" title="Right"></div>
        <div class="frl h" data-frl="t" style="top:${g.y1}%" title="Top"></div><div class="frl h" data-frl="b" style="top:${g.y2}%" title="Bottom"></div>
        ${lab("t", `left:50%;top:${g.y1}%`)}${lab("b", `left:50%;top:${g.y2}%`)}${lab("l", `left:${g.x1}%;top:50%`)}${lab("r", `left:${g.x2}%;top:50%`)}
      </div>
      <div class="fsec"><div class="fsh"><ha-icon icon="mdi:crop-free"></ha-icon><b>Canvas margins</b><span style="flex:1"></span><button class="link" data-act="frreset">Reset</button></div>
        <div class="frgrid"><div class="frins">${inp("t", "Top")}${inp("r", "Right")}${inp("b", "Bottom")}${inp("l", "Left")}</div></div>
        <div class="frfoot"><label class="chk"><input type="checkbox" data-act="frlink" ${d.linked ? "checked" : ""}> Same on all four sides</label><small class="fhelp">+ adds space \xB7 \u2212 trims empty margin</small></div>
        <div class="fnote safe"><ha-icon icon="mdi:shield-check-outline"></ha-icon>Device and room positions remain unchanged.</div></div>
      <div class="acts"><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="frsave">Save frame</button></div>`, 760);
  },
  _frShow(d, skip = "") {
    const stage = this.shadowRoot.getElementById("frstage");
    if (!stage) return;
    const g = this._frameGeom(d);
    const q = (sel) => stage.querySelector(sel);
    q('[data-frl="l"]').style.left = `${g.x1}%`;
    q('[data-frl="r"]').style.left = `${g.x2}%`;
    q('[data-frl="t"]').style.top = `${g.y1}%`;
    q('[data-frl="b"]').style.top = `${g.y2}%`;
    Object.assign(q(".frbox").style, { left: `${g.x1}%`, top: `${g.y1}%`, width: `${g.x2 - g.x1}%`, height: `${g.y2 - g.y1}%` });
    const pos = { t: [50, g.y1], b: [50, g.y2], l: [g.x1, 50], r: [g.x2, 50] };
    for (const k of ["t", "r", "b", "l"]) {
      const lb = q(`[data-frlab="${k}"]`);
      if (lb) {
        Object.assign(lb.style, { left: `${pos[k][0]}%`, top: `${pos[k][1]}%` });
        lb.textContent = `${d[k] > 0 ? "+" : ""}${Math.round(d[k])} %`;
      }
      const inp = this.shadowRoot.querySelector(`[data-frin="${k}"]`);
      if (inp && k !== skip) inp.value = Math.round(d[k]);
    }
  },
  _frDown(e) {
    if (e.target.closest && e.target.closest(".dzctl")) return;
    const rs = e.target.closest && e.target.closest("#rbstage");
    if (rs && this.s.dialog && this.s.dialog.type === "robot" && this.s.dialog.m) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const d2 = this.s.dialog;
      const r = this._dzRect(rs);
      const draw = rs.querySelector("#rbdraw");
      const data = this._rbData(d2);
      const h = e.target.dataset && e.target.dataset.h || "";
      const fr = this._rbFrame(d2, data);
      const m0 = [...d2.m];
      const [sx0, sy0] = [e.clientX, e.clientY];
      const move2 = (ev) => {
        if (this._dzPinch) return;
        const dx = (ev.clientX - sx0) / r.width * 100;
        const dy = (ev.clientY - sy0) / r.height * 100;
        if (!h || !fr) {
          d2.m = [m0[0], m0[1], m0[2] + dx, m0[3], m0[4], m0[5] + dy];
        } else {
          let [ax, ay, fx, fy] = [0, 0, 1, 1];
          const w = fr.x1 - fr.x0 || 1;
          const hh = fr.y1 - fr.y0 || 1;
          if (h.includes("e")) [ax, fx] = [fr.x0, (w + dx) / w];
          if (h.includes("w")) [ax, fx] = [fr.x1, (w - dx) / w];
          if (h.includes("s")) [ay, fy] = [fr.y0, (hh + dy) / hh];
          if (h.includes("n")) [ay, fy] = [fr.y1, (hh - dy) / hh];
          if (h.length === 2) fx = fy = Math.abs(fx - 1) > Math.abs(fy - 1) ? fx : fy;
          fx = Math.max(0.05, fx);
          fy = Math.max(0.05, fy);
          d2.m = [m0[0] * fx, m0[1] * fx, ax + (m0[2] - ax) * fx, m0[3] * fy, m0[4] * fy, ay + (m0[5] - ay) * fy];
        }
        draw.innerHTML = this._rbDraw(d2, data);
      };
      const up2 = () => {
        window.removeEventListener("pointermove", move2);
        window.removeEventListener("pointerup", up2);
      };
      window.addEventListener("pointermove", move2);
      window.addEventListener("pointerup", up2);
      return;
    }
    const hs = e.target.closest && e.target.closest("#housestage");
    if (hs && this.s.dialog && (this.s.dialog.type === "prop" || this.s.dialog.type === "dupreg")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const d2 = this.s.dialog;
      if (d2.type === "prop") this._propRead(d2);
      else if (this.shadowRoot.getElementById("prophname")) d2.hname = this.shadowRoot.getElementById("prophname").value;
      const r = hs.getBoundingClientRect();
      const px = (ev) => [(ev.clientX - r.left) / r.width * 100, (ev.clientY - r.top) / r.height * 100];
      const [x0, y0] = px(e);
      const onBox = e.target.closest("[data-houserect]");
      const hhd = e.target.closest("[data-hhd]");
      if (d2.type === "prop") Object.assign(d2, { hpad: 0, hw0: null, hh0: null });
      const hx0 = d2.hx;
      const hy0 = d2.hy;
      const st0 = d2.type === "prop" && this.plans.find((p) => p.id === d2.site);
      const W = st0 && st0.width || r.width;
      const H = st0 && st0.height || r.height;
      const g0 = { x: d2.hx / 100 * W, y: d2.hy / 100 * H, hw: d2.hw / 200 * W, hh: d2.hh / 200 * H, a: (d2.ha || 0) * Math.PI / 180 };
      const move2 = (ev) => {
        const [x, y] = px(ev);
        if (hhd) {
          const c = hhd.dataset.hhd;
          const sx = c.includes("l") ? -1 : c.includes("r") ? 1 : 0;
          const sy = c.includes("t") ? -1 : c.includes("b") ? 1 : 0;
          const dx = x / 100 * W - g0.x;
          const dy = y / 100 * H - g0.y;
          const lx = dx * Math.cos(g0.a) + dy * Math.sin(g0.a);
          const ly = -dx * Math.sin(g0.a) + dy * Math.cos(g0.a);
          const minW = 0.01 * W;
          const minH = 0.01 * H;
          let cx = 0;
          let cy = 0;
          let hw = g0.hw;
          let hh = g0.hh;
          if (sx) {
            const fix = -sx * g0.hw;
            const edge = sx > 0 ? Math.max(fix + 2 * minW, lx) : Math.min(fix - 2 * minW, lx);
            hw = Math.abs(edge - fix) / 2;
            cx = (edge + fix) / 2;
          }
          if (sy) {
            const fix = -sy * g0.hh;
            const edge = sy > 0 ? Math.max(fix + 2 * minH, ly) : Math.min(fix - 2 * minH, ly);
            hh = Math.abs(edge - fix) / 2;
            cy = (edge + fix) / 2;
          }
          const gx = g0.x + cx * Math.cos(g0.a) - cy * Math.sin(g0.a);
          const gy = g0.y + cx * Math.sin(g0.a) + cy * Math.cos(g0.a);
          Object.assign(d2, { hx: gx / W * 100, hy: gy / H * 100, hw: 2 * hw / W * 100, hh: 2 * hh / H * 100 });
        } else if (onBox) {
          d2.hx = Math.min(100, Math.max(0, hx0 + x - x0));
          d2.hy = Math.min(100, Math.max(0, hy0 + y - y0));
        } else {
          d2.hx = (x0 + x) / 2;
          d2.hy = (y0 + y) / 2;
          d2.hw = Math.abs(x - x0);
          d2.hh = Math.abs(y - y0);
          d2.ha = 0;
        }
        const b = hs.querySelector("[data-houserect]");
        if (b) Object.assign(b.style, { left: `${d2.hx}%`, top: `${d2.hy}%`, width: `${d2.hw}%`, height: `${d2.hh}%`, transform: `translate(-50%,-50%) rotate(${d2.ha}deg)` });
        else this._render();
        if (b && d2.type === "prop") this._propHouseLive(d2);
      };
      const up2 = () => {
        window.removeEventListener("pointermove", move2);
        window.removeEventListener("pointerup", up2);
        this._render();
      };
      window.addEventListener("pointermove", move2);
      window.addEventListener("pointerup", up2);
      return;
    }
    const sch = e.target.closest && e.target.closest("[data-sch]");
    if (sch && this.s.dialog && ["prop", "align"].includes(this.s.dialog.type)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const d2 = this.s.dialog;
      const r = sch.parentElement.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
      const k0 = d2.k || 1;
      const move2 = (ev) => this._propScaleLive(k0 * Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0, false);
      const up2 = () => {
        window.removeEventListener("pointermove", move2);
        window.removeEventListener("pointerup", up2);
        this._render();
      };
      window.addEventListener("pointermove", move2);
      window.addEventListener("pointerup", up2);
      return;
    }
    const si = e.target.closest && e.target.closest("[data-siteimg]");
    if (si && this.s.dialog && this.s.dialog.type === "prop") {
      e.preventDefault();
      e.stopImmediatePropagation();
      const d2 = this.s.dialog;
      const r = this.shadowRoot.getElementById("sitestage").getBoundingClientRect();
      const sx = e.clientX;
      const sy = e.clientY;
      const x0 = d2.x;
      const y0 = d2.y;
      const move2 = (ev) => {
        d2.x = x0 + (ev.clientX - sx) / r.width * 100;
        d2.y = y0 + (ev.clientY - sy) / r.height * 100;
        si.style.left = `${d2.x}%`;
        si.style.top = `${d2.y}%`;
      };
      const up2 = () => {
        window.removeEventListener("pointermove", move2);
        window.removeEventListener("pointerup", up2);
      };
      window.addEventListener("pointermove", move2);
      window.addEventListener("pointerup", up2);
      return;
    }
    const al = e.target.closest && e.target.closest("[data-alimg]");
    if (al && this.s.dialog && this.s.dialog.type === "align") {
      e.preventDefault();
      e.stopImmediatePropagation();
      const d2 = this.s.dialog;
      const stage2 = this.shadowRoot.getElementById("alstage");
      const r = this._dzRect(stage2);
      const sx = e.clientX;
      const sy = e.clientY;
      const x0 = d2.x;
      const y0 = d2.y;
      const W = d2.o.x2 - d2.o.x1;
      const H = d2.o.y2 - d2.o.y1;
      const move2 = (ev) => {
        if (this._dzPinch) return;
        d2.x = x0 + (ev.clientX - sx) / r.width * W;
        d2.y = y0 + (ev.clientY - sy) / r.height * H;
        al.style.left = `${(d2.x - d2.o.x1) / W * 100}%`;
        al.style.top = `${(d2.y - d2.o.y1) / H * 100}%`;
      };
      const up2 = () => {
        window.removeEventListener("pointermove", move2);
        window.removeEventListener("pointerup", up2);
      };
      window.addEventListener("pointermove", move2);
      window.addEventListener("pointerup", up2);
      return;
    }
    const line = e.target.closest && e.target.closest("[data-frl]");
    const stage = line && this.shadowRoot.getElementById("frstage");
    const d = this.s.dialog;
    if (!line || !stage || !d || d.type !== "frame") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const side = line.dataset.frl;
    const move = (ev) => {
      if (this._dzPinch) return;
      const r = this._dzRect(stage);
      const xs = (ev.clientX - r.left) / r.width * 100;
      const ys = (ev.clientY - r.top) / r.height * 100;
      const raw = side === "l" ? (20 - xs) / 0.6 : side === "r" ? (xs - 80) / 0.6 : side === "t" ? (20 - ys) / 0.6 : (ys - 80) / 0.6;
      const v = Math.round(Math.max(-45, Math.min(33, raw)));
      if (d.linked) d.t = d.r = d.b = d.l = v;
      else d[side] = v;
      this._frShow(d);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _sxAvailable() {
    return !!(this._hass && this._hass.services && this._hass.services.sextant);
  },
  _sxCentroid(pts) {
    if (!pts || pts.length < 3) return null;
    let a = 0, cx = 0, cy = 0;
    pts.forEach(([x0, y0], i) => {
      const [x1, y1] = pts[(i + 1) % pts.length];
      const c = x0 * y1 - x1 * y0;
      a += c;
      cx += (x0 + x1) * c;
      cy += (y0 + y1) * c;
    });
    if (Math.abs(a) < 1e-9) return [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length];
    return [cx / (3 * a), cy / (3 * a)];
  },
  _sxFit(pairs) {
    if (pairs.length < 2) return null;
    const n = pairs.length;
    const m = (i, j) => pairs.reduce((t, p) => t + p[i][j], 0) / n;
    const [mx, my, nx, ny] = [m(0, 0), m(0, 1), m(1, 0), m(1, 1)];
    let sxx = 0, sxy = 0, ss = 0;
    for (const [[x, y], [u, v]] of pairs) {
      const [a, b, c, d] = [x - mx, y - my, u - nx, v - ny];
      sxx += a * c + b * d;
      sxy += a * d - b * c;
      ss += a * a + b * b;
    }
    if (ss < 1e-12) return null;
    const k = Math.hypot(sxx, sxy) / ss, th = Math.atan2(sxy, sxx);
    const cs = k * Math.cos(th), sn = k * Math.sin(th);
    const tx = nx - (cs * mx - sn * my), ty = ny - (sn * mx + cs * my);
    return { a: cs, b: -sn, c: sn, d: cs, tx, ty };
  },
  _sxFn(m) {
    return (x, y) => [m.a * x + m.b * y + m.tx, m.c * x + m.d * y + m.ty];
  },
  _sxCloseGaps(rooms, tol) {
    const ids = Object.keys(rooms);
    const minLen = tol / 3, endTol = tol / 6, cos5 = Math.cos(5 * Math.PI / 180);
    const area = (P) => P.reduce((t, a, i) => {
      const b = P[(i + 1) % P.length];
      return t + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2;
    let closed = 0;
    for (let guard = 0; guard < 200; guard++) {
      let best = null;
      for (let ia = 0; ia < ids.length && !best; ia++) {
        const A2 = rooms[ids[ia]], sa = Math.sign(area(A2));
        for (let ib = ia + 1; ib < ids.length && !best; ib++) {
          const B2 = rooms[ids[ib]], sb = Math.sign(area(B2));
          for (let i2 = 0; i2 < A2.length && !best; i2++) {
            const P2 = A2[i2], Q = A2[(i2 + 1) % A2.length];
            const L2 = Math.hypot(Q[0] - P2[0], Q[1] - P2[1]);
            if (L2 < minLen) continue;
            const u2 = [(Q[0] - P2[0]) / L2, (Q[1] - P2[1]) / L2];
            const nA2 = [u2[1] * sa, -u2[0] * sa];
            for (let j2 = 0; j2 < B2.length; j2++) {
              const R2 = B2[j2], S = B2[(j2 + 1) % B2.length];
              const M2 = Math.hypot(S[0] - R2[0], S[1] - R2[1]);
              if (M2 < minLen) continue;
              const v2 = [(S[0] - R2[0]) / M2, (S[1] - R2[1]) / M2];
              if (Math.abs(u2[0] * v2[0] + u2[1] * v2[1]) < cos5) continue;
              const nB2 = [v2[1] * sb, -v2[0] * sb];
              if (nA2[0] * nB2[0] + nA2[1] * nB2[1] > -cos5) continue;
              const t = (X) => (X[0] - P2[0]) * u2[0] + (X[1] - P2[1]) * u2[1];
              const d = (X) => (X[0] - P2[0]) * nA2[0] + (X[1] - P2[1]) * nA2[1];
              const g2 = (d(R2) + d(S)) / 2;
              if (!(g2 > 2e-3 * tol && g2 < tol)) continue;
              if (Math.abs(d(R2) - d(S)) > tol / 3) continue;
              const lo2 = Math.max(0, Math.min(t(R2), t(S))), hi2 = Math.min(L2, Math.max(t(R2), t(S)));
              if (hi2 - lo2 < minLen) continue;
              best = { A: A2, i: i2, P: P2, u: u2, nA: nA2, L: L2, B: B2, j: j2, R: R2, v: v2, nB: nB2, M: M2, g: g2, lo: lo2, hi: hi2 };
            }
          }
        }
      }
      if (!best) break;
      const { A, i, P, u, nA, L, B, j, R, v, nB, M, g, lo, hi } = best;
      const shift = (Pl, k, O, dir, n, len, a, b) => {
        const at = (s, m) => [O[0] + dir[0] * s + n[0] * m, O[1] + dir[1] * s + n[1] * m];
        const pts = [];
        if (a > endTol) pts.push(at(a, 0));
        pts.push(at(a <= endTol ? 0 : a, g / 2), at(b >= len - endTol ? len : b, g / 2));
        if (b < len - endTol) pts.push(at(b, 0));
        const Q = Pl[(k + 1) % Pl.length];
        if (a <= endTol) {
          Pl[k][0] = pts[0][0];
          Pl[k][1] = pts[0][1];
          pts.shift();
        }
        if (b >= len - endTol) {
          const last = pts.pop();
          Q[0] = last[0];
          Q[1] = last[1];
        }
        Pl.splice(k + 1, 0, ...pts);
      };
      const tB = (X) => (X[0] - R[0]) * v[0] + (X[1] - R[1]) * v[1];
      const atA = (s) => [P[0] + u[0] * s, P[1] + u[1] * s];
      const b0 = Math.max(0, Math.min(tB(atA(lo)), tB(atA(hi)))), b1 = Math.min(M, Math.max(tB(atA(lo)), tB(atA(hi))));
      const Pb = [B[j][0], B[j][1]];
      shift(A, i, P.slice(), u, nA, L, lo, hi);
      shift(B, j, Pb, v, nB, M, b0, b1);
      closed++;
    }
    return closed;
  },
  _sxMoved(a, b, tol) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return true;
    return a.some((p, i) => !b[i] || Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) > tol);
  },
  _sxPlan(res, last) {
    const p = this._plan();
    const layout = res && res.layout && Array.isArray(res.layout.floor) ? res.layout : null;
    if (!p || !this.work) return { problem: "No floor open." };
    if (!layout) return { problem: "Sextant has no layout yet. Create a floor in Sextant first (its Edit page), then send." };
    const haFloor = p.floor_id && (this._hass.floors || {})[p.floor_id];
    let fi = layout.floor.findIndex((f) => f && p.floor_id && f.floor_id === p.floor_id);
    if (fi < 0) fi = layout.floor.findIndex((f) => f && [p.name, haFloor && haFloor.name].filter(Boolean).map((x) => String(x).toLowerCase()).includes(String(f.name || "").toLowerCase()));
    if (fi < 0) return { problem: `Sextant has no floor for \u201C${p.name}\u201D. Create it in Sextant first (with its picture), link it to the same Home Assistant floor, then send.` };
    const floor = JSON.parse(JSON.stringify(layout.floor[fi]));
    const W = p.width || 0, H = p.height || 0;
    const shapes = Object.entries(this.work.shapes || {}).map(([aid, sp]) => [aid, dfFlatShape(sp, this._ratio())]).filter(([, sp]) => Array.isArray(sp) && sp.length >= 3);
    const toPx = (q) => [q[0] * W / 100, q[1] * H / 100];
    const zc = (z) => this._sxCentroid((z.cords || []).filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.y)).map((c) => [c.x, c.y]));
    const pairs = [];
    for (const [aid, sp] of shapes) {
      const z = (floor.zones || []).find((zz) => zz && zz.area_id === aid);
      const a = this._sxCentroid(sp.map(toPx)), b = z && zc(z);
      if (a && b) pairs.push([a, b]);
    }
    const sc = this._scale();
    const L = (last && typeof last === "object" ? last : null) || {};
    let fit = L.fit && L.fit.w === W && L.fit.h === H ? L.fit : null;
    let how = fit ? "Lined up as at the last send." : "";
    if (!fit && (fit = this._sxFit(pairs))) how = `Lined up from ${pairs.length} rooms both have.`;
    if (!fit) {
      if (!sc.x || !sc.y || !floor.scale) return { problem: "Can't line this floor up with Sextant's: draw at least two of the same rooms in both (same Home Assistant areas), or measure this floor and set a scale in Sextant." };
      fit = { a: sc.x * floor.scale, b: 0, c: 0, d: sc.y * floor.scale, tx: 0, ty: 0 };
      how = "Placed from the top-left corner at both floors' scales (fewer than two rooms in common): check it in Sextant.";
    }
    fit = { ...fit, w: W, h: H };
    const T = this._sxFn(fit);
    const k = Math.hypot(...[0, 1].map((ax) => T(1, 0)[ax] - T(0, 0)[ax]));
    const mpp = floor.scale > 0 ? 1 / floor.scale : sc.x && k > 0 ? sc.x / k : null;
    const r1 = (v) => Math.round(v * 10) / 10;
    const outl = {};
    for (const [aid, sp] of shapes) outl[aid] = sp.map((q) => T(...toPx(q)));
    const gaps = mpp ? this._sxCloseGaps(outl, 0.3 / mpp) : 0;
    const tol = mpp ? 0.05 / mpp : 0.5;
    const sent = { fit, rooms: {}, proxies: {} };
    const rooms = { added: [], updated: [], unchanged: [] };
    floor.zones = Array.isArray(floor.zones) ? floor.zones : [];
    for (const [aid] of shapes) {
      const name = (this.areaById.get(aid) || {}).name || aid;
      const pts = outl[aid].map(([x, y]) => [r1(x), r1(y)]);
      let z = floor.zones.find((zz) => zz && zz.area_id === aid);
      if (!z) z = floor.zones.find((zz) => zz && !zz.area_id && String(zz.name || "").toLowerCase() === name.toLowerCase());
      const prev = (L.rooms || {})[aid];
      if (z && prev && !this._sxMoved(pts, prev, tol)) {
        rooms.unchanged.push(name);
        sent.rooms[aid] = prev;
        continue;
      }
      sent.rooms[aid] = pts;
      const cords = pts.map(([x, y]) => ({ x, y }));
      if (z) {
        z.cords = cords;
        z.area_id = aid;
        rooms.updated.push(name);
      } else {
        floor.zones.push({ name, area_id: aid, cords });
        rooms.added.push(name);
      }
    }
    const hex = (m) => String(m || "").toLowerCase().replace(/[^0-9a-f]/g, "");
    const proxies = { added: [], updated: [], unchanged: [], elsewhere: [] };
    floor.receivers = Array.isArray(floor.receivers) ? floor.receivers : [];
    for (const [addr, scn] of Object.entries(res.scanners || {})) {
      const a = String(addr).toLowerCase(), ah = hex(addr);
      const d = this.devices.find((x2) => (x2.macs || [x2.mac]).some((m) => m && hex(m) === ah)) || this.devices.find((x2) => scn.name && x2.name === scn.name);
      const pos = d && this.work.positions[d.id];
      if (!pos || pos.approx) continue;
      const name = d && d.name || scn.name || scn.slug;
      const match = (r2) => r2 && (r2.address && hex(r2.address) === ah || scn.slug && r2.entity_id === scn.slug);
      if (layout.floor.some((f, i) => i !== fi && (f.receivers || []).some(match))) {
        proxies.elsewhere.push(name);
        continue;
      }
      const [x, y] = T(...toPx([pos.x, pos.y]));
      const h = this._heightOf(d, pos);
      const now = { x: r1(x), y: r1(y), ...h != null ? { h } : {} };
      const r = floor.receivers.find(match);
      const prev = (L.proxies || {})[ah];
      const same = prev && !this._sxMoved([[now.x, now.y]], [[prev.x, prev.y]], tol) && (prev.h == null && now.h == null || prev.h != null && now.h != null && Math.abs(prev.h - now.h) <= 0.05);
      if (r && same) {
        proxies.unchanged.push(name);
        sent.proxies[ah] = prev;
        continue;
      }
      sent.proxies[ah] = now;
      const cords = { x: now.x, y: now.y };
      if (r) {
        r.cords = cords;
        if (now.h != null) r.height = now.h;
        proxies.updated.push(name);
      } else {
        floor.receivers.push({ entity_id: scn.slug || a, address: a, cords, ...now.h != null ? { height: now.h } : {} });
        proxies.added.push(name);
      }
    }
    const n = rooms.added.length + rooms.updated.length + proxies.added.length + proxies.updated.length;
    const out = { ...layout, floor: layout.floor.map((f, i) => i === fi ? floor : f) };
    return { layout: out, before: layout, floorName: floor.name, rooms, proxies, gaps, sent, n, how };
  },
  async _sxOpen() {
    const p = this._plan();
    this.s.menu = null;
    this.s.dialog = { type: "sextant", busy: true };
    this._render();
    const d = this.s.dialog;
    try {
      await this._flushSave();
      const [res, sy] = await Promise.all([this._hass.callWS({ type: "sextant/layout/get" }), this._ws("sextant_sync").catch(() => ({}))]);
      d.prevSent = (sy && sy.sent || {})[p.id] || null;
      d.plan = this._sxPlan(res, d.prevSent);
      d.backup = sy && sy.backup && sy.backup.plan === p.id ? sy.backup : null;
    } catch (e) {
      d.plan = { problem: `Sextant didn't answer: ${e && e.message || e}` };
    }
    d.busy = false;
    if (this.s.dialog === d) this._render();
  },
  async _sxSend() {
    const d = this.s.dialog;
    if (!d || !d.plan || !d.plan.layout || !d.plan.n || d.busy) return;
    d.busy = true;
    this._render();
    const id = this._plan().id;
    try {
      await this._ws("sextant_sync", { backup: { plan: id, floor: d.plan.floorName, at: Date.now(), layout: d.plan.before, sent: d.prevSent } });
      await this._hass.callWS({ type: "sextant/layout/save", layout: d.plan.layout });
      await this._ws("sextant_sync", { sent: { [id]: d.plan.sent } }).catch(() => null);
      this.s.dialog = null;
      this._toast(`Sent to Sextant: ${d.plan.floorName}`, false);
    } catch (e) {
      d.err = `Sextant refused: ${e && e.message || e}. Nothing was changed.`;
      d.busy = false;
    }
    this._render();
  },
  async _sxUndo() {
    const d = this.s.dialog;
    if (!d || !d.backup || d.busy) return;
    d.busy = true;
    this._render();
    try {
      await this._hass.callWS({ type: "sextant/layout/save", layout: d.backup.layout });
      await this._ws("sextant_sync", { backup: null, sent: { [d.backup.plan]: d.backup.sent || null } });
      this.s.dialog = null;
      this._toast("Sextant's layout is back as it was before the last send", false);
    } catch (e) {
      d.err = `Sextant refused the undo: ${e && e.message || e}`;
      d.busy = false;
    }
    this._render();
  },
  _sextantHtml(dlg, wrap) {
    const p = this._plan();
    const head = `<h2>Send to Sextant</h2><p>Rooms and Bluetooth proxies of <b>${esc(p ? p.name : "")}</b> go into Sextant's layout. Nothing in Sextant is removed, and its layout is kept before every send.</p>`;
    if (dlg.busy && !dlg.plan) return wrap(`${head}<p>Asking Sextant\u2026</p>`, 520);
    const P = dlg.plan || {};
    const list = (t, xs) => xs && xs.length ? `<li><b>${xs.length}</b> ${t}<small> \xB7 ${xs.map(esc).join(", ")}</small></li>` : "";
    const body = P.problem ? `<div class="box">${esc(P.problem)}</div>` : `<p>Into Sextant's floor <b>${esc(P.floorName)}</b>:</p><ul style="margin:4px 0 8px;padding-left:20px;line-height:1.5">
        ${list("rooms new", P.rooms.added)}${list("rooms updated", P.rooms.updated)}${list("proxies new", P.proxies.added)}${list("proxies updated", P.proxies.updated)}
        ${P.gaps ? `<li>Closed <b>${P.gaps}</b> small gap${P.gaps === 1 ? "" : "s"} between rooms (under 30 cm; your plan stays as drawn)</li>` : ""}
        ${list("rooms unchanged since the last send", P.rooms.unchanged)}${list("proxies unchanged since the last send (moved 5 cm or less)", P.proxies.unchanged)}
        ${list("proxies left alone (on another Sextant floor)", P.proxies.elsewhere)}
        ${P.n ? "" : `<li>Nothing to send: ${P.rooms.unchanged.length + P.proxies.unchanged.length ? "everything is as last sent." : "draw room shapes or place Bluetooth proxies first."}</li>`}</ul>
        <p style="opacity:.75;font-size:13px;margin:0">${esc(P.how)}</p>`;
    const bk = dlg.backup ? `<p style="font-size:13px;margin:10px 0 0">Last send: ${esc(new Date(dlg.backup.at).toLocaleString())}. <b>Undo last send</b> puts Sextant's layout back as it was before it.</p>` : "";
    const canSend = P.layout && P.n > 0;
    return wrap(`${head}${body}${bk}<div class="err" id="formerr">${esc(dlg.err || "")}</div>
      <div class="acts">${dlg.backup ? `<button class="btn" data-act="sxundo" ${dlg.busy ? "disabled" : ""}>Undo last send</button>` : ""}<button class="btn" data-act="closedlg">Close</button>${canSend ? `<button class="btn primary" data-act="sxsend" ${dlg.busy ? "disabled" : ""}>Send</button>` : ""}</div>`, 560);
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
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
    const lc = lightCss(s.color);
    const fill = lc ? `fill="${lc}" fill-opacity="${cls === "sel" ? ".28" : ".14"}"` : `fill="rgba(245,158,11,${cls === "sel" ? ".14" : ".06"})"`;
    const st = cls === "sel" ? `${fill} stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"` : `${fill} stroke="#f59e0b" stroke-width="1.2" stroke-dasharray="3 4" opacity=".7"`;
    const ve = `vector-effect="non-scaling-stroke"`;
    if (s.type === "none") return "";
    if (s.type === "xmas") {
      const X = window.__dfcXmas;
      const pts = ["rings", "spiral", "scatter"].includes(s.lay) ? null : s.pts || [];
      const guide = ["rings", "spiral", "scatter"].includes(s.lay) ? `<ellipse cx="${s.x * 10}" cy="${s.y * 10}" rx="${(Number(s.r) || 5) * 10}" ry="${(Number(s.r) || 5) * R * 10}" fill="none" stroke="#f59e0b" stroke-width="${cls === "sel" ? 1.5 : 1}" stroke-dasharray="4 4" ${ve} opacity=".7"/>` : `<polyline points="${pts.map((q) => `${q[0] * 10},${q[1] * 10}`).join(" ")}" fill="none" stroke="#f59e0b" stroke-width="${cls === "sel" ? 1.5 : 1}" stroke-dasharray="4 4" ${ve} opacity=".7"/>`;
      return X ? guide : guide;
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
      const a = (s.a ?? 90) * Math.PI / 180;
      const rx = s.r * 10;
      const ry = s.r * R * 10;
      const p0 = [s.x * 10 + Math.cos(a - Math.PI / 2) * rx, s.y * 10 + Math.sin(a - Math.PI / 2) * ry];
      const p1 = [s.x * 10 + Math.cos(a + Math.PI / 2) * rx, s.y * 10 + Math.sin(a + Math.PI / 2) * ry];
      return `<path d="M${p0[0]},${p0[1]} A${rx},${ry} 0 0 1 ${p1[0]},${p1[1]} Z" ${st} ${ve}/>`;
    }
    return `<ellipse cx="${s.x * 10}" cy="${s.y * 10}" rx="${s.r * 10}" ry="${s.r * R * 10}" ${st} ${ve}/>`;
  },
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
        out += `<defs><radialGradient id="lglow"><stop offset="0" stop-color="rgb(255,196,120)" stop-opacity=".95"/><stop offset=".55" stop-color="rgb(255,180,90)" stop-opacity=".45"/><stop offset="1" stop-color="rgb(255,170,80)" stop-opacity="0"/></radialGradient></defs><rect x="0" y="0" width="1000" height="1000" fill="rgba(10,16,38,.72)"/>`;
        for (const id of lights) {
          const sh = this._shape(id, this._lampMode(id));
          if (!sh || ["none", "screen", "drum", "line", "xmas"].includes(sh.type)) continue;
          const ells = sh.type === "strip" ? [0, 1, 2, 3, 4].map((i) => ({ x: sh.x + (sh.x2 - sh.x) * i / 4, y: sh.y + (sh.y2 - sh.y) * i / 4, rx: sh.r, ry: sh.r * R })) : sh.type === "panel" ? [{ x: sh.x, y: sh.y, rx: sh.w * 0.8, ry: sh.h * 0.8 }] : sh.type === "wall" ? [{ x: sh.x + Math.cos((sh.a ?? 90) * Math.PI / 180) * sh.r * 0.45, y: sh.y + Math.sin((sh.a ?? 90) * Math.PI / 180) * sh.r * 0.45 * R, rx: sh.r * 0.9, ry: sh.r * 0.9 * R }] : [{ x: sh.x, y: sh.y, rx: sh.r, ry: sh.r * R }];
          for (const e of ells) out += `<ellipse cx="${e.x * 10}" cy="${e.y * 10}" rx="${e.rx * 10}" ry="${e.ry * 10}" fill="url(#lglow)" style="mix-blend-mode:screen"/>`;
        }
      }
    }
    const X = window.__dfcXmas;
    const lDev = this._layer("devices");
    if (X && lDev !== "off") {
      const R = this._ratio();
      let bulbs = "";
      let xi = 0;
      for (const id of lights) {
        const sh = this._shape(id, this._lampMode(id));
        if (sh && sh.type === "xmas") bulbs += X.svg(sh, R, { on: true, rooms: X.rooms(this.work.shapes, sh), realW: this._realW(), pxw: (this._vpW || 800) * (s.z || 1) / 100, id: `e${xi++}` });
      }
      if (bulbs) out += `<g class="xmas ${lDev === "full" ? "" : "fade"}" transform="scale(10)"><style>${X.css}</style>${bulbs}</g>`;
    }
    if (this._nightOn()) night += `<svg class="lwork" data-x="0" data-y="0" data-w="100" data-h="100" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${this._workSvg()}</svg>`;
    return night + (out ? `<svg class="lfx" data-x="0" data-y="0" data-w="100" data-h="100" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${out}</svg>` : "");
  },
  _nightCard(N, lights, R) {
    const shapes = this.work.shapes || {};
    const areas = Object.fromEntries(Object.entries(shapes).filter(([, v]) => Array.isArray(v) && v.length >= 3).map(([k2, v]) => [k2, { shape: v }]));
    const pa = (P) => Math.abs(P.reduce((t, p, i) => t + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0)) / 2;
    const groups = {};
    const pools = [];
    for (const id of lights) {
      const sh = this._shape(id, this._lampMode(id));
      if (!sh || ["none", "screen", "drum", "line", "xmas"].includes(sh.type)) continue;
      const d = this.byId.get(this._lightLead(id)) || this.byId.get(id) || {};
      const aid = d.area_id || d.of && (this.byId.get(d.of) || {}).area_id || null;
      const under = Object.keys(areas).filter((k2) => N.inPoly(sh.x, sh.y, areas[k2].shape)).sort((x, y) => pa(areas[x].shape) - pa(areas[y].shape))[0] || null;
      const start = d.of && !d.area_id && under ? under : aid && areas[aid] ? aid : under;
      if (start && !(start in groups)) groups[start] = N.group(areas, start);
      pools.push({ rgb: N.rgb(sh.color) || "255,190,110", b: 1, ell: N.ell(sh.x, sh.y, sh, R), shapes: start ? groups[start] : null });
    }
    const k = Math.max(0, Math.min(100, Number(N.def.strength ?? 70))) / 100;
    const base = `rgba(10,16,38,${(0.86 * k).toFixed(3)})`;
    const rooms = Object.keys(this.work.anchors || {}).concat(Object.keys(areas));
    const all = rooms.length && rooms.every((r) => areas[r]);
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
  _shapeHandles(s) {
    if (!s || s.type === "none") return "";
    const c = ["bulb", "spot", "strip", "panel", "wall"].includes(s.type) || s.type === "xmas" && ["rings", "spiral", "scatter"].includes(s.lay) ? `<span class="lhd lc" data-lh="c" data-x="${s.x}" data-y="${s.y}" title="Drag: where the light is"></span>` : "";
    return c + this._shapeHandles0(s);
  },
  _shapeHandles0(s) {
    const R = this._ratio();
    if (s.type === "xmas" && !["rings", "spiral", "scatter"].includes(s.lay)) return (s.pts || []).map((q, i) => `<span class="lhd" data-lh="p${i}" data-x="${q[0]}" data-y="${q[1]}" title="Drag: a corner of the Christmas lights"></span>`).join("");
    if (s.type === "strip") return `<span class="lhd" data-lh="end" data-x="${s.x2}" data-y="${s.y2}" title="Drag the end of the strip"></span>`;
    if (s.type === "line") return `<span class="lhd" data-lh="start" data-x="${s.x1}" data-y="${s.y1}" title="Drag: one end of the machine"></span><span class="lhd" data-lh="end" data-x="${s.x2}" data-y="${s.y2}" title="Drag: the other end of the machine"></span>`;
    if (s.type === "screen") return `<span class="lhd" data-lh="start" data-x="${s.x1}" data-y="${s.y1}" title="Drag: one end of the screen"></span><span class="lhd" data-lh="end" data-x="${s.x2}" data-y="${s.y2}" title="Drag: the other end of the screen"></span>`;
    if (s.type === "panel") return `<span class="lhd" data-lh="corner" data-x="${s.x + s.w / 2}" data-y="${s.y + s.h / 2}" title="Drag to size the panel"></span>`;
    if (s.type === "wall") {
      const a = (s.a ?? 90) * Math.PI / 180;
      return `<span class="lhd" data-lh="wall" data-x="${s.x + Math.cos(a) * s.r}" data-y="${s.y + Math.sin(a) * s.r * R}" title="Drag: size and direction"></span>`;
    }
    return `<span class="lhd" data-lh="r" data-x="${s.x + s.r}" data-y="${s.y}" title="Drag to size the light"></span>`;
  },
  _xmasHtml(s) {
    const chips = (act, cur, opts) => `<div class="lchips">${opts.map(([k, l]) => `<button class="${cur === k ? "on" : ""}" data-act="${act}" data-v="${k}">${l}</button>`).join("")}</div>`;
    const lay = s.lay || "line";
    const bulb = s.bulb || "multi";
    const cm = window.__dfcXmas ? window.__dfcXmas.cm(s) : Number(s.cm) || 3;
    const gl = window.__dfcXmas && window.__dfcXmas.glow ? window.__dfcXmas.glow(s) : cm * 3.2;
    return `<div style="display:flex;flex-direction:column;gap:6px">
      ${chips("xlay", lay, [["line", "Line"], ["scatter", "Scattered (a tree)"], ["spiral", "Spiral"], ["rings", "Rings"]])}
      ${lay === "line" ? `<div class="iacts"><button class="btn" data-act="xpt" data-v="add">+ Add a corner</button><button class="btn" data-act="xpt" data-v="del" ${(s.pts || []).length > 2 ? "" : "disabled"}>\u2212 Remove the last corner</button></div>` : ""}
      <span style="font-size:12px"><b>Bulbs</b></span>${chips("xbulb", bulb, [["multi", "Multicolour"], ["white", "White"], ["own", "The light's colour"]])}
      ${bulb === "white" ? `<label class="fl"><span style="font-size:12px"><b>White: warm \u2194 cool</b> <span style="color:var(--df-sec)">${Number(s.k) || 2700} K \xB7 ${(Number(s.k) || 2700) < 3300 ? "warm" : (Number(s.k) || 2700) < 4800 ? "neutral" : "cool"}</span></span><input type="range" id="xmask" min="2200" max="6500" step="100" value="${Number(s.k) || 2700}" aria-label="White, warm to cool"></label>` : ""}
      <label class="fl"><span style="font-size:12px"><b>Bulb size</b> <span style="color:var(--df-sec)">${cm.toFixed(1)} cm${this._realW() ? "" : " (the plan isn't measured: counted as 12 m wide)"}</span></span><input type="range" id="xmascm" min="0.5" max="8" step="0.5" value="${cm}" aria-label="Bulb size in centimetres"></label>
      <label class="fl"><span style="font-size:12px"><b>Glow around each bulb</b> <span style="color:var(--df-sec)">${gl.toFixed(0)} cm, in the bulb's own colour</span></span><input type="range" id="xmasgl" min="${cm}" max="50" step="1" value="${gl}" aria-label="Glow around each bulb in centimetres"></label>
      <span style="font-size:12px"><b>Effect</b></span>${chips("xfx", s.fx || "twinkle", [["steady", "Steady"], ["twinkle", "Twinkle"], ["chase", "Chase"], ["flash", "Flash"]])}
      ${(s.fx || "twinkle") === "steady" ? "" : chips("xsp", s.sp || "normal", [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]])}
      <div style="font-size:12px;color:var(--df-sec)">${lay === "line" ? "Drag the orange handles along the railing, window or wall; add corners where it turns." : lay === "scatter" ? "Bulbs scattered through the tree as seen from above: brightest at the top (the centre), smaller and fainter deeper in the branches. Drag the centre onto the tree and the outer handle to its size." : lay === "spiral" ? "One string winding round the tree from its top outwards. Drag the centre onto the tree and the outer handle to its size." : "Drag the centre onto the wreath or tree and the outer handle to its size; more rings appear as it grows."} The card lights the bulbs while the light or plug is on; when it is off they show dark, or not at all if its marker hides when off.</div></div>`;
  },
  _lightColourHtml(s) {
    const col = s.color || "auto";
    const k = col.startsWith("k:") ? Number(col.slice(2)) : 3e3;
    const hex = /^#[0-9a-f]{6}$/i.test(col) ? col : "#ffd27f";
    const mode = col.startsWith("k:") ? "k" : col.startsWith("#") ? "hex" : "auto";
    return `<div class="fl"><span class="rowl">Colour</span><div class="iseg"><button class="${mode === "auto" ? "on" : ""}" data-act="lightauto" title="Use the real colour of smart lights. Plain lights glow warm white.">Auto</button><button class="${mode === "k" ? "on" : ""}" data-act="lightcol" data-v="k:${k}" title="Warm to cool white">Warm\u2013cool</button><button class="${mode === "hex" ? "on" : ""}" data-act="lightcol" data-v="${hex}">Custom</button></div>
      ${mode === "k" ? `<div class="lclr"><input type="range" id="lightk" min="2200" max="6500" step="100" value="${k}" class="on" aria-label="Warm to cool white" title="Pick a white: warm \u2194 cool"><span>${k} K</span></div>` : ""}
      ${mode === "hex" ? `<div class="lclr"><input type="color" id="lighthex" value="${hex}" class="on" aria-label="Custom colour" title="Pick any colour"><span>${esc(hex)}</span></div>` : ""}</div>`;
  },
  _lightSectionHtml(d) {
    if (!this.work.positions[d.id] || !this._isLight(d.id)) return "";
    const s = this._shape(d.id);
    const W = this._realW();
    const v = (pct) => W ? (pct * W / 100).toFixed(1) : pct.toFixed(1);
    const u = W ? "m" : "% of the plan";
    const appl = !this._isTv(d.id) && this._glowKind(d.id);
    if (appl) {
      const kinds = [["washer", "Washer"], ["dryer", "Dryer"], ["dishwasher", "Dishwasher"], ["none_appl", "Something else"]];
      const shapes = [["drum", "Drum"], ["line", "Line"], ["none", "None"]];
      const lead2 = this._bondLeader(d.id);
      const setBy = (this.work.positions[lead2] || {}).as;
      const glow = s.type === "drum" || s.type === "line";
      const help = appl === "none_appl" ? "No machine glow. It shows like any other device." : `${s.type === "drum" ? "Put the marker on the machine's drum in your plan and drag the handle to its size. " : s.type === "line" ? "Drag the two handles to the ends of the machine (e.g. under the kitchen counter). " : "No glow; it still shows its status on tap. "}${glow ? "On the card (Live), it glows while it works: aqua for water, warm for drying, green when finished. Tap shows its status, never the plug." : ""}${this._bondOf(d.id) ? " Readings come from the whole bond (plug power, door, status)." : " Tip: bond its plug and door sensor with it."}`;
      return `<div class="lsec"><div class="lh">\u{1FAE7} Machine glow on the plan<small>${setBy ? "set by you" : "recognised"}</small></div>
        <div class="lchips">${kinds.map(([k, l]) => `<button class="${appl === k ? "on" : ""}" data-act="applas" data-as="${k}">${l}</button>`).join("")}</div>
        ${appl === "none_appl" ? "" : `<div class="lchips">${shapes.map(([k, l]) => `<button class="${s.type === k ? "on" : ""}" data-act="lighttype" data-type="${k}">${l}</button>`).join("")}</div>`}
        <div style="font-size:12px;color:var(--df-sec)">${help.trim()}</div></div>`;
    }
    if (this._isTv(d.id)) {
      const on = s.type === "screen";
      return `<div class="lsec"><div class="lh">\u{1F4FA} TV glow on the plan<small>${s.auto ? "automatic" : "set by you"}</small></div>
        <div class="lchips"><button class="${on ? "on" : ""}" data-act="lighttype" data-type="screen">Screen</button><button class="${!on ? "on" : ""}" data-act="lighttype" data-type="none">None</button></div>
        ${on ? `<div class="lsz"><label>Reach <input id="lightr" inputmode="decimal" value="${v(s.r)}"></label>${u}<label>Spread <input id="lighta" inputmode="numeric" value="${Math.round(s.a ?? 20)}"></label>\xB0</div>` : ""}
        <div style="font-size:12px;color:var(--df-sec)">${on ? "Drag the two orange handles to the ends of the screen, along the wall; the TV marker can sit anywhere. While the TV is on, the card shows a soft, slowly changing glow from the screen into the room." : "No glow on the card."}</div></div>`;
    }
    const types = [["bulb", "Bulb"], ["spot", "Spot"], ["strip", "Strip"], ["panel", "Panel"], ["wall", "Wall lamp"], ["xmas", "\u{1F384} Christmas lights"], ["none", "None"]];
    let size = "";
    if (s.type === "panel") size = `<label>Width <input id="lightw" inputmode="decimal" value="${v(s.w)}"></label><label>Height <input id="lighth" inputmode="decimal" value="${v(s.h / this._ratio())}"></label>${u}`;
    else if (s.type !== "none" && s.type !== "xmas") size = `<label>${s.type === "strip" ? "Glow width" : "Radius"} <input id="lightr" inputmode="decimal" value="${v(s.r)}"></label>${u}`;
    const bd = this._bondOf(d.id);
    const lampsOf = bd ? bd[1].filter((m) => this.work.positions[m]) : [];
    const lead = this._lightLead(d.id);
    const mName = (m) => (this.byId.get(m) || {}).name || m;
    const bondRow = bd && lampsOf.length > 1 ? `<div class="lchips">${this._tip("lamps")}<button class="${this._lampMode(d.id) ? "" : "on"}" data-act="bondlights" data-v="">One light for the whole bond</button><button class="${this._lampMode(d.id) ? "on" : ""}" data-act="bondlights" data-v="lamp">One light per lamp</button></div>
        ${this._lampMode(d.id) ? `<div class="lchips">${lampsOf.map((m) => {
      const t = (this.work.positions[m].light || {}).type;
      return `<button class="${m === lead ? "on" : ""}" data-act="lampof" data-m="${esc(m)}">${esc(mName(m))}: ${esc(t ? (types.find((x) => x[0] === t) || [t, t])[1] : "Bulb")}</button>`;
    }).join("")}</div>` : ""}` : "";
    return `<div class="lsec"><div class="lh">\u{1F4A1} Light on the plan<small>${s.auto ? "automatic" : "set by you"}</small></div>${bondRow}
      <label class="fl"><span class="rowl">Light type ${this._tip("light")}</span><select data-act="lighttypes">${types.map(([k, l]) => `<option value="${k}" ${s.type === k ? "selected" : ""}>${l.replace("\u{1F384} ", "")}${s.auto && s.type === k ? " (automatic)" : ""}</option>`).join("")}</select></label>
      ${size ? `<div class="lsz">${size}</div>` : ""}
      ${s.type === "xmas" ? this._xmasHtml(s) : s.type === "none" ? "" : this._lightColourHtml(s)}
      <div style="font-size:12px;color:var(--df-sec)">${s.type === "none" ? "No light pool on the card." : `Drag the orange handle on the plan. ${this._tip("pool")}`}${this._bondOf(d.id) ? this._lampMode(d.id) ? " Each lamp has its own light; it glows while that lamp is on." : " One light for the whole bond." : ""}</div></div>`;
  },
  _extraCtlHtml() {
    if (this.s.tool !== "place") return "";
    return `<button class="ovbtn ${this.s.nightPrev ? "on" : ""}" data-act="nightprev" aria-pressed="${!!this.s.nightPrev}" title="Day / night: see it at night, all lights as if on" aria-label="Day / night">${SVG.moon}</button>`;
  },
  _lightSvg() {
    if (!this.work) return "";
    const s = this.s;
    const lights = Object.keys(this.work.positions).filter((id) => this.byId.get(id) && !this.skipped.has(id) && (this._bondLeader(id) === id || this._lampMode(id)) && this._isLight(id));
    let out = "";
    const selLead = s.sel && this.work.positions[s.sel] && this._isLight(s.sel) ? this._lightLead(s.sel) : null;
    const mates = selLead && this._lampMode(s.sel) ? (this._bondOf(s.sel) || [null, []])[1].filter((m) => m !== selLead && this.work.positions[m]) : [];
    if (s.layers.lightshapes === true && s.tool === "place") {
      for (const id of lights) if (id !== selLead && !mates.includes(id)) out += this._shapeSvg(this._shape(id, this._lampMode(id)), "");
    }
    for (const m of mates) out += this._shapeSvg(this._shape(m, true), "");
    if (selLead) out += this._shapeSvg(this._shape(selLead, true), "sel");
    if (s.sel && this.work.positions[s.sel] && this._climateEnt(s.sel) && this._canCool(this._climateEnt(s.sel))) out += this._airSvg(this._air(s.sel), true);
    for (const id of Object.keys(this.work.positions)) {
      const g = this._openGeo(id);
      if (!g) continue;
      const o = g.geo;
      const sel = id === s.sel || g.base && g.base === s.sel;
      const col = this._openAs(id) === "shutter" ? "#ffffff" : "#26c6da";
      let ox = 0, oy = 0;
      if (g.merged) continue;
      if (g.side) {
        const W = (this._vpW || 800) * (s.z || 1), H = (this._vpH || 500) * (s.z || 1);
        const dx = (o.x2 - o.x1) * W / 100, dy = (o.y2 - o.y1) * H / 100;
        const L = Math.hypot(dx, dy) || 1;
        ox = -dy / L * 9 * g.side * 100 / W;
        oy = dx / L * 9 * g.side * 100 / H;
      }
      out += `<line x1="${(o.x1 + ox) * 10}" y1="${(o.y1 + oy) * 10}" x2="${(o.x2 + ox) * 10}" y2="${(o.y2 + oy) * 10}" stroke="${col}" stroke-opacity="${sel ? 0.95 : 0.45}" stroke-width="${sel ? 6 : 4}" stroke-linecap="round" vector-effect="non-scaling-stroke"${sel ? "" : ' stroke-dasharray="8 6"'}/>`;
    }
    return out;
  },
  _tip(key, custom = null) {
    const T = custom ? [custom[0], custom[1], ""] : {
      ...TIP_TEXT,
      autobond: ["Bonded automatically", "This device is connected through the other one, comes from the same integration, has no network of its own and its name starts with the other's name or model. Unbond it if you want them separate.", "bonds"],
      phantom: ["Phantom", "One combined value from devices anywhere in your home, shown like a device: average temperature, any window open, motion anywhere. Its devices stay where they are.", "phantoms"],
      stack: ["Same spot", "Devices on the same spot stay separate devices. Bond them only if they are one thing (like bulbs in one lamp): drag one onto the other.", "bonds"]
    }[key];
    if (!T) return "";
    const extra = key === "rooms" ? this._connGuideHtml(true) : key === "devsugg" ? this._identExampleHtml() : "";
    const on = this.s.itip === key;
    if (on && !this._ipop) this._ipop = `<span class="ipop ${(T[1] || "").length > 400 ? "long" : extra ? "wide" : ""}" role="note"><b>${esc(T[0])}</b><span class="ipb">${esc(T[1])}</span>${T[2] ? ` <a href="${DOCS}together/${T[2]}" target="_blank" rel="noopener">Learn more</a>` : ""}${extra}<button class="x" data-act="itip" data-key="${key}" aria-label="Close">\u2715</button></span>`;
    return `<span class="itipw"><button class="itip ${on ? "on" : ""}" data-act="itip" data-key="${key}" aria-label="What is ${esc(T[0])}?" aria-expanded="${on}">i</button></span>`;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _bondMeta(bid) {
    return (this.work && this.work.bond_meta || {})[bid] || {};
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
  _pl(d) {
    const pos = this.work && this.work.positions && this.work.positions[d.id];
    return pos && pos.label || d.name;
  },
  _bondName(b) {
    const meta = this._bondMeta(b[0]);
    if (meta.name) return meta.name;
    const names = b[1].filter((m) => this.work.positions[m]).map((m) => (this.byId.get(m) || {}).name || m);
    const p = this._commonPrefix(names).replace(/[\s\-_·.,]+$/, "").trim();
    return p.length >= 3 ? `${p} \xD7${names.length}` : names[0] || "Bond";
  },
  _bondMeaning(ids) {
    const doms = ids.map((m) => {
      const d = this.byId.get(m);
      const e = d && (this.mainEntity[d.id] || d.main_entity);
      return e ? e.split(".")[0] : "";
    });
    const dcs = ids.map((m) => {
      const d = this.byId.get(m);
      const e = d && (this.mainEntity[d.id] || d.main_entity);
      const so = e && this._hass && this._hass.states[e];
      return so && so.attributes.device_class || "";
    });
    if (doms.every((x) => ["light", "switch", "fan", "media_player", "cover", "valve"].includes(x))) {
      const ents = ids.map((m) => {
        const d = this.byId.get(m);
        return d && (this.mainEntity[d.id] || d.main_entity);
      }).filter(Boolean);
      const on = ents.filter((e) => {
        const so = this._hass && this._hass.states[e];
        return so && ["on", "open", "opening", "playing"].includes(so.state);
      }).length;
      return `Switched together on the card \xB7 shows how many are on (now ${on} of ${ents.length})`;
    }
    if (dcs.every((x) => ["motion", "occupancy", "presence"].includes(x))) return "Detected if any of them detects";
    if (dcs.every((x) => ["door", "window", "opening", "garage_door"].includes(x))) return "Open if any of them is open";
    if (dcs.every((x) => ["temperature", "humidity"].includes(x))) return "One value: the average (the card can show lowest, highest or one)";
    return "One marker on the card; tap follows the primary device chosen above";
  },
  _bondPrimary(b, ids) {
    const p = this._bondMeta(b[0]).primary;
    return ids.includes(p) ? p : ids[0];
  },
  _memberRow(m, actOut, label) {
    const d = this.byId.get(m);
    const v = d ? this._ringVars(d) : { c1: "var(--df-sec)" };
    const ent = d && (this.mainEntity[d.id] || d.main_entity);
    const so = ent && this._hass ? this._hass.states[ent] : null;
    const state = so ? this._hass.formatEntityState ? this._hass.formatEntityState(so) : so.state : "";
    return `<div class="mem"><span class="cring" style="--c1:${v.c1}">${d ? this._iconHtml(d) : "?"}</span><button class="link" data-act="memopen" data-id="${esc(m)}" title="${esc(d ? d.name : m)}">${esc(label)}</button><span class="mst">${esc(state)}</span>${actOut ? `<button class="small" data-act="${actOut}" data-id="${esc(m)}" aria-label="${actOut === "bout" ? `Remove ${esc(d ? d.name : m)} from bond` : `Take ${esc(d ? d.name : m)} out`}" title="${actOut === "bout" ? "Remove from bond" : "Take out"}">${SVG.close}</button>` : ""}</div>`;
  },
  _bondMemberRow(b, ids) {
    const lead = this.byId.get(ids[0]);
    const meta = this._bondMeta(b[0]);
    const v = lead ? this._ringVars(lead) : { c1: "var(--df-sec)" };
    const sts = ids.map((m) => {
      const d = this.byId.get(m);
      const e = d && (this.mainEntity[d.id] || d.main_entity);
      return e && this._hass ? this._hass.states[e] : null;
    }).filter(Boolean);
    const live = sts.filter((x) => !["unavailable", "unknown"].includes(x.state));
    const on = live.filter((x) => ["on", "open", "playing", "home"].includes(x.state)).length;
    const state = !sts.length ? "" : !live.length ? "Unavailable" : on === 0 ? "Off" : on === sts.length ? "On" : `${on} of ${sts.length} on`;
    const name = this._bondName(b);
    const icon = meta.icon ? `<ha-icon icon="${esc(meta.icon)}"></ha-icon>` : lead ? this._iconHtml(lead) : SVG.link;
    return `<div class="mem"><span class="cring" style="--c1:${v.c1}">${icon}</span><button class="link" data-act="selid" data-id="${esc(ids[0])}" title="${esc(name)}">${esc(name)}</button><span class="bcount" style="margin-left:6px">\xD7${ids.length}</span><span class="mst">${esc(state)}</span><button class="small" data-act="phoutbond" data-id="${esc(b[0])}" aria-label="Take ${esc(name)} out" title="Take out">${SVG.close}</button></div>`;
  },
  _apartHtml(ids, short) {
    const s = this.s;
    const rows = ids.map((m, i) => {
      const pos = this.work.positions[m] || {};
      if (s.placingBox === m) return `<div class="aprow">Click on the plan where <b>${esc(short[i])}</b> really is \xB7 <button class="link" data-act="boxcancel">Cancel</button></div>`;
      if (pos.box) return `<div class="aprow">\u{1F4CD} <b>${esc(short[i])}</b> has its own spot \xB7 <button class="link" data-act="boxdel" data-id="${esc(m)}">Back on the bond's marker</button></div>`;
      return `<div class="aprow"><button class="link" data-act="boxadd" data-id="${esc(m)}">Place ${esc(short[i])} apart</button></div>`;
    }).join("");
    return `<div class="irow"><span class="rowl">Own spot ${this._tip("bondapart", ["Place apart", "A member placed apart gets its own marker in the Network and Health overlays, where it really is, joined to the bond by a dashed line. Everywhere else the bond stays one marker."])}</span></div>${rows}`;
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
    const chips = conns + (st === "approx" ? `<span class="ichipw">${this._stat("warn", "Approximate")}${this._tip("approx")}</span>` : this._stat("ok", "Confirmed"));
    const head = this._ihead({
      icon: meta.icon ? `<ha-icon icon="${esc(meta.icon)}"></ha-icon>` : lead ? this._iconHtml(lead) : SVG.link,
      name: `<input class="nmin" id="bondname" data-bond="${esc(b[0])}" value="${esc(this._bondName(b))}" aria-label="Bond name" maxlength="60">`,
      sub: meta.same_device ? `<span class="bh">Same device \xB7 ${ids.length} entries in Home Assistant</span>` : `<span class="bh"><span class="bcount">\xD7${ids.length}</span>${ids.length} linked devices \xB7 1 marker on the plan ${this._tip("bond")}</span>`,
      chips,
      what: lead ? this._whatHtml(lead, `bond:${b[0]}`) : "",
      primary: st === "approx" ? [`<button class="btn primary" data-act="confirm">Confirm position</button>`] : [],
      quick: [`<button class="btn" data-act="locate" data-id="${esc(ids[0])}">${SVG.locate}Locate</button>`]
    });
    const secs = [];
    secs.push(this._isec("bond", {
      title: "Bonded devices",
      sum: `${ids.length} devices \xB7 tap opens ${short[ids.indexOf(this._bondPrimary(b, ids))] || ""}`,
      icon: "mdi:link-variant",
      def: true,
      body: () => `<label class="fl"><span>Primary device ${this._tip("bondprim", ["Primary device", "A tap on the bond's marker opens this device (More info, its card). Switched-together lamps, motion, doors and averages still use all members."])}</span><select id="bondprimary">${ids.map((m, i) => `<option value="${esc(m)}" ${m === this._bondPrimary(b, ids) ? "selected" : ""}>${esc(short[i])}</option>`).join("")}</select></label>
        <div class="irow"><span class="rowl">Members ${this._tip("bondtap", ["Bonded devices", this._bondMeaning(ids)])}</span></div>
        <div class="mems">${ids.map((m, i) => this._memberRow(m, ids.length > 2 ? "bout" : null, short[i])).join("")}</div>
        <div style="font-size:12px;color:var(--df-sec)">${ids.length > 2 ? "Drag a device onto this marker to add it. \u2715 takes one out of the bond; it stays on the plan, on the same spot. The others stay bonded." : "Drag a device onto this marker to add it. To split the two, use Unbond below; both stay on the plan, on the same spot."}</div>
        ${this._apartHtml(ids, short)}`
    }));
    secs.push(this._secPos(bd, st, bp));
    secs.push(this._secBody(bd, bp, true, this._secEffects(lead || { id: ids[0] }, true)));
    const foot = this._ifoot([`<button class="btn" data-act="unbondall">Unbond\u2026</button>`], [`<button class="btn danger" data-act="remove">Remove from plan\u2026</button>`]);
    return `<div class="details insp bondcard">${head}<div class="ibody">${secs.join("")}</div>${foot}</div>`;
  },
  _phUsesHtml(pid, ph, m) {
    const d = this.byId.get(m);
    if (!d || d.loose) return "";
    const cands = (d.entities || []).filter((e) => ["sensor", "binary_sensor", "climate"].includes(e.domain));
    if (cands.length < 2) return "";
    const uses = (ph.uses || {})[m] || [];
    const open = this.s.phUses === m;
    const label = uses.length ? `${uses.length} of ${cands.length}` : "All readings";
    const list = open ? `<div class="uses">${cands.map((e) => `<label class="chk"><input type="checkbox" data-act="phuse" data-ph="${esc(pid)}" data-m="${esc(m)}" data-e="${esc(e.entity_id)}" ${!uses.length || uses.includes(e.entity_id) ? "checked" : ""}> ${esc(e.name && e.name !== e.entity_id ? e.name : e.entity_id)} <small>${esc(e.domain)}</small></label>`).join("")}</div>` : "";
    return `<div class="usesrow"><button class="link" data-act="phusesopen" data-id="${esc(m)}">Uses: ${esc(label)} ${open ? "\u25B4" : "\u25BE"}</button>${list}</div>`;
  },
  _phantomCardHtml(pid) {
    const ph = (this.work.phantoms || {})[pid];
    if (!ph) return "";
    const ids = (ph.members || []).filter((m) => this.work.positions[m]);
    const names = ids.map((m) => (this.byId.get(m) || {}).name || m);
    const vsel = ph.value || "average";
    const rows = [];
    const seen =  new Set();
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
      name: `<input class="nmin" id="phname" data-ph="${esc(pid)}" value="${esc(ph.name || "Phantom")}" aria-label="Phantom name" maxlength="60">`,
      sub: `<span class="bh"><span class="bcount ph">${rows.length}</span>Phantom \xB7 combined value ${this._tip("phantom")}</span>`
    });
    const vsum = { average: "average", min: "lowest", max: "highest", one: "one device" }[vsel];
    const secs = [this._isec("ph", {
      title: "Phantom",
      sum: `${rows.length} device${rows.length === 1 ? "" : "s"} \xB7 value: ${vsum}`,
      icon: "dfp:phantom",
      def: true,
      body: () => `${rows.length < 2 ? `<div class="note"><b>Drag devices that are already on the plan onto this phantom.</b> They join it and jump back to their own spot. With 2 or more it's ready: move it wherever you want it shown.</div>` : ""}
        ${ids.length ? `<div style="font-size:12px;font-weight:500">Combined devices</div><div class="mems">${rows.join("")}</div>` : ""}
        <label class="fl"><span>Value on the card (numbers) ${this._tip("phvalue")}</span><select data-act="phvalue"><option value="average" ${vsel === "average" ? "selected" : ""}>Average</option><option value="min" ${vsel === "min" ? "selected" : ""}>Lowest</option><option value="max" ${vsel === "max" ? "selected" : ""}>Highest</option><option value="one" ${vsel === "one" ? "selected" : ""}>One device</option></select></label>
        ${vsel === "one" ? `<label class="fl">Which device<select data-act="phone">${ids.map((m, i) => `<option value="${esc(m)}" ${ph.one === m ? "selected" : ""}>${esc(names[i])}</option>`).join("")}</select></label>` : ""}`
    }), this._secBody({ id: `ph:${pid}` }, ph)];
    return `<div class="details insp phcard">${head}<div class="ibody">${secs.join("")}</div>${this._ifoot([], [`<button class="btn danger" data-act="phdel">Delete phantom</button>`])}</div>`;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _toastHtml() {
    const t = this.s.toast;
    if (!t) return "";
    return `<div class="toast" id="toast" role="status"><span>${esc(t.text)}</span>${t.undo && t.undo.act ? `<button data-act="${esc(t.undo.act)}" data-id="${esc(t.undo.id || "")}" data-q="${t.undo.q || ""}" data-ok="1">Undo</button>` : t.undo ? `<button data-act="toastundo">Undo</button>` : ""}<button data-act="toastclose" aria-label="Dismiss" style="color:#c4c8cd">\u2715</button></div>`;
  },
  _modalHtml() {
    const dlg = this.s.dialog;
    if (!dlg) return "";
    const wrap = (inner, width = 560, wiz = false) => `<div class="modal${wiz ? " wizm" : ""}" data-act="modalbg"><div class="dialog ${wiz ? "wiz" : "stickyacts"}" role="dialog" aria-modal="true" style="max-width:${width}px">${inner}</div></div>`;
    if (dlg.type === "create" || dlg.type === "settings") return `<div class="modal" data-act="modalbg">${this._planFormHtml(dlg.type, false)}</div>`;
    if (dlg.type === "whatplan") return this._setupHtml(true);
    if (dlg.type === "sextant") return this._sextantHtml(dlg, wrap);
    if (dlg.type === "mkhelp") return this._mkHelpHtml();
    const p = this._plan();
    if ((dlg.type === "prop" || dlg.type === "sitedisp") && dlg._snap == null) dlg._snap = this._dlgSig(dlg);
    if (dlg.type === "confirm") {
      return wrap(`<h2>${esc(dlg.title)}</h2><p>${esc(dlg.text)}</p>${dlg.check ? `<label class="pachoice"><input type="checkbox" id="dlgck"><span><b>${esc(dlg.check.label)}</b></span></label>` : ""}
        <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="dlgx">${esc(dlg.no || "Cancel")}</button><button class="btn ${dlg.safe ? "primary" : "danger"}" data-act="${esc(dlg.act)}" data-id="${esc(dlg.id || "")}"${dlg.q ? ` data-q="${dlg.q}"` : ""} data-ok="1">${esc(dlg.ok)}</button></div>`, 440);
    }
    if (dlg.type === "ai") return this._aiHtml(dlg);
    if (dlg.type === "ident") return this._identReviewHtml(wrap);
    if (dlg.type === "delete") {
      const n = p ? Object.keys(p.positions || {}).length : 0;
      const what = p && p.kind === "floor" ? "floor" : "plan";
      const sen = Object.values(this._hass && this._hass.states || {}).find((x) => x.entity_id.startsWith("sensor.") && (x.attributes || {}).plan_id === p.id);
      return wrap(`<h2>Delete \u201C${esc(p.name)}\u201D?</h2><p><b>${esc(p.name)}</b> and its picture are removed from Device Floorplan, with the sensor it made for this ${what}${sen ? ` (<code>${esc(sen.entity_id)}</code>)` : ""}.</p>
        ${n ? `<p>The positions of <b>${n} placed device${n > 1 ? "s" : ""}</b> on this ${what} are lost; the devices stay in Home Assistant and can be placed again.</p>` : ""}<p>Your Home Assistant devices and entities are not touched.</p>
        <div class="acts"><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" style="background:var(--error-color,#b3261e)" data-act="dodelete">Delete ${what}</button></div>`);
    }
    if (dlg.type === "frame") return this._frameHtml(dlg, wrap);
    if (dlg.type === "align") return this._alignHtml(dlg, wrap);
    if (dlg.type === "prop") return this._propHtml(dlg, wrap);
    if (dlg.type === "sitedisp") return this._siteDispHtml(dlg, wrap);
    if (dlg.type === "props") return this.property && this.property.done ? this._propsHtml(wrap) : "";
    if (dlg.type === "propadd") return this._propAddHtml(dlg, wrap);
    if (dlg.type === "dupchoice") return this._dupChoiceHtml(dlg, wrap);
    if (dlg.type === "dupreg") return this._dupRegHtml(dlg, wrap);
    if (dlg.type === "robot") return this._robotHtml(dlg, wrap);
    if (dlg.type === "rename") {
      return wrap(`<h2>Rename</h2><label class="f">Name<input type="text" id="rname" value="${esc(dlg.name ?? p.name)}" maxlength="60"></label><div class="err" id="formerr"></div>
        <div class="acts"><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="dorename">Save</button></div>`, 420);
    }
    if (dlg.type === "hideroom") {
      const a = this.areaById.get(dlg.area);
      const n = dlg.ids.length;
      return wrap(`<h2>Hide ${esc(a ? a.name : "this room")}?</h2><p>${n} device${n > 1 ? "s" : ""} from ${esc(a ? a.name : "this room")} ${n > 1 ? "are" : "is"} already on the plan. Keep ${n > 1 ? "them" : "it"} there, or take ${n > 1 ? "them" : "it"} off the plan too?</p>
        <div class="acts"><button class="btn" data-act="closedlg">Cancel</button><button class="btn" data-act="hideroom" data-keep="1">Keep ${n > 1 ? "them" : "it"}</button><button class="btn primary" data-act="hideroom" data-keep="0">Remove ${n > 1 ? "them" : "it"}</button></div>`, 480);
    }
    if (dlg.type === "bondask") {
      const A = this.byId.get(dlg.a) || { name: "This device" };
      const B = this.byId.get(dlg.b) || { name: "the other device" };
      return `<div class="modal" data-act="modalbg"><div class="dialog bondask" role="dialog" aria-modal="true" style="max-width:480px"><h2>${esc(A.name)} is now on the same spot as ${esc(B.name)}</h2>
        <p>Is it the same device listed twice, several devices that are one thing (like bulbs in one lamp), or just placed close together?</p>
        <div class="acts" style="flex-wrap:wrap;flex-direction:column;align-items:stretch"><button class="btn" data-act="bondsame">Same device \u2013 one marker</button><button class="btn primary" data-act="bondyes">Bond them \u2013 several devices, one thing</button><button class="btn" data-act="bondno">Keep separate \u2013 just the same spot</button></div>
        <p style="font-size:12px;color:var(--df-sec);margin:4px 0 0">\u24D8 The same device or a bond shows as one marker. You can undo it any time.</p></div></div>`;
    }
    if (dlg.type === "ready") return wrap(this._readyHtml(), 580);
    if (dlg.type === "added") return wrap(this._addedHtml(), 520);
    if (dlg.type === "adddash") return wrap(this._addDashHtml(), 560);
    if (dlg.type === "newdash") return wrap(this._newDashHtml(), 520);
    if (dlg.type === "newdone") {
      return wrap(`<h2 class="okttl">${SVG.okcircle}\u201C${esc(dlg.title)}\u201D is ready</h2>
        <p>${dlg.mobile ? "Your mobile dashboard is in the sidebar. It shows your floorplans, rooms and devices, made for the phone." : "Your new dashboard is in the sidebar, with all your floorplans."} It updates by itself when you change things here.</p>
        ${dlg.mobile ? `<p style="font-size:13px;opacity:.8">Tip: in the Home Assistant app on your phone, open Settings \u2192 Companion app and choose this dashboard as the one the app opens with.</p>` : ""}
        <div class="acts"><button class="btn" data-act="closedlg">Close</button><button class="btn primary" data-act="opendash" data-path="${esc(dlg.path)}">Open dashboard</button></div>`, 520);
    }
    if (dlg.type === "preview") {
      return `<div class="modal" data-act="modalbg"><div class="dialog" role="dialog" aria-modal="true" style="max-width:1000px;width:100%"><h2 class="okttl">Live view \xB7 ${esc(p.name)} <span class="live"><i></i>LIVE</span></h2>
        <p>This is your plan, live. Try it: tap a sensor or a light to open its details and controls. This is the default style; you can adjust what the card shows and how it looks in the card's settings.</p>
        <div class="cardprev" id="cardprev"></div>
        <div class="acts">${dlg.from ? `<button class="btn" data-act="dlgback" style="margin-right:auto">\u2190 Back</button>` : ""}<button class="btn" data-act="closedlg">Close</button><button class="btn primary" data-act="toadddash">${dlg.dash ? "+ Add to another dashboard" : "Add to dashboard"}</button></div></div></div>`;
    }
    if (dlg.type === "export") {
      const n = p ? Object.keys((this.work || {}).positions || {}).length : 0;
      return wrap(`<h2>Export \u201C${esc(p.name)}\u201D</h2><p>${n} placed device${n === 1 ? "" : "s"}. Choose a format:</p>
        <button class="opt" data-act="doexport" data-fmt="csv" style="text-align:left;background:transparent"><span><b>CSV spreadsheet</b><span>One row per device: name, area, connection, position (% of the image, and metres if measured), status. For Excel, inventory or network planning.</span></span></button>
        <button class="opt" data-act="doexport" data-fmt="json" style="text-align:left;background:transparent"><span><b>Plan backup (JSON)</b><span>The whole plan: image, measurements, rooms and positions. Restore it with \u201CImport a plan\u201D when creating a new plan, also on another Home Assistant.</span></span></button>
        <button class="opt" data-act="doexport" data-fmt="png" style="text-align:left;background:transparent"><span><b>Picture (PNG)</b><span>The plan with the devices drawn on it and a legend. For printing or handing over to an installer.</span></span></button>
        ${p && p.site && this.property ? `<button class="opt" data-act="doexport" data-fmt="propjson" style="text-align:left;background:transparent"><span><b>The complete property (JSON)</b><span>Every plan of ${esc(this.property.name || "the property")} as plan backups in one file, with the property's settings. Restore a plan with \u201CImport a plan\u201D.</span></span></button>` : ""}
        <button class="opt" data-act="doexport" data-fmt="md" style="text-align:left;background:transparent"><span><b>AI description (Markdown)</b><span>This floor in plain words: rooms, how they connect (open space, passage, door, wall), left and right at each opening, directions, and where each device is. Paste it into ChatGPT, Claude or another AI agent's instructions.</span></span></button>
        <p style="margin:2px 0 0;opacity:.75;font-size:13px">For Home Assistant's own voice assistants, turn on \u22EE \u2192 AI assistants instead: they ask the plan live.</p>
        <div class="box">\u26A0 These files show your home's layout and where your devices, sensors and cameras are. Share them carefully.</div>
        <div class="err" id="formerr">${esc(dlg.err || "")}</div>
        <div class="acts"><button class="btn" data-act="closedlg">Close</button></div>`, 560);
    }
    return "";
  },
  _propTreeHtml(sc, per = null, mains = false) {
    const pr = this.property || {};
    const row = (x, ico, sub) => `<div class="rdrow ${x.id === sc.focus ? "on" : ""}">${ico}<span class="rdn">${esc(x.name)}${sub ? `<small>${sub}</small>` : ""}</span>${per ? `<span class="rdc">${per.get(x.id) || 0} placed</span>` : ""}</div>`;
    return `<div class="rdtree">${sc.groups.filter((g) => g.plans.length).map((g) => {
      if (!g.label) return g.plans.map((x) => row(x, `<span class="rdlv ic"><ha-icon icon="mdi:map-outline"></ha-icon></span>`)).join("");
      const ico = g.house ? "mdi:home-outline" : "mdi:office-building-outline";
      return `<div class="rdh"><ha-icon icon="${ico}"></ha-icon>${esc(g.label)}</div>${g.plans.map((x) => row(x, `<span class="rdlv">${x.level ?? "\u2013"}</span>`, mains && x.id === pr.main_plan ? "Main floor" : "")).join("")}`;
    }).join("")}</div>`;
  },
  _readyHtml() {
    const p = this._plan();
    const dlg = this.s.dialog;
    const sc = this._dashScope();
    const ico = `<span class="asi big"><ha-icon icon="${sc.icon}"></ha-icon></span>`;
    const title = dlg.fresh && sc.prop ? "Your property is ready" : esc(sc.name);
    let sub;
    if (sc.prop) {
      const { nb, nf } = this._propCounts();
      sub = `${sc.sub ? `${esc(sc.sub)} \xB7 ` : ""}Property \xB7 ${nb} building${nb === 1 ? "" : "s"} \xB7 ${nf} floor${nf === 1 ? "" : "s"}`;
    } else sub = p.site || p.kind === "view" ? "Site plan" : "Floorplan";
    const seen =  new Set();
    let approx = 0;
    const per =  new Map();
    for (const pl of sc.plans) {
      const pos = this._planPos(pl);
      per.set(pl.id, Object.keys(pos).length);
      for (const [id, x] of Object.entries(pos)) {
        if (seen.has(id)) continue;
        seen.add(id);
        if (x.approx) approx++;
      }
    }
    const placed = seen.size;
    let left;
    if (sc.prop) {
      const fl = new Set(sc.plans.map((x) => x.floor_id).filter(Boolean));
      const ar = new Set(sc.plans.flatMap((x) => Object.keys((x.id === this.s.planId ? this.work && this.work.shapes : x.shapes) || {})));
      left = this.devices.filter((d) => !this.skipped.has(d.id) && !d.all_hidden && !seen.has(d.id) && (!d.loose || d.physical) && (d.floor_id && fl.has(d.floor_id) || d.area_id && ar.has(d.area_id))).length;
    } else left = this.devices.filter((d) => this._inScope(d) && this._status(d) === "unplaced" && (!d.loose || d.physical)).length;
    const total = placed + left;
    const pc = (n) => total ? n / total * 100 : 0;
    const prog = `<div class="rdprog"><div class="prog"><span><span class="plk ok">${placed - approx} device${placed - approx === 1 ? "" : "s"} placed</span>${approx ? ` \xB7 <span class="plk ap">${approx} approximate</span>` : ""}</span><span class="plk rem">${left ? `${left} to place` : "all placed"}</span></div><div class="pbar"><i class="pok" style="width:${pc(placed - approx)}%"></i>${approx ? `<i class="pap" style="width:${pc(approx)}%"></i>` : ""}</div></div>`;
    const df = dlg.diff;
    let fact = "";
    if (df) {
      const parts = [df.added ? `${df.added} device${df.added === 1 ? "" : "s"} placed` : "", df.moved ? `${df.moved} moved` : "", df.removed ? `${df.removed} removed` : ""].filter(Boolean);
      fact = parts.length ? `${parts.join(" \xB7 ")} since last time` : "No changes since last time";
    }
    const st = this._hass && this._hass.states || {};
    const missing = sc.plans.filter((x) => x.sensor_entity && !st[x.sensor_entity]);
    const err = missing.length ? `<div class="err"><ha-icon icon="mdi:alert-outline"></ha-icon> ${missing.length === 1 ? `The sensor of ${esc(missing[0].name)} is missing in Home Assistant, so cards can't show it.` : `The sensors of ${missing.map((x) => esc(x.name)).join(", ")} are missing in Home Assistant, so cards can't show them.`} Restart Home Assistant; if it stays missing, check the log for Device Floorplan.</div>` : "";
    const tree = sc.prop ? this._propTreeHtml(sc, per) : "";
    const idx = dlg.idx;
    const dash = (mobile) => {
      const hit = idx ? idx.find((e) => e.mobile === mobile && this._dashCovers(e, sc)) : null;
      const kind = mobile ? "Portrait &amp; landscape" : "Desktop &amp; wall panels";
      const end = idx === void 0 ? `<span class="asst">Checking\u2026</span>` : hit ? `<button class="btn primary" data-act="opendash" data-path="${esc(hit.path)}">Open<ha-icon icon="mdi:open-in-new"></ha-icon></button>` : `<button class="btn" data-act="dbcreate" data-m="${mobile ? 1 : 0}">Create</button>`;
      return `<div class="rddash"><span class="asi big"><ha-icon icon="${mobile ? "mdi:cellphone" : "mdi:view-dashboard-outline"}"></ha-icon></span><span class="ast"><b>${mobile ? "Mobile dashboard" : "Floorplan Dashboard"}</b><small>${hit ? `${esc(hit.title)} \xB7 ` : ""}${kind}</small></span>${end}</div>`;
    };
    const haBox = `\u{1F4CD} <b>${esc(/plan$/i.test(p.name) ? p.name : `${p.name} plan`)}</b>: a device under Settings \u2192 Devices${[p.sensor_entity, p.image_entity].filter(Boolean).length ? `, with ${[p.sensor_entity, p.image_entity].filter(Boolean).map((e) => `<code>${esc(e)}</code>`).join(", ")}` : ""}. It holds your plan and the positions of your devices; deleting the plan removes it.
        ${p.device_id ? `<br><button class="link" style="padding:4px 0" data-act="opendevice">Open device</button> \xB7 ` : "<br>"}<button class="link" style="padding:4px 0" data-act="export">Export\u2026</button>`;
    return `<div class="ashd rdhd">${ico}<span class="ast"><b>${title}</b><small>${sub}</small></span></div>
      ${prog}${tree}${fact ? `<p class="rdfact">${fact}</p>` : ""}${err}
      <div class="ash">Your dashboards</div>
      <div class="rddashes">${dash(false)}${dash(true)}</div>
      <div class="rdbtns"><button class="btn" data-act="preview"><ha-icon icon="mdi:eye-outline"></ha-icon>Preview live view</button><button class="btn" data-act="toadddash"><ha-icon icon="mdi:plus"></ha-icon>Add to dashboard</button></div>
      <details class="box"><summary style="cursor:pointer">What's in Home Assistant</summary>${haBox}</details>
      <p class="rdfact">Changes in the Editor are saved automatically and your dashboards show them.</p>
      <div class="acts"><button class="btn" data-act="closedlg">Done</button></div>`;
  },
  _addedHtml() {
    const d = this.s.dialog;
    return `<h2 class="okttl">${SVG.okcircle}Added to ${esc(d.title)}</h2>
      <p>The ${esc(this._plan().name)} plan is now on your dashboard, in ${d.viewNew ? "a new view" : "the view"} <b>\u201C${esc(d.view)}\u201D</b>.${d.newDash ? ` A new dashboard <b>\u201C${esc(d.title)}\u201D</b> was added to your sidebar.` : ""}</p>
      <p>It updates by itself: when you add, move or remove devices here, the dashboard follows.</p>
      <div class="acts"><button class="btn" data-act="closedlg">Close</button><button class="btn primary" data-act="opendash" data-path="${esc(d.path)}">Open dashboard</button></div>`;
  },
  _newDashHtml() {
    const d = this.s.dialog;
    const row = (lab, inner) => `<label style="display:flex;flex-direction:column;gap:4px;margin:10px 0;font-size:13px"><span style="opacity:.8">${lab}</span>${inner}</label>`;
    const inp = (id, v) => `<input id="${id}" value="${esc(v)}" style="padding:8px 10px;border-radius:8px;border:1px solid var(--df-line, #ccc);font:inherit;background:transparent;color:inherit">`;
    const src = d.cards == null ? `<span style="opacity:.7">Looking for your Floorplan cards\u2026</span>` : `<select id="nd_src" style="padding:8px 10px;border-radius:8px;font:inherit"><option value="">${d.cards.length ? "The first Floorplan card found" : "The plan's own settings"}</option>${d.cards.map((c) => `<option value="${esc(c.key)}">${esc(c.label)}</option>`).join("")}</select>`;
    return `<h2>${d.mobile ? "Create a new mobile dashboard" : "Create a new dashboard"}</h2>
      <p style="margin-top:0">${d.mobile ? "A dashboard made for the phone, built from your floorplans. It takes its look, overlays and people from the Floorplan card you pick below." : "A new dashboard with one Floorplan card showing all your floorplans."}</p>
      ${row("Name", inp("nd_name", d.name))}
      ${row(`Icon <ha-icon icon="${esc(d.icon)}" style="--mdc-icon-size:18px;vertical-align:middle"></ha-icon>`, inp("nd_icon", d.icon))}
      ${d.mobile ? row(`Settings from ${this._tip("setfrom", ["Settings from", "The mobile dashboard has no Layer settings of its own. It uses one of your Floorplan cards: its overlays and what each one shows, device names, icons and what a tap does, people, light scenes and look (never its layout).\nTo change them, edit that Floorplan card; the phone picks them up the next time it opens.\nThe first Floorplan card found: whichever card comes first on your dashboards. With no Floorplan card yet, each plan's own defaults are used. Create a Floorplan dashboard first if you want to choose.\nYou can pick another card later in the mobile dashboard's settings."])}`, src) : ""}
      ${this._dashScopeHtml(d)}
      <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:12px 0"><input type="checkbox" id="nd_side" checked> Show in sidebar</label>
      ${d.err ? `<p style="color:var(--df-err, #c62828)">${esc(d.err)}</p>` : ""}
      <div class="acts"><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="donewdash" ${d.busy || d.mobile && d.cards == null ? "disabled" : ""}>${d.busy ? "Creating\u2026" : "Create"}</button></div>`;
  },
  _addDashHtml() {
    const d = this.s.dialog;
    const p = this._plan();
    const yaml = `type: custom:device-floorplan-card
plan: ${p.id}`;
    if (!d.dashboards) return `<h2>Add to dashboard</h2><p>Loading your dashboards\u2026</p>`;
    const opts = d.dashboards.map((x) => `<option value="${esc(x.key)}" ${x.key === d.key ? "selected" : ""} ${x.mode === "yaml" ? "disabled" : ""}>${esc(x.title)}${x.mode === "yaml" ? " (YAML mode)" : ""}</option>`).join("");
    let body = "";
    if (d.cfgError) {
      body = `<div class="box">${esc(d.cfgError)} Add the card by hand instead: edit the dashboard, add a <b>Manual</b> card and paste:</div><div class="yaml">${esc(yaml)}</div><button class="btn" data-act="copyyaml">Copy</button>`;
    } else if (!d.config) body = `<p>Loading\u2026</p>`;
    else {
      const views = d.config.views || [];
      const vopts = views.map((v, i) => `<option value="${i}" ${String(i) === String(d.view) ? "selected" : ""} ${v.type === "panel" ? "disabled" : ""}>${esc(v.title || v.path || `View ${i + 1}`)}${v.type === "panel" ? " (full width, has a card)" : ""}</option>`).join("");
      const isNew = (d.dashboards.find((x) => x.key === d.key) || {}).mode === "new";
      body = `${d.note ? `<div class="box">${esc(d.note)}</div>` : ""}<label class="opt ${d.where !== "view" ? "on" : ""}"><input type="radio" name="dw" value="new" data-act="dashwhere" ${d.where !== "view" ? "checked" : ""}><span><b>New full-width view \u201C${esc(d.plans.length === 1 ? (this.plans.find((x) => x.id === d.plans[0]) || p).name : d.name || p.name)}\u201D (recommended)</b><span>The plan gets the whole screen, best on wall tablets.</span></span></label>
        <label class="opt ${d.where === "view" ? "on" : ""}"><input type="radio" name="dw" value="view" data-act="dashwhere" ${d.where === "view" ? "checked" : ""} ${views.length && !isNew ? "" : "disabled"}><span><b>Add to an existing view</b><span>The card is added at the end of the view.</span></span></label>
        ${d.where === "view" ? `<label class="f">View<select id="dview" data-act="dashview">${vopts}</select></label>` : ""}`;
    }
    const plansBox = this._dashScopeHtml(d);
    const isNewDash = (d.dashboards.find((x) => x.key === d.key) || {}).mode === "new";
    const newBox = isNewDash ? `<label class="f">Name<input data-act="dashname" value="${esc(d.name || "")}"></label>
      <div class="f"><span>Icon</span>${customElements.get("ha-icon-picker") ? `<ha-icon-picker data-dlgicon="1" style="display:block;margin-top:4px"></ha-icon-picker>` : `<input data-act="dashicon" value="${esc(d.icon)}">`}</div>
      <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0"><input type="checkbox" data-act="dashside" ${d.sidebar !== false ? "checked" : ""}> Show in sidebar</label>` : "";
    const srcBox = `<label class="f"><span>Look and settings from ${this._tip("dashsrc")}</span><select data-act="dashsrc"><option value="">${d.srcCards ? "Default settings" : "Loading your Floorplan cards\u2026"}</option>${(d.srcCards || []).map((c) => `<option value="${esc(c.key)}" ${d.src === c.key ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select><span style="font-size:12px;color:var(--df-sec)">Copies its overlays, look, rooms and people. The plans come from above.</span></label>`;
    return `<h2>${d.from ? "Add to dashboard" : "Create a dashboard"}</h2><label class="f">Dashboard<select id="dkey" data-act="dashkey">${opts}</select></label>${newBox}${plansBox}${srcBox}${body}
      <div class="err" id="formerr">${esc(d.err || "")}</div>
      <div class="acts">${d.from ? `<button class="btn" data-act="dlgback" style="margin-right:auto">\u2190 Back</button>` : ""}<button class="btn" data-act="closedlg">Cancel</button>${d.cfgError ? "" : `<button class="btn primary" data-act="doadddash" ${d.config && !d.busy ? "" : "disabled"}>${d.busy ? "Adding\u2026" : isNewDash ? "Create" : "Add card"}</button>`}</div>`;
  },
  _planFormHtml(mode, inline) {
    const p = mode === "settings" ? this._plan() : null;
    const f = this.s.form || (this.s.form = {});
    const name = f.name ?? (p ? p.name : this.floors[0] && !this.plans.length ? this.floors[0].name : "Ground floor");
    const freeFloor = this.floors.find((fl2) => !this.plans.some((pl) => pl.floor_id === fl2.floor_id));
    const where = f.where ?? (p ? p.kind === "view" ? "view" : p.floor_id ? `floor:${p.floor_id}` : "level" : freeFloor ? `floor:${freeFloor.floor_id}` : "level");
    const level = f.level ?? (p && p.level != null ? p.level : 0);
    const img = f.img ?? (p ? p.image_type || "top" : "top");
    const used = (fid) => this.plans.some((pl) => pl.floor_id === fid && (!p || pl.id !== p.id));
    const floorOpts = this.floors.slice().sort((x, y) => (y.level ?? 0) - (x.level ?? 0)).map((fl2) => `<option value="floor:${esc(fl2.floor_id)}" ${where === `floor:${fl2.floor_id}` ? "selected" : ""} >${esc(fl2.name)}${fl2.level != null ? ` \xB7 Level ${fl2.level}` : ""}${used(fl2.floor_id) ? " \xB7 has a plan" : ""}</option>`).join("");
    const TOPSVG = '<svg viewBox="0 0 120 80" aria-hidden="true"><rect x="22" y="8" width="76" height="56" rx="3" class="pw"/><line x1="60" y1="8" x2="60" y2="36" class="pl"/><line x1="22" y1="36" x2="98" y2="36" class="pl"/><rect x="28" y="13" width="12" height="16" rx="2" class="pa"/><rect x="66" y="14" width="24" height="16" rx="2" class="pb"/><circle cx="46" cy="50" r="8" class="pc"/><path d="M22 72h76M22 69v6M98 69v6" class="pm"/></svg>';
    const ANGSVG = '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M14 46 L60 24 L106 46 L60 70 Z" class="pf"/><path d="M14 46 L14 30 L60 8 L60 24 Z" class="pw2"/><path d="M60 8 L60 24 L106 46 L106 30 Z" class="pw3"/><path d="M42 38 L60 30 L74 38 L56 46 Z" class="pa"/><ellipse cx="78" cy="52" rx="10" ry="5" class="pc"/></svg>';
    const opt = (val, title2, desc, pic) => `<label class="pcard ${img === val ? "on" : ""}"><input type="radio" name="img" value="${val}" data-act="formimg" ${img === val ? "checked" : ""}><span class="pradio" aria-hidden="true">${img === val ? SVG.check : ""}</span>${pic}<span class="pct"><b>${title2}</b><small>${desc}</small></span></label>`;
    const hasImage = !!f.image || !!(p && p.image_url);
    const title = p ? p.kind === "view" ? "Plan settings" : "Floor settings" : inline ? "Create your first plan" : "New plan";
    const intro = !p ? `<p>A plan is one floor of your home, or any other view (garden, a single room\u2026). A floor can have several plans (the house and its garden, or the two halves of a big floor): on the card \u25C0 \u25B6 go between them. ${inline ? "Start with one floor: you can add more floors later." : ""}</p>` : "";
    let imageBlock;
    if (p && p.image_url && !f.changeImage && !f.image) {
      const src = this._imgSrc(p);
      imageBlock = `<div class="chosen">${src ? `<img src="${esc(src)}" alt="">` : ""}<div class="t"><b>Floorplan preview</b>${p.image_source === "ha" ? `Linked to ${esc(p.image_url)} (a backup copy is kept)` : "Stored by Device Floorplan"}</div><button class="btn" data-act="changeimg">Replace</button></div>`;
    } else imageBlock = this._imageChooserHtml("form", p && p.image_url ? p : null);
    const refsN = p && this.work && p.id === this.s.planId ? (this.work.refs || []).length : 0;
    const typeBlock = hasImage ? `<div class="fsec"><div class="fsh"><ha-icon icon="mdi:axis-arrow"></ha-icon><b>Plan perspective</b>${this._tip("persp", ["Plan perspective", "Top-down: a plan seen from above; you can measure it, and distances work (AI assistants, the card). Angled: a 3D-style or perspective picture; place devices where they appear; measuring is off."])}</div><div class="pcards">
        ${opt("top", "Top-down plan", "Measurements & distances", TOPSVG)}
        ${opt("angled", "Angled view", "Perspective \xB7 No measurements", ANGSVG)}</div>
        ${p && p.image_type !== "angled" && img === "angled" && refsN ? `<div class="fnote">Your measurements are kept, but not used while the view is angled.</div>` : ""}</div>` : "";
    const nv = p ? f.north !== void 0 ? f.north : p.north : null;
    const dirs = [["0", "\u2191 Up"], ["45", "\u2197 Up right"], ["90", "\u2192 Right"], ["135", "\u2198 Down right"], ["180", "\u2193 Down"], ["225", "\u2199 Down left"], ["270", "\u2190 Left"], ["315", "\u2196 Up left"]];
    const nset = nv != null && nv !== "";
    const ang = nset ? Math.round(Number(nv)) % 360 : 0;
    const pt = (deg, r) => {
      const a = deg * Math.PI / 180;
      return [(Math.sin(a) * r).toFixed(1), (-Math.cos(a) * r).toFixed(1)];
    };
    const ticks = dirs.map(([v]) => {
      const [x1, y1] = pt(Number(v), Number(v) % 90 ? 36 : 34);
      const [x2, y2] = pt(Number(v), 39);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ctk"/>`;
    }).join("");
    const arrows = dirs.map(([v, t]) => {
      const [x, y] = pt(Number(v), 55);
      const on = nset && ang === Number(v);
      return `<g class="carw ${on ? "on" : ""}" data-act="compass" data-v="${v}" transform="translate(${x} ${y})"><title>North ${t.slice(2)}</title><circle r="10" class="cb"/><g transform="rotate(${v})"><path d="M0 5V-5M-3.5 -1.5L0 -5L3.5 -1.5" class="ca"/></g></g>`;
    }).join("");
    const [nx, ny] = pt(ang, 28);
    const compass = `<svg class="compass ${nset ? "" : "unset"}" viewBox="-70 -70 140 140" role="group" aria-label="North on the plan: click a direction">
      <circle r="39" class="cr"/>${ticks}
      <g transform="rotate(${ang})"><path d="M0 -21L5 0L-5 0Z" class="cn"/><path d="M0 21L5 0L-5 0Z" class="cs"/></g><circle r="3" class="cc"/>
      ${nset ? `<text x="${nx}" y="${ny}" class="ct">N</text>` : ""}${arrows}</svg>`;
    const northBlock = p ? `<div class="fsec north"><div class="fsh"><ha-icon icon="mdi:compass-outline"></ha-icon><b>Plan orientation</b>${this._tip("north", ["North on the plan", "Optional. Where north is on this picture: AI assistants can then say \u201Cthe north side of the kitchen\u201D or which way a window faces. Click a direction on the compass, or choose it in the list."])}</div>
      <div class="fnrow">${compass}<label class="f" style="flex:1">North on the plan<select id="fnorth"><option value="" ${!nset ? "selected" : ""}>Not set</option>${dirs.map(([v, t]) => `<option value="${v}" ${nset && ang === Number(v) ? "selected" : ""}>${t}</option>`).join("")}</select><small class="fhelp">Optional: compass words for AI assistants.</small></label></div></div>` : "";
    const importLink = !p ? `<div style="font-size:13px;color:var(--df-sec)">Have a backup? <button class="link" data-act="importplan">Import a plan from a file (.json)</button><input type="file" id="importfile" accept="application/json,.json" hidden></div>` : "";
    const fl = p && p.floor_id && this.floors.find((x) => x.floor_id === p.floor_id);
    const sub = p ? `${esc(p.name)}${fl && fl.level != null ? ` \xB7 Level ${fl.level}` : p.site ? " \xB7 the site plan" : p.kind === "view" ? " \xB7 a view" : ""}` : "";
    const imgTip = "A plan with a transparent background (PNG or WebP, nothing around the house) looks much better on the dashboard: the card's background shows around the house instead of a box.";
    return `<div class="dialog stickyacts fdlg" role="dialog" aria-modal="${inline ? "false" : "true"}" data-form="${mode}" style="${inline ? "max-width:640px" : "max-width:660px"}">${f.fromIntro ? `<button class="link backlink" data-act="backintro">\u2190 Back to the intro</button>` : ""}
      <div class="inchd"><span class="asi big"><ha-icon icon="${p && p.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline"}"></ha-icon></span><span class="ast"><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ""}</span>${inline ? "" : `<button class="small" data-act="closedlg" aria-label="Close">\u2715</button>`}</div>${intro}
      <div class="fsec"><div class="fsh"><ha-icon icon="mdi:cog-outline"></ha-icon><b>General</b></div>
      <div class="fgrid ${where === "level" ? "three" : ""} ${p ? "ceil" : ""}"><label class="f">Floorplan name<input type="text" id="fname" value="${esc(name)}" maxlength="60"></label>
      <label class="f">Associated HA floor<select id="fwhere">${floorOpts}<option value="level" ${where === "level" ? "selected" : ""}>A floor, by level number</option><option value="view" ${where === "view" ? "selected" : ""}>Not a floor (a view: garden, one room, network overview\u2026)</option></select></label>
      ${where === "level" ? `<label class="f" title="0 = ground floor, 1 = first floor, \u22121 = basement">Level<input type="number" id="flevel" value="${esc(level)}" step="1"></label>` : ""}
      ${p ? `<label class="f" title="Devices set to \u201CCeiling\u201D follow it; AI assistants say \u201Con the ceiling\u201D near it">Ceiling height (m)<input type="number" id="fceiling" value="${esc(f.ceiling ?? (p.ceiling || 2.6))}" min="1.8" max="8" step="0.05"></label>` : ""}</div>
      ${where === "level" ? `<small class="fhelp">Level: 0 = ground floor, 1 = first floor, \u22121 = basement.</small>` : ""}</div>
      <div class="fsec"><div class="fsh"><ha-icon icon="mdi:image-outline"></ha-icon><b>Floorplan image</b>${this._tip("imgbg", ["Floorplan image", imgTip])}</div>${imageBlock}
      ${f.opaque ? `<div class="imgtip warn"><b>This image has a solid background.</b> ${imgTip}</div>` : ""}</div>
      ${typeBlock}${northBlock}${importLink}<div class="err" id="formerr">${esc(f.err || "")}</div>
      <div class="acts">${inline ? "" : `<button class="btn" data-act="closedlg">Cancel</button>`}<button class="btn primary" data-act="saveform" ${f.busy ? "disabled" : ""}>${f.busy ? "Saving\u2026" : p ? f.image ? "Save with new image" : "Save" : "Create plan"}</button></div></div>`;
  },
  _imageChooserHtml(where, cur = null) {
    const f = this.s.form || (this.s.form = {});
    const curSrc = cur && this._imgSrc(cur);
    const curRow = cur ? `<div class="chosen cur">${curSrc ? `<img src="${esc(curSrc)}" alt="">` : ""}<div class="t"><b>Current image</b>${f.image ? "Replaced when you save" : "Kept unless you choose a new one"}</div><button class="link" data-act="keepimg">${f.image ? "Undo" : "\u2190 Keep the current image"}</button></div>` : "";
    if (f.image) {
      const im = f.image;
      const label = im.kind === "file" ? im.file.name : im.kind === "template" ? `Sample plan: ${(this.templates.find((t) => t.id === im.id) || {}).name || im.id}` : im.url;
      const sub = im.kind === "file" ? `${Math.round(im.file.size / 1024)} KB \xB7 will be stored by Device Floorplan` : im.kind === "template" ? "A sample to try things out. You can replace it with your own plan any time." : "Stays linked to this file in Home Assistant; a backup copy is kept.";
      const go = where === "canvas" ? `<button class="btn primary" data-act="applyimg" ${f.busy ? "disabled" : ""}>${f.busy ? "Saving\u2026" : "Use this image"}</button>` : "";
      if (cur) return `<div class="chosen"><img src="${esc(im.preview)}" alt=""><div class="t"><b>New image</b>${esc(label)}</div><button class="link" data-act="keepimg">Undo</button></div>`;
      return `<div class="chosen"><img src="${esc(im.preview)}" alt=""><div class="t"><b>${esc(label)}</b>${esc(sub)}</div><button class="link" data-act="clearimg">Change</button></div>${go}
        ${where === "canvas" ? `<div class="err">${esc(f.err || "")}</div>` : ""}`;
    }
    const tpls = this.templates.length ? `<div class="secttl" style="margin-top:4px">Or try one of our sample plans</div><div class="tpls">${this.templates.map((t) => `<button class="tpl" data-act="picktpl" data-id="${esc(t.id)}" title="${esc(t.name)}"><img src="${STATIC}/${esc(t.thumbnail)}" alt="" loading="lazy">${esc(t.name)}</button>`).join("")}</div>` : "";
    let ha = `<button class="btn" data-act="halist">${SVG.ha}Use an image from Home Assistant</button>`;
    if (f.haOpen) {
      const list = f.haList;
      ha = !list ? `<div class="box">Looking for images in your <code>www</code> folder\u2026</div>` : !list.length ? `<div class="box">No images found in your <code>config/www</code> folder. <button class="link" data-act="halistclose">Close</button></div>` : `<div class="secttl">Images in Home Assistant (<code>/local/\u2026</code>) <button class="link" data-act="halistclose">Close</button></div><div class="tpls" style="max-height:260px;overflow:auto">${list.map((i) => `<button class="tpl" data-act="pickha" data-url="${esc(i.url)}" title="${esc(i.name)}"><img src="${esc(i.url)}" alt="" loading="lazy">${esc(i.name.split("/").pop())}</button>`).join("")}</div>`;
    }
    const drop = cur ? `<div class="drop compact" data-drop tabindex="0" role="button" data-act="browse" aria-label="Choose a new floorplan image">${SVG.upload}<span><b>Drop a new image here</b>, or click to browse \xB7 PNG, JPG or WebP, up to 15 MB</span></div>
      <input type="file" id="pickfile" accept="image/png,image/jpeg,image/webp" hidden>
      <div class="srcrow">${ha}${tpls ? `<button class="link" data-act="samplestog">Sample plans ${f.samplesOpen ? "\u2304" : "\u203A"}</button>` : ""}</div>` : `<div class="drop" data-drop tabindex="0" role="button" data-act="browse" aria-label="Choose a floorplan image">${SVG.upload}<b>Drop your floorplan image here</b><span>or click to browse \xB7 PNG, JPG or WebP, up to 15 MB</span></div>
      <input type="file" id="pickfile" accept="image/png,image/jpeg,image/webp" hidden>
      <div class="srcrow">${ha}</div>`;
    if (cur) return `${curRow}${drop}${f.samplesOpen ? tpls.replace("Or try one of our sample plans", "Sample plans") : ""}`;
    const err = where === "canvas" ? `<div class="err">${esc(f.err || "")}</div>` : "";
    if (f.samplesFirst && this.templates.length) {
      const first = tpls.replace("Or try one of our sample plans", "Pick a sample plan to try things out");
      return `${first}<div class="secttl" style="margin-top:6px">Or use your own image</div>${drop}${err}`;
    }
    return `${drop}${tpls}${err}`;
  },
  _inclCounts() {
    const devs = this.devices.filter((d) => !d.loose || d.physical);
    return { all: devs.length, inc: devs.filter((d) => !this.skipped.has(d.id)).length };
  },
  _setupHtml(again = false) {
    const s = this.s;
    const f = s.setup || (s.setup = this._setupDefaults());
    const devs = this.devices.filter((d) => !d.loose || d.physical);
    const physical = devs.filter((d) => !d.virtual);
    const conns = CONN_ORDER.filter((c) => physical.some((d) => (d.conns.length ? d.conns : ["other"]).includes(c)));
    this._headCache = null;
    const nHead =  new Map();
    for (const d of physical) nHead.set(this._whatHead(d), (nHead.get(this._whatHead(d)) || 0) + 1);
    const groups = WHAT.map(([h]) => h).filter((h) => nHead.has(h));
    const ints = [...new Set(physical.map((d) => d.integration).filter(Boolean))].map((i) => [i, physical.filter((d) => d.integration === i).length]).sort((x, y) => y[1] - x[1] || this._intName(x[0]).localeCompare(this._intName(y[0])));
    if (!f.ints) f.ints = ints.map(([i]) => i);
    this._setupOpts = { groups: WHAT.map(([h]) => h), conns, ints: ints.map(([i]) => i) };
    const keepSet = new Set(devs.filter((d) => this._setupKeep(d, f)).map((d) => d.id));
    const placed = again ? this._placedAnywhere() : null;
    const willSkip = again ? devs.filter((d) => !keepSet.has(d.id) && !placed.has(d.id) && !this.skipped.has(d.id)).length : 0;
    const back = again ? devs.filter((d) => keepSet.has(d.id) && this.skipped.has(d.id)).length : 0;
    const restore = !!f.restore && back > 0;
    const skippedAfter = again ? devs.filter((d) => this.skipped.has(d.id) && !(restore && keepSet.has(d.id)) || !keepSet.has(d.id) && !placed.has(d.id)).length : devs.length - keepSet.size;
    const included = devs.length - skippedAfter;
    const CICON = { zigbee: "mdi:zigbee", network: "mdi:wifi", bluetooth: "mdi:bluetooth", matter: "mdi:sitemap-outline", zwave: "mdi:z-wave", other: "mdi:cloud-outline" };
    const tile = (h) => {
      const on = f.groups.includes(h);
      return `<label class="inctile ${on ? "on" : ""}"><input type="checkbox" data-act="setupchk" data-key="groups" data-val="${esc(h)}" ${on ? "checked" : ""}><ha-icon icon="${WHAT_HEAD_ICON[h] || "mdi:shape-outline"}"></ha-icon><span class="itn">${esc(h)}</span><span class="itc">${nHead.get(h)}</span><span class="itk">${on ? SVG.check : ""}</span></label>`;
    };
    const cchip = (c) => {
      const on = f.conns.includes(c);
      return `<label class="incchip ${on ? "on" : ""}"><input type="checkbox" data-act="setupchk" data-key="conns" data-val="${c}" ${on ? "checked" : ""}><ha-icon icon="${CICON[c]}" style="color:${CONN[c].color}"></ha-icon>${esc(CONN[c].label)}${on ? `<span class="itk">${SVG.check}</span>` : ""}</label>`;
    };
    const ichip = ([i, n]) => {
      const on = f.ints.includes(i);
      return `<label class="incchip ${on ? "on" : ""}"><input type="checkbox" data-act="setupchk" data-key="ints" data-val="${esc(i)}" ${on ? "checked" : ""}>${esc(this._intName(i))} \xB7 ${n}${on ? `<span class="itk">${SVG.check}</span>` : ""}</label>`;
    };
    const sw = (key, title, sub) => `<label class="incsw"><span class="ist"><b>${title}</b><small>${sub}</small></span><input type="checkbox" role="switch" data-act="setupauto" data-key="${key}" ${f[key] ? "checked" : ""}><span class="swt" aria-hidden="true"></span></label>`;
    const secHead = (icon, name, right, tip) => `<div class="inch"><ha-icon icon="${icon}"></ha-icon><h3>${name}</h3>${tip || ""}<span style="flex:1"></span>${right}</div>`;
    const intsOpen = !!s.setupInts;
    const pct = devs.length ? Math.round(included / devs.length * 100) : 0;
    const what = again ? `${restore ? `<b>+${back}</b> come back \xB7 ` : ""}<b>${willSkip}</b> more will be skipped \xB7 placed devices are kept` : "Skipped devices can be included later. Your Home Assistant configuration remains unchanged.";
    const inner = `<div class="inchd"><span class="asi big"><ha-icon icon="mdi:filter-outline"></ha-icon></span><span class="ast"><h2>Device inclusion</h2><small>Choose which devices are included in your floorplan workspace.</small></span>${this._tip("inclusion")}</div>
      <div class="incsec">${secHead("mdi:shape-outline", "Device categories", `<span class="incn">${f.groups.filter((g) => groups.includes(g)).length} of ${groups.length} selected</span><button class="link" data-act="setupall" data-key="groups">Select all</button><button class="link" data-act="setupnone" data-key="groups">Clear</button>`)}
        <div class="incgrid">${groups.map(tile).join("")}</div></div>
      <div class="incsec">${secHead("mdi:access-point-network", "Connection types", `<span class="incn">${f.conns.filter((c) => conns.includes(c)).length} of ${conns.length} selected</span><button class="link" data-act="setupall" data-key="conns">Select all</button><button class="link" data-act="setupnone" data-key="conns">Clear</button>`)}<div class="incchips">${conns.map(cchip).join("")}</div></div>
      <div class="incsec">${secHead("mdi:filter-remove-outline", "Automatic exclusions", "", this._tip("autoskip", ["Automatic exclusions", "Devices that rarely belong on a plan start as skipped. Nothing changes in Home Assistant, and any of them can be restored later."]))}
        ${sw("skipVirtual", "Virtual & software devices", "Browser sessions, cloud services and helpers")}
        ${sw("skipClients", "Phones, laptops & network clients", "Seen by your router, not installed in a room")}
        ${sw("skipNoArea", "Devices without an area", "No Home Assistant area assigned")}
        ${sw("skipUnavailable", "Unavailable devices", "Devices that are currently unavailable")}
        ${sw("skipHidden", "Hidden devices", "All associated entities are hidden in HA")}</div>
      ${ints.length ? `<div class="incsec"><div class="inch"><button class="inch tog intog" data-act="setupints" aria-expanded="${intsOpen}"><ha-icon icon="mdi:puzzle-outline"></ha-icon><h3>Integrations</h3></button><span class="incn">${f.ints.filter((i) => ints.some(([x]) => x === i)).length} of ${ints.length} selected</span><button class="link" data-act="setupall" data-key="ints">Select all</button><button class="link" data-act="setupnone" data-key="ints">Clear</button><button class="small inchev" data-act="setupints" aria-expanded="${intsOpen}" aria-label="${intsOpen ? "Hide" : "Show"} integrations">${SVG.down}</button></div>
        ${intsOpen ? `<div class="incchips">${ints.map(ichip).join("")}</div>` : ""}</div>` : ""}
      <div class="incsec">${secHead("mdi:counter", "Your device selection", `<span class="incn">${devs.length} devices</span>`)}
        <div class="incsum" aria-live="polite"><div class="inct ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon><b>${included}</b><small>Included devices</small></div><div class="inct"><ha-icon icon="mdi:eye-off-outline"></ha-icon><b>${skippedAfter}</b><small>Skipped devices</small></div></div>
        <div class="incbar"><i style="width:${pct}%"></i></div>
        ${again && back ? sw("restore", `Also bring back skipped devices that now match (${back})`, "Off: only more devices are skipped. Devices you skipped one by one stay skipped.") : ""}
        <p class="incwhat">${what}</p></div>
      <div class="acts incacts">${this._isRecommended(f) ? `<span class="recok" title="${esc(REC_TIP)}">\u2713 Recommended settings</span>` : `<button class="link" data-act="setupdef" title="${esc(REC_TIP)}">Use recommended settings</button>`}<span style="flex:1"></span>${again ? `<button class="btn" data-act="dlgx">Cancel</button><button class="btn primary" data-act="setupapply" ${willSkip || restore ? "" : "disabled"}>Apply selection</button>` : `<button class="btn primary" data-act="setupdone">Continue</button>`}</div>`;
    return again ? `<div class="modal" data-act="modalbg"><div class="dialog stickyacts incdlg" role="dialog" aria-modal="true" aria-label="Device inclusion">${inner}</div></div>` : `<div class="welcome"><div class="dialog stickyacts incdlg">${inner}</div></div>`;
  },
  _placedAnywhere() {
    const ids = new Set(Object.keys(this.work && this.work.positions || {}));
    for (const p of this.plans) for (const k of Object.keys(p.positions || {})) ids.add(k);
    return ids;
  },
  _isRecommended(f) {
    const d = this._setupDefaults();
    const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
    const allInts = [...new Set(this.devices.map((x) => x.integration).filter(Boolean))];
    return same(f.groups, d.groups) && CONN_ORDER.every((c) => f.conns.includes(c)) && (!f.ints || allInts.every((i) => f.ints.includes(i))) && ["skipVirtual", "skipClients", "skipNoArea", "skipUnavailable", "skipHidden"].every((k) => !!f[k]) && !f.restore;
  },
  _setupDefaults() {
    const conns = CONN_ORDER.slice();
    const groups = WHAT.map(([h]) => h).filter((h) => !["Media", "Other"].includes(h));
    return { conns, groups, ints: null, skipVirtual: true, skipClients: true, skipNoArea: true, skipUnavailable: true, skipHidden: true };
  },
  _setupKeep(d, f) {
    if (d.loose && !d.physical) return false;
    if (d.virtual && f.skipVirtual) return false;
    if (d.net_client && f.skipClients) return false;
    if (f.ints && d.integration && !d.virtual && !f.ints.includes(d.integration)) return false;
    if (!d.area_id && f.skipNoArea) return false;
    if (d.unavailable && f.skipUnavailable) return false;
    if (d.all_hidden && f.skipHidden) return false;
    if (!d.virtual && !d.loose && !(d.conns.length ? d.conns : ["other"]).some((c) => f.conns.includes(c))) return false;
    if (!f.groups.includes(this._whatHead(d))) return false;
    return true;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _aiHtml(d) {
    const on = d.on ?? this.aiShare;
    const p = this._plan();
    const r = d.ready;
    const card = (icon, t, s) => `<div class="aicard"><ha-icon icon="${icon}"></ha-icon><b>${t}</b><small>${s}</small></div>`;
    const names = r && r.names || [];
    const asks = [
      names.length ? `Which rooms are connected to the ${names[0].toLowerCase()}?` : "Which rooms are connected to the kitchen?",
      "Which temperature sensor is nearest to the window?",
      names.length > 1 ? `How do I get from the ${names[1].toLowerCase()} to the ${names[0].toLowerCase()}?` : "How do I get from the entrance to the master bedroom?"
    ];
    const angled = p && p.image_type === "angled";
    const approx = this.work ? Object.values(this.work.positions || {}).filter((x) => x && x.approx).length : 0;
    const rows = !p ? [] : [
      ["mdi:ruler", "Floorplan scale", angled ? "Not used on an angled view" : "Measure one wall in Measure", angled || (r ? r.measured : !!this._scale().x), angled ? "\u2013" : "Not measured", angled ? "" : "measure"],
      ["mdi:vector-square", "Room shapes", "Draw accurate room shapes", r ? !r.unshaped.length : true, r ? `${r.unshaped.length} without a shape` : "", "rooms"],
      ["mdi:link-variant", "Room connections", "Glue connected rooms \xB7 overlap only walkable connections \xB7 leave gaps where walls are", r ? !r.unconnected.length && !this._gluePending() : true, this._gluePending() ? "Glue pending" : r ? `${r.unconnected.length} not connected` : "", "rooms"],
      ["mdi:compass-outline", "Compass orientation", "Set north in Floor settings", p.north != null, "Not set", "settings"],
      ["mdi:map-marker-check-outline", "Device positions", "Confirm physical device positions", !approx, `Review needed \xB7 ${approx} approximate`, "approx"]
    ];
    const okLabel = { "Floorplan scale": angled ? "Not used" : "Configured", "Room connections": "Glued" };
    const bad = rows.some((x) => !x[3]);
    const prepOpen = d.prep ?? bad;
    const connOpen = d.conn ?? !(rows.find((x) => x[1] === "Room connections") || [0, 0, 0, true])[3];
    const rowHtml = (x) => `<div class="airdy ${x[3] ? "ok" : "warn"}"><ha-icon icon="${x[0]}"></ha-icon><span class="ast"><b>${x[1]}</b><small>${x[2]}${x[1] === "Room connections" ? ` \xB7 <button class="link" data-act="aisec" data-k="conn" aria-expanded="${connOpen}">How?</button>` : ""}</small></span>${x[3] ? this._stat("ok", okLabel[x[1]] || "Configured") : `<button class="aist warn" data-act="aigo" data-go="${x[5]}" title="Fix it">! ${esc(x[4])} \u203A</button>`}</div>${x[1] === "Room connections" && connOpen ? this._connGuideHtml() : ""}`;
    const acts = ["get_layout", "locate", "nearest", "between"];
    const sec = (k, icon, t, sub, open, body) => `<div class="aisec"><button class="aisech" data-act="aisec" data-k="${k}" aria-expanded="${open}"><ha-icon icon="${icon}"></ha-icon><span class="ast"><b>${t}</b><small>${sub}</small></span><span class="${open ? "flip" : ""}" style="display:flex">${SVG.down}</span></button>${open ? `<div class="aisecb">${body}</div>` : ""}</div>`;
    return `<div class="modal" data-act="modalbg"><div class="dialog stickyacts aidlg" role="dialog" aria-modal="true" aria-label="AI assistants">
      <div class="inchd"><span class="asi big"><ha-icon icon="mdi:robot-outline"></ha-icon></span><span class="ast"><h2>AI assistants</h2><small>Give your AI a spatial understanding of your home</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      ${this._aiPicture()}
      <label class="aishare ${on ? "on" : ""}"><span class="ast"><b>Share floorplan with AI assistants</b><small>Spatial information sharing is ${on ? "enabled" : "off"}</small></span><input type="checkbox" id="aishare" data-act="aishare" ${on ? "checked" : ""}><span class="aisw" aria-hidden="true"></span></label>
      <div class="aih">What your AI can understand</div>
      <div class="aigrid">${card("mdi:map-marker-outline", "Device locations", "Where devices are physically located")}${card("mdi:floor-plan", "Room relationships", "Connected rooms, doors and passages")}${card("mdi:ruler", "Spatial proximity", "Which devices are near each other")}${card("mdi:map-marker-path", "Navigation", "How to move between rooms")}</div>
      <div class="aih"><ha-icon icon="mdi:chat-outline"></ha-icon>Try asking your assistant</div>
      <div class="aiasks">${asks.map((a) => `<div class="aiask"><ha-icon icon="mdi:chat-outline"></ha-icon>${esc(a)}</div>`).join("")}</div>
      <div class="aih aihr"><ha-icon icon="mdi:shield-check-outline"></ha-icon>Privacy & data sharing</div>
      <div class="aipriv"><span class="aipi loc"><ha-icon icon="mdi:server-outline"></ha-icon></span><span class="ast"><b>Local AI</b><small>With a locally hosted assistant such as Ollama, your layout can remain within your home network.</small></span></div>
      <div class="aipriv"><span class="aipi cloud"><ha-icon icon="mdi:cloud-outline"></ha-icon></span><span class="ast"><b>Cloud AI</b><small class="warn">Your home's layout information may be sent to the connected AI provider when requested.</small></span></div>
      <div class="ainote"><ha-icon icon="mdi:lock-outline"></ha-icon>Only devices exposed to Assist are visible to AI assistants.</div>
      ${p ? sec("prep", "mdi:format-list-checks", "Prepare your floorplan for AI", `Spatial readiness of ${esc(p.name)} \xB7 improves the accuracy of spatial answers`, prepOpen, r || !p ? rows.map(rowHtml).join("") : `<div class="airdy">Checking\u2026</div>`) : ""}
      ${sec("tech", "mdi:code-tags", "Technical information", "Assist, MCP and automation actions", !!d.tech, `<b class="aisub">Supported access</b><p>Home Assistant conversation agents and AI applications connected through the Home Assistant MCP Server.</p><b class="aisub">Automation actions</b>${acts.map((a) => `<div class="aiact"><code>device_floorplan.${a}</code><button class="small" data-act="aicopy" data-v="device_floorplan.${a}" title="Copy" aria-label="Copy device_floorplan.${a}"><ha-icon icon="mdi:content-copy"></ha-icon></button></div>`).join("")}<small>Automation actions remain available independently of AI sharing.</small>`)}
      <div class="acts"><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="aisave">Save</button></div></div></div>`;
  },
  _connGuideHtml(stacked = false) {
    const A = (x, w) => `<rect x="${x}" y="4" width="${w}" height="32" class="cga"/>`;
    const B = (x, w) => `<rect x="${x}" y="4" width="${w}" height="32" class="cgb"/>`;
    const arrow = '<path d="M12 20H58M53 15l5 5-5 5" class="cgarr"/>';
    const pics = [
      `${A(2, 40)}${B(30, 40)}<rect x="30" y="4" width="12" height="32" class="cgo"/>${arrow}`,
      `${A(2, 32)}${B(40, 32)}<path d="M37 4V15M37 25V36" class="cgw"/><rect x="31" y="15" width="12" height="10" class="cgo"/>${arrow}`,
      `${A(2, 31)}${B(41, 31)}<path d="M37 4V36" class="cgw"/><path d="M34 17l6 6M40 17l-6 6" class="cgx"/>`
    ];
    const rows = [
      ["Open space", "Overlap the room shapes where rooms are open to each other."],
      ["Doorway", "Overlap them only at the door opening."],
      ["Solid wall", "Leave a small gap between the shapes."]
    ];
    return `<div class="cguide ${stacked ? "stk" : ""}">${rows.map((r, i) => `<div class="cgrow"><svg viewBox="0 0 74 40" aria-hidden="true">${pics[i]}</svg><span><b>${r[0]}</b><small>${r[1]}</small></span></div>`).join("")}
      <div class="cgnote"><ha-icon icon="mdi:information-outline"></ha-icon>Correct connections make light stop at walls and give AI assistants the right rooms and routes.</div></div>`;
  },
  _aiPicture() {
    const zc = (CONN.zigbee || {}).color || "#e07a1f";
    const P = (x, y) => `left:${x / 200 * 100}%;top:${y / 130 * 100}%`;
    const mk = (x, y, icon, big) => `<span class="aimk ${big ? "big" : ""}" style="${P(x, y)};--c:${zc}"><ha-icon icon="${icon}"></ha-icon></span>`;
    const lab = (x, y, t) => `<span class="aidist" style="${P(x, y)}">${t}</span>`;
    return `<div class="aipic" aria-label="Device Floorplan tells your AI assistant where devices are and how far apart"><div class="aiplanw"><svg viewBox="0 0 200 130" class="aiplan" aria-hidden="true">
        <rect x="8" y="8" width="104" height="70" class="air r1"/><rect x="116" y="8" width="76" height="52" class="air r2"/>
        <rect x="8" y="82" width="104" height="40" class="air r3"/><rect x="116" y="64" width="76" height="58" class="air r4"/>
        <text x="16" y="22" class="ait">Living Room</text><text x="124" y="22" class="ait">Bathroom</text><text x="16" y="98" class="ait">Entrance</text><text x="124" y="116" class="ait">Kitchen</text>
        <path d="M88 56 L36 40" class="airoute"/><path d="M88 56 L150 96" class="airoute"/>
      </svg>${lab(60, 47, "1.8 m")}${lab(124, 80, "2.4 m")}${mk(36, 40, "mdi:thermometer")}${mk(150, 96, "mdi:power-socket-eu")}${mk(88, 56, "mdi:router-wireless", true)}</div>
      <span class="aiarr" aria-hidden="true">\u2192</span>
      <div class="aibot"><span class="aiboti"><ha-icon icon="mdi:robot-outline"></ha-icon></span><div class="aiq">Which Zigbee devices are closest to my coordinator?</div><div class="aia"><ha-icon icon="mdi:creation"></ha-icon><span>The living room temperature sensor (1.8 m) and the kitchen smart plug (2.4 m).</span></div></div>
      <div class="aicap">From device information to spatial intelligence</div></div>`;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _bindRoot() {
    const root = this.shadowRoot;
    root.addEventListener("click", (e) => this._onClick(e));
    root.addEventListener("change", (e) => this._onChange(e));
    root.addEventListener("dblclick", (e) => {
      const c = e.target.closest && e.target.closest("[data-shc]");
      const pts = c && this.s.shapeEdit && (this.work.shapes || {})[this.s.shapeEdit];
      if (!pts || pts.length <= 3) return;
      e.preventDefault();
      this._change(() => pts.splice(Number(c.dataset.shc), 1));
    });
    root.addEventListener("input", (e) => this._onInput(e));
    const hxHi = (aid) => {
      for (const el of root.querySelectorAll("[data-hroom]")) el.classList.toggle("hi", el.dataset.hroom === aid);
      for (const el of root.querySelectorAll(".hrooms")) el.classList.toggle("hion", !!aid);
    };
    root.addEventListener("pointerover", (e) => {
      const r = e.target.closest && e.target.closest("[data-hxrow]");
      if (r) hxHi(r.dataset.hxrow);
    });
    root.addEventListener("pointerout", (e) => {
      const r = e.target.closest && e.target.closest("[data-hxrow]");
      if (r && !(e.relatedTarget && r.contains(e.relatedTarget))) hxHi(null);
    });
    root.addEventListener("pointerdown", (e) => {
      this._downBg = !!(e.target && e.target.dataset && e.target.dataset.act === "modalbg");
    }, true);
    root.addEventListener("pointerdown", (e) => this._dzDown(e));
    root.addEventListener("pointerdown", (e) => this._spinDown(e));
    root.addEventListener("pointerdown", (e) => this._frDown(e));
    root.addEventListener("pointerdown", (e) => this._onDown(e));
    root.addEventListener("pointermove", (e) => this._onMove(e));
    root.addEventListener("pointerup", (e) => this._onUp(e));
    root.addEventListener("pointercancel", (e) => this._onUp(e, true));
    root.addEventListener("dragstart", (e) => this._onDragStart(e));
    root.addEventListener("dragover", (e) => {
      if (!e.target.closest) return;
      if (e.target.closest("[data-vp]")) {
        e.preventDefault();
        if (this._listDrag && this._listDrag.dev) {
          if (!this._listHover || this._listHover.id !== this._listDrag.dev) this._listHover = { id: this._listDrag.dev };
          this._bondHover(this._listHover, e.clientX, e.clientY);
        }
      }
      const drop = e.target.closest("[data-drop]");
      if (drop) {
        e.preventDefault();
        drop.classList.add("over");
      }
    });
    root.addEventListener("dragleave", (e) => {
      const drop = e.target.closest && e.target.closest("[data-drop]");
      if (drop) drop.classList.remove("over");
    });
    root.addEventListener("drop", (e) => {
      const drop = e.target.closest && e.target.closest("[data-drop]");
      if (drop) {
        e.preventDefault();
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) this._formPickFile(file);
        return;
      }
      this._onDrop(e);
    });
    root.addEventListener("wheel", (e) => {
      const fst = e.composedPath().find((n) => n.classList && n.classList.contains("frstage"));
      if (fst) {
        const r2 = fst.getBoundingClientRect();
        const k2 = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r2.height : 1;
        const v = this._dzState();
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          this._dzTo(fst, v.z * Math.exp(-e.deltaY * k2 * 0.01), (e.clientX - r2.left) / r2.width * 100, (e.clientY - r2.top) / r2.height * 100);
        } else if (v && v.z > 1) {
          e.preventDefault();
          const dx2 = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k2;
          const dy2 = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k2;
          this._dzPan(fst, -dx2 / r2.width * 100, -dy2 / r2.height * 100);
        }
        return;
      }
      const pinch = e.ctrlKey || e.metaKey;
      const now = Date.now();
      const onVp = !!(this._vp && this._vp.contains(e.composedPath()[0]));
      if (pinch) {
        e.preventDefault();
        if (!(this._pinchT && now - this._pinchT < 250)) this._pinchVp = onVp;
        this._pinchT = now;
        if (!this._vp || !this._pinchVp) return;
      } else {
        this._pinchT = 0;
        if (!onVp) return;
        if (e.target.closest && e.target.closest(".mbox, .refpop, .stackpop, .ipop, .lmenu")) return;
      }
      const s = this.s;
      const r = this._vp.getBoundingClientRect();
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1;
      if (pinch) {
        const vx = (e.clientX - r.left) / r.width * 100;
        const vy = (e.clientY - r.top) / r.height * 100;
        this._zoomTo(this._zt() * Math.exp(-e.deltaY * k * 0.01), vx, vy);
        return;
      }
      if (s.z <= 1) return;
      e.preventDefault();
      const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k;
      const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k;
      const lim = (v) => clamp(v, 100 * (1 - s.z), 0);
      s.tx = lim(s.tx - dx / r.width * 100);
      s.ty = lim(s.ty - dy / r.height * 100);
      this._layout();
      clearTimeout(this._zoomT);
      this._zoomT = setTimeout(() => this._render(), 160);
    }, { passive: false });
    root.addEventListener("keydown", (e) => {
      if (e.target.id === "lenin" && e.key === "Enter") this._applyScale();
      if (e.key === "Escape" && (e.target.id === "lenin" || e.target.id === "reflen")) {
        e.stopPropagation();
        if (e.target.id === "lenin") Object.assign(this.s, { m1: null, m2: null, mh: null, ask: false, skipAuto: false, lenInput: "" });
        else this.s.refSel = null;
        this._render();
      }
      if (e.target.id === "reflen" && e.key === "Enter") this._saveRefLen();
      if (e.target.id === "rname" && e.key === "Enter") this._renamePlan();
      if (e.target.matches && e.target.matches("[data-drop]") && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        e.target.click();
      }
    });
  },
  _onInput(e) {
    const t = e.target;
    if (t.id === "scalek") return this._propScaleLive(Number(t.value) / 100, false);
    if (t.id === "rbpicop") return this._onChange(e);
    if (t.dataset && t.dataset.hfor && t.type === "number") return this._setHeight(t, false);
    if (t.id === "q") {
      this.s.q = t.value;
      this._fresh = null;
      this._render();
    } else if (t.id === "ftq") {
      this.s.ftq = t.value;
      this._render();
    } else if (t.id === "lenin") {
      this.s.lenInput = t.value;
    } else if (t.id === "reflen") {
      this.s.refLen = t.value;
    } else if (t.id === "devlabel") {
      const pos = this.work.positions[this.s.sel];
      const d = this.byId.get(this.s.sel);
      if (!pos || !d) return;
      const v = t.value.trim();
      if (v && v !== d.name) pos.label = v.slice(0, 60);
      else delete pos.label;
      this._scheduleSave();
    } else if (t.id === "bondprimary") {
      const b = this._bondOf(this.s.sel);
      if (!b) return;
      this._pushUndo();
      const meta = { ...this._bondMeta(b[0]) };
      if (t.value && t.value !== b[1][0]) meta.primary = t.value;
      else delete meta.primary;
      this.work.bond_meta = { ...this.work.bond_meta || {}, [b[0]]: meta };
      this._scheduleSave();
      this._render();
    } else if (t.id === "bondname" || t.id === "bondicon") {
      const b = this._bondOf(this.s.sel);
      if (!b) return;
      const meta = { ...this._bondMeta(b[0]) };
      const k = t.id === "bondname" ? "name" : "icon";
      const v = t.value.trim();
      if (v && (k === "name" || v.includes(":"))) meta[k] = v;
      else delete meta[k];
      this.work.bond_meta = { ...this.work.bond_meta || {}, [b[0]]: meta };
      this._scheduleSave();
    } else if (t.id === "phname") {
      const ph = (this.work.phantoms || {})[t.dataset.ph];
      if (ph) {
        ph.name = t.value.trim() || "Phantom";
        this._scheduleSave();
      }
    } else if (t.id === "rname") {
      this.s.dialog.name = t.value;
    } else if (t.dataset && t.dataset.frin && this.s.dialog && this.s.dialog.type === "frame") {
      const d = this.s.dialog;
      const k = t.dataset.frin;
      const n = Number(t.value);
      if (t.value === "" || !Number.isFinite(n)) return;
      const v = Math.round(Math.max(-45, Math.min(33, n)));
      if (d.linked) d.t = d.r = d.b = d.l = v;
      else d[k] = v;
      this._frShow(d, k);
    } else if (t.id === "fname" || t.id === "flevel" || t.id === "fceiling") {
      this.s.form = { ...this.s.form || {}, [{ fname: "name", flevel: "level", fceiling: "ceiling" }[t.id]]: t.value };
    }
  },
  _setHeight(t, now) {
    const id = this.s.sel;
    const pos = id && this.work.positions[id];
    if (!pos) return;
    const auto = t.value === "auto";
    const v = t.value === "" || auto ? null : Math.min(10, Math.max(0, Math.round(Number(t.value) * 100) / 100));
    if (v != null && !Number.isFinite(v)) return;
    const bond = this._bondOf(id);
    const box = t.dataset.hfor === "box";
    const apply = () => {
      const recs = box ? [pos.box].filter(Boolean) : (bond ? bond[1] : [id]).map((m) => this.work.positions[m]).filter(Boolean);
      for (const r of recs) {
        if (v == null) delete r.h;
        else r.h = v;
        if (box) continue;
        if (v == null && !auto && t.type !== "number") r.h_off = true;
        else delete r.h_off;
      }
    };
    if (now) return this._change(apply);
    if (!t._undoDone) {
      this._pushUndo();
      t._undoDone = true;
    }
    apply();
    this._scheduleSave();
  },
  _onChange(e) {
    const t = e.target;
    const act = t.dataset.act;
    if (act === "dashsrc") {
      if (this.s.dialog) this.s.dialog.src = t.value || "";
      return;
    }
    if (act === "lighttypes") {
      const fake = { dataset: { act: "lighttype", type: t.value } };
      fake.closest = () => fake;
      this._onClick({ target: fake });
      return;
    }
    if (t.dataset && t.dataset.hfor) {
      if (t.type !== "number") this._setHeight(t, true);
      return;
    }
    if (t.id === "fnorth") {
      this.s.form = { ...this.s.form || {}, north: t.value === "" ? null : Number(t.value) };
      this._render();
      return;
    }
    if (t.id === "fwhere") {
      this.s.form = { ...this.s.form || {}, where: t.value, name: this.shadowRoot.getElementById("fname").value };
      const fl = t.value.startsWith("floor:") && this.floors.find((x) => `floor:${x.floor_id}` === t.value);
      if (fl && (!this.s.form.name || this.floors.some((x) => x.name === this.s.form.name))) this.s.form.name = fl.name;
      this._render();
      return;
    }
    if (t.id === "rbadd" && t.value && this.s.dialog && this.s.dialog.type === "robot") {
      this.s.dialog = this._robotDialog(this._plan(), t.value);
      return this._render();
    }
    if (t.id === "rbpicop" && this.s.dialog && this.s.dialog.type === "robot") {
      this.s.dialog.op = Number(t.value);
      const draw = this.shadowRoot.getElementById("rbdraw");
      if (draw) draw.innerHTML = this._rbDraw(this.s.dialog, this._rbData(this.s.dialog));
      return;
    }
    if (t.dataset && t.dataset.rbpace && this.s.dialog && this.s.dialog.type === "robot") {
      const d = this.s.dialog;
      const k = t.dataset.rbpace;
      if (k === "*") d.paceDef = Number(t.value);
      else if (t.value === "") delete d.pace[k];
      else d.pace[k] = Number(t.value);
      if (k === "*") this._render();
      return;
    }
    if (t.id === "rbsrc" && this.s.dialog && this.s.dialog.type === "robot") {
      const d = this.s.dialog;
      d.source = t.value;
      this._rbPic(d);
      if (!d.m) this._rbAuto(d);
      return this._render();
    }
    if (t.id === "bondname" || t.id === "bondicon" || t.id === "phname" || t.id === "devlabel") return this._render();
    if (act === "phuse") {
      const ph = (this.work.phantoms || {})[t.dataset.ph];
      const m = t.dataset.m;
      const d = this.byId.get(m);
      if (!ph || !d) return;
      const all = (d.entities || []).filter((e2) => ["sensor", "binary_sensor", "climate"].includes(e2.domain)).map((e2) => e2.entity_id);
      const box = t.closest(".uses");
      const checked = [...box.querySelectorAll("input[data-act=phuse]")].filter((x) => x.checked).map((x) => x.dataset.e);
      this._change(() => {
        const u = { ...ph.uses || {} };
        if (!checked.length || checked.length === all.length) delete u[m];
        else u[m] = checked;
        if (Object.keys(u).length) ph.uses = u;
        else delete ph.uses;
      });
      return;
    }
    if (act === "openlink") {
      const pos = this.work.positions[this.s.sel];
      if (pos && t.value) this._change(() => pos.opening = { link: t.value, side: 1 });
      return;
    }
    if (act === "pichl" || act === "pichlcol") {
      const pos = this._bodyRec(this.s.sel);
      if (!pos || !pos.pic) return;
      if (act === "pichl") this.s.picPrev = t.value ? "hl" : "on";
      return this._change(() => {
        if (act === "pichl") {
          if (t.value) pos.pic.hl = { look: t.value, color: (pos.pic.hl || {}).color || "#2196f3" };
          else delete pos.pic.hl;
        } else if (pos.pic.hl) pos.pic.hl.color = t.value;
      });
    }
    if (act === "piclook" || act === "picnum" || act === "pictint" || act === "pictinton") {
      const pos = this._bodyRec(this.s.sel);
      if (!pos || !pos.pic) return;
      if (act === "piclook") this.s.picPrev = t.dataset.k;
      return this._change(() => {
        const p = pos.pic;
        if (act === "piclook") {
          const looks = { ...p.looks || {} };
          if (t.value === PIC_DEF[t.dataset.k]) delete looks[t.dataset.k];
          else looks[t.dataset.k] = t.value;
          if (Object.keys(looks).length) p.looks = looks;
          else delete p.looks;
        } else if (act === "picnum") p[t.dataset.k] = Number(t.value);
        else if (act === "pictint") p.tint = t.value;
        else if (t.checked) p.tint = (this.shadowRoot.querySelector('[data-act="pictint"]') || {}).value || "#9aa4ae";
        else delete p.tint;
      });
    }
    if (act === "what") {
      this.s.whatOpen = null;
      const key = t.dataset.key;
      if (t.value === "ident:accept") {
        this._identSet([key], "accept");
        return;
      }
      const [cat, sub] = (t.value || ":").split(":");
      const appl = cat === "appliances" && sub && APPL_KINDS[sub] ? sub : null;
      const kind = sub && !appl ? sub : cat && !appl ? "other" : null;
      const d = this.byId.get(key);
      const pos = this.work.positions[key];
      if (d && pos) {
        const mainD = (this.mainEntity[key] || d.main_entity || "").split(".")[0];
        const as = cat ? CAT_AS[cat] || null : null;
        if (["light", "switch", "fan"].includes(mainD) && (!pos.as || ["light", "switch", "fan"].includes(pos.as)) && (pos.as || null) !== as && !appl) {
          this._change(() => {
            if (as) pos.as = as;
            else delete pos.as;
          });
        }
      }
      if (d) d.category = cat || d.category_auto || d.group;
      this._ws("devices/options", { device_id: key, category: cat || null, appliance: appl, kind }).then((r) => {
        this.deviceOpts = r.device_opts || this.deviceOpts;
        this._render();
      }).catch((err) => this._saveError(err));
      return;
    }
    if (act === "splitas") {
      const key = this.s.sel;
      if (this.work.positions[key]) this._change(() => {
        if (t.value) this.work.positions[key].as = t.value;
        else delete this.work.positions[key].as;
      });
      return;
    }
    if (t.id === "airr" || t.id === "airs") {
      const pos = this.work.positions[this.s.sel];
      if (!pos) return;
      const cur = this._air(this.s.sel);
      const v = parseFloat(String(t.value).replace(",", "."));
      if (!(v > 0)) return this._render();
      const W = this._realW();
      this._change(() => {
        pos.air = { ...this._airKeep(cur), ...t.id === "airr" ? { r: W ? v / W * 100 : v } : { s: v } };
      });
      return;
    }
    if (t.id === "xmasgl") {
      const pos = this.work.positions[this._lightLead(this.s.sel)];
      if (!pos || !pos.light) return;
      this._change(() => pos.light = { ...pos.light, gl: Number(t.value) });
      return;
    }
    if (t.id === "xmascm") {
      const pos = this.work.positions[this._lightLead(this.s.sel)];
      if (!pos || !pos.light) return;
      this._change(() => {
        pos.light = { ...pos.light, cm: Number(t.value) };
        delete pos.light.size;
      });
      return;
    }
    if (t.id === "xmask") {
      const pos = this.work.positions[this._lightLead(this.s.sel)];
      if (!pos || !pos.light) return;
      this._change(() => pos.light = { ...pos.light, k: Number(t.value) });
      return;
    }
    if (t.id === "lightk" || t.id === "lighthex") {
      const lead = this._lightLead(this.s.sel);
      const pos = this.work.positions[lead];
      if (!pos) return;
      const cur = this._shape(lead);
      this._change(() => {
        pos.light = { ...pos.light || { type: cur.type }, type: cur.type, color: t.id === "lightk" ? `k:${t.value}` : t.value };
      });
      return;
    }
    if (t.id === "lightr" || t.id === "lightw" || t.id === "lighth") {
      const lead = this._lightLead(this.s.sel);
      const pos = this.work.positions[lead];
      const v = parseFloat(String(t.value).replace(",", "."));
      if (!pos || !(v > 0)) return this._render();
      const W = this._realW();
      const pct = W ? v / W * 100 : v;
      const cur = this._shape(lead);
      this._change(() => {
        const l = { ...pos.light || { type: cur.type }, type: cur.type };
        if (t.id === "lightr") l.r = pct;
        if (t.id === "lightw") {
          l.w = pct;
          if (l.h == null) l.h = cur.h;
        }
        if (t.id === "lighth") {
          l.h = pct * this._ratio();
          if (l.w == null) l.w = cur.w;
        }
        if (["strip", "screen", "line"].includes(cur.type) && l.x2 == null) Object.assign(l, { x2: cur.x2, y2: cur.y2 });
        if (["screen", "line"].includes(cur.type) && l.x1 == null) Object.assign(l, { x1: cur.x1, y1: cur.y1 });
        pos.light = l;
      });
      return;
    }
    if (t.id === "lighta") {
      const lead = this._lightLead(this.s.sel);
      const pos = this.work.positions[lead];
      const v = parseFloat(String(t.value).replace(",", "."));
      if (!pos || !(v >= 0)) return this._render();
      const cur = this._shape(lead);
      this._change(() => pos.light = { ...pos.light || {}, type: cur.type, x1: cur.x1, y1: cur.y1, x2: cur.x2, y2: cur.y2, r: (pos.light && pos.light.r) ?? cur.r, a: Math.min(60, v) });
      return;
    }
    if (act === "bondtap" || act === "bondshow") {
      const b = this._bondOf(this.s.sel);
      if (!b) return;
      const meta = { ...this._bondMeta(b[0]) };
      const k = act === "bondtap" ? "tap" : "show";
      if (t.value) meta[k] = t.value;
      else delete meta[k];
      this._change(() => this.work.bond_meta = { ...this.work.bond_meta || {}, [b[0]]: meta });
      return;
    }
    if (act === "phvalue" || act === "phone") {
      const ph = (this.work.phantoms || {})[String(this.s.sel).slice(3)];
      if (!ph) return;
      this._change(() => {
        if (act === "phvalue") {
          ph.value = t.value;
          if (t.value === "one" && !ph.one) ph.one = (ph.members || [])[0];
        } else ph.one = t.value;
      });
      return;
    }
    if (t.id === "file") return this._uploadFile(this._plan(), t.files && t.files[0]);
    if (t.id === "propfile" && this.s.dialog && this.s.dialog.type === "prop") {
      this.s.dialog.file = t.files && t.files[0] || null;
      return this._render();
    }
    if (t.id === "pickfile") return this._formPickFile(t.files && t.files[0]);
    if (t.id === "importfile") return this._importPlan(t.files && t.files[0]);
    if (act === "dashkey") return this._loadDashCfg(t.value);
    if (act === "dashplan") {
      const d = this.s.dialog;
      const inp = this.shadowRoot.querySelector('[data-act="dashname"]') || this.shadowRoot.getElementById("nd_name");
      if (inp) d.name = inp.value;
      const set = new Set(d.plans);
      if (t.checked) set.add(t.value);
      else set.delete(t.value);
      const autoName = d.name === this._dashName();
      d.plans = [...set];
      if (autoName) d.name = this._dashName();
      return this._render();
    }
    if (act === "dashscope") {
      const d = this.s.dialog;
      const inp = this.shadowRoot.querySelector('[data-act="dashname"]') || this.shadowRoot.getElementById("nd_name");
      if (inp) d.name = inp.value;
      const auto = d.type !== "adddash" || d.name === this._dashName();
      d.scope = t.value;
      if (d.type === "adddash" && auto) d.name = this._dashName();
      else if (d.type === "newdash" && !d.mobile && d.name === d.autoName) d.name = d.autoName = d.scope === "prop" && this._dashProp() ? this._dashProp().name : "Floorplan";
      return this._render();
    }
    if (act === "dashside") {
      this.s.dialog.sidebar = t.checked;
      return;
    }
    if (act === "dashwhere") {
      Object.assign(this.s.dialog, { where: t.value, view: this.s.dialog.view ?? this._firstFreeView() });
      return this._render();
    }
    if (act === "dashview") {
      this.s.dialog.view = t.value;
      return;
    }
    if (act === "replacedev" && t.value) {
      const old = this.s.sel;
      const nid = t.value;
      this._change(() => {
        this.work.positions[nid] = { ...this.work.positions[old] };
        delete this.work.positions[nid].approx;
        delete this.work.positions[old];
      });
      this.s.sel = nid;
      this._markSeen([nid]);
      this._render();
      return;
    }
    if (act === "formimg") {
      this.s.form = { ...this.s.form || {}, img: t.value, name: this.shadowRoot.getElementById("fname").value };
      this._render();
    } else if (act === "colorby") {
      this.s.colorBy = t.value;
      lsSet("colorBy", t.value);
      this._render();
    } else if (act === "names") {
      this.s.names = t.value;
      lsSet("names", t.value);
      this._render();
    } else if (act === "groupby") {
      this.s.groupBy = t.value;
      lsSet("groupBy", t.value);
      this.s.collapsed = {};
      this._render();
    } else if (act === "allfloors") {
      this.s.allFloors = t.checked;
      this._render();
    } else if (act === "queue") {
      this.s.queue = t.checked;
    } else if (act === "aishare") {
      if (this.s.dialog) this.s.dialog.on = t.checked;
      this._render();
    } else if (act === "guidebox") {
      this.s.guide = t.checked;
      lsSet("guide", t.checked);
      this._render();
    } else if (act === "setupchk") {
      const f = this.s.setup;
      const list = f[t.dataset.key];
      const i = list.indexOf(t.dataset.val);
      if (i >= 0) list.splice(i, 1);
      else list.push(t.dataset.val);
      this._render();
    } else if (act === "setupauto") {
      this.s.setup[t.dataset.key] = t.checked;
      this._render();
    } else if (act === "roomdev") {
      this.s.layers = { ...this.s.layers, roomdev: t.checked };
      lsSet("layers", this.s.layers);
      this._render();
    }
  }
});

var DF_VIEWS_KEY = "__views";
Object.assign(DeviceFloorplanPanel.prototype, {
  _propFlows: {
    1: [["name", "Property"], ["site", "Site plan"], ["house", "House"], ["manage", "Manage"], ["floors", "Floors"], ["review", "Review"]],
    2: [["name", "Property"], ["select", "Select"], ["align", "Align"], ["areas", "Areas"], ["floors", "Floors"], ["review", "Review"]],
    3: [["name", "Property"], ["create", "Site plan"], ["select", "Main floor"], ["align", "Align"], ["floors", "Floors"], ["review", "Review"]]
  },
  _propFlow(d) {
    return this._propFlows[d.opt] || this._propFlows[2];
  },
  _propKey(d, i = d.step) {
    return i < 0 ? "start" : (this._propFlow(d)[i] || [])[0];
  },
  _propOpen() {
    const pr = this.property;
    const cfg = this._hass && this._hass.config || {};
    const opt = pr ? pr.option || 2 : null;
    const last = (this._propFlows[opt || 2] || []).length - 1;
    const d = {
      type: "prop",
      step: pr ? last : -1,
      max: pr ? last : -1,
      opt,
      manage: pr ? pr.manage || null : null,
      hname: "House",
      name: pr ? pr.name : cfg.location_name || "Home",
      location: pr ? pr.location : cfg.latitude != null ? { lat: cfg.latitude, lon: cfg.longitude } : null,
      site: pr ? pr.site_plan : null,
      main: pr ? pr.main_plan : null,
      areas: {},
      linked: pr && pr.linked ? pr.linked.map((b) => ({ ...b })) : [],
      views: pr && Array.isArray(pr.views) ? [...pr.views] : [],
      chk: null,
      saved: !!pr,
      err: null
    };
    for (const p of this.plans) this._signImage(p);
    if (pr) {
      this._propAlignInit(d);
      const m = this.plans.find((p) => p.id === pr.main_plan);
      const st = this.plans.find((p) => p.id === pr.site_plan);
      if (pr.option === 1 && m && st && d.w) Object.assign(d, { hx: d.x, hy: d.y, hw: d.w, ha: d.a, hh: d.w * (m.height / m.width) * (st.width / st.height), hname: m.name });
      this._propCheck(d);
      if (!pr.done) {
        let i = 0;
        for (; i < last; i++) if (!this._propCanNext({ ...d, step: i })) break;
        Object.assign(d, { step: i, max: i });
      }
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
    d.w0 = d.measured ? main.width * ms / (site.width * mr) * 100 : null;
    const eye = d.measured && on && on.fit === "visual" && on.w;
    Object.assign(d, { k: eye ? on.w / d.w0 : 1, fit: eye ? "eye" : null, scaleOpen: !!eye, floorsFix: null, measureOther: false });
    d.scaleSnap = { k: d.k, fit: d.fit, floorsFix: null };
    d.w = d.measured ? d.w0 * d.k : on ? on.w : 30;
    d.a = on ? on.a || 0 : 0;
    d.alignFor = `${d.site}|${d.main}`;
  },
  _scaleCtx(d) {
    const al = d.type === "align";
    return { T: this.plans.find((p) => p.id === (al ? d.plan : d.main)), B: this.plans.find((p) => p.id === (al ? d.ref : d.site)) };
  },
  _scaleSet(d) {
    if (!d.measured) return;
    if (d.type !== "align") {
      d.w = d.w0 * d.k;
      return;
    }
    const cx = d.x + d.w / 2;
    const cy = d.y + d.h / 2;
    Object.assign(d, { w: d.w0 * d.k, h: d.h0 * d.k });
    Object.assign(d, { x: cx - d.w / 2, y: cy - d.h / 2 });
  },
  _propScaleLive(k, render) {
    const d = this.s.dialog;
    if (!d || !["prop", "align"].includes(d.type) || !d.measured) return;
    d.k = Math.min(1.25, Math.max(0.75, k));
    this._scaleSet(d);
    const root = this.shadowRoot;
    const w = root.querySelector(".alimgw");
    const { T, B } = this._scaleCtx(d);
    if (w && d.type === "align") {
      const W = d.o.x2 - d.o.x1;
      const H = d.o.y2 - d.o.y1;
      Object.assign(w.style, { left: `${(d.x - d.o.x1) / W * 100}%`, top: `${(d.y - d.o.y1) / H * 100}%`, width: `${d.w / W * 100}%`, height: `${d.h / H * 100}%` });
    } else if (w && T && B) {
      w.style.width = `${d.w}%`;
      w.style.height = `${d.w * (T.height / T.width) * (B.width / B.height)}%`;
    }
    const pc = root.getElementById("scalepc");
    if (pc) pc.textContent = `${Math.round(d.k * 1e3) / 10} %`;
    const sl = root.getElementById("scalek");
    if (sl && Number(sl.value) !== Math.round(d.k * 200) / 2) sl.value = Math.round(d.k * 200) / 2;
    if (render) this._render();
    else clearTimeout(this._scaleT), this._scaleT = setTimeout(() => this._render(), 400);
  },
  _mainOnSiteFit(d) {
    const main = this.plans.find((p) => p.id === d.main);
    return !!(main && main.on_site && main.on_site.fit === "visual");
  },
  _propScaleFloors(d) {
    const { T, B } = this._scaleCtx(d);
    const tid = T && T.id;
    const fl = this.plans.filter((p) => p.id !== tid && p.id !== (B && B.id) && (d.type === "align" ? (p.frame_eff || {}).ref === tid : this._inHouse(p)));
    const ok = fl.filter((p) => this._mpp(p) && p.align && "x" in p.align);
    return { ok, other: fl.filter((p) => !ok.includes(p)) };
  },
  _propScaleChanges(d) {
    const { T: main, B: site } = this._scaleCtx(d);
    if (!main || !site) return [];
    if (!d.measured) {
      if (!d.measureOther) return [];
      const ms = this._mpp(main);
      const mr = this._mpp(site);
      if (ms && !mr) return [{ plan: site, refs: [{ ax: 0, ay: 50, bx: 100, by: 50, length: +(main.width * ms / (d.w / 100)).toFixed(2), dir: "h" }] }];
      if (mr && !ms) return [{ plan: main, refs: [{ ax: 0, ay: 50, bx: 100, by: 50, length: +(site.width * mr * d.w / 100).toFixed(2), dir: "h" }] }];
      return [];
    }
    const k = d.k || 1;
    if (Math.abs(k - 1) < 5e-4 || !d.fit || d.fit === "eye") return [];
    if (d.fit === "house") return [{ plan: site, f: 1 / k }];
    return [{ plan: main, f: k }, ...d.floorsFix === "fix" ? this._propScaleFloors(d).ok.map((p) => ({ plan: p, f: k })) : []];
  },
  async _propScaleApply(d) {
    for (const c of this._propScaleChanges(d)) {
      const refs = c.refs || (c.plan.refs || []).map((r) => ({ ...r, length: +Math.min(1e4, Math.max(0.01, r.length * c.f)).toFixed(3) }));
      const res = await this._ws("plan/update", { plan_id: c.plan.id, refs });
      Object.assign(c.plan, { refs: res.refs || refs });
    }
  },
  _propWidths(d) {
    const { T: main, B: site } = this._scaleCtx(d);
    const ms = this._mpp(main);
    const mr = this._mpp(site);
    return { house: ms ? main.width * ms : null, site: mr ? site.width * mr : null };
  },
  _propScaleHtml(d, name) {
    const W = this._propWidths(d);
    const { T, B } = this._scaleCtx(d);
    if (!T || !B) return "";
    const tid = T.id;
    const bid = B.id;
    const m = (v) => `${v.toFixed(1)} m`;
    if (!d.measured) {
      if (!W.house === !W.site) return "";
      const known = W.house ? tid : bid;
      const other = W.house ? bid : tid;
      const ch = this._propScaleChanges({ ...d, measureOther: true })[0];
      const wide = ch ? ch.refs[0].length : 0;
      return `<label class="pachoice"><input type="checkbox" data-act="scalemeasure" ${d.measureOther ? "checked" : ""}><span><b>Measure ${esc(name(other))} from ${esc(name(known))}</b><small>With the size you set here, ${esc(name(other))} is ${m(wide)} wide. Its measurement is saved when you finish.</small></span></label>`;
    }
    if (!d.scaleOpen) return "";
    const k = d.k || 1;
    const changed = Math.abs(k - 1) >= 5e-4;
    const fl0 = d.type === "align";
    const opt = (v, title, sub) => `<label class="pachoice ${d.fit === v ? "on" : ""}"><input type="radio" name="scalefit" data-act="scalefit" data-v="${v}" ${d.fit === v ? "checked" : ""}><span><b>${title}</b><small>${sub}</small></span></label>`;
    const fl = changed && d.fit === "site" ? this._propScaleFloors(d) : { ok: [], other: [] };
    const names = (arr) => arr.map((p) => esc(p.name)).join(", ");
    const floorsQ = fl.ok.length ? `<div class="scaleq"><b>${names(fl.ok)} ${fl.ok.length === 1 ? "is" : "are"} lined up to ${esc(name(tid))} in metres.</b>
        <label class="pachoice ${d.floorsFix === "fix" ? "on" : ""}"><input type="radio" name="scalefl" data-act="scalefl" data-v="fix" ${d.floorsFix === "fix" ? "checked" : ""}><span><b>Recalibrate ${fl.ok.length === 1 ? "it" : "them"} too (\xD7 ${k.toFixed(2)})</b><small>${fl.ok.length === 1 ? "It stays" : "They stay"} lined up.</small></span></label>
        <label class="pachoice ${d.floorsFix === "keep" ? "on" : ""}"><input type="radio" name="scalefl" data-act="scalefl" data-v="keep" ${d.floorsFix === "keep" ? "checked" : ""}><span><b>Keep their measurements</b><small>${fl.ok.length === 1 ? "It no longer lines" : "They no longer line"} up with ${esc(name(tid))}; align ${fl.ok.length === 1 ? "it" : "them"} again in Floors.</small></span></label></div>` : "";
    const warn = fl.other.length ? `<p class="fhelp">${names(fl.other)}: not measured or not aligned, so ${fl.other.length === 1 ? "it isn't" : "they aren't"} changed.</p>` : "";
    const q = changed ? `<p class="scaleqt">Which measurements should we keep?</p>
      ${fl0 ? "" : opt("house", `Keep ${esc(name(tid))}'s measurements`, `${esc(name(bid))} will be recalibrated (${m(W.site)} \u2192 ${m(W.site / k)} wide).<span class="rectag">Recommended if your floorplan was measured more accurately.</span>`)}
      ${opt("site", `Keep ${esc(name(bid))}'s measurements`, `${esc(name(tid))} will be recalibrated (${m(W.house)} \u2192 ${m(W.house * k)} wide).${fl0 ? `<span class="rectag">Recommended: ${esc(name(bid))} is the reference.</span>` : ""}`)}
      ${opt("eye", "Keep both measurements: visual alignment only", `Each plan keeps its own measurements; ${esc(name(tid))} is drawn at this size on ${esc(name(bid))} (${m(W.house * k)} there, ${m(W.house)} on its own plan).`)}
      ${floorsQ}${warn}<p class="fhelp">Your existing room boundaries and device positions remain unchanged relative to their floorplan images.</p>` : `<p class="fhelp">Drag the slider or a corner if the plans don't match.</p>`;
    return `<div class="scalepanel">
      <div class="scalehd"><ha-icon icon="mdi:ruler"></ha-icon><b>Adjust scale</b><span style="flex:1"></span><button class="link" data-act="scalereset" ${changed ? "" : "disabled"}>Reset scale</button><button class="small" data-act="scaleclose" title="Close: back to the size before" aria-label="Close Adjust scale">\u2715</button></div>
      <div class="scaleinfo"><ha-icon icon="mdi:information-outline"></ha-icon><div><p>Each floorplan has its own physical dimensions, defined in the <b>Measure</b> step of the Floorplan Editor.</p><p>When overlaying two floorplans, their images are scaled according to these dimensions. Differences in measurement or image accuracy may cause them not to match perfectly.</p><p>If you need to resize the floorplan image to achieve a better alignment, adjust its scale and choose which plan's original measurements you want to preserve.</p></div></div>
      <label class="scalesl"><span>Size: <b id="scalepc">${Math.round(k * 1e3) / 10} %</b></span><input type="range" id="scalek" min="75" max="125" step="0.5" value="${Math.round(k * 200) / 2}" aria-label="Size of ${esc(name(tid))} on ${esc(name(bid))}"><small class="fhelp">100% represents the size calculated from your existing measurements.</small></label>
      ${q}</div>`;
  },
  _scaleSizeRow(d) {
    const size = d.measured ? `<span class="alhint">Plans scaled to their measured dimensions. Images don't match?</span>${d.scaleOpen ? "" : `<button class="btn" data-act="scaleopen"><ha-icon icon="mdi:ruler"></ha-icon>Adjust scale</button>`}` : `<button class="btn" data-act="sitenudge" data-k="w" data-v="0.97" title="Smaller" aria-label="Smaller">\u2212</button><button class="btn" data-act="sitenudge" data-k="w" data-v="1.03" title="Larger" aria-label="Larger">+</button><span class="alhint">Measure both plans and the size is set for you.</span>`;
    return `<div class="alrow"><span class="ash">Size</span>${size}</div>`;
  },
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
      d.err = err && err.message || "Couldn't read the plans";
    }
    if (this.s.dialog === d) this._render();
  },
  _propOpenAreas(d) {
    return (d.chk && d.chk.areas || []).filter((a) => a.plans.length > 1 && !d.areas[a.id]);
  },
  _propCanNext(d) {
    const k = this._propKey(d);
    if (k === "start") return !!d.opt;
    if (k === "name") return !!(d.name || "").trim();
    if (k === "select") return !!(d.site && d.main && d.site !== d.main);
    if (k === "site") return !!d.site;
    if (k === "create") return !!(d.site || d.mk);
    if (k === "house") return !!(d.main || d.hw > 0.5 && d.hh > 0.5 && !this._propHouseWhy(d));
    if (k === "manage") return !!d.manage;
    if (k === "areas") return !!d.chk && !this._propOpenAreas(d).length;
    if (k === "align" && this._propScaleWhy(d)) return false;
    return true;
  },
  _propScaleWhy(d) {
    if (!d.measured || Math.abs((d.k || 1) - 1) < 5e-4) return "";
    if (!d.fit) return "Choose which measurements to keep";
    if (d.fit === "site" && this._propScaleFloors(d).ok.length && !d.floorsFix) return "Choose what happens to the other floors";
    return "";
  },
  _propRead(d) {
    const v = (id) => {
      const el = this.shadowRoot.getElementById(id);
      return el ? el.value : null;
    };
    const k = this._propKey(d);
    if (k === "name" && v("propname") != null) d.name = v("propname").trim();
    if (k === "create") {
      if (v("propw") != null) d.pw = Number(v("propw"));
      if (v("propd") != null) d.pd = Number(v("propd"));
    }
    if (k === "house") {
      if (v("prophname") != null) d.hname = v("prophname").trim();
    }
  },
  async _propGo(d, step) {
    this._propRead(d);
    const from = this._propKey(d);
    const to = this._propKey(d, step);
    const fwd = step > d.step;
    if (fwd && !this._propCanNext(d)) return;
    d.err = null;
    if (from === "start" && fwd) {
      if (d.flowFor !== d.opt) {
        d.flowFor = d.opt;
        d.max = 0;
      }
    }
    if (from === "create" && fwd && !d.site && !await this._propMakeSite(d)) return this._render();
    if (to === "align" && d.alignFor !== `${d.site}|${d.main}`) this._propAlignInit(d);
    if (to === "areas" && (!d.chk || d.chkFor !== `${d.site}|${d.main}`)) {
      d.chkFor = `${d.site}|${d.main}`;
      d.areas = {};
      await this._propCheck(d);
    }
    if (to === "floors" && fwd && from !== "floors") {
      if (from === "manage" && !d.main && !await this._propExtract(d)) return this._render();
      if (!await this._propSave(d, false)) return;
      await this._propCheck(d);
    }
    d.step = step;
    d.max = Math.max(d.max, step);
    this._render();
  },
  async _propMakeSite(d) {
    let file = null;
    let mpp = null;
    if (d.mk === "plain") {
      if (!(d.pw >= 2 && d.pw <= 2e3 && d.pd >= 2 && d.pd <= 2e3)) {
        d.err = "Enter the width and the depth of the plot in metres (2 to 2000).";
        return false;
      }
      const W = 1600;
      const H = Math.max(100, Math.round(W * d.pd / d.pw));
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const g = c.getContext("2d");
      g.fillStyle = "#eeebe3";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "rgba(0,0,0,.08)";
      g.lineWidth = 1;
      const step = W / d.pw * 5;
      for (let x = step; x < W; x += step) g.strokeRect(Math.round(x) + 0.5, -1, 0, H + 2);
      for (let y = step; y < H; y += step) g.strokeRect(-1, Math.round(y) + 0.5, W + 2, 0);
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      file = new File([blob], "site.png", { type: "image/png" });
      mpp = d.pw / W;
    } else if (d.mk === "image") {
      file = d.file;
      if (!file) {
        d.err = "Choose an image of your plot.";
        return false;
      }
    }
    try {
      const plan = await this._ws("plan/create", { name: "Site plan", kind: "view" });
      this.plans.push(plan);
      await this._uploadFile(plan, file, true);
      if (mpp) {
        const res = await this._ws("plan/update", { plan_id: plan.id, refs: [{ ax: 0, ay: 50, bx: 100, by: 50, length: d.pw, dir: "h" }, { ax: 50, ay: 0, bx: 50, by: 100, length: d.pd, dir: "v" }] });
        Object.assign(plan, res);
      }
      this._signImage(plan);
      d.site = plan.id;
      return true;
    } catch (err) {
      d.err = err && err.message || "Couldn't make the site plan";
      return false;
    }
  },
  async _propExtract(d) {
    const site = this.plans.find((p) => p.id === d.site);
    const src = site && this._imgSrc(site);
    if (!src) {
      d.err = "The site plan's picture isn't loaded yet. Try again in a moment.";
      return false;
    }
    try {
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = () => res(im);
        im.onerror = () => rej(new Error("Couldn't read the site plan's picture"));
        im.src = src;
      });
      const IW = img.naturalWidth;
      const IH = img.naturalHeight;
      const w = Math.max(16, Math.round(d.hw / 100 * IW));
      const h = Math.max(16, Math.round(d.hh / 100 * IH));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d");
      g.translate(w / 2, h / 2);
      g.rotate(-d.ha * Math.PI / 180);
      g.drawImage(img, -(d.hx / 100) * IW, -(d.hy / 100) * IH);
      const png = /\.png(\?|$)/i.test(site.image_url || "");
      const type = png ? "image/png" : "image/jpeg";
      const blob = await new Promise((res) => c.toBlob(res, type, 0.92));
      const body = { name: (d.hname || "House").slice(0, 60), kind: "floor" };
      if (!site.floor_id) Object.assign(body, { floor_id: null, level: 0 });
      const plan = await this._ws("plan/create", body);
      this.plans.push(plan);
      await this._uploadFile(plan, new File([blob], png ? "house.png" : "house.jpg", { type }), true);
      const mpp = this._mpp(site);
      if (mpp) {
        const m = mpp * (site.width / IW);
        const res = await this._ws("plan/update", { plan_id: plan.id, refs: [{ ax: 0, ay: 50, bx: 100, by: 50, length: +(w * m).toFixed(3), dir: "h" }, { ax: 50, ay: 0, bx: 50, by: 100, length: +(h * m).toFixed(3), dir: "v" }] });
        Object.assign(plan, res);
      }
      Object.assign(plan, await this._ws("plan/update", { plan_id: plan.id, cut_from: site.id }));
      this._signImage(plan);
      Object.assign(d, { main: plan.id, x: d.hx, y: d.hy, w: d.hw, a: d.ha, alignFor: `${d.site}|${plan.id}`, cut: true });
      return true;
    } catch (err) {
      d.err = err && err.message || "Couldn't make the house floorplan";
      return false;
    }
  },
  _propInside(d) {
    const site = this.plans.find((p) => p.id === d.site);
    if (!site || !(d.hw > 0) || !(d.hh > 0)) return { rooms: [], devices: 0 };
    const a = d.ha * Math.PI / 180;
    const inBox = (q) => {
      const dx = (q.x - d.hx) / 100 * site.width;
      const dy = (q.y - d.hy) / 100 * site.height;
      const rx = dx * Math.cos(a) + dy * Math.sin(a);
      const ry = -dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(rx) <= d.hw / 200 * site.width && Math.abs(ry) <= d.hh / 200 * site.height;
    };
    const rooms = Object.entries(site.anchors || {}).filter(([k, q]) => !k.startsWith("__") && inBox(q)).map(([k]) => (this.areaById.get(k) || {}).name || k);
    const devices = Object.values(site.positions || {}).filter(inBox).length;
    return { rooms, devices };
  },
  _propHouseRooms(d) {
    const site = this.plans.find((p) => p.id === d.site);
    if (!site || !(d.hw > 0) || !(d.hh > 0)) return [];
    const W = site.width;
    const H = site.height;
    const a = (d.ha || 0) * Math.PI / 180;
    const hw = d.hw / 200 * W;
    const hh = d.hh / 200 * H;
    const mpp = this._mpp(site);
    const tol = mpp ? 0.5 / mpp : 0.02 * Math.min(hw, hh) * 2;
    const out = (x, y) => {
      const dx = (x - d.hx) / 100 * W;
      const dy = (y - d.hy) / 100 * H;
      const rx = dx * Math.cos(a) + dy * Math.sin(a);
      const ry = -dx * Math.sin(a) + dy * Math.cos(a);
      return Math.max(Math.abs(rx) - hw, Math.abs(ry) - hh);
    };
    const inPoly = (P, x, y) => P.reduce((c, p, i) => {
      const q = P[(i + 1) % P.length];
      return p[1] > y !== q[1] > y && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0] ? !c : c;
    }, false);
    const res = [];
    for (const [aid, pin] of Object.entries(site.anchors || {})) {
      if (aid.startsWith("__")) continue;
      const shape = (site.shapes || {})[aid];
      let cls;
      if (shape && shape.length > 2) {
        const o = shape.map((q) => out(q[0], q[1]));
        const mx = Math.max(...o);
        const mn = Math.min(...o);
        cls = mx <= tol ? "in" : mn < -tol || inPoly(shape, d.hx, d.hy) ? "x" : "out";
      } else cls = out(pin.x, pin.y) <= 0 ? "in" : "out";
      res.push({ aid, name: (this.areaById.get(aid) || {}).name || aid, cls, pin, shape: shape && shape.length > 2 ? shape : null });
    }
    return res;
  },
  _propHouseGrow(d, aid) {
    const site = this.plans.find((p) => p.id === d.site);
    const shape = site && (site.shapes || {})[aid];
    if (!shape || shape.length < 3) return false;
    const W = site.width;
    const H = site.height;
    const a = (d.ha || 0) * Math.PI / 180;
    const cx = d.hx / 100 * W;
    const cy = d.hy / 100 * H;
    let x1 = -(d.hw / 200) * W;
    let x2 = -x1;
    let y1 = -(d.hh / 200) * H;
    let y2 = -y1;
    const m = 4e-3 * Math.max(W, H);
    let grew = false;
    for (const q of shape) {
      const dx = q[0] / 100 * W - cx;
      const dy = q[1] / 100 * H - cy;
      const lx = dx * Math.cos(a) + dy * Math.sin(a);
      const ly = -dx * Math.sin(a) + dy * Math.cos(a);
      if (lx - m < x1) {
        x1 = lx - m;
        grew = true;
      }
      if (lx + m > x2) {
        x2 = lx + m;
        grew = true;
      }
      if (ly - m < y1) {
        y1 = ly - m;
        grew = true;
      }
      if (ly + m > y2) {
        y2 = ly + m;
        grew = true;
      }
    }
    if (!grew) return false;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    Object.assign(d, { hx: (cx + mx * Math.cos(a) - my * Math.sin(a)) / W * 100, hy: (cy + mx * Math.sin(a) + my * Math.cos(a)) / H * 100, hw: (x2 - x1) / W * 100, hh: (y2 - y1) / H * 100 });
    return true;
  },
  _propHouseWhy(d) {
    if (d.main) return "";
    const hc = d.hcross || {};
    return this._propHouseRooms(d).some((r) => r.cls === "x" && hc[r.aid] !== "site" || hc[r.aid] === "house" && r.cls !== "in") ? "Choose where each room across the edge belongs" : "";
  },
  _propHouseLive(d) {
    const root = this.shadowRoot;
    const rooms = this._propHouseRooms(d);
    const n = { in: 0, x: 0, out: 0 };
    for (const r of rooms) {
      n[r.cls]++;
      for (const el of root.querySelectorAll(`[data-hroom="${CSS.escape(r.aid)}"]`)) el.setAttribute("class", `${el.dataset.base} ${r.cls}`);
    }
    for (const k of Object.keys(n)) {
      const b = root.querySelector(`[data-hcnt="${k}"]`);
      if (b) {
        b.textContent = String(n[k]);
        b.closest(".fbtn").hidden = k === "x" && !n.x;
      }
    }
  },
  async _propSave(d, done) {
    const was = this.property && this.property.done ? this.property : null;
    const body = {
      property: {
        name: (d.name || "Home").trim().slice(0, 40),
        location: d.location || null,
        site_plan: d.site,
        main_plan: done ? this._stState(d).main : d.main,
        ...done && this._stState(d).main !== d.main ? {} : { on_site: d.x != null ? { x: +d.x.toFixed(3), y: +d.y.toFixed(3), w: +d.w.toFixed(3), a: +(d.a || 0).toFixed(2), ...done && d.measured && d.fit === "eye" && Math.abs((d.k || 1) - 1) >= 5e-4 ? { fit: "visual" } : !done && this._mainOnSiteFit(d) ? { fit: "visual" } : {} } : {} },
        option: d.opt || 2,
        ...d.opt === 1 && (done || !was ? d.manage : was.manage) ? { manage: done || !was ? d.manage : was.manage } : {},
        linked: (d.linked || []).map((b) => {
          const r = done && (d.stRep || []).find((x) => x.old === b.plan_id);
          return r ? { ...b, plan_id: r.nw } : b;
        }).filter((b) => b.plan_id !== d.site && b.plan_id !== d.main && !(done && (d.stOut || []).includes(b.plan_id))),
        ...d.houseName ? { house_name: d.houseName } : {},
        ...done ? { house: this._stState(d).house.map((p) => p.id) } : {},
        views: done ? this._stState(d).views.map((p) => p.id) : d.views || [],
        ...was ? { site_devices: was.site_devices !== false, house_overlay: was.house_overlay !== false, house_opacity: was.house_opacity ?? 70 } : {},
        done: done || !!was
      },
      ...done ? { areas: { ...d.opt === 1 && d.manage === "move" ? Object.fromEntries(Object.entries(d.hcross || {}).map(([aid, v]) => [aid, v === "house" ? d.main : d.site])) : {}, ...d.areas, ...this._stMoves(d) } } : {}
    };
    try {
      if (done) await this._stApply(d, "pre");
      const res = await this._ws("property/save", body);
      this._applyState(res.state);
      if (done && ((d.stOut || []).length || (d.stRep || []).length)) {
        await this._stApply(d, "post");
        const st = await this._ws("state");
        this._applyState(st);
      }
      if (done) await this._propScaleApply(d);
      d.saved = true;
      d.moved = res.moved || [];
      return true;
    } catch (err) {
      this._saveError(err);
      return false;
    }
  },
  _propOpenStep(k) {
    this._propOpen();
    const d = this.s.dialog;
    const i = this._propFlow(d).findIndex((f) => f[0] === k);
    if (i < 0) return;
    Object.assign(d, { step: i, max: i, single: k });
    if (k === "align" && d.opt === 1) d.alignFor = null;
    if (k === "align") this._propAlignInit(d);
  },
  _propsHtml(wrap) {
    const pr = this.property;
    const site = this.plans.find((x) => x.id === pr.site_plan);
    const sc = { ...this._dashScope(site), focus: null };
    const { nb, nf } = this._propCounts();
    const img = site && this._imgSrc(site);
    const chev = '<ha-icon icon="mdi:chevron-right"></ha-icon>';
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><h2>Manage property</h2><small>Your property, its buildings and floors</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      <div class="pmcard">
        <div class="pmhd">${img ? `<img class="pmimg" src="${esc(img)}" alt="">` : `<span class="pmimg"><ha-icon icon="dfp:property"></ha-icon></span>`}<span class="ast"><b>${esc(pr.name || "Property")}</b><small>${nb} building${nb === 1 ? "" : "s"} \xB7 ${nf} floor${nf === 1 ? "" : "s"}</small></span></div>
        ${this._propTreeHtml(sc, null, true)}
        <div class="appset pmrows">${this._propRowsHtml()}</div>
        <div class="appset pmrows"><button class="asrow" data-act="propbuilder" role="menuitem"><span class="asi"><ha-icon icon="mdi:map-marker-path"></ha-icon></span><span class="ast"><b>Property Builder</b><small>Go through all the steps again</small></span><span class="ase">${chev}</span></button>
        <button class="asrow danger" data-act="propstartover" role="menuitem"><span class="asi"><ha-icon icon="mdi:link-variant-off"></ha-icon></span><span class="ast"><b>Dissolve property\u2026</b><small>Remove the property grouping; every floorplan stays</small></span><span class="ase">${chev}</span></button></div>
      </div>
      <div class="acts"><span style="flex:1"></span><button class="btn" data-act="closedlg">Done</button></div>`, 600);
  },
  _propHtml(d, wrap) {
    if (d.single) {
      const key2 = d.single;
      const title = { name: "Property settings", floors: "Buildings & floors", align: "Building alignment" }[key2];
      const name2 = (id) => (this.plans.find((p) => p.id === id) || {}).name || "\u2014";
      const R2 = { name: this._propStepName, floors: this._propStepFloors, align: this._propStepAlign };
      const body2 = (d.err ? `<p class="err">${esc(d.err)}</p>` : "") + R2[key2].call(this, d, name2);
      const head2 = `<div class="inchd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><h2>${title}</h2><small>${esc(d.name || "Property")}</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>`;
      const sw1 = key2 === "align" ? this._propScaleWhy(d) : "";
      return wrap(`${head2}<div class="propbody">${body2}</div><div class="acts"><span style="flex:1"></span>${sw1 ? this._stat("warn", sw1) : ""}<button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="propsave1" ${key2 === "name" && !(d.name || "").trim() || sw1 ? "disabled" : ""}>Save</button></div>`, 900, true);
    }
    const flow = this._propFlow(d);
    const steps = flow.map((f) => f[1]);
    const key = this._propKey(d);
    const last = steps.length - 1;
    const name = (id) => (this.plans.find((p) => p.id === id) || {}).name || "\u2014";
    const head = `<div class="inchd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><h2>${d.saved && key === "review" ? esc(d.name || "Property") : "Build your property"}</h2><small>${d.step < 0 ? "Choose how to start" : `Step ${d.step + 1} of ${steps.length} \xB7 ${steps[d.step]}`}</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>`;
    const bar = d.step < 0 ? "" : `<div class="steps propsteps" role="tablist">${steps.map((t, i) => `<button role="tab" class="step ${i === d.step ? "on" : ""}" data-act="propgo" data-v="${i}" ${i > d.max ? "disabled" : ""}><span class="num ${i < d.step || d.saved && i !== d.step ? "done" : ""}">${i < d.step || d.saved && i !== d.step ? "\u2713" : i + 1}</span>${t}</button>`).join("")}</div>`;
    const R = { start: this._propStart, name: this._propStepName, select: this._propStepSelect, site: this._propStepSite, create: this._propStepCreate, house: this._propStepHouse, manage: this._propStepManage, align: this._propStepAlign, areas: this._propStepAreas, floors: this._propStepFloors, review: this._propStepReview };
    const body = (d.err && key !== "areas" ? `<p class="err">${esc(d.err)}</p>` : "") + R[key].call(this, d, name);
    const can = this._propCanNext(d);
    const open = key === "areas" ? this._propOpenAreas(d).length : 0;
    const next = d.step === last ? `<button class="btn primary" data-act="propfinish">${d.saved && this.property && this.property.done ? "Save" : "Finish"}</button>` : `<button class="btn primary" data-act="propnext" ${can ? "" : "disabled"}>Next</button>`;
    const left = d.step === -1 ? `<button class="btn" data-act="closedlg">Not now</button>` : d.step === last && this.property ? `<button class="btn" data-act="propstartover">Remove property\u2026</button>` : `<button class="btn" data-act="propback">Back</button>`;
    const sw = key === "align" ? this._propScaleWhy(d) : key === "house" ? this._propHouseWhy(d) : "";
    const why = open ? this._stat("warn", `${open} room${open === 1 ? "" : "s"} on two floorplans \xB7 choose one for ${open === 1 ? "it" : "each"}`) : sw ? this._stat("warn", sw) : "";
    return wrap(`${head}${bar}<div class="propbody">${body}</div><div class="acts">${left}<span style="flex:1"></span>${why}${d.step === -1 ? "" : `<button class="btn" data-act="closedlg">Cancel</button>`}${next}</div>`, 900, true);
  },
  _propStart(d) {
    const P = "var(--df-primary)";
    const plot = (x, w) => `<rect x="${x}" y="6" width="${w}" height="60" rx="6" fill="color-mix(in srgb, var(--df-ok) 14%, var(--df-card))" stroke="color-mix(in srgb, var(--df-ok) 35%, transparent)"/>`;
    const tree = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="color-mix(in srgb, var(--df-ok) 45%, var(--df-card))"/>`;
    const rooms = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="var(--df-card)" stroke="var(--df-sec)" stroke-width="1.2"/><path d="M${x + w * 0.45} ${y}v${h}M${x} ${y + h * 0.55}h${w * 0.45}M${x + w * 0.45} ${y + h * 0.5}h${w * 0.55}" stroke="var(--df-sec)" stroke-width="1"/>`;
    const sheet = (x, y) => `<rect x="${x + 6}" y="${y - 5}" width="44" height="34" rx="3" fill="var(--df-card)" stroke="color-mix(in srgb, ${P} 40%, transparent)"/><rect x="${x}" y="${y}" width="44" height="34" rx="3" fill="var(--df-card)" stroke="${P}" stroke-width="1.2"/><path d="M${x + 20} ${y}v34M${x} ${y + 18}h20" stroke="color-mix(in srgb, ${P} 50%, transparent)"/>`;
    const link = (x1, x2) => `<path d="M${x1} 36H${x2}" stroke="${P}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
    const svg = (inner) => `<svg class="pdraw" viewBox="0 0 160 72" aria-hidden="true">${inner}</svg>`;
    const art = {
      1: svg(`${plot(4, 152)}${tree(16, 18)}${tree(16, 54)}${tree(144, 18)}${tree(144, 54)}${rooms(44, 18, 72, 36)}<rect x="38" y="13" width="84" height="46" rx="3" fill="none" stroke="${P}" stroke-width="1.4" stroke-dasharray="4 3"/>`),
      2: svg(`${plot(4, 80)}${tree(14, 16)}${tree(14, 56)}<path d="M28 22h40v28H28z" fill="var(--df-card)" stroke="var(--df-sec)"/><path d="M28 22l20 14 20-14M48 36v14" stroke="var(--df-sec)" fill="none"/>${link(84, 104)}${sheet(106, 22)}`),
      3: svg(`<rect x="4" y="6" width="80" height="60" rx="6" fill="color-mix(in srgb, var(--df-sec) 12%, var(--df-card))" stroke="var(--df-div)" stroke-dasharray="4 3"/><path d="M4 48L84 26M30 6l14 60" stroke="color-mix(in srgb, var(--df-sec) 30%, transparent)" stroke-width="5"/><path d="M44 24c-6 0-9 4-9 8 0 6 9 14 9 14s9-8 9-14c0-4-3-8-9-8z" fill="${P}"/><circle cx="44" cy="32" r="3" fill="var(--df-card)"/>${link(84, 104)}${sheet(106, 22)}`)
    };
    const mark = (on) => `<span class="pradio ${on ? "on" : ""}" aria-hidden="true">${on ? '<ha-icon icon="mdi:check"></ha-icon>' : ""}</span>`;
    const card = (n, title, sub, said, todo) => `<button class="propopt pstart ${d.opt === n ? "on" : ""}" data-act="propopt" data-v="${n}" aria-pressed="${d.opt === n}">
      <span class="pohd"><span class="pok">Option ${n}</span>${mark(d.opt === n)}</span>${art[n]}<b>${title}</b><small>${sub}</small>
      <q>${said}</q><span class="potodo"><span class="ash">What we'll do</span>${todo}</span></button>`;
    const ben = (draw, title, line) => `<div class="pben"><svg class="pdraw" viewBox="0 0 160 64" aria-hidden="true">${draw}</svg><b>${title}</b><small>${line}</small></div>`;
    const dot = (x, y, c = P) => `<circle cx="${x}" cy="${y}" r="3.5" fill="var(--df-card)" stroke="${c}" stroke-width="1.6"/>`;
    const layer = (y, on) => `<path d="M40 ${y}l40-10 40 10-40 10z" fill="${on ? `color-mix(in srgb, ${P} 18%, var(--df-card))` : "var(--df-card)"}" stroke="${on ? P : "var(--df-sec)"}" stroke-width="1.1"/>`;
    return `<p class="prolead">Bring your site plan, buildings and floors together into one property. Your rooms, devices and floorplans then work together in the Floorplan Editor, the Floorplan Card and the Mobile card.</p>
      <div class="propopts">${card(1, "Detailed property plan", "House interior included", "I already have a floorplan of my entire property, including the interior of my house.", "Simply outline your house and we'll automatically extract it as a separate floorplan, keeping its existing rooms and devices.")}
      ${card(2, "Property overview + house floorplans", "Separate existing plans", "I already have a site plan and separate house floorplans in Floorplan Editor.", "Connect and align your house floorplans to the site plan.")}
      ${card(3, "House floorplans only", "No site plan yet", "I already have one or more house floorplans, but no site plan.", "Make a site plan from an image or a plain background, and connect your floors.")}</div>
      <span class="ash pbenh">Your cards &amp; dashboards</span>
      <div class="pbens">${ben(`<rect x="4" y="4" width="152" height="56" rx="6" fill="color-mix(in srgb, var(--df-ok) 14%, var(--df-card))"/>${tree(14, 14)}${tree(146, 50)}${rooms(40, 14, 80, 36)}${dot(54, 24)}${dot(104, 40)}${dot(132, 22, "var(--df-ok)")}${dot(22, 46, "var(--df-ok)")}`, "Your property at a glance", "Indoor and outdoor devices together on the site plan.")}
      ${ben(`${layer(46)}${layer(34)}${layer(22, true)}<rect x="134" y="8" width="18" height="48" rx="9" fill="var(--df-card)" stroke="var(--df-div)"/><circle cx="143" cy="20" r="5" fill="${P}"/><circle cx="143" cy="32" r="5" fill="none" stroke="var(--df-sec)"/><circle cx="143" cy="44" r="5" fill="none" stroke="var(--df-sec)"/>`, "Seamless navigation", "Switch between the site, the house floors and other buildings from the card.")}
      ${ben(`<rect x="14" y="8" width="92" height="50" rx="4" fill="var(--df-card)" stroke="var(--df-sec)" stroke-width="1.2"/>${rooms(22, 16, 50, 34)}<rect x="78" y="16" width="20" height="14" rx="2" fill="color-mix(in srgb, ${P} 20%, var(--df-card))"/><rect x="78" y="34" width="20" height="16" rx="2" fill="color-mix(in srgb, ${P} 12%, var(--df-card))"/><rect x="118" y="6" width="30" height="54" rx="5" fill="var(--df-card)" stroke="var(--df-sec)" stroke-width="1.2"/>${rooms(122, 14, 22, 18)}<rect x="122" y="36" width="22" height="4" rx="2" fill="color-mix(in srgb, ${P} 25%, var(--df-card))"/><rect x="122" y="44" width="22" height="4" rx="2" fill="color-mix(in srgb, ${P} 15%, var(--df-card))"/>`, "Connected dashboards", "One connected property across desktops, wall panels and mobile devices.")}</div>
      <p class="fhelp">You can change any of this later in Settings &amp; tools \u2192 Property.</p>`;
  },
  _propStepName(d) {
    const cfg = this._hass && this._hass.config || {};
    if (cfg.latitude != null) d.location = { lat: cfg.latitude, lon: cfg.longitude };
    const loc = d.location;
    const where = loc ? `${Number(loc.lat).toFixed(5)}, ${Number(loc.lon).toFixed(5)}` : null;
    const link = `<a class="link" href="/config/general" target="_blank" rel="noopener">Change in Home Assistant</a>`;
    const map = loc && !this._propMapFail ? `<div class="propmap" id="propmap"></div>` : "";
    return `<label class="f">Name of your property<input type="text" id="propname" maxlength="40" value="${esc(d.name || "")}"></label>
      ${map}<div class="proprow fhelp">${loc ? `Your home location in Home Assistant \xB7 ${where}` : "No home location set in Home Assistant"}<span style="flex:1"></span>${link}</div>`;
  },
  _propStepSelect(d) {
    const tile = (p, act, on) => `<button class="proptile ${on ? "on" : ""}" data-act="${act}" data-id="${esc(p.id)}">
      <span class="ptimg">${this._imgSrc(p) ? `<img src="${esc(this._imgSrc(p))}" alt="" draggable="false">` : ""}${on ? `<span class="ptok"><ha-icon icon="mdi:check"></ha-icon></span>` : ""}</span>
      <b>${esc(p.name)}</b><small>${p.kind === "floor" ? `Floor \xB7 Level ${p.level ?? "\u2013"}` : "View"} \xB7 ${Object.keys(p.positions || {}).length} placed</small></button>`;
    const withImg = this.plans.filter((p) => p.image_url && p.width);
    const sites = withImg.map((p) => tile(p, "propsite", p.id === d.site)).join("");
    const mains = withImg.filter((p) => p.kind === "floor" && p.id !== d.site).map((p) => tile(p, "propmain", p.id === d.main)).join("");
    const nm = (id) => esc((this.plans.find((p) => p.id === id) || {}).name || "");
    const sp = this.plans.find((p) => p.id === d.site);
    const q1 = `<h3 class="proph">Which floorplan shows your whole property?</h3>`;
    if (d.opt === 3) d.siteOpen = false;
    const siteQ = sp && !d.siteOpen ? `${q1}<div class="propchosen"><span class="ptimg">${this._imgSrc(sp) ? `<img src="${esc(this._imgSrc(sp))}" alt="" draggable="false">` : ""}</span><span><b>${esc(sp.name)}</b><small>Your site plan</small></span><span style="flex:1"></span>${d.opt === 3 ? "" : `<button class="btn" data-act="propsitechange">Change</button>`}</div>` : `${q1}<p class="fhelp">Usually an aerial view or a plan of the plot. It becomes your site plan: the overview of the house, the garden and anything else on it.</p><div class="proptiles">${sites}</div>`;
    const mainQ = sp && !d.siteOpen ? `<h3 class="proph">Which floorplan is the main floor of your house?</h3><p class="fhelp">Usually the ground floor. You'll line it up on the site plan in the next step, and your other floors stay aligned to it.</p>
      <div class="proptiles">${mains || `<p class="fhelp">No floor with a picture yet.</p>`}</div>` : "";
    return `${siteQ}${mainQ}
      ${d.site && d.main && d.site !== d.main ? `<div class="propinfo">${this._stat("ok", `${nm(d.site)} is your site plan \xB7 ${nm(d.main)} is the main floor of your house`)}</div>` : ""}`;
  },
  _propStepSite(d) {
    const tiles = this.plans.filter((p) => p.image_url && p.width).map((p) => `<button class="proptile ${p.id === d.site ? "on" : ""}" data-act="propsite" data-id="${esc(p.id)}" ${d.main ? "disabled" : ""}>
      <span class="ptimg">${this._imgSrc(p) ? `<img src="${esc(this._imgSrc(p))}" alt="" draggable="false">` : ""}${p.id === d.site ? `<span class="ptok"><ha-icon icon="mdi:check"></ha-icon></span>` : ""}</span>
      <b>${esc(p.name)}</b><small>${p.kind === "floor" ? `Floor \xB7 Level ${p.level ?? "\u2013"}` : "View"} \xB7 ${Object.keys(p.positions || {}).length} placed</small></button>`).join("");
    return `<h3 class="proph">Which floorplan shows your whole property, with the inside of your house?</h3>
      <p class="fhelp">It becomes your site plan. In the next step you mark the house on it, and the house becomes its own floorplan.</p>
      <div class="proptiles">${tiles}</div>`;
  },
  _propStepCreate(d) {
    const sp = this.plans.find((p) => p.id === d.site);
    if (sp) {
      return `<div class="propchosen"><span class="ptimg">${this._imgSrc(sp) ? `<img src="${esc(this._imgSrc(sp))}" alt="" draggable="false">` : ""}</span><span><b>${esc(sp.name)}</b><small>Your site plan \xB7 made in this wizard</small></span></div>
        <p class="fhelp">Next, choose the main floor of your house and line it up on it.</p>`;
    }
    const card = (k, icon, title, body) => `<div class="propopt pmk ${d.mk === k ? "on" : ""}" data-act="propmk" data-v="${k}" role="button" tabindex="0"><span class="pok"><ha-icon icon="${icon}"></ha-icon></span><b>${title}</b>${body}</div>`;
    return `<p class="prolead">Your site plan is the overview of the whole plot: the house, the garden and anything else on it. Make it from an image of the plot, or from a plain background of its size.</p>
      <div class="propopts two">
      ${card("image", "mdi:image-outline", "An image of your plot", `<span>An aerial photo, a screenshot of a map or a drawing of the plot.</span>${d.mk === "image" ? `<label class="btn"><input type="file" id="propfile" accept="image/png,image/jpeg,image/webp" hidden>${d.file ? esc(d.file.name) : "Choose an image\u2026"}</label>` : ""}`)}
      ${card("plain", "mdi:texture-box", "A plain background", `<span>A light background of the plot's size, with a line every 5 m. Its size is set, so the house fits in at the right size if it's measured.</span>${d.mk === "plain" ? `<span class="proprow"><label class="f">Width (m)<input type="number" id="propw" min="2" max="2000" step="0.5" value="${d.pw || ""}"></label><label class="f">Depth (m)<input type="number" id="propd" min="2" max="2000" step="0.5" value="${d.pd || ""}"></label></span>` : ""}`)}
      </div>
      <p class="fhelp">It's added to your plans as \u201CSite plan\u201D when you press Next. You can rename it later.</p>`;
  },
  _propStepHouse(d, _name) {
    const site = this.plans.find((p) => p.id === d.site);
    if (!site) return "";
    const main = d.main && this.plans.find((p) => p.id === d.main);
    if (main) {
      return `<div class="propchosen"><span class="ptimg">${this._imgSrc(main) ? `<img src="${esc(this._imgSrc(main))}" alt="" draggable="false">` : ""}</span><span><b>${esc(main.name)}</b><small>Your house floorplan \xB7 cut out of ${esc(site.name)}</small></span></div>
        <p class="fhelp">To cut it out again, remove the property in the Review step and build it again.</p>`;
    }
    const ar = site.width / site.height;
    const hdl = ["tl", "t", "tr", "r", "br", "b", "bl", "l"].map((c) => `<i class="hhd ${c}" data-hhd="${c}"></i>`).join("");
    const box = d.hw > 0 ? `<div class="hbox" data-houserect="1" style="left:${d.hx}%;top:${d.hy}%;width:${d.hw}%;height:${d.hh}%;transform:translate(-50%,-50%) rotate(${d.ha}deg)">${hdl}</div>` : "";
    const rooms = this._propHouseRooms(d);
    const sel = d.hsel || "";
    const shapes = rooms.map((r) => r.shape ? `<polygon data-hroom="${esc(r.aid)}" data-base="hrm${sel && sel !== r.cls ? " fade" : ""}" class="hrm${sel && sel !== r.cls ? " fade" : ""} ${r.cls}" points="${r.shape.map((q) => q.join(",")).join(" ")}"/>` : `<circle data-hroom="${esc(r.aid)}" data-base="hrm pin${sel && sel !== r.cls ? " fade" : ""}" class="hrm pin${sel && sel !== r.cls ? " fade" : ""} ${r.cls}" cx="${r.pin.x}" cy="${r.pin.y}" r="0.8"/>`).join("");
    const labels = rooms.map((r) => `<span class="hrl${sel && sel !== r.cls ? " fade" : ""}" style="left:${r.pin.x}%;top:${r.pin.y}%">${esc(r.name)}</span>`).join("");
    const n = { in: 0, x: 0, out: 0 };
    for (const r of rooms) n[r.cls]++;
    const cnt = (k, label) => `<button class="fbtn hcnt ${k} ${sel === k ? "act" : ""}" data-act="hsel" data-v="${k}" ${k === "x" && !n.x ? "hidden" : ""}><i class="hdot"></i>${label}<span class="cnt" data-hcnt="${k}">${n[k]}</span></button>`;
    const counts = d.hw > 0 && rooms.length ? `<div class="hcnts">${cnt("in", "Inside")}${cnt("x", "Across the edge")}${cnt("out", "Outside")}</div>` : "";
    const hn = esc(d.hname || "House");
    const xs = rooms.filter((r) => r.cls === "x" || (d.hcross || {})[r.aid]);
    const done = (r) => {
      const v = (d.hcross || {})[r.aid];
      return v === "site" || v === "house" && r.cls === "in";
    };
    const nDone = xs.filter(done).length;
    const seg = (r, k, t) => `<button class="${(d.hcross || {})[r.aid] === k ? "on" : ""}" data-act="hcross" data-id="${esc(r.aid)}" data-v="${k}">${t}</button>`;
    const xpanel = xs.length ? `<aside class="hxpanel">
        <div class="hxhd">${this._stat(nDone === xs.length ? "ok" : "warn", "Rooms across the edge")}<span class="hxst ${nDone === xs.length ? "ok" : ""}">${nDone} of ${xs.length} resolved</span></div>
        <p class="fhelp">Choose which floorplan each room belongs to.</p>
        ${xs.map((r) => `<div class="hxrow ${done(r) ? "" : "open"}" data-hxrow="${esc(r.aid)}"><span class="hxn">${esc(r.name)}</span><span class="hxseg">${seg(r, "house", hn)}${seg(r, "site", esc(site.name))}</span><ha-icon icon="${done(r) ? "mdi:check-circle-outline" : "mdi:alert-circle-outline"}"></ha-icon></div>`).join("")}
        ${d.hgrew ? `<p class="fhelp">The box grew to take in ${esc(d.hgrew)}.</p>` : ""}
        ${nDone < xs.length ? `<p class="hxfoot">${xs.length - nDone} room${xs.length - nDone === 1 ? "" : "s"} still need${xs.length - nDone === 1 ? "s" : ""} a decision.</p>` : ""}
      </aside>` : "";
    const turn = (v, label) => `<button class="btn" data-act="hnudge" data-v="${v}" title="Turn ${Math.abs(v)}\xB0 ${v < 0 ? "left" : "right"}" ${d.hw > 0 ? "" : "disabled"}>${label}</button>`;
    const sfl = site.floor_id && this.floors.find((x) => x.floor_id === site.floor_id);
    const hn0 = esc(d.hname || "House");
    const floorLine = `${sfl ? `${hn0} takes ${esc(sfl.name)} (Home Assistant) from ${esc(site.name)}, which becomes your site plan without a floor.` : `${hn0} has no Home Assistant floor (level 0).`} You can change it later in the floor's settings.`;
    return `<div class="proprow"><span>Drag a box around the house on <b>${esc(site.name)}</b>, then fit it: drag its sides or corners, turn it until it sits along the outer walls, and drag inside it to move it.</span></div>
      <div class="${xpanel ? "alsplit" : ""}"><div class="alleft">
      <div class="frstage alstage hstage" id="housestage" style="--ar:${ar};--sh:34vh">
        <img class="alref" src="${esc(this._imgSrc(site) || "")}" alt="" style="left:0;top:0;width:100%;height:100%" draggable="false"><svg class="hrooms" viewBox="0 0 100 100" preserveAspectRatio="none">${shapes}</svg>${labels}${box}
      </div>${counts}
      <div class="hctl"><div class="alrow"><span class="ash">Rotation</span>${turn(-15, "\u221215\xB0")}${turn(-1, "\u22121\xB0")}<b class="siteang">${Math.round((d.ha || 0) * 10) / 10}\xB0</b>${turn(1, "+1\xB0")}${turn(15, "+15\xB0")}</div><div class="hfields"><label class="f">Name of the house floorplan<input type="text" id="prophname" maxlength="60" value="${esc(d.hname || "House")}"></label>
      </div></div>
      <p class="fhelp">${floorLine}</p></div>${xpanel}</div>`;
  },
  _propOnHouse(d) {
    const m = this.plans.find((p) => p.id === d.main);
    return { rooms: Object.keys(m && m.anchors || {}).filter((k) => !k.startsWith("__")).map((k) => (this.areaById.get(k) || {}).name || k), devices: Object.keys(m && m.positions || {}).length };
  },
  _propStepManage(d, name) {
    const now = this.property && this.property.done ? this.property.manage : null;
    const ins = now === "move" ? this._propOnHouse(d) : this._propInside(d);
    const what = `${ins.rooms.length} room${ins.rooms.length === 1 ? "" : "s"} and ${ins.devices} device${ins.devices === 1 ? "" : "s"}`;
    const house = esc(d.hname || "House");
    const site = esc(name(d.site));
    const card = (k, title, a, b) => `<label class="pachoice propman ${d.manage === k ? "on" : ""}"><input type="radio" name="propman" data-act="propman" data-v="${k}" ${d.manage === k ? "checked" : ""}><span><b>${title}</b><small>${a}</small><small>${b}</small></span></label>`;
    const intro = now === "move" ? `On ${house} now: ${what}` : `Inside the house you marked: ${what}`;
    const back = now === "move";
    const stay = now === "site";
    let prev = "";
    const sp = this.plans.find((p) => p.id === d.site);
    if (d.opt === 1 && !d.main && d.hw > 0 && d.hh > 0 && sp && sp.width) {
      const ar = d.hw * sp.width / (d.hh * sp.height);
      const mpp = this._mpp(sp);
      const size = mpp ? ` \xB7 ${(d.hw / 100 * sp.width * mpp).toFixed(1)} \xD7 ${(d.hh / 100 * sp.height * mpp).toFixed(1)} m` : " \xB7 from your box";
      prev = `<div class="hprevw"><div class="hprev" style="aspect-ratio:${ar};width:min(100%, calc(200px * ${ar.toFixed(4)}))"><img src="${esc(this._imgSrc(sp) || "")}" alt="" draggable="false" style="width:${(1e4 / d.hw).toFixed(4)}%;height:${(1e4 / d.hh).toFixed(4)}%;transform-origin:${d.hx}% ${d.hy}%;transform:translate(-${d.hx}%,-${d.hy}%) rotate(${-(d.ha || 0)}deg)"></div>
        <small class="fhelp">${house}${size} \xB7 <button class="link" data-act="propback">Change the box</button></small>
        <div class="alrow"><span class="ash">Space around the house</span><button class="btn" data-act="hpad" data-v="-1" ${(d.hpad || 0) > 0 ? "" : "disabled"} aria-label="Less">\u2212</button><b class="siteang">${mpp ? `${(d.hpad || 0).toFixed(1)} m` : `${Math.round(d.hpad || 0)} %`}</b><button class="btn" data-act="hpad" data-v="1" ${(d.hpad || 0) < (mpp ? 3 : 10) ? "" : "disabled"} aria-label="More">+</button><small class="fhelp">More of the real picture around the walls, on the floorplan and its cards.</small></div></div>`;
    }
    return `${prev}<p class="prolead">${intro}${ins.rooms.length ? ` (${ins.rooms.map(esc).join(", ")})` : ""}. Choose where you place and edit them from now on.</p>
      ${card("site", back ? `Manage them on ${site} again` : `Keep managing them on ${site}`, back ? `They move back to ${site} when you finish, and you place and edit them there. ${house}'s card shows the ones inside the house as its own, live.` : `Nothing moves. ${house}'s card shows the rooms and devices inside the house as its own, live.`, `Best when the house has no other floors, or you like working on the whole property at once.`)}
      ${card("move", stay || !now ? `Move them to ${house}` : `Keep managing them on ${house}`, stay || !now ? `They move to ${house} when you finish, and you place and edit them there. ${site} still shows them, in their place on the house.` : `Nothing moves. ${site} shows them, in their place on the house.`, `Best when you'll add more floors: they line up to ${house}.`)}
      <p class="fhelp">${d.main ? "You can switch again later in Settings &amp; tools \u2192 Property." : `${house} is made when you press Next. You can switch later in Settings &amp; tools \u2192 Property.`}</p>`;
  },
  _propStepAlign(d, name) {
    const main = this.plans.find((p) => p.id === d.main);
    const site = this.plans.find((p) => p.id === d.site);
    if (!main || !site) return "";
    if (main.cut_from && main.cut_from === site.id) {
      return `<div class="asrow asinfo"><span class="asi"><ha-icon icon="mdi:check-circle-outline"></ha-icon></span><span class="ast"><b>${esc(main.name)} was cut out of ${esc(site.name)}</b><small>It's lined up automatically, exactly where you cut it, at ${esc(site.name)}'s scale. There's nothing to align. To cut it again, remove the property in the Review step and build it again.</small></span></div>`;
    }
    const ar = site.width / site.height;
    const h = d.w * (main.height / main.width) * ar;
    const pos = `left:${d.x}%;top:${d.y}%;width:${d.w}%;height:${h}%;transform:translate(-50%,-50%) rotate(${d.a}deg)`;
    const turn = (v, label) => `<button class="btn" data-act="sitenudge" data-k="a" data-v="${v}" title="Turn ${Math.abs(v)}\xB0 ${v < 0 ? "left" : "right"}">${label}</button>`;
    const handles = d.measured && d.scaleOpen ? ["tl", "tr", "bl", "br"].map((c) => `<i class="sch ${c}" data-sch="1"></i>`).join("") : "";
    const split = d.measured && d.scaleOpen;
    const hn = esc(d.houseName || this._houseName());
    const lead = `<p class="fhelp allead">Building alignment places <b>${hn}</b> on <b>${esc(name(d.site))}</b>: where it stands and which way it faces. <b>${esc(name(d.main))}</b>, the main floor, is the reference. Floors lined up to ${esc(name(d.main))} follow it.</p>`;
    return `${lead}<div class="proprow"><span>Drag <b>${esc(name(d.main))}</b> onto the house on <b>${esc(name(d.site))}</b>, then turn it until the outer walls match.</span></div>
      <div class="${split ? "alsplit" : ""}"><div class="alleft">
      <div class="frstage alstage" id="sitestage" style="--ar:${ar};--sh:clamp(200px, calc(100vh - 500px), 45vh)">
        <img class="alref" src="${esc(this._imgSrc(site) || "")}" alt="" style="left:0;top:0;width:100%;height:100%" draggable="false">
        <div class="alimgw" data-siteimg="1" style="${pos}"><img class="alimg" src="${esc(this._imgSrc(main) || "")}" alt="" draggable="false">${handles}</div>
      </div>
      <div class="stcard alctl">
        <div class="alrow"><span class="ash">Rotation</span>${turn(-15, "\u221215\xB0")}${turn(-1, "\u22121\xB0")}<b class="siteang">${Math.round(d.a * 10) / 10}\xB0</b>${turn(1, "+1\xB0")}${turn(15, "+15\xB0")}<span class="alhint">Turns around its centre, so it stays on the house.</span></div>
        ${this._scaleSizeRow(d)}
      </div>
      <p class="fhelp">Easiest order: place it roughly, turn it, set the size, then drag it the last bit.</p></div>
      ${this._propScaleHtml(d, name)}</div>`;
  },
  _propStepAreas(d, name) {
    if (d.err) return `<p class="err">${esc(d.err)}</p>`;
    if (!d.chk) return `<p class="fhelp">Reading the rooms\u2026</p>`;
    const areas = d.chk.areas;
    const dup = areas.filter((a) => a.plans.length > 1);
    const order = [d.site, d.main, ...(d.chk.floors || []).map((f) => f.id)];
    const OK = '<ha-icon class="paok" icon="mdi:check"></ha-icon>';
    const WARN = '<ha-icon class="pawarn" icon="mdi:alert-outline"></ha-icon>';
    const cards = order.map((pid, i) => {
      const mine = areas.filter((a) => a.plans.some((pp) => pp.id === pid));
      if (!mine.length && i > 1) return "";
      const kind = i === 0 ? ["mdi:map-outline", "Site plan"] : ["mdi:home-outline", i === 1 ? "House \xB7 main floor" : "House"];
      const rows = mine.map((a) => `<li>${a.plans.length > 1 ? WARN : OK}${esc(a.name)}</li>`).join("") || `<li class="fhelp">No rooms marked yet</li>`;
      return `<div class="pacard"><div class="pach"><ha-icon icon="${kind[0]}"></ha-icon><span><b>${kind[1]}</b><small>${esc(name(pid))}</small></span></div><ul>${rows}</ul></div>`;
    }).join("");
    const conflicts = dup.map((a) => {
      const opt = (pp) => {
        const moving = a.plans.filter((x) => x.id !== pp.id).reduce((t, x) => t + x.devices, 0);
        const what = pp.id === d.site ? "Site plan" : "House";
        return `<label class="pachoice"><input type="radio" name="pa_${esc(a.id)}" data-act="proparea" data-a="${esc(a.id)}" data-p="${esc(pp.id)}" ${d.areas[a.id] === pp.id ? "checked" : ""}><span><b>Keep in ${what} \u2014 ${esc(name(pp.id))}</b><small>${moving ? `${moving} device${moving === 1 ? "" : "s"} move here with the room` : "No devices move"}</small></span></label>`;
      };
      return `<div class="pacard conflict"><div class="pach">${WARN}<b>${esc(a.name)}</b></div>${a.plans.map(opt).join("")}</div>`;
    }).join("");
    const nOk = areas.length - dup.length;
    return `<p class="prolead">Each room belongs to one floorplan of the property. Where a room is marked on both, choose its floorplan: the room and the devices in it go there when you finish.</p>
      <div class="pasum"><span><b>${areas.length}</b> HA areas</span><span class="ok"><b>${nOk}</b> on one floorplan</span>${dup.length ? `<span class="warn"><b>${dup.length}</b> on two</span>` : ""}</div>
      <div class="pacards">${cards}</div>
      ${dup.length ? `<h3 class="proph">${WARN}Rooms on two floorplans</h3><div class="paconf">${conflicts}</div>` : `<div class="propinfo">${this._stat("ok", "Every room has one floorplan")}</div>`}
      <p class="fhelp">To move a room to another floorplan, delete it from the floorplan it is on and draw it on the other one, later in the Floorplan Editor.</p>`;
  },
  _stState(d) {
    const out = new Set(d.stOut || []);
    const rep = new Map((d.stRep || []).map((r) => [r.old, r]));
    const swap = (p) => rep.has(p.id) ? this.plans.find((x) => x.id === rep.get(p.id).nw) || p : p;
    const ins = d.stIn || [];
    const linkedIds = new Set((d.linked || []).map((b) => b.plan_id));
    let house = this.plans.filter((p) => p.id !== d.site && !out.has(p.id) && !linkedIds.has(p.id) && (p.id === d.main || this._inHouse(p)));
    for (const x of ins) if (x.b === "" && !house.some((p) => p.id === x.id)) house.push(this.plans.find((p) => p.id === x.id));
    house = house.filter(Boolean).map(swap);
    const blds = [];
    for (const b of d.linked || []) {
      if (out.has(b.plan_id)) continue;
      const p = this.plans.find((x) => x.id === b.plan_id);
      if (!p) continue;
      let g = blds.find((x) => x.name === b.building);
      if (!g) blds.push(g = { name: b.building, plans: [] });
      g.plans.push(swap(p));
    }
    const lv = (p) => this._stLevel(d, p);
    const by = (x, y) => (lv(y) ?? -99) - (lv(x) ?? -99);
    house.sort(by);
    for (const g of blds) g.plans.sort(by);
    const main = (rep.get(d.stMain || d.main) || {}).nw || d.stMain || d.main;
    const views = (d.views || []).filter((id) => !out.has(id)).map((id) => this.plans.find((p) => p.id === id)).filter(Boolean).map(swap);
    return { house, buildings: blds, main, views };
  },
  _stLevel(d, p) {
    return p.level;
  },
  _stFree(d) {
    const st = this._stState(d);
    const used =  new Set([d.site, ...st.house.map((p) => p.id), ...st.buildings.flatMap((g) => g.plans.map((p) => p.id)), ...st.views.map((p) => p.id), ...(d.stRep || []).map((r) => r.old)]);
    return this.plans.filter((p) => !used.has(p.id));
  },
  _propStepFloors(d, name, ro = false) {
    const st = this._stState(d);
    const main = this.plans.find((p) => p.id === st.main) || {};
    const hn = d.houseName || this._houseName();
    const chev = '<ha-icon icon="mdi:dots-vertical"></ha-icon>';
    const repOf = (id) => (d.stRep || []).find((r) => r.nw === id);
    const status = (p, inHouse) => {
      if (!inHouse) return "";
      if (p.id === st.main) return `<span class="stst main"><ha-icon icon="mdi:star"></ha-icon>Main floor</span>`;
      if (repOf(p.id) || (d.stIn || []).some((x) => x.id === p.id) || p.align_check || d.stMain && d.stMain !== d.main) return this._stat("warn", "Check alignment");
      return p.align && "x" in p.align ? this._stat("ok", `Follows ${esc(main.name || "the main floor")}`) : this._stat("warn", "Not aligned");
    };
    const menu = (p, inHouse, bname) => {
      if (d.stMenu !== p.id) return "";
      const it = (act, label, extra = "") => `<button role="menuitem" data-act="${act}" data-id="${esc(p.id)}" ${extra}>${label}</button>`;
      return `<div class="lmenu" role="menu">
        ${inHouse && p.id !== st.main ? it("stsetmain", '<ha-icon icon="mdi:star-outline"></ha-icon>Set as main floor') : ""}
        ${inHouse && p.id !== st.main && this.property && this._inHouse(p) ? it("propalignfloor", '<ha-icon icon="mdi:link-variant"></ha-icon>Align\u2026') : ""}
        ${it("stform", '<ha-icon icon="mdi:swap-horizontal"></ha-icon>Replace floorplan\u2026', 'data-k="replace"')}
        ${p.id === st.main ? "" : it("stout", `<ha-icon icon="mdi:link-variant-off"></ha-icon>Remove from ${esc(bname || hn)}`)}</div>`;
    };
    const row = (p, inHouse, bname) => {
      const r = repOf(p.id);
      return `<div class="strow ${p.id === st.main ? "main" : ""}"><span class="rdlv">${this._stLevel(d, p) ?? "\u2013"}</span><span class="stn"><b>${esc(p.name)}</b>${r ? `<small>Replaces ${esc(name(r.old))}</small>` : ""}</span>${status(p, inHouse)}${ro ? "" : `<span class="lmwrap"><button class="small" data-act="stmenu" data-id="${esc(p.id)}" aria-label="More for ${esc(p.name)}" aria-expanded="${d.stMenu === p.id}">${chev}</button>${menu(p, inHouse, bname)}</span>`}</div>`;
    };
    const free = this._stFree(d);
    const adders = (b) => `<div class="stadd">${free.length ? `<button class="btn" data-act="stform" data-k="assign" data-b="${esc(b)}"><ha-icon icon="mdi:plus"></ha-icon>Assign existing plan</button>` : ""}<button class="btn" data-act="stcreate" data-b="${esc(b)}"><ha-icon icon="mdi:plus"></ha-icon>Create new plan</button></div>`;
    const card = (title, icon, plans, inHouse, b) => `<div class="stcard">
        <div class="sthd"><span class="asi big"><ha-icon icon="${icon}"></ha-icon></span><span class="ast"><b>${esc(title)}</b><small>${plans.length} floor${plans.length === 1 ? "" : "s"}</small></span>${ro ? "" : `<button class="small" data-act="stform" data-k="rename" data-b="${esc(b)}" title="Rename ${esc(title)}" aria-label="Rename ${esc(title)}"><ha-icon icon="mdi:pencil-outline"></ha-icon></button>`}</div>
        ${plans.map((p) => row(p, inHouse, inHouse ? "" : title)).join("")}${ro ? "" : this._stFormHtml(d, b) + adders(b)}</div>`;
    const site = this.plans.find((p) => p.id === d.site);
    const siteRooms = ro && site ? Object.keys(site.anchors || {}).filter((k) => !k.startsWith("__")).map((k) => (this.areaById.get(k) || {}).name || k) : [];
    const siteRow = site ? `<div class="strow site"><span class="rdlv ic"><ha-icon icon="mdi:map-outline"></ha-icon></span><span class="stn"><b>${esc(site.name)}</b><small>Site plan${siteRooms.length ? ` \xB7 ${siteRooms.length} room${siteRooms.length === 1 ? "" : "s"}: ${siteRooms.map(esc).join(", ")}` : ""}</small></span></div>` : "";
    const VK = DF_VIEWS_KEY;
    const vfree = free.filter((p) => !Number.isFinite(p.level));
    const vrow = (p) => {
      const r = repOf(p.id);
      return `<div class="strow"><span class="rdlv ic"><ha-icon icon="mdi:eye-outline"></ha-icon></span><span class="stn"><b>${esc(p.name)}</b>${r ? `<small>Replaces ${esc(name(r.old))}</small>` : "<small>Side view</small>"}</span>${ro ? "" : `<span class="lmwrap"><button class="small" data-act="stmenu" data-id="${esc(p.id)}" aria-label="More for ${esc(p.name)}" aria-expanded="${d.stMenu === p.id}">${chev}</button>${menu(p, false, "Views")}</span>`}</div>`;
    };
    const vcard = st.views.length || !ro && vfree.length ? `<div class="stcard">
        <div class="sthd"><span class="asi big"><ha-icon icon="mdi:eye-outline"></ha-icon></span><span class="ast"><b>Views</b><small>${st.views.length ? `${st.views.length} view${st.views.length === 1 ? "" : "s"}` : "Side views of the property: plans without a floor level"}</small></span></div>
        ${st.views.map(vrow).join("")}${ro ? "" : this._stFormHtml(d, VK) + (vfree.length ? `<div class="stadd"><button class="btn" data-act="stform" data-k="assign" data-b="${VK}"><ha-icon icon="mdi:plus"></ha-icon>Add a view</button></div>` : "")}</div>` : "";
    const cards = `${siteRow}${card(hn, "mdi:home-outline", st.house, true, "")}${st.buildings.map((g) => card(g.name, "mdi:office-building-outline", g.plans, false, g.name)).join("")}${vcard}`;
    if (ro) return `<div class="stro">${cards}</div>`;
    return `<p class="prolead">Your property's buildings and their floors. Changes are applied when you press ${d.single ? "Save" : "Finish"}.</p>
      ${cards}
      ${(d.stForm || {}).k === "addb" ? this._stFormHtml(d, "*") : `<button class="btn stnewb" data-act="stform" data-k="addb" data-b="*"><ha-icon icon="mdi:plus"></ha-icon>Add another building</button>`}
      <p class="fhelp">Another building belongs to the property and has its own floors; it isn't drawn on the site plan. On the cards it's reached through the floor rail.</p>`;
  },
  _stFormHtml(d, b) {
    const f = d.stForm;
    if (!f || f.b !== b) return "";
    const p = f.id ? this.plans.find((x) => x.id === f.id) : null;
    const acts = (ok, dis = false) => `<div class="stfacts"><button class="btn" data-act="stformx">Cancel</button><button class="btn primary" data-act="stformok" ${dis ? "disabled" : ""}>${ok}</button></div>`;
    const free = this._stFree(d);
    const sel = (id, list) => `<select id="${id}">${list.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select>`;
    if (f.k === "replace" && p) {
      if (!free.length) return `<div class="stform"><b>Replace ${esc(p.name)}</b><p class="fhelp">Every plan is already part of the property. Create the new plan first (Create new plan), then replace.</p>${acts("Replace", true)}</div>`;
      const inHouse = this._inHouse(p) || p.id === d.main;
      const mv = (v, t, sub) => `<label class="pachoice ${f.move === v ? "on" : ""}"><input type="radio" name="strepmv" data-act="strepmove" data-v="${v}" ${f.move === v ? "checked" : ""}><span><b>${t}</b><small>${sub}</small></span></label>`;
      const q = inHouse ? `<p class="scaleqt">Its rooms and devices</p>${mv("move", "Move them to the new plan", `They keep their place in ${esc(d.houseName || this._houseName())} (through the alignment). Light shapes drawn on ${esc(p.name)} start again.`)}${mv("stay", `Leave them on ${esc(p.name)}`, `${esc(p.name)} keeps them as an independent plan.`)}` : "";
      return `<div class="stform"><b>Replace ${esc(p.name)}</b><small class="fhelp">${esc(inHouse ? d.houseName || this._houseName() : this._linkedOf(p) || "")}${p.level != null ? ` \xB7 Level ${p.level}` : ""}</small>
        <label class="f">Replacement floorplan${sel("strepnw", free)}</label>
        <p class="fhelp">The new plan takes ${esc(p.name)}'s level and place${p.id === d.main ? " and becomes the main floor" : ""}. ${esc(p.name)} stays as an independent plan.</p>${q}${acts("Replace", inHouse && !f.move)}</div>`;
    }
    if (f.k === "assign") {
      if (b === DF_VIEWS_KEY) return `<div class="stform"><b>Add a view</b><label class="f">Floorplan${sel("stasg", free.filter((x) => !Number.isFinite(x.level)))}</label><p class="fhelp">Only plans without a floor level (side views) can be added here.</p>${acts("Add")}</div>`;
      return `<div class="stform"><b>Assign a plan to ${esc(b ? b : d.houseName || this._houseName())}</b><label class="f">Floorplan${sel("stasg", free)}</label>${acts("Assign")}</div>`;
    }
    if (f.k === "rename") {
      const cur = b ? b : d.houseName || this._houseName();
      return `<div class="stform"><b>Rename ${esc(cur)}</b><label class="f">Name<input type="text" id="strn" maxlength="40" value="${esc(cur)}"></label>${acts("Rename")}</div>`;
    }
    if (f.k === "addb") {
      return `<div class="stform"><b>Add another building</b><label class="f">Building name<input type="text" id="stbn" maxlength="40" placeholder="Garage, Warehouse, Guest house\u2026"></label>${free.length ? `<label class="f">Its first floorplan${sel("stbp", free)}</label>` : `<p class="fhelp">Create its floorplan first: every plan is already part of the property.</p>`}${acts("Add", !free.length)}</div>`;
    }
    return "";
  },
  _stMoves(d) {
    const out = {};
    for (const r of d.stRep || []) {
      if (r.move !== "move") continue;
      const old = this.plans.find((p) => p.id === r.old);
      for (const aid of Object.keys(old && old.anchors || {})) if (!aid.startsWith("__")) out[aid] = r.nw;
    }
    return out;
  },
  _stSummary(d) {
    const nm = (id) => (this.plans.find((p) => p.id === id) || {}).name || id;
    const out = [];
    if (d.stMain && d.stMain !== d.main) out.push(`Main floor: ${nm(d.stMain)}`);
    for (const r of d.stRep || []) out.push(`${nm(r.nw)} replaces ${nm(r.old)}`);
    for (const id of d.stOut || []) out.push(`${nm(id)} removed`);
    for (const x of d.stIn || []) out.push(`${nm(x.id)} added`);
    if (d.houseName && d.houseName !== this._houseName()) out.push(`${this._houseName()} renamed ${d.houseName}`);
    return out;
  },
  async _stApply(d, phase) {
    const up = (id, body) => this._ws("plan/update", { plan_id: id, ...body });
    if (phase === "pre") {
      for (const x of d.stIn || []) await up(x.id, x.b === "" ? { kind: "floor", own: false } : {});
      for (const r of d.stRep || []) {
        const old = this.plans.find((p) => p.id === r.old);
        if (!old) continue;
        const inHouse = this._inHouse(old) || old.id === d.main;
        await up(r.nw, { kind: old.kind === "view" ? "view" : "floor", ...old.floor_id ? { floor_id: old.floor_id } : { level: old.level ?? 0 }, ...inHouse ? { own: false, align: old.align || {} } : {} });
      }
      return;
    }
    for (const id of d.stOut || []) if (!(d.linked || []).some((b) => b.plan_id === id) && !(d.views || []).includes(id)) await up(id, { own: true });
    for (const r of d.stRep || []) await up(r.old, { own: true });
  },
  _propCut() {
    const pr = this.property || {};
    const m = this.plans.find((x) => x.id === pr.main_plan);
    return !!(m && m.cut_from && m.cut_from === pr.site_plan);
  },
  _siteDispHtml(d, wrap) {
    const pr = this.property || {};
    const main = this.plans.find((x) => x.id === pr.main_plan) || {};
    const site = this._siteName();
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="mdi:layers-outline"></ha-icon></span><span class="ast"><h2>Site plan display</h2><small>${esc(site)}</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      ${this._propCut() ? "" : `<label class="pachoice"><input type="checkbox" id="sdover" ${d.overlay ? "checked" : ""}><span><b>Show ${esc(main.name || "the main floor")} on the house</b><small>Its picture lies over the house on ${esc(site)}'s cards, lined up. A card's own Look setting wins.</small></span></label>
      <label class="f"><span>Opacity of the house picture \xB7 <span id="sdopv">${d.opacity}</span> %</span><input type="range" id="sdop" min="10" max="100" step="5" value="${d.opacity}"></label>`}
      <label class="pachoice"><input type="checkbox" id="sddev" ${d.devices ? "checked" : ""}><span><b>Show ${esc(main.name || "the main floor")}'s devices on ${esc(site)}</b><small>Live, in their place on the house. You place and edit them on ${esc(main.name || "the main floor")}.</small></span></label>
      <div class="acts"><span style="flex:1"></span><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="sitedispsave">Save</button></div>`, 560);
  },
  _propAddHtml(d, wrap) {
    const p = this.plans.find((x) => x.id === d.plan) || {};
    const pr = this.property || {};
    const names = [...new Set((pr.linked || []).map((b) => b.building))];
    const card = (v, title, sub) => `<label class="pachoice propman ${d.as === v ? "on" : ""}"><input type="radio" name="padd" data-act="padd" data-v="${v}" ${d.as === v ? "checked" : ""}><span><b>${title}</b><small>${sub}</small></span></label>`;
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="dfp:property"></ha-icon></span><span class="ast"><h2>Add \u201C${esc(p.name || "")}\u201D to ${esc(pr.name || "the property")}</h2><small>Choose what it is</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      ${card("house", "A floor of the house", `It joins the House tab and lines up with ${esc((this.plans.find((x) => x.id === pr.main_plan) || {}).name || "the main floor")}. ${p.kind === "floor" ? "" : "It becomes a floor; set its Home Assistant floor in Floor settings."}`)}
      ${card("bld", "Another building", "It gets its own tab next to House and isn't drawn on the site plan.")}
      ${d.as === "bld" ? `<label class="f">Building<input type="text" id="paddname" maxlength="40" value="${esc(d.newName || p.name || "")}" list="paddnames"><datalist id="paddnames">${names.map((n) => `<option value="${esc(n)}">`).join("")}</datalist></label>` : ""}
      <div class="acts"><span style="flex:1"></span><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="propaddsave" ${d.as ? "" : "disabled"}>Add</button></div>`, 560);
  },
  _dupChoiceHtml(d, wrap) {
    const p = this._plan() || {};
    const what = p.site ? "plan" : p.kind === "floor" ? "floor" : "plan";
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="mdi:content-copy"></ha-icon></span><span class="ast"><h2>Duplicate \u201C${esc(p.name || "")}\u201D</h2><small>A copy as a new plan (a view), independent of this one</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      <button class="opt" data-act="dupplan" data-ok="1" style="text-align:left;background:transparent"><span><b>The entire ${what}</b><span>Same image, frame, measurements, rooms, device positions, bonds and phantoms. Robot alignment and cleaning history are not copied.</span></span></button>
      <button class="opt" data-act="dupreg" style="text-align:left;background:transparent"><span><b>A selected region</b><span>Drag a box around a part of it, e.g. one building. The copy gets that part of the picture, the rooms whose pin is inside and the devices inside, at the same places.</span></span></button>
      <div class="acts"><span style="flex:1"></span><button class="btn" data-act="closedlg">Cancel</button></div>`, 560);
  },
  _dupRegHtml(d, wrap) {
    const p = this.plans.find((x) => x.id === d.plan) || {};
    const ar = p.width / p.height;
    const box = d.hw > 0 ? `<div class="hbox" data-houserect="1" style="left:${d.hx}%;top:${d.hy}%;width:${d.hw}%;height:${d.hh}%;transform:translate(-50%,-50%) rotate(${d.ha}deg)"></div>` : "";
    const turn = (v, label) => `<button class="btn" data-act="hnudge" data-v="${v}" ${d.hw > 0 ? "" : "disabled"}>${label}</button>`;
    return wrap(`<div class="inchd"><span class="asi big"><ha-icon icon="mdi:content-copy"></ha-icon></span><span class="ast"><h2>Duplicate a region of \u201C${esc(p.name || "")}\u201D</h2><small>Drag a box around the part to copy, then turn it until it sits along the walls</small></span><button class="small" data-act="closedlg" aria-label="Close">\u2715</button></div>
      <div class="propbody">${d.err ? `<p class="err">${esc(d.err)}</p>` : ""}
      <div class="frstage alstage hstage" id="housestage" style="--ar:${ar};--sh:34vh"><img class="alref" src="${esc(this._imgSrc(p) || "")}" alt="" style="left:0;top:0;width:100%;height:100%" draggable="false">${box}</div>
      <div class="alrow"><span class="ash">Rotation</span>${turn(-15, "\u221215\xB0")}${turn(-1, "\u22121\xB0")}<b class="siteang">${Math.round((d.ha || 0) * 10) / 10}\xB0</b>${turn(1, "+1\xB0")}${turn(15, "+15\xB0")}</div>
      <label class="f">Name of the new plan<input type="text" id="prophname" maxlength="60" value="${esc(d.hname)}"></label>
      <p class="fhelp">\u201C${esc(p.name || "")}\u201D doesn't change. The copy is a view; you can line it up or add it to the property later.</p></div>
      <div class="acts"><span style="flex:1"></span><button class="btn" data-act="closedlg">Cancel</button><button class="btn primary" data-act="dupregdo" ${d.hw > 0.5 && d.hh > 0.5 ? "" : "disabled"}>Duplicate</button></div>`, 900, true);
  },
  async _cropBox(p, d) {
    const src = p && this._imgSrc(p);
    if (!src) throw new Error("The picture isn't loaded yet. Try again in a moment.");
    const img = await new Promise((res, rej) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("Couldn't read the picture"));
      im.src = src;
    });
    const IW = img.naturalWidth;
    const IH = img.naturalHeight;
    const w = Math.max(16, Math.round(d.hw / 100 * IW));
    const h = Math.max(16, Math.round(d.hh / 100 * IH));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.translate(w / 2, h / 2);
    g.rotate(-d.ha * Math.PI / 180);
    g.drawImage(img, -(d.hx / 100) * IW, -(d.hy / 100) * IH);
    const png = /\.png(\?|$)/i.test(p.image_url || "");
    const type = png ? "image/png" : "image/jpeg";
    const blob = await new Promise((res) => c.toBlob(res, type, 0.92));
    return { blob, type, w, h, IW, png };
  },
  _boxPoint(p, d, x, y) {
    const a = d.ha * Math.PI / 180;
    const dx = (x - d.hx) / 100 * p.width;
    const dy = (y - d.hy) / 100 * p.height;
    const rx = dx * Math.cos(a) + dy * Math.sin(a);
    const ry = -dx * Math.sin(a) + dy * Math.cos(a);
    const bw = d.hw / 100 * p.width;
    const bh = d.hh / 100 * p.height;
    const nx = (rx / bw + 0.5) * 100;
    const ny = (ry / bh + 0.5) * 100;
    return nx >= 0 && nx <= 100 && ny >= 0 && ny <= 100 ? [nx, ny] : null;
  },
  async _dupRegion(d) {
    const p = this.plans.find((x) => x.id === d.plan);
    if (!p) return false;
    try {
      await this._flushSave();
      const cut = await this._cropBox(p, d);
      const data = await this._planJsonData();
      const P = data.plan;
      const at = (q) => this._boxPoint(p, d, q.x, q.y);
      P.devices = P.devices.map((dv) => ({ dv, q: at(dv) })).filter((r2) => r2.q).map(({ dv, q }) => {
        const out = { ...dv, x: +q[0].toFixed(3), y: +q[1].toFixed(3) };
        for (const k of ["box", "light", "air", "opening"]) delete out[k];
        return out;
      });
      P.anchors = P.anchors.map((a) => ({ a, q: at(a) })).filter((r2) => r2.q).map(({ a, q }) => ({ ...a, x: +q[0].toFixed(3), y: +q[1].toFixed(3) }));
      const keep = new Set(P.anchors.map((a) => a.area_id));
      P.shapes = P.shapes.filter((sh) => keep.has(sh.area_id)).map((sh) => ({ ...sh, points: sh.points.map((pt) => {
        const q = this._boxPointFree(p, d, pt[0], pt[1]);
        return [+Math.min(100, Math.max(0, q[0])).toFixed(3), +Math.min(100, Math.max(0, q[1])).toFixed(3), ...pt.length > 2 ? [pt[2]] : []];
      }) }));
      P.bonds = [];
      P.phantoms = [];
      P.frame = null;
      const mpp = this._mpp(p);
      P.refs = mpp ? [{ ax: 0, ay: 50, bx: 100, by: 50, length: +(cut.w * mpp * (p.width / cut.IW)).toFixed(3), dir: "h" }, { ax: 50, ay: 0, bx: 50, by: 100, length: +(cut.h * mpp * (p.width / cut.IW)).toFixed(3), dir: "v" }] : [];
      Object.assign(P, { kind: "view", floor_id: null, name: (d.hname || `${p.name} \u2013 region`).slice(0, 60), width: cut.w, height: cut.h });
      data.image = await new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.readAsDataURL(cut.blob);
      });
      const r = await this._importData(data);
      this._toast(`\u201C${r.name}\u201D created from a region of \u201C${p.name}\u201D`, false);
      return true;
    } catch (err) {
      d.err = err && err.message || "Couldn't duplicate the region";
      return false;
    }
  },
  _boxPointFree(p, d, x, y) {
    const a = d.ha * Math.PI / 180;
    const dx = (x - d.hx) / 100 * p.width;
    const dy = (y - d.hy) / 100 * p.height;
    const rx = dx * Math.cos(a) + dy * Math.sin(a);
    const ry = -dx * Math.sin(a) + dy * Math.cos(a);
    return [(rx / (d.hw / 100 * p.width) + 0.5) * 100, (ry / (d.hh / 100 * p.height) + 0.5) * 100];
  },
  async _propPut(changes) {
    const pr = this.property;
    const body = { property: { name: pr.name, location: pr.location || null, site_plan: pr.site_plan, main_plan: pr.main_plan, option: pr.option || 2, ...pr.manage ? { manage: pr.manage } : {}, linked: pr.linked || [], site_devices: pr.site_devices !== false, house_overlay: pr.house_overlay !== false, house_opacity: pr.house_opacity ?? 70, done: true, ...changes } };
    try {
      const res = await this._ws("property/save", body);
      if (res.state) this._applyState(res.state);
      else this.property = res.property;
      return true;
    } catch (err) {
      this._saveError(err);
      return false;
    }
  },
  _propScaleReview(d, name) {
    const W = this._propWidths(d);
    const m = (v) => `${v.toFixed(1)} m`;
    if (d.measured && d.fit === "eye" && Math.abs((d.k || 1) - 1) >= 5e-4) return `<li>Visual alignment only: on ${esc(name(d.site))} the house is ${m(W.house * (d.k || 1))} wide; its own plans say ${m(W.house)}. Each keeps its measurements.</li>`;
    const ch = this._propScaleChanges(d);
    const lines = ch.filter((c) => c.refs).map((c) => `<li>${esc(c.plan.name)} is measured: ${m(c.refs[0].length)} wide</li>`);
    const fs = ch.filter((c) => c.f);
    if (fs.length) {
      const w0 = (c) => c.plan.id === d.site ? W.site : c.plan.id === d.main ? W.house : null;
      lines.push(`<li>${fs.map((c) => esc(c.plan.name)).join(", ")}: measurements \xD7 ${fs[0].f.toFixed(2)}${fs.length === 1 && w0(fs[0]) ? ` (${m(w0(fs[0]))} \u2192 ${m(w0(fs[0]) * fs[0].f)} wide)` : ""}</li>`);
    }
    if (d.measured && d.fit === "site" && d.floorsFix === "keep" && fs.length) lines.push(`<li>${this._propScaleFloors(d).ok.map((p) => esc(p.name)).join(", ")}: measurements kept; align again in Floors</li>`);
    return lines.join("");
  },
  _propStepReview(d, name) {
    const chk = d.chk || { areas: [], floors: [] };
    const moves = chk.areas.filter((a) => a.plans.length > 1 && d.areas[a.id]).map((a) => {
      const n2 = a.plans.filter((pp) => pp.id !== d.areas[a.id]).reduce((s, pp) => s + pp.devices, 0);
      return `<li>${esc(a.name)}: room${n2 ? ` and ${n2} device${n2 === 1 ? "" : "s"}` : ""} \u2192 ${esc(name(d.areas[a.id]))}</li>`;
    }).join("");
    const now = this.property && this.property.done ? this.property.manage : null;
    const back = d.opt === 1 && now === "move" && d.manage === "site";
    const go = d.opt === 1 && d.manage === "move" && now !== "move";
    const ins = back ? this._propOnHouse(d) : go ? this._propInside(d) : null;
    const n = (k, v) => `${v} ${k}${v === 1 ? "" : "s"}`;
    const take = ins && (ins.rooms.length || ins.devices) ? `<li>${n("room", ins.rooms.length)} and ${n("device", ins.devices)} \u2192 ${esc(name(back ? d.site : d.main))}</li>` : "";
    const made = d.opt !== 2 && !now ? `${esc(name(d.opt === 1 ? d.main : d.site))} is made. ` : "";
    const lead = `Check your property, then finish. ${made}${take || d.opt === 2 ? "Rooms and devices move only when you press Finish." : "Nothing else changes."}`;
    const tail = d.opt === 1 && d.manage === "site" ? `${esc(name(d.main))}'s card shows the rooms and devices inside the house from ${esc(name(d.site))}, live. You keep placing and editing them on ${esc(name(d.site))}.` : `${esc(name(d.site))}'s card will show ${esc(name(d.main))}'s devices live, in their place on the house.`;
    return `<p class="prolead">${lead}</p>
      ${this._propStepFloors(d, name, true)}
      ${moves || take || this._propScaleReview(d, name) ? `<h3 class="proph">On Finish</h3><ul class="ptl">${moves}${take}${this._propScaleReview(d, name)}</ul>` : ""}
      <p class="fhelp">${tail}</p>`;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  async _onClick(e) {
    if (this.s.itip && !(e.target.closest && e.target.closest(".ipop, .itip"))) {
      this.s.itip = null;
      this._render();
      return;
    }
    const from = this.s.menu && e.target.closest(".menu") ? this.s.menu : null;
    const before = this.s.dialog;
    const el = e.target.closest && e.target.closest("[data-act]");
    await this._onClickAct(e);
    const d = this.s.dialog;
    if (d && d !== before && !d.back && (from || before && before.back)) d.back = from || before.back;
    const away = ["aigo", "opendash", "opendevice", "dodelete", "plan", "ready", "tool"];
    if (before && before.back && !this.s.dialog && !this.s.menu && !(el && away.includes(el.dataset.act))) {
      this.s.menu = before.back;
      this._render();
    }
  },
  async _onClickAct(e) {
    const el = e.target.closest("[data-act]");
    const inert = !el || el.dataset.act === "modalbg";
    if (this.s.menu && !e.target.closest(".menu") && !(el && ["appmenu", "tabmenu"].includes(el.dataset.act))) {
      this.s.menu = null;
      if (inert) return this._render();
    }
    const dm = this.s.dialog && this.s.dialog.stMenu;
    if ((this.s.listMenu || this.s.gmenu || this.s.rmenu || this.s.vmore || dm) && !e.target.closest(".lmwrap")) {
      if (dm) this.s.dialog.stMenu = null;
      this.s.listMenu = false;
      this.s.vmore = false;
      this.s.gmenu = null;
      this.s.rmenu = null;
      if (inert) return this._render();
    }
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
        const p = this._plan();
        const sc = this._scale();
        if (!p || !sc.h || !sc.v) break;
        const height = Math.max(1, Math.round(p.height * sc.v / sc.h));
        this._ws("plan/update", { plan_id: p.id, width: p.width, height }).then((res) => {
          Object.assign(p, { width: res.width ?? p.width, height: res.height ?? height });
          this._render();
        }).catch((err) => this._saveError(err));
        break;
      }
      case "resetprop": {
        const p = this._plan();
        if (!p) break;
        this._ws("plan/update", { plan_id: p.id, reset_size: true }).then((res) => {
          Object.assign(p, { width: res.width, height: res.height, orig_size: res.orig_size });
          this._render();
        }).catch((err) => this._saveError(err));
        break;
      }
      case "saveretry":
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
      case "propstep": {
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
          s.dialog = d.ret || null;
          this._toast(sum.length ? `Saved \xB7 ${sum.join(" \xB7 ")}` : "Saved", false);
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
        d.linked = [...d.linked || [], { plan_id: p.id, building: nm.slice(0, 40) }];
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
      case "setmainref": {
        const p = this.plans.find((x) => x.id === el.dataset.id);
        if (!p) break;
        s.menu = null;
        try {
          await this._ws("plan/update", { plan_id: p.id, main_ref: true });
          await this._load();
          this._toast(`${p.name} is the main floor \xB7 the other floors keep their place`, false);
        } catch (err) {
          this._saveError(err);
        }
        this._render();
        break;
      }
      case "sitedispsave": {
        const g = (id2) => this.shadowRoot.getElementById(id2);
        const pr0 = this.property || {};
        const body = { house_overlay: g("sdover") ? g("sdover").checked : pr0.house_overlay !== false, house_opacity: Number((g("sdop") || {}).value) || pr0.house_opacity || 70, site_devices: !!(g("sddev") && g("sddev").checked) };
        if (await this._propPut(body)) {
          s.dialog = s.dialog && s.dialog.ret || null;
          this._toast("Saved \xB7 the site plan's cards follow", false);
        }
        this._render();
        break;
      }
      case "stmainfloor": {
        const id2 = el.dataset.id;
        this._propOpenStep("floors");
        if (s.dialog && s.dialog.type === "prop") s.dialog.stMain = id2;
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
        const id2 = el.dataset.id;
        const val = (k) => (this.shadowRoot.getElementById(k) || {}).value;
        if (act === "stmenu") d.stMenu = d.stMenu === id2 ? null : id2;
        else d.stMenu = null;
        if (act === "stsetmain") d.stMain = id2;
        if (act === "stout") {
          d.stOut = [... new Set([...d.stOut || [], id2])];
          d.stIn = (d.stIn || []).filter((x) => x.id !== id2);
        }
        if (act === "stform") d.stForm = { k: el.dataset.k, id: id2, b: el.dataset.b != null ? el.dataset.b : ((d.linked || []).find((x) => x.plan_id === id2) || {}).building || "" };
        if (act === "stformx") d.stForm = null;
        if (act === "strepmove" && d.stForm) d.stForm.move = el.dataset.v;
        if (act === "stcreate") {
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
            if (pid) d.views = [... new Set([...d.views || [], pid])];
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
            else if (nm) d.linked = (d.linked || []).map((x) => x.building === f.b ? { ...x, building: nm } : x);
          } else if (f.k === "addb") {
            const nm = (val("stbn") || "").trim().slice(0, 40);
            const pid = val("stbp");
            if (nm && pid) {
              d.linked = [...d.linked || [], { plan_id: pid, building: nm }];
              d.stIn = [...d.stIn || [], { id: pid, b: nm }];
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
        s.dialog = { type: "confirm", safe: true, act: "propremovedo", ok: "Remove from property", title: `Remove \u201C${p.name}\u201D from ${(this.property || {}).name || "the property"}?`, text: b ? `It's no longer part of ${b}; it stays a plan with its rooms and devices.` : `It leaves the house and stays its own plan, with its rooms and devices. It's no longer lined up with the main floor, so the site plan doesn't show its devices.` };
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
            this._toast(`${p.name} is a floor of the house \xB7 line it up in \u22EE \u2192 Spatial alignment`, false);
          } else {
            const nm = ((this.shadowRoot.getElementById("paddname") || {}).value || "").trim() || p.name;
            if (!await this._propPut({ linked: [...(pr.linked || []).filter((x) => x.plan_id !== p.id), { plan_id: p.id, building: nm.slice(0, 40) }] })) break;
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
        s.dialog = { type: "dupreg", plan: p.id, hname: `${p.name} \u2013 region`.slice(0, 60), hw: 0, hh: 0, ha: 0, err: null };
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
        const p = this._plan();
        if (!p) break;
        if (!el.dataset.ok) {
          s.dialog = { type: "confirm", safe: true, act: "dupplan", ok: "Duplicate", title: `Duplicate \u201C${p.name}\u201D?`, text: `Creates a new plan \u201C${p.name} \u2013 copy\u201D (not a floor) with the same image, frame, measurements, rooms, device positions, bonds and phantoms. Robot alignment and cleaning history are not copied. Home Assistant gets one more plan device with its sensors.` };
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
        s.form = { ...s.form || {}, name: (this.shadowRoot.getElementById("fname") || {}).value ?? (s.form || {}).name, north: (s.form || {}).north === Number(el.dataset.v) ? null : Number(el.dataset.v) };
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
          else this._signImage(this.plans.find((x) => x.id === s.dialog.ref));
        }
        this._render();
        break;
      case "pturn":
      case "alturn": {
        const d = act === "alturn" ? s.dialog : null;
        const p = this.plans.find((x) => x.id === (d ? d.plan : el.dataset.id));
        const q = Number(el.dataset.q) === 3 ? 3 : 1;
        if (!p || s.turning) break;
        if (act === "pturn" && !el.dataset.ok) {
          s.dialog = { type: "confirm", safe: true, act: "pturn", id: p.id, q, ok: `Turn ${q === 1 ? "right" : "left"}`, title: `Turn \u201C${p.name}\u201D 90\xB0 ${q === 1 ? "right" : "left"}?`, text: "The picture and everything placed on it turn together: devices, rooms, shapes, measurements and north. You can undo it right after." };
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
      case "propmk":
        if (s.dialog && s.dialog.type === "prop" && !e.target.closest("input,label.btn")) {
          this._propRead(s.dialog);
          s.dialog.mk = el.dataset.v;
          this._render();
        }
        break;
      case "propman":
        if (s.dialog && s.dialog.type === "prop") s.dialog.manage = el.dataset.v;
        this._render();
        break;
      case "hpad": {
        const d = s.dialog;
        const sp = d && this.plans.find((p) => p.id === d.site);
        if (!sp || !(d.hw > 0)) break;
        const mpp = this._mpp(sp);
        const step = mpp ? 0.5 : 2;
        const max = mpp ? 3 : 10;
        const nv = Math.min(max, Math.max(0, (d.hpad || 0) + Number(el.dataset.v) * step));
        const dv = nv - (d.hpad || 0);
        if (!dv) break;
        if (d.hw0 == null) Object.assign(d, { hw0: d.hw, hh0: d.hh });
        if (mpp) {
          d.hw += 2 * dv / (sp.width * mpp) * 100;
          d.hh += 2 * dv / (sp.height * mpp) * 100;
        } else {
          d.hw = d.hw0 * (1 + 2 * nv / 100);
          d.hh = d.hh0 * (1 + 2 * nv / 100);
        }
        d.hpad = nv;
        this._render();
        break;
      }
      case "hsel":
      case "hcross": {
        const d = s.dialog;
        if (!d || d.type !== "prop") break;
        this._propRead(d);
        if (act === "hsel") d.hsel = d.hsel === el.dataset.v ? "" : el.dataset.v;
        else {
          d.hcross = { ...d.hcross || {}, [el.dataset.id]: el.dataset.v };
          d.hgrew = null;
          if (el.dataset.v === "house" && this._propHouseGrow(d, el.dataset.id)) d.hgrew = (this.areaById.get(el.dataset.id) || {}).name || el.dataset.id;
        }
        this._render();
        break;
      }
      case "hnudge": {
        const d = s.dialog;
        if (!d || d.type !== "prop" && d.type !== "dupreg") break;
        if (d.type === "prop") this._propRead(d);
        else if (this.shadowRoot.getElementById("prophname")) d.hname = this.shadowRoot.getElementById("prophname").value;
        d.ha = Math.round((((d.ha || 0) + Number(el.dataset.v)) % 360 + 360) % 360 * 10) / 10;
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
        if (d) d.stMenu = null;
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
        {
          const pr = this.property || {};
          const site = (this.plans.find((x) => x.id === pr.site_plan) || {}).name;
          const cut = this.plans.find((x) => x.cut_from && x.cut_from === pr.site_plan && !Object.keys(x.positions || {}).length && !Object.keys(x.anchors || {}).some((k) => !k.startsWith("__")));
          s.dialog = { type: "confirm", act: "propdelete", ok: "Remove property", title: "Remove the property?", text: `The property ${pr.name || ""} will be removed${site ? `, including where the house sits on ${site}` : ""}. Your plans, rooms and device positions stay as they are.`.replace("property  will", "property will"), ret: s.dialog, ...cut ? { check: { id: cut.id, label: `Also delete ${cut.name}, the floorplan cut out of ${site || "the site plan"} (nothing is placed on it)` } } : {} };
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
      case "scaleopen":
      case "scaleclose":
      case "scalereset":
      case "scalefit":
      case "scalefl":
      case "scalemeasure": {
        const d = s.dialog;
        if (!d || !["prop", "align"].includes(d.type)) break;
        if (act === "scaleopen") Object.assign(d, { scaleOpen: true, scaleSnap: { k: d.k, fit: d.fit, floorsFix: d.floorsFix } });
        if (act === "scaleclose") Object.assign(d, { scaleOpen: false }, d.scaleSnap || { k: 1, fit: null, floorsFix: null });
        if (act === "scalereset") d.k = 1;
        if (act === "scalefit") d.fit = el.dataset.v;
        if (act === "scalefl") d.floorsFix = el.dataset.v;
        if (act === "scalemeasure") d.measureOther = !!el.checked;
        this._scaleSet(d);
        this._render();
        if (act === "scaleopen") setTimeout(() => {
          const sp = this.shadowRoot.querySelector(".scalepanel");
          if (sp && sp.scrollIntoView) sp.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }, 0);
        break;
      }
      case "sitenudge": {
        const d = s.dialog;
        if (d && d.type === "align") {
          const v2 = Number(el.dataset.v);
          const cx = d.x + d.w / 2;
          const cy = d.y + d.h / 2;
          Object.assign(d, { w: d.w * v2, h: d.h * v2, sized: true });
          Object.assign(d, { x: cx - d.w / 2, y: cy - d.h / 2 });
          this._render();
          break;
        }
        if (!d || d.type !== "prop") break;
        const v = Number(el.dataset.v);
        if (el.dataset.k === "a") d.a = Math.round(((d.a + v) % 360 + 360) % 360 * 10) / 10;
        else d.w = Math.min(400, Math.max(1, d.w * v));
        this._render();
        break;
      }
      case "alcentre":
      case "alsave": {
        const d = s.dialog;
        const p = d && this.plans.find((x) => x.id === d.plan);
        if (!p) break;
        if (act === "alsave" && d.measured && this._propScaleWhy(d)) break;
        const eye = d.measured ? d.fit === "eye" && Math.abs((d.k || 1) - 1) >= 5e-4 : d.vis || d.sized;
        if (act === "alsave" && d.measured && this._propScaleChanges(d).length) {
          try {
            await this._propScaleApply(d);
            this._applyState(await this._ws("state"));
          } catch (err) {
            this._saveError(err);
            break;
          }
        }
        const align = { ...act === "alcentre" ? {} : { x: +d.x.toFixed(3), y: +d.y.toFixed(3) }, ...eye ? { w: +d.w.toFixed(3), fit: "visual" } : {} };
        try {
          const res = await this._ws("plan/update", { plan_id: p.id, align });
          Object.assign(p, { align: res.align, frame_eff: res.frame_eff });
        } catch (err) {
          this._saveError(err);
        }
        const ret = d && d.ret;
        s.dialog = act === "alcentre" ? this._alignDialog(p) : ret || null;
        if (act === "alcentre" && s.dialog && ret) s.dialog.ret = ret;
        if (act !== "alcentre" && ret && ret.type === "prop") this._propCheck(ret);
        if (act === "alsave") this._toast("Aligned: the card shows both floors in the same place", false);
        this._render();
        break;
      }
      case "robotdlg":
        s.menu = null;
        if (this._plan()) {
          await this._flushSave();
          if (!window.__dfcRobot || !window.__dfcRobot.fit2) await import(`${STATIC}/device-floorplan-card.js?v=${VERSION}`).catch(() => {
          });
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
        const robots = { ...p.robots || {} };
        if (act === "rbdel") delete robots[d.eid];
        else robots[d.eid] = { source: d.source || "", op: d.op, ...d.m && d.source ? { m: d.m.map((v) => +v.toPrecision(9)), map: window.__dfcRobot.sig(this._rbData(d)) } : {} };
        try {
          const res = await this._ws("plan/update", { plan_id: p.id, robots, ...act === "rbsave" ? { pace: d.pace, pace_default: Number(d.paceDef) } : {} });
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
        this._ws("plan/update", { plan_id: p.id, frame, ...p.kind === "floor" ? { frame_ref: true } : {} }).then((res) => Object.assign(p, res)).catch((err) => this._saveError(err));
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
        s.form = { ...s.form || {}, changeImage: true };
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
        await this._openAddDash(null, true);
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
          await navigator.clipboard.writeText(`type: custom:device-floorplan-card
plan: ${s.planId}`);
          el.textContent = "Copied \u2713";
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
        const i = el.dataset.i !== void 0 ? Number(el.dataset.i) : s.refSel;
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
        s.form = { ...s.form || {}, haOpen: true, haList: null };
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
        s.form = { ...s.form || {}, haOpen: false, err: null, image: { kind: "ha", url: el.dataset.url, preview: el.dataset.url } };
        this._render();
        break;
      case "picktpl": {
        const t = this.templates.find((x) => x.id === el.dataset.id);
        s.form = { ...s.form || {}, err: null, img: "top", image: { kind: "template", id: t.id, preview: `${STATIC}/${t.thumbnail}` } };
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
        s.form = { ...s.form || {}, image: null, changeImage: false, samplesOpen: false, err: null };
        this._render();
        break;
      case "samplestog":
        s.form = { ...s.form || {}, samplesOpen: !(s.form && s.form.samplesOpen) };
        this._render();
        break;
      case "clearimg":
        s.form = { ...s.form || {}, image: null, err: null };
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
      case "sxsend":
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
        if (s.dialog) s.dialog[el.dataset.k] = !(s.dialog[el.dataset.k] ?? el.getAttribute("aria-expanded") === "true");
        this._render();
        break;
      case "aicopy":
        try {
          await navigator.clipboard.writeText(el.dataset.v);
          this._toast(`Copied ${el.dataset.v}`, false);
        } catch (_e) {
        }
        break;
      case "aigo": {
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
        s.setup = { ...this._setupDefaults(), groups: WHAT.map(([h]) => h), conns: CONN_ORDER.slice(), skipVirtual: true, skipNoArea: false, skipUnavailable: false, skipHidden: false };
        s.dialog = { type: "whatplan" };
        s.listMenu = null;
        s.setupInts = false;
        this._render();
        break;
      case "setupapply": {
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
        this._toast(`${back.length ? `${back.length} back on the list \xB7 ` : ""}${ids.length} skipped. Devices on a plan were kept.`);
        break;
      }
      case "setupall":
      case "setupnone": {
        const k = el.dataset.key;
        s.setup[k] = act === "setupall" ? [...(this._setupOpts || {})[k] || []] : [];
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
        this._fresh = null;
        const key = el.dataset.key;
        const all = (el.closest(".fmenu").dataset.all || "").split("|").filter(Boolean);
        const v = el.dataset.val;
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
        if (!(this.work.shapes || {})[id]) this._change(() => {
          this.work.shapes = { ...this.work.shapes || {}, [id]: this._shapeRect(id) };
        });
        else this._render();
        break;
      case "rowskip": {
        const d = this.byId.get(id);
        if (!d) break;
        this._pushUndo();
        await this._setSkipped([id], true);
        this._render();
        this._toast(`${d.name} skipped \xB7 Restore it from the Skipped group`);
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
        this._toast("Overlay points hidden \xB7 \u22EF \u2192 Show overlay points brings them back");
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
      case "idwhy":
        s.idWhy = s.idWhy === id ? null : id;
        this._render();
        break;
      case "idaccept":
        await this._identSet([id], "accept");
        this._render();
        break;
      case "idkeep": {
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
        const od = this.byId.get(id);
        const was = od ? this._whatLabel(od.ident_improve ? this._identWhat(od) : this._whatOf(od)) : "";
        await this._ws("devices/options", { device_id: id, ident: "again" }).catch((err) => this._saveError(err));
        await this._reloadDevices();
        const nd = this.byId.get(id);
        if (nd && nd.ident) {
          const now = this._whatLabel(nd.ident_improve ? this._identWhat(nd) : this._whatOf(nd));
          s.idRun = { id, now, was, same: now === was, conf: { high: "High", medium: "Medium", ambiguous: "Ambiguous" }[nd.ident.confidence] || "" };
        }
        this._openFor = s.sel;
        this._render();
        break;
      }
      case "idgoadv":
        this._setOpen(["adv"], true);
        this._render();
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const b = this.shadowRoot.querySelector(".idblock");
          if (!b) return;
          if (b.scrollIntoView) b.scrollIntoView({ block: "nearest", behavior: "smooth" });
          b.classList.add("flash");
          setTimeout(() => b.classList.remove("flash"), 1400);
        }));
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
      case "mergeoff":
      case "mergeon": {
        const ids = act === "mergeon" ? [id, s.sel].filter(Boolean) : [id];
        for (const x of ids) await this._ws("devices/options", { device_id: x, merge: act === "mergeoff" ? "off" : null }).catch((err) => this._saveError(err));
        await this._reloadDevices();
        if (act === "mergeoff") this._toast("Separated: it stays its own device", { act: "mergeon", id });
        else this._toast("Treated as the same device: one marker", false);
        this._render();
        break;
      }
      case "keepone": {
        const other = id;
        const keep = s.sel;
        if (!this.work.positions[other]) break;
        const weak = (x) => !x || x.net_client || !x.entity_count;
        const kd = this.byId.get(keep), od = this.byId.get(other);
        this._change(() => {
          if (keep && this.work.positions[keep] && weak(kd) && !weak(od)) {
            this.work.positions[other] = this.work.positions[keep];
            delete this.work.positions[keep];
          } else delete this.work.positions[other];
        });
        clearTimeout(this._saveT);
        await this._flushSave();
        await this._reloadDevices();
        this._toast("One marker: the other entry is now part of it \xB7 Undo brings the second marker back", false);
        this._render();
        break;
      }
      case "partown":
      case "partauto":
        await this._ws("devices/options", { device_id: id, part: act === "partown" ? "own" : null }).catch((err) => this._saveError(err));
        this.deviceOpts[id] = { ...this.deviceOpts[id] || {}, part: act === "partown" ? "own" : void 0 };
        await this._reloadDevices();
        if (act === "partown" && s.sel && this.work && this.work.positions[s.sel] && !this.work.positions[id]) {
          const pp = this.work.positions[s.sel];
          this._change(() => this.work.positions[id] = { x: pp.x, y: pp.y, ...pp.approx ? { approx: true } : {} });
        }
        this._toast(act === "partown" ? "Unbonded: its own device on the same spot (it stays unbonded)" : "Bonded automatically again: one device with its parent", false);
        break;
      case "shapeedit": {
        const aid = el.dataset.id;
        if (s.shapeEdit === aid) {
          s.shapeEdit = null;
          this._render();
          break;
        }
        s.shapeEdit = aid;
        if (!(this.work.shapes || {})[aid]) this._change(() => {
          this.work.shapes = { ...this.work.shapes || {}, [aid]: this._shapeRect(aid) };
        });
        else this._render();
        break;
      }
      case "shapereset":
        if (s.shapeEdit) this._change(() => this.work.shapes[s.shapeEdit] = this._shapeRect(s.shapeEdit));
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
        lsSet("shConnSeen", true);
        this._render();
        break;
      case "phusesopen":
        s.phUses = s.phUses === el.dataset.id ? null : el.dataset.id;
        this._render();
        break;
      case "openroll": {
        const pos = this.work.positions[el.dataset.key];
        if (pos && pos.opening) this._change(() => pos.opening.roll = el.dataset.roll);
        break;
      }
      case "openas": {
        const pos = this.work.positions[s.sel];
        if (pos) this._change(() => pos.as = el.dataset.as);
        break;
      }
      case "opendraw": {
        const pos = this.work.positions[s.sel];
        if (!pos) break;
        const W = this._realW();
        const half = W ? 0.5 / W * 100 : 3;
        const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1e3) / 1e3;
        this._change(() => pos.opening = { x1: c(pos.x - half), y1: c(pos.y), x2: c(pos.x + half), y2: c(pos.y) });
        break;
      }
      case "openswap": {
        const g = this._openGeo(s.sel);
        if (!g) break;
        if (g.kind === "own") {
          const pos = this.work.positions[s.sel];
          this._change(() => pos.opening.swap ? delete pos.opening.swap : pos.opening.swap = true);
        } else if (g.kind === "link") {
          const pos = this.work.positions[s.sel];
          this._change(() => pos.opening.side = (pos.opening.side || 1) === 1 ? -1 : 1);
        } else {
          const bp = this.work.positions[g.base];
          this._change(() => bp.opening.swap ? delete bp.opening.swap : bp.opening.swap = true);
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
        const dx = (o.x2 - o.x1) * W / 100, dy = (o.y2 - o.y1) * H / 100;
        const L = Math.hypot(dx, dy) || 1;
        const ox = -dy / L * 14 * (g.side || 1) * 100 / W, oy = dx / L * 14 * (g.side || 1) * 100 / H;
        const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1e3) / 1e3;
        this._change(() => pos.opening = { x1: c(o.x1 + ox), y1: c(o.y1 + oy), x2: c(o.x2 + ox), y2: c(o.y2 + oy) });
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
        this._change(() => pos.air = el.dataset.type === "none" ? { type: "none" } : this._airKeep(cur));
        break;
      }
      case "lightcol": {
        const lead = this._lightLead(s.sel);
        const pos = this.work.positions[lead];
        if (!pos) break;
        const cur = this._shape(lead);
        this._change(() => {
          pos.light = { ...pos.light || { type: cur.type }, type: cur.type, color: el.dataset.v };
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
        if (it && it.split) {
          this.byId.delete(key);
          this.devices = this.devices.filter((x) => x !== it);
        }
        if (s.sel === key) s.sel = of || null;
        this._toast("Shown with the device again: it is at the device's spot");
        break;
      }
      case "boxadd":
        s.placingBox = el.dataset.id || s.sel;
        s.placing = null;
        this._render();
        break;
      case "boxcancel":
        s.placingBox = null;
        this._render();
        break;
      case "boxdel": {
        const id2 = el.dataset.id || s.sel;
        this._change(() => delete this.work.positions[id2].box);
        this._toast(this._bondOf(id2) ? "Back on the bond's marker" : "Box / radio spot removed");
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
        Object.assign(s, { conn: [], type: [], newOnly: false, pop: null, roomOnly: null });
        this._render();
        break;
      case "clearall":
        this._fresh = null;
        Object.assign(s, { conn: [], type: [], newOnly: false, q: "", pop: null, roomOnly: null, allFloors: false });
        this._render();
        break;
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
        s.status = ["skipped", "hiddenroom"];
        s.viewBy[s.planId] = s.status;
        s.roomOnly = s.groupBy === "room" && id && !id.startsWith("__") ? id : null;
        this._render();
        break;
      case "newx":
        s.newOnly = false;
        this._render();
        break;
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
        this._change(() => this.work.bond_meta = { ...this.work.bond_meta || {}, [b[0]]: meta });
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
            delete bp.mobile_pic;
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
        this._ws("pictures/delete", { name }).then((r) => {
          this._ownPics = r.pictures || [];
          this._render();
        }).catch((err) => this._saveError(err));
        break;
      }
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
        s.picGrid = bp && bp.pic ? false : s.picGrid === true ? false : true;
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
        const dev = id || s.sel;
        s.partsHide = { ...s.partsHide || {}, [dev]: !(s.partsHide || {})[dev] };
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
        this._change(() => {
          for (const k of keys) delete this.work.positions[k];
        });
        for (const k of keys) {
          const it = this.byId.get(k);
          if (it && it.split) {
            this.byId.delete(k);
            this.devices = this.devices.filter((x) => x !== it);
          }
        }
        s.partsMenu = null;
        this._toast(`${keys.length} parts taken off the plan \xB7 Undo brings them back`);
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
        this._toast(`Bonded: ${ids.length + 1} as one marker \xB7 Unbond all brings them back apart`);
        break;
      }
      case "dlgx":
        this._closeDialog();
        break;
      case "dlgleave": {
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
        this._toast(`${d ? d.name : "Device"} left the bond \xB7 same spot, its own device`);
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
        const tb = this._bondOf(target);
        if (act === "bondsame" && tb) this._change(() => {
          this.work.bond_meta = { ...this.work.bond_meta || {}, [tb[0]]: { ...(this.work.bond_meta || {})[tb[0]] || {}, same_device: "1" } };
        });
        s.sel = this._bondLeader(target);
        s.memberView = null;
        const n = (this._bondOf(target) || [null, []])[1].length;
        this._render();
        this._toast(act === "bondsame" ? "Same device: one marker on the card" : `Bonded: ${n} together \xB7 one device on the card`);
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
          const keep = { as: pos.as, light: pos.light };
          delete pos.as;
          delete pos.light;
          const natural = this._applType(s.sel);
          if (keep.as !== void 0) pos.as = keep.as;
          if (keep.light !== void 0) pos.light = keep.light;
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
        this._change(() => pos.light = { type: "xmas", lay: "scatter", cx: body.x, cy: body.y, r: Math.round(body.pic.w * 0.38 * 1e3) / 1e3, bulb: "multi", cm: 5, fx: "twinkle", sp: "normal" });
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
        this._change(() => this.work.phantoms = { ...this.work.phantoms || {}, [pid]: { name: n > 1 ? `Phantom ${n}` : "Phantom", x, y, members: [] } });
        s.sel = `ph:${pid}`;
        this._render();
        this._toast("New phantom: drag devices that are already on the plan onto it", false);
        break;
      }
      case "phoutbond": {
        const ph = (this.work.phantoms || {})[String(s.sel).slice(3)];
        const mem = (this.work.bonds || {})[id] || [];
        if (ph) this._change(() => ph.members = (ph.members || []).filter((m) => !mem.includes(m)));
        break;
      }
      case "phout": {
        const ph = (this.work.phantoms || {})[String(s.sel).slice(3)];
        if (ph) this._change(() => ph.members = (ph.members || []).filter((m) => m !== id));
        break;
      }
      case "phdel": {
        const pid = String(s.sel).slice(3);
        const ph = (this.work.phantoms || {})[pid];
        this._change(() => delete this.work.phantoms[pid]);
        s.sel = null;
        this._render();
        this._toast(`Phantom ${ph ? ph.name : ""} deleted \xB7 its devices are not touched`);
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
        this._change(() => this.work.shapes = { ...this.work.shapes, ...res.shapes });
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
        const target = ids.find((id2) => this.work.positions[id2]);
        if (!target) {
          this._toast("Place the group or one of its devices first", false);
          break;
        }
        this._change(() => {
          for (const id2 of ids) {
            const tb = this._bondOf(target);
            if (id2 !== target && !(tb && tb[1].includes(id2))) this._bond(id2, target);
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
          this._change(() => ids.forEach((id2) => this._moveTo(id2, sp.x, sp.y)));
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
        const f = this._focusPoint();
        const nz = Math.round(this._zt() * 4) / 4 + (act === "zoomin" ? 0.25 : -0.25);
        this._zoomTo(nz, f ? s.tx + f.x * s.z : void 0, f ? s.ty + f.y * s.z : void 0);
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
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _intName(domain) {
    const t = this._hass && this._hass.localize ? this._hass.localize(`component.${domain}.title`) : "";
    if (t) return t;
    return String(domain).split("_").map((w) => w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)).join(" ");
  },
  _bondOf(id) {
    for (const [k, v] of Object.entries(this.work && this.work.bonds || {})) if (v.includes(id)) return [k, v];
    return null;
  },
  _lampMode(id) {
    const b = this._bondOf(id);
    return !!b && this._bondMeta(b[0]).lights === "lamp";
  },
  _lightLead(id) {
    const b = this._bondOf(id);
    if (!b || !this._lampMode(id)) return this._bondLeader(id);
    const ok = (m) => m && b[1].includes(m) && this.work.positions[m];
    return ok(this.s.lampOf) ? this.s.lampOf : b[1].find((m) => this.work.positions[m]) || id;
  },
  _bondLeader(id) {
    const b = this._bondOf(id);
    if (!b) return id;
    return b[1].find((m) => this.work.positions[m]) || id;
  },
  _canBond(a, b) {
    if (!a || !b || a === b) return false;
    if (!this.byId.get(a) || !this.byId.get(b)) return false;
    return !(this._bondOf(a) && this._bondOf(a) === this._bondOf(b));
  },
  _bond(id, target) {
    const bonds = this.work.bonds || (this.work.bonds = {});
    const old = this._bondOf(id);
    if (old) {
      bonds[old[0]] = old[1].filter((m) => m !== id);
      if (bonds[old[0]].length < 2) delete bonds[old[0]];
    }
    const tb = this._bondOf(target);
    if (tb) bonds[tb[0]].push(id);
    else bonds[`b${Date.now().toString(36)}`] = [target, id];
    const tp = this.work.positions[target];
    this._moveTo(id, tp.x, tp.y, !!tp.approx);
  },
  _unbond(id) {
    const b = this._bondOf(id);
    if (!b) return;
    const bonds = this.work.bonds;
    bonds[b[0]] = b[1].filter((m) => m !== id);
    if (bonds[b[0]].length < 2) {
      delete bonds[b[0]];
      if (this.work.bond_meta) delete this.work.bond_meta[b[0]];
    }
  },
  _syncBond(id) {
    const b = this._bondOf(id);
    if (!b) return;
    const p = this.work.positions[id];
    for (const m of b[1]) {
      const q = this.work.positions[m];
      if (m === id || !q) continue;
      q.x = p.x;
      q.y = p.y;
      if (p.approx) q.approx = true;
      else delete q.approx;
    }
  },
  _focusPoint() {
    const s = this.s;
    if (s.tool === "measure" && s.m1) return s.m2 ? { x: (s.m1.x + s.m2.x) / 2, y: (s.m1.y + s.m2.y) / 2 } : s.m1;
    const pos = s.sel && this.work && this.work.positions[s.sel];
    return pos ? { x: pos.x, y: pos.y } : null;
  },
  _adoptSamePos() {
    if (!this.work) return;
    for (const d of this.devices || []) {
      const from = d.adopt_pos;
      if (from && this.work.positions[from] && !this.work.positions[d.id]) {
        this.work.positions[d.id] = this.work.positions[from];
        delete this.work.positions[from];
        this._scheduleSave();
      }
    }
  },
  async _reloadDevices() {
    try {
      const [st, dv] = await Promise.all([this._ws("state"), this._ws("devices")]);
      this._applyState(st);
      this._applyDevices(dv);
      const plan = this._plan();
      if (plan && this.work) {
        for (const [child, parent] of Object.entries(this.partOf)) {
          if (this.work.positions[child]) {
            if (!this.work.positions[parent]) this.work.positions[parent] = this.work.positions[child];
            delete this.work.positions[child];
            this._scheduleSave();
          }
        }
        this._adoptSamePos();
      }
    } catch (err) {
      this._saveError(err);
    }
    this._render();
  },
  _dlgSig(d) {
    const skip =  new Set(["step", "max", "stMenu", "stForm", "scaleOpen", "scaleSnap", "chk", "chkFor", "err", "ret", "back", "_snap", "_leave", "saved", "moved", "busy", "w0", "measured", "hl", "hsel"]);
    return JSON.stringify(Object.keys(d).filter((k) => !skip.has(k) && typeof d[k] !== "function").sort().map((k) => [k, d[k]]));
  },
  _dlgDirty(d) {
    if (d._snap != null && this._dlgSig(d) !== d._snap) return true;
    const box = this.shadowRoot && this.shadowRoot.querySelector(".dialog");
    for (const f of box ? box.querySelectorAll("input, select, textarea") : []) {
      if (f.type === "checkbox" || f.type === "radio" ? f.checked !== f.defaultChecked : f.type !== "file" && f.type !== "range" && f.value !== (f.tagName === "SELECT" ? ([...f.options].find((o) => o.defaultSelected) || f.options[0] || {}).value : f.defaultValue)) return true;
    }
    return false;
  },
  _closeDialog() {
    const dlg = this.s.dialog;
    if (dlg && !dlg._leave && (dlg.type === "prop" || dlg.type === "sitedisp") && this._dlgDirty(dlg)) {
      const wiz = dlg.type === "prop" && !dlg.single && !(this.property && this.property.done);
      const title = { name: "Property settings", floors: "Buildings & floors", align: "Building alignment" }[dlg.single] || (dlg.type === "sitedisp" ? "Site plan display" : "Build your property");
      this.s.dialog = wiz ? { type: "confirm", act: "dlgleave", ok: "Leave", no: "Keep editing", title: "Leave without finishing?", text: `Your property isn't set up until you press Finish.${dlg.cut ? ` ${dlg.hname || "House"} stays as its own floorplan.` : ""}`, ret: dlg } : { type: "confirm", act: "dlgleave", ok: "Discard", no: "Keep editing", title: "Discard changes?", text: `Your changes in ${title} aren't saved.`, ret: dlg };
      return this._render();
    }
    if (this.s.dialog && this.s.dialog.type === "create" && this._structRet) {
      this.s.dialog = this._structRet.d;
      this._structRet = null;
      this.s.form = null;
      return this._render();
    }
    const back = this.s.dialog && this.s.dialog.back;
    const ret = this.s.dialog && this.s.dialog.ret;
    this.s.dialog = ret || null;
    if (back) this.s.menu = back;
    this.s.form = null;
    this._render();
  },
  _pickDevice(id) {
    const s = this.s;
    const d = this.byId.get(id);
    if (!d) return;
    const st = this._status(d);
    s.placingRoom = null;
    s.placingBox = null;
    if (st === "unplaced" || st === "hiddenroom") {
      if (s.placing === id) {
        s.sel = id;
      } else {
        s.placing = id;
        s.sel = null;
      }
    } else {
      s.sel = id;
      s.placing = null;
      if (st === "placed" || st === "approx") this._flash(id);
    }
    this._render();
  },
  _flash(id) {
    this.s.flash = id;
    clearTimeout(this._flashT);
    this._flashT = setTimeout(() => {
      this.s.flash = null;
      const el = this.shadowRoot.querySelector(`[data-mk="${CSS.escape(id)}"]`);
      if (el) el.classList.remove("flash");
    }, 4800);
  },
  _locate(id) {
    const pos = this.work.positions[id];
    if (!pos) return;
    const nz = Math.max(this.s.z, 2.5);
    const lim = (v) => clamp(v, 100 * (1 - nz), 0);
    Object.assign(this.s, { sel: id, z: nz, tx: lim(50 - pos.x * nz), ty: lim(50 - pos.y * nz), fan: null });
    this._flash(id);
    this._render();
  },
  _moreInfo(id) {
    const d = this.byId.get(id);
    const ent = d && (this.mainEntity[id] || d.main_entity);
    if (!ent) return this._openTab(`/config/devices/device/${id}`);
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: ent }, bubbles: true, composed: true }));
  },
  _openTab(path) {
    const w = window.open(path, "_blank");
    if (w) w.opener = null;
    else this._navigate(path);
  },
  _navigate(path) {
    window.history.pushState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  },
  _zOrder(id, front) {
    const zs = Object.values(this.work.positions).map((p) => p.z || 0);
    this._change(() => {
      this.work.positions[id].z = front ? Math.max(0, ...zs) + 1 : Math.min(0, ...zs) - 1;
    });
  },
  _moveTo(id, x, y, approx = false) {
    const old = this.work.positions[id] || {};
    const keep = {};
    for (const k of ["of", "as", "light", "air", "z", "label"]) if (old[k] != null) keep[k] = old[k];
    this.work.positions[id] = { ...keep, x, y, ...approx ? { approx: true } : {} };
  },
  _placeAt(id, p, approx = false) {
    const d = this.byId.get(id);
    const fresh = !this.work.positions[id];
    if (!approx) {
      (this._fresh || (this._fresh =  new Set())).add(id);
      (this._placedNow || (this._placedNow =  new Set())).add(id);
    }
    this._moveTo(id, Math.round(p.x * 1e3) / 1e3, Math.round(p.y * 1e3) / 1e3, approx);
    if (fresh && d && d.mount === "wall") {
      const w = this._wallSpot(id);
      if (w) this._moveTo(id, w.x, w.y, approx);
    }
    if (d) this._markSeen([id]);
  },
  _nextUnplaced(afterId) {
    const order = this._shownOrder || [];
    const idx = order.indexOf(afterId);
    const rest = order.slice(idx + 1).concat(order.slice(0, Math.max(0, idx)));
    return rest.find((id) => id !== afterId && this.byId.get(id) && this._status(this.byId.get(id)) === "unplaced") || null;
  },
  _picHandles(p) {
    const R = this._ratio();
    const w = p.pic.w;
    const hu = w / (p.pic.ar || 1);
    const a = (p.pic.r || 0) * Math.PI / 180;
    const cx = p.x;
    const cy = p.y / R;
    const at = (u, v) => ({ x: Math.round((cx + u * Math.cos(a) - v * Math.sin(a)) * 1e3) / 1e3, y: Math.round((cy + u * Math.sin(a) + v * Math.cos(a)) * R * 1e3) / 1e3 });
    const off = 24 / ((this._vpW || 900) * (this.s.z || 1)) * 100;
    return [
      { k: "nw", ...at(-w / 2, -hu / 2) },
      { k: "ne", ...at(w / 2, -hu / 2) },
      { k: "se", ...at(w / 2, hu / 2) },
      { k: "sw", ...at(-w / 2, hu / 2) },
      { k: "rot", ...at(0, -hu / 2 - off) }
    ];
  },
  _autoTargets() {
    if (!this.work) return [];
    return this.devices.filter((d) => this._inScope(d) && (!d.loose || d.physical) && this._status(d) === "unplaced" && this._matches(d, "unplaced") && d.area_id && this.work.anchors[d.area_id]);
  },
  _autoPlace(aid = null) {
    const targets = this._autoTargets().filter((d) => !aid || d.area_id === aid);
    if (!targets.length) return;
    let left = 0;
    const noShape =  new Set();
    this._change(() => {
      const byArea =  new Map();
      for (const d of targets) byArea.set(d.area_id, [...byArea.get(d.area_id) || [], d]);
      for (const [aid2, list] of byArea) {
        const spots = this._freeSpots(aid2, list.length);
        if (!this._roomPoly(aid2)) noShape.add(aid2);
        list.forEach((d, i) => spots[i] ? this._placeAt(d.id, spots[i], true) : left++);
      }
    });
    const placed = targets.length - left;
    const msgs = [`${placed} devices placed in their rooms (approximate).`];
    if (left) msgs.push(`${left} couldn't be placed: their room pin is inside another room. Move the pin or place them by hand.`);
    if (noShape.size) msgs.push(`${noShape.size === 1 ? "1 room has" : `${noShape.size} rooms have`} no shape: placed near the pin. Draw a shape for an exact fit.`);
    this._toast(msgs.join(" "));
  },
  _roomPoly(aid) {
    const poly = (this.work.shapes || {})[aid];
    return Array.isArray(poly) && poly.length >= 3 ? dfFlatShape(poly, this._ratio()) : null;
  },
  _freeSpots(aid, want) {
    const anchor = this.work.anchors[aid];
    if (!anchor || want < 1) return [];
    const plan = this._plan();
    const ratio = plan.width && plan.height ? plan.width / plan.height : 1.6;
    const U = (p) => ({ u: p.x, v: p.y / ratio });
    const inPoly = (poly, x, y) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const own = this._roomPoly(aid);
    const others = Object.entries(this.work.shapes || {}).filter(([k, p]) => k !== aid && Array.isArray(p) && p.length >= 3).map(([, p]) => dfFlatShape(p, ratio));
    const pins = Object.entries(this.work.anchors || {}).filter(([k, p]) => k !== aid && p && Number.isFinite(p.x)).map(([, p]) => U(p));
    const a = U(anchor);
    const okAt = (u, v, m) => {
      const pts = [[u, v], [u + m, v], [u - m, v], [u, v + m], [u, v - m]];
      if (pts.some(([pu, pv]) => pu < 1 || pu > 99 || pv * ratio < 1 || pv * ratio > 99)) return false;
      if (own) return pts.every(([pu, pv]) => inPoly(own, pu, pv * ratio));
      const dA = Math.hypot(u - a.u, v - a.v);
      if (!pins.every((p) => Math.hypot(u - p.u, v - p.v) > dA)) return false;
      return !pts.some(([pu, pv]) => others.some((p) => inPoly(p, pu, pv * ratio)));
    };
    let box;
    if (own) {
      const us = own.map((q) => q[0]);
      const vs = own.map((q) => q[1] / ratio);
      box = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    } else {
      box = [a.u - 12, a.u + 12, a.v - 12, a.v + 12];
    }
    const taken = Object.values(this.work.positions).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y)).map(U);
    const step0 = 36 / (this._vpW || 900) * 100;
    let best = [];
    for (let s = step0; s >= step0 * 0.15; s *= 0.8) {
      const res = Math.max(s / 3, own ? 0.12 : 0.25);
      const m = s * 0.5;
      const cand = [];
      for (let u = box[0]; u <= box[1]; u += res) {
        for (let v = box[2]; v <= box[3]; v += res) if (okAt(u, v, m)) cand.push({ u, v, d: Math.hypot(u - a.u, v - a.v) });
      }
      cand.sort((p, q) => p.d - q.d);
      const lim = s * 0.9;
      const picks = [];
      for (const c of cand) {
        if (taken.every((p) => Math.hypot(p.u - c.u, p.v - c.v) >= lim) && picks.every((p) => Math.hypot(p.u - c.u, p.v - c.v) >= lim)) picks.push(c);
        if (picks.length >= want) break;
      }
      if (picks.length > best.length) best = picks;
      if (best.length >= want) break;
      if (!cand.length && s === step0) break;
      if (s * 0.8 < step0 * 0.15 && cand.length) {
        for (let i = 0; best.length < want; i++) best.push(cand[i % Math.min(cand.length, 6)]);
      }
    }
    return best.slice(0, want).map((p) => ({ x: Math.round(p.u * 100) / 100, y: Math.round(p.v * ratio * 100) / 100 }));
  },
  async _skipShown() {
    const all = this.devices.filter((d) => this._inScope(d));
    const ids = all.filter((d) => (!d.loose || d.physical) && this._status(d) === "unplaced" && this._matches(d, "unplaced")).map((d) => d.id);
    if (!ids.length) return;
    this._pushUndo();
    await this._setSkipped(ids, true);
    this.s.sel = null;
    this._render();
    this._toast(`${ids.length} devices skipped. Devices already on the plan were kept.`);
  },
  async _unskip(id) {
    const d = this.byId.get(id);
    this._pushUndo();
    await this._setSkipped([id], false);
    if (!this.work.positions[id]) {
      const spot = d.area_id ? this._freeSpots(d.area_id, 1)[0] : null;
      this._placeAt(id, spot || { x: 50, y: 50 }, true);
      this._scheduleSave();
    }
    if (this.s.status.includes("skipped")) this.s.status = [];
    this.s.sel = id;
    this._flash(id);
    this._render();
  },
  async _moveHere(id) {
    const other = this._otherFloorPlan(this.byId.get(id));
    if (other) {
      const positions = { ...other.positions };
      delete positions[id];
      try {
        const res = await this._ws("plan/update", { plan_id: other.id, positions });
        other.positions = res.positions;
      } catch (err) {
        return this._saveError(err);
      }
    }
    this.s.placing = id;
    this._render();
  },
  _applyScale() {
    const s = this.s;
    const L = parseFloat(String(s.lenInput).replace(",", "."));
    if (!(L > 0) || !s.m1 || !s.m2) return;
    const dir = this._dirOf(s.m1, s.m2);
    const replaced = this.work.refs.some((r) => r.dir === dir);
    this._change(() => {
      this.work.refs = this.work.refs.filter((r) => r.dir !== dir).concat([{ ax: s.m1.x, ay: s.m1.y, bx: s.m2.x, by: s.m2.y, length: L, dir }]);
    });
    Object.assign(s, { ask: false, skipAuto: false, m1: null, m2: null, mh: null, lenInput: "", refSel: null });
    this._render();
    if (replaced) this._toast(`${dir === "h" ? "Horizontal" : "Vertical"} reference replaced`);
    const p = this._plan();
    const ref = this._laterFloor(p);
    if (p && ref && this._measuredPlan(ref) && !(p.align && "x" in p.align) && !(s.alignAsked || {})[p.id]) {
      s.alignAsked = { ...s.alignAsked || {}, [p.id]: true };
      this._flushSave().then(() => {
        const d = this._alignDialog(p);
        if (d && !this.s.dialog) {
          this.s.dialog = d;
          this._signImage(this.plans.find((x) => x.id === d.ref));
          this._render();
        }
      });
    }
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _onDown(e) {
    if (this.s.itip && !(e.target.closest && e.target.closest(".ipop, .itip"))) return;
    const grip = e.target.closest && e.target.closest("[data-shgrip]");
    if (grip) {
      const box = grip.closest(".shbox");
      this._gesture = { kind: "shbox", start: { x: e.clientX, y: e.clientY }, x0: box.offsetLeft, y0: box.offsetTop, el: box, moved: false };
      e.preventDefault();
      return;
    }
    if (!this._vp || !this._vp.contains(e.target) || e.button > 0) return;
    if (e.target.closest(".mbox") || e.target.closest(".refpop") || e.target.closest(".stackpop")) return;
    const s = this.s;
    this._pointers = this._pointers ||  new Map();
    this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this._pointers.size === 2) {
      const [a, b] = [...this._pointers.values()];
      this._pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this._zt() };
      this._gesture = null;
      return;
    }
    const modal = s.placing || s.placingRoom || s.placingBox || s.tool === "measure";
    const rh = s.tool === "measure" && e.target.closest("[data-rh]");
    const rl = s.tool === "measure" && e.target.closest("[data-refl]");
    if ((rh || rl) && s.m1) {
      Object.assign(s, { m1: null, m2: null, mh: null, ask: false, skipAuto: false, lenInput: "" });
      const mb = this.shadowRoot.getElementById("mbox");
      if (mb) mb.remove();
      const ml = this.shadowRoot.getElementById("mline");
      if (ml) ml.remove();
      for (const h of this.shadowRoot.querySelectorAll("[data-mh]")) h.remove();
    }
    const mh = e.target.closest("[data-mh]");
    const mk = !modal && e.target.closest("[data-mk]");
    const cl = !modal && e.target.closest("[data-cluster]");
    const pin = !modal && e.target.closest("[data-pin]");
    const bx = !modal && e.target.closest("[data-box]");
    const phm = !modal && e.target.closest("[data-ph]");
    const lhd = !modal && e.target.closest("[data-lh]");
    const start = { x: e.clientX, y: e.clientY };
    const shc = e.target.closest("[data-shc]");
    const shp = e.target.closest("[data-shp]");
    const she = e.target.closest("[data-she]");
    if (she && !shc && !shp && s.shapeEdit && (this.work.shapes || {})[s.shapeEdit]) {
      e.preventDefault();
      const i = Number(she.dataset.she);
      this._gesture = { kind: "she", i, start, p0: this._pt(e), orig: clone(this.work.shapes[s.shapeEdit]), moved: false, snap: this._snap() };
      return;
    }
    if (shp && s.shapeEdit) {
      e.preventDefault();
      this._gesture = { kind: "shbend", i: Number(shp.dataset.shp), start, moved: false, snap: this._snap() };
      return;
    }
    if (shc && s.shapeEdit) {
      e.preventDefault();
      this._gesture = { kind: "shc", i: Number(shc.dataset.shc), start, moved: false, snap: this._snap() };
      return;
    }
    if (!modal && s.tool === "rooms" && !mk && !cl && !pin && !phm && !e.target.closest("[data-shc],[data-shp],.shbox,button,input,select")) {
      const p = this._pt(e);
      const sh = this.work.shapes || {};
      const vis = s.layers.roomshapes !== false;
      const hit = s.shapeEdit && sh[s.shapeEdit] && ptInPoly(p.x, p.y, sh[s.shapeEdit], this._ratio()) ? s.shapeEdit : vis ? Object.keys(sh).find((k) => ptInPoly(p.x, p.y, sh[k], this._ratio())) : null;
      if (hit) {
        e.preventDefault();
        this._gesture = { kind: "shmove", aid: hit, start, p0: p, orig: clone(sh[hit]), moved: false, snap: this._snap() };
        try {
          this._vp.setPointerCapture(e.pointerId);
        } catch (_e) {
        }
        return;
      }
    }
    if (!modal && s.tool === "place" && !mk && !cl && !pin && !phm && !lhd && !e.target.closest("[data-oh],[data-ah],[data-th],button,input,select")) {
      const p = this._pt(e);
      const W = (this._vpW || 800) * (s.z || 1), H = (this._vpH || 500) * (s.z || 1);
      let best = null;
      for (const [k, q] of Object.entries(this.work.positions)) {
        const o = q.opening;
        if (!o || o.x1 == null || !this._openingEnt(k)) continue;
        const ax = o.x1 * W / 100, ay = o.y1 * H / 100, bx2 = o.x2 * W / 100, by = o.y2 * H / 100, px = p.x * W / 100, py = p.y * H / 100;
        const L = (bx2 - ax) ** 2 + (by - ay) ** 2 || 1;
        const t = Math.max(0, Math.min(1, ((px - ax) * (bx2 - ax) + (py - ay) * (by - ay)) / L));
        const d = Math.hypot(px - (ax + t * (bx2 - ax)), py - (ay + t * (by - ay)));
        if (d < 9 && (!best || d < best.d)) best = { k, d };
      }
      if (best) {
        e.preventDefault();
        this._gesture = { kind: "obmove", id: best.k, start, p0: p, orig: { ...this.work.positions[best.k].opening }, moved: false, snap: this._snap() };
        try {
          this._vp.setPointerCapture(e.pointerId);
        } catch (_e) {
        }
        return;
      }
    }
    if (rh) this._gesture = { kind: "rh", i: Number(rh.dataset.rh), end: rh.dataset.end, start, moved: false, snap: this._snap() };
    else if (rl) this._gesture = { kind: "rl", i: Number(rl.dataset.refl), start, moved: false, snap: this._snap(), orig: clone(this.work.refs[Number(rl.dataset.refl)]), p0: this._pt(e) };
    else if (mh) this._gesture = { kind: "mh", which: mh.dataset.mh, start, moved: false };
    else if (pin) this._gesture = { kind: "pin", id: pin.dataset.pin, el: pin, start, moved: false, snap: this._snap() };
    else if (bx) this._gesture = { kind: "box", id: bx.dataset.box, el: bx, start, moved: false, snap: this._snap() };
    else if (!modal && e.target.closest("[data-ah]")) this._gesture = { kind: "ah", which: e.target.closest("[data-ah]").dataset.ah, id: this.s.sel, start, moved: false, snap: this._snap() };
    else if (!modal && e.target.closest("[data-oh]")) this._gesture = { kind: "oh", which: e.target.closest("[data-oh]").dataset.oh, id: this.s.sel, start, moved: false, snap: this._snap() };
    else if (!modal && e.target.closest("[data-pich]")) this._gesture = { kind: "pich", which: e.target.closest("[data-pich]").dataset.pich, id: this._bodyId(this.s.sel), start, moved: false, snap: this._snap() };
    else if (!modal && e.target.closest("[data-th]")) this._gesture = { kind: "th", id: this._bodyId(this.s.sel), start, moved: false, snap: this._snap() };
    else if (lhd) this._gesture = { kind: "lh", which: lhd.dataset.lh, id: this._lightLead(this.s.sel), el: lhd, start, moved: false, snap: this._snap() };
    else if (phm) this._gesture = { kind: "ph", id: phm.dataset.ph, el: phm, start, moved: false, snap: this._snap() };
    else if (mk) this._gesture = { kind: "mk", id: mk.dataset.mk, el: mk, start, moved: false, snap: this._snap() };
    else if (cl) this._gesture = { kind: "cluster", id: cl.dataset.cluster, start, moved: false };
    else this._gesture = { kind: "bg", start, moved: false, tx: s.tx, ty: s.ty, st: this._vp.parentElement.scrollTop };
    const secOf = { ah: "air", oh: "open", pich: "show", th: "show", lh: "light" }[this._gesture.kind];
    if (secOf) this._openSec(secOf);
    try {
      this._vp.setPointerCapture(e.pointerId);
    } catch (_e) {
    }
  },
  _onMove(e) {
    if (!this._vp) return;
    const s = this.s;
    if (this._pointers && this._pointers.has(e.pointerId)) this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this._pinch && this._pointers && this._pointers.size === 2) {
      const [a, b] = [...this._pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = this._vp.getBoundingClientRect();
      const cx = ((a.x + b.x) / 2 - r.left) / r.width * 100;
      const cy = ((a.y + b.y) / 2 - r.top) / r.height * 100;
      this._zoomTo(this._pinch.z * d / Math.max(1, this._pinch.d), cx, cy);
      return;
    }
    const g = this._gesture;
    const inside = this._vp.contains(e.target) || g && g.kind !== "bg";
    if (!g) {
      if (!inside) return;
      if ((s.placing || s.placingRoom || s.placingBox) && e.pointerType !== "touch") {
        s.hover = this._pt(e);
        const gh = this.shadowRoot.getElementById("ghost");
        if (gh) {
          gh.dataset.x = s.hover.x;
          gh.dataset.y = s.hover.y;
          this._layout();
        } else this._renderOverlay();
      } else if (s.tool === "measure" && s.m1 && !s.m2) {
        s.mh = this._snapPoint(s.m1, this._pt(e), e.shiftKey);
        this._renderOverlay();
      }
      return;
    }
    const dist = Math.hypot(e.clientX - g.start.x, e.clientY - g.start.y);
    if (dist > 4) g.moved = true;
    if (!g.moved) return;
    if (g.kind === "rh") {
      const r = this.work.refs[g.i];
      const other = g.end === "a" ? { x: r.bx, y: r.by } : { x: r.ax, y: r.ay };
      const p = this._snapPoint(other, this._pt(e), e.shiftKey);
      if (g.end === "a") Object.assign(r, { ax: p.x, ay: p.y });
      else Object.assign(r, { bx: p.x, by: p.y });
      s.refSel = null;
      this._renderOverlay();
      return;
    }
    if (g.kind === "rl") {
      const p = this._pt(e);
      const dx = p.x - g.p0.x;
      const dy = p.y - g.p0.y;
      const o = g.orig;
      const kx = clamp(dx, -Math.min(o.ax, o.bx), 100 - Math.max(o.ax, o.bx));
      const ky = clamp(dy, -Math.min(o.ay, o.by), 100 - Math.max(o.ay, o.by));
      Object.assign(this.work.refs[g.i], { ax: o.ax + kx, bx: o.bx + kx, ay: o.ay + ky, by: o.by + ky });
      s.refSel = null;
      this._renderOverlay();
      return;
    }
    if (g.kind === "mk" || g.kind === "pin") {
      const out = this._outside(e);
      const side = out ? this._overSide(e) : null;
      this._dropHint(side);
      g.out = out;
      g.side = side;
      if (out) {
        g.el.style.opacity = side ? "0.35" : "0.6";
        return;
      }
      g.el.style.opacity = "";
    }
    if (g.kind === "ah") {
      const p = this._pt(e);
      const pos = this.work.positions[g.id];
      if (!pos) return;
      const R = this._ratio();
      const cur = this._air(g.id);
      const geo = airGeom(cur, R);
      const keep = this._airKeep(cur);
      if (keep.x1 == null) Object.assign(keep, { x1: geo.e1[0], y1: geo.e1[1], x2: geo.e2[0], y2: geo.e2[1] });
      if (g.which === "1" || g.which === "2") {
        keep[`x${g.which}`] = clamp(p.x, 0, 100);
        keep[`y${g.which}`] = clamp(p.y, 0, 100);
      } else {
        const mid = [(keep.x1 + keep.x2) / 2, (keep.y1 + keep.y2) / 2 / R];
        const v = [p.x - mid[0], p.y / R - mid[1]];
        const side = v[0] * geo.n[0] + v[1] * geo.n[1];
        const nn = side < 0 ? [-geo.n[0], -geo.n[1]] : geo.n;
        keep.a = Math.round(Math.atan2(nn[1], nn[0]) * 180 / Math.PI);
        keep.r = Math.max(1, Math.abs(side));
      }
      pos.air = keep;
      this._renderOverlay();
      return;
    }
    if (g.kind === "oh") {
      let p = this._pt(e);
      const pos = this.work.positions[g.id];
      if (!pos || !pos.opening) return;
      const o = pos.opening;
      const other = g.which === "1" ? [o.x2, o.y2] : [o.x1, o.y1];
      const W = (this._vpW || 800) * (this.s.z || 1), H = (this._vpH || 500) * (this.s.z || 1);
      const tol = 9;
      let horiz = false, vert = false;
      if (!e.altKey) {
        if (Math.abs((p.y - other[1]) * H) / 100 < tol) {
          p = { x: p.x, y: other[1] };
          horiz = true;
        } else if (Math.abs((p.x - other[0]) * W) / 100 < tol) {
          p = { x: other[0], y: p.y };
          vert = true;
        }
      }
      if (!e.altKey) {
        for (const [k, q] of Object.entries(this.work.positions)) {
          if (k === g.id || !q.opening || q.opening.x1 == null) continue;
          for (const [ex, ey] of [[q.opening.x1, q.opening.y1], [q.opening.x2, q.opening.y2]]) {
            if (horiz && Math.abs((ex - p.x) * W) / 100 < 10) p = { x: ex, y: p.y };
            else if (vert && Math.abs((ey - p.y) * H) / 100 < 10) p = { x: p.x, y: ey };
            else if (!horiz && !vert && Math.hypot((ex - p.x) * W / 100, (ey - p.y) * H / 100) < 10) p = { x: ex, y: ey };
          }
        }
      }
      const c = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1e3) / 1e3;
      if (g.which === "1") Object.assign(o, { x1: c(p.x), y1: c(p.y) });
      else Object.assign(o, { x2: c(p.x), y2: c(p.y) });
      this._renderOverlay();
      return;
    }
    if (g.kind === "pich") {
      const p = this._pt(e);
      const rec = this._bodyRec(g.id);
      if (!rec || !rec.pic) return;
      const R = this._ratio();
      const du = p.x - rec.x;
      const dv = (p.y - rec.y) / R;
      if (g.which === "rot") {
        const step = e.shiftKey ? 15 : 5;
        const deg = Math.atan2(du, -dv) * 180 / Math.PI;
        rec.pic.r = (Math.round(deg / step) * step % 360 + 360) % 360;
      } else {
        const k = Math.sqrt(1 + 1 / (rec.pic.ar || 1) ** 2);
        rec.pic.w = Math.min(60, Math.max(0.5, Math.round(2 * Math.hypot(du, dv) / k * 10) / 10));
      }
      this._renderOverlay();
      return;
    }
    if (g.kind === "th") {
      const p = this._pt(e);
      const pos = this._bodyRec(g.id);
      if (!pos) return;
      pos.touch = { w: Math.max(1, Math.abs(p.x - pos.x) * 2), h: Math.max(1, Math.abs(p.y - pos.y) * 2) };
      this._renderOverlay();
      return;
    }
    if (g.kind === "lh") {
      const p = this._pt(e);
      const pos = this.work.positions[g.id];
      if (!pos) return;
      const cur = this._shape(g.id);
      const R = this._ratio();
      const l = { ...pos.light || {}, type: cur.type };
      if (g.which === "c") Object.assign(l, { cx: Math.round(p.x * 1e3) / 1e3, cy: Math.round(p.y * 1e3) / 1e3, r: l.r ?? cur.r });
      if (g.which === "r") l.r = Math.max(0.5, Math.hypot(p.x - cur.x, (p.y - cur.y) / R));
      if (g.which === "end") Object.assign(l, { x2: p.x, y2: p.y, r: l.r ?? cur.r }, ["screen", "line"].includes(cur.type) ? { x1: l.x1 ?? cur.x1, y1: l.y1 ?? cur.y1 } : {});
      if (g.which === "start") Object.assign(l, { x1: p.x, y1: p.y, x2: l.x2 ?? cur.x2, y2: l.y2 ?? cur.y2, r: l.r ?? cur.r });
      if (/^p\d+$/.test(g.which) && Array.isArray(l.pts)) l.pts = l.pts.map((q, i) => i === Number(g.which.slice(1)) ? [Math.round(p.x * 1e3) / 1e3, Math.round(p.y * 1e3) / 1e3] : q);
      if (g.which === "corner") Object.assign(l, { w: Math.max(1, Math.abs(p.x - cur.x) * 2), h: Math.max(1, Math.abs(p.y - cur.y) * 2) });
      if (g.which === "wall") Object.assign(l, { r: Math.max(0.5, Math.hypot(p.x - cur.x, (p.y - cur.y) / R)), a: Math.round(Math.atan2((p.y - cur.y) / R, p.x - cur.x) * 180 / Math.PI) });
      pos.light = l;
      this._renderOverlay();
      return;
    }
    if (g.kind === "ph") {
      const p = this._pt(e);
      const ph = (this.work.phantoms || {})[g.id];
      if (!ph) return;
      ph.x = p.x;
      ph.y = p.y;
      g.el.dataset.x = p.x;
      g.el.dataset.y = p.y;
      g.el.classList.add("dragging");
      this._layout();
      return;
    }
    if (g.kind === "shbox") {
      const x = g.x0 + e.clientX - g.start.x;
      const y = g.y0 + e.clientY - g.start.y;
      g.el.style.left = `${x}px`;
      g.el.style.right = "auto";
      g.el.style.top = `${y}px`;
      s.shapeBox = { x, y };
      return;
    }
    if (g.kind === "shmove" || g.kind === "obmove") {
      const p = this._pt(e);
      let dx = p.x - g.p0.x, dy = p.y - g.p0.y;
      const r3 = (v) => Math.round(v * 1e3) / 1e3;
      if (g.kind === "shmove") {
        const xs = g.orig.map((q) => q[0]), ys = g.orig.map((q) => q[1]);
        dx = Math.max(-Math.min(...xs), Math.min(100 - Math.max(...xs), dx));
        dy = Math.max(-Math.min(...ys), Math.min(100 - Math.max(...ys), dy));
        this.work.shapes[g.aid] = g.orig.map((q) => [r3(q[0] + dx), r3(q[1] + dy), ...dfPtRest(q)]);
        this._render();
      } else {
        const o = g.orig;
        dx = Math.max(-Math.min(o.x1, o.x2), Math.min(100 - Math.max(o.x1, o.x2), dx));
        dy = Math.max(-Math.min(o.y1, o.y2), Math.min(100 - Math.max(o.y1, o.y2), dy));
        Object.assign(this.work.positions[g.id].opening, { x1: r3(o.x1 + dx), y1: r3(o.y1 + dy), x2: r3(o.x2 + dx), y2: r3(o.y2 + dy) });
        this._renderOverlay();
      }
      return;
    }
    if (g.kind === "she") {
      const pts = this.work.shapes[s.shapeEdit];
      if (!pts) return;
      const n = g.orig.length;
      const a = g.orig[g.i];
      const b = g.orig[(g.i + 1) % n];
      const p = this._pt(e);
      const k = this._ratio() || 1;
      let nx = -(b[1] - a[1]);
      let ny = (b[0] - a[0]) * k;
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      const d = (p.x - g.p0.x) * k * nx + (p.y - g.p0.y) * ny;
      const mx = d * nx / k;
      const my = d * ny;
      const r3 = (v) => Math.round(Math.min(100, Math.max(0, v)) * 1e3) / 1e3;
      for (const j of [g.i, (g.i + 1) % n]) pts[j] = [r3(g.orig[j][0] + mx), r3(g.orig[j][1] + my), ...dfPtRest(g.orig[j])];
      this._render();
      return;
    }
    if (g.kind === "shbend") {
      const pts = this.work.shapes[s.shapeEdit];
      if (!pts || !g.moved) return;
      const P = pts[g.i], Q = pts[(g.i + 1) % pts.length];
      const R = this._ratio() || 1;
      const p = this._pt(e);
      const dx = Q[0] - P[0], dy = (Q[1] - P[1]) / R;
      const c = Math.hypot(dx, dy) || 1;
      const d = ((p.x - (P[0] + Q[0]) / 2) * -dy + (p.y - (P[1] + Q[1]) / 2) / R * dx) / c;
      const px = Math.abs(d) * (this._vpW || 800) * (this.s.z || 1) / 100;
      const b = px < 8 ? 0 : Math.max(-1, Math.min(1, d / (c / 2)));
      pts[g.i] = [P[0], P[1], ...b ? [P[2] ? 1 : 0, Math.round(b * 1e3) / 1e3] : P[2] ? [1] : []];
      this._shSnapped = !b;
      this._render();
      return;
    }
    if (g.kind === "shc") {
      const pts = this.work.shapes[s.shapeEdit];
      if (!pts) return;
      const p = this._shapeSnap(pts, g.i, this._pt(e), e.altKey);
      pts[g.i] = [Math.round(p.x * 1e3) / 1e3, Math.round(p.y * 1e3) / 1e3, ...dfPtRest(pts[g.i])];
      this._render();
      return;
    }
    if (g.kind === "box") {
      const p = this._pt(e);
      this.work.positions[g.id].box = { x: p.x, y: p.y };
      g.el.dataset.x = p.x;
      g.el.dataset.y = p.y;
      this._layout();
      return;
    }
    if (g.kind === "mk") {
      this._bondHover(g, e.clientX, e.clientY);
      const p = this._pt(e);
      this.work.positions[g.id] = { ...this.work.positions[g.id], x: p.x, y: p.y };
      delete this.work.positions[g.id].approx;
      g.el.dataset.x = p.x;
      g.el.dataset.y = p.y;
      g.el.classList.add("dragging");
      g.el.classList.remove("approx");
      this._layout();
    } else if (g.kind === "pin") {
      const p = this._pt(e);
      this.work.anchors[g.id] = { x: p.x, y: p.y };
      g.el.dataset.x = p.x;
      g.el.dataset.y = p.y;
      this._layout();
    } else if (g.kind === "mh") {
      const p = this._pt(e);
      const other = g.which === "a" ? s.m2 : s.m1;
      const sp = this._snapPoint(other, p, e.shiftKey);
      if (g.which === "a") s.m1 = sp;
      else s.m2 = sp;
      this._renderOverlay();
    } else if (g.kind === "bg") {
      if (s.z > 1) {
        const r = this._vp.getBoundingClientRect();
        const lim = (v) => clamp(v, 100 * (1 - s.z), 0);
        s.tx = lim(g.tx + (e.clientX - g.start.x) / r.width * 100);
        s.ty = lim(g.ty + (e.clientY - g.start.y) / r.height * 100);
        this._vp.classList.add("panning");
        this._layout();
      } else if ((s.g || 1) > 1) {
        this._vp.parentElement.scrollTop = g.st - (e.clientY - g.start.y);
        this._vp.classList.add("panning");
      }
    }
  },
  _onUp(e, cancelled = false) {
    if (this._pointers) this._pointers.delete(e.pointerId);
    if (this._pinch) {
      if (!this._pointers || this._pointers.size < 2) this._pinch = null;
      this._gesture = null;
      return;
    }
    const g = this._gesture;
    this._gesture = null;
    if (!g || !this._vp) return;
    const s = this.s;
    if (cancelled) {
      if (g.snap) this._restore(g.snap);
      this._render();
      return;
    }
    if (g.kind === "rh" || g.kind === "rl") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
        this._render();
      } else if (g.kind === "rl") {
        s.refSel = s.refSel === g.i ? null : g.i;
        s.refLen = this.work.refs[g.i].length.toFixed(2);
        this._render();
        setTimeout(() => {
          const i = this.shadowRoot.getElementById("reflen");
          if (i) {
            i.focus({ preventScroll: true });
            i.select();
          }
        }, 50);
      }
      return;
    }
    clearTimeout(this._bondT);
    if (g.kind === "ah" || g.kind === "lh" || g.kind === "oh" || g.kind === "th" || g.kind === "pich") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
      }
      this._render();
      return;
    }
    if (g.kind === "ph") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
      }
      s.sel = `ph:${g.id}`;
      s.memberView = null;
      this._render();
      return;
    }
    if (g.kind === "mk" && g.moved && g.dropTo && !g.out) {
      this._clearDrop();
      const own = (this._bondOf(g.id) || [null, [g.id]])[1].filter((m) => this.work.positions[m]);
      const d = this.byId.get(g.id);
      if (g.dropTo.kind === "ph") {
        this._restore(clone(g.snap));
        this._pushUndo(g.snap);
        const ph = this.work.phantoms[g.dropTo.id];
        ph.members = [... new Set([...ph.members || [], ...own])];
        this._scheduleSave();
        s.sel = `ph:${g.dropTo.id}`;
        this._render();
        this._toast(`${d ? d.name : "Device"} added to ${ph.name || "the phantom"} \xB7 it stays where it is`);
        return;
      }
      const target = this._bondLeader(g.dropTo.id);
      const tp = this.work.positions[target];
      this._pushUndo(g.snap);
      for (const m of own) {
        const q = this.work.positions[m];
        q.x = tp.x;
        q.y = tp.y;
        if (tp.approx) q.approx = true;
        else delete q.approx;
      }
      this._markSeen([g.id]);
      this._scheduleSave();
      if (s.sel && s.sel !== g.id) s.sel = null;
      if (this._canBond(g.id, target)) s.dialog = { type: "bondask", a: g.id, b: target };
      this._render();
      return;
    }
    this._clearDrop();
    if ((g.kind === "mk" || g.kind === "pin") && g.moved && g.out) {
      this._dropHint(null);
      this._restore(clone(g.snap));
      if (g.side) {
        this._pushUndo(g.snap);
        if (g.kind === "mk") {
          const bb = this._bondOf(g.id);
          for (const m of bb ? bb[1] : [g.id]) delete this.work.positions[m];
          if (bb) delete this.work.bonds[bb[0]];
          if (s.sel === g.id || bb && bb[1].includes(s.sel)) s.sel = null;
          const d = this.byId.get(g.id);
          this._scheduleSave();
          this._render();
          this._toast(`${d ? d.name : "Device"} removed from plan`);
        } else {
          delete this.work.anchors[g.id];
          const a = this.areaById.get(g.id);
          this._scheduleSave();
          this._render();
          this._toast(EPTS[g.id] ? `${EPTS[g.id][0]} taken off the plan` : `${a ? a.name : "Room"} pin taken off the plan`);
        }
      } else this._render();
      return;
    }
    if (g.kind === "mk") {
      if (g.moved) {
        this._syncBond(g.id);
        this._pushUndo(g.snap);
        this._markSeen([g.id]);
        this._scheduleSave();
        if (s.sel && s.sel !== g.id) s.sel = null;
        this._render();
      } else {
        s.sel = g.id;
        s.memberView = null;
        s.stack = null;
        s.placing = null;
        this._render();
      }
      return;
    }
    if (g.kind === "shmove" || g.kind === "obmove") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
      } else if (g.kind === "shmove") s.shapeEdit = g.aid;
      else s.sel = g.id;
      this._render();
      return;
    }
    if (g.kind === "shbox") return;
    if (g.kind === "shbend" && !g.moved) {
      const pts = this.work.shapes[s.shapeEdit];
      if (!pts) return;
      const P = pts[g.i], Q = pts[(g.i + 1) % pts.length];
      const m = dfSideMid(P, Q, this._ratio());
      this._pushUndo(g.snap);
      pts[g.i] = [P[0], P[1], ...P[2] ? [1] : []];
      pts.splice(g.i + 1, 0, [Math.round(m[0] * 1e3) / 1e3, Math.round(m[1] * 1e3) / 1e3, ...P[2] ? [1] : []]);
      this._scheduleSave();
      this._render();
      return;
    }
    if (g.kind === "shc" || g.kind === "she" || g.kind === "shbend") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
      }
      this._shSnapped = false;
      return;
    }
    if (g.kind === "box") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
      }
      s.sel = g.id;
      this._render();
      return;
    }
    if (g.kind === "pin") {
      if (g.moved) {
        this._pushUndo(g.snap);
        this._scheduleSave();
        this._render();
      }
      return;
    }
    if (g.kind === "mh") {
      this._render();
      return;
    }
    if (g.kind === "cluster") {
      if (!g.moved) {
        s.stack = s.stack === g.id ? null : g.id;
        this._render();
      }
      return;
    }
    if (g.kind === "bg") {
      this._vp.classList.remove("panning");
      if (g.moved && s.z > 1) return;
      this._bgClick(e);
    }
  },
  _bondHover(g, cx, cy) {
    const el = this.shadowRoot.elementFromPoint ? this.shadowRoot.elementFromPoint(cx, cy) : null;
    const mk = el && el.closest ? el.closest("[data-mk],[data-cluster],[data-ph]") : null;
    let to = null;
    if (mk && mk.dataset.ph !== void 0) {
      if (this.work.positions[g.id]) to = { kind: "ph", id: mk.dataset.ph };
    } else if (mk) {
      const id = mk.dataset.mk || mk.dataset.cluster;
      const gb = this._bondOf(g.id);
      if (id && id !== g.id && !(gb && gb[1].includes(id))) to = { kind: "mk", id };
    }
    const key = to ? `${to.kind}:${to.id}` : "";
    if (g.dropKey === key) return;
    this._clearDrop();
    g.dropKey = key;
    g.dropTo = to;
    g.bondTo = to && to.kind === "mk" ? to.id : null;
    if (to) {
      mk.classList.add("droptgt");
      const t = mk.querySelector(".tip");
      if (t) {
        mk._tip0 = t.innerHTML;
        t.textContent = to.kind === "ph" ? "Drop to add it to this phantom" : "Drop here: same spot";
      }
    }
  },
  _clearDrop() {
    for (const x of this.shadowRoot.querySelectorAll(".mk.droptgt")) {
      x.classList.remove("droptgt");
      const t = x.querySelector(".tip");
      if (t && x._tip0 !== void 0) t.innerHTML = x._tip0;
    }
  },
  _outside(e) {
    const r = this._vp.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  },
  _overSide(e) {
    const el = this.shadowRoot.elementFromPoint ? this.shadowRoot.elementFromPoint(e.clientX, e.clientY) : null;
    return el && el.closest ? el.closest("aside.side") : null;
  },
  _dropHint(side) {
    for (const el of this.shadowRoot.querySelectorAll("aside.side.dropout")) if (el !== side) el.classList.remove("dropout");
    if (side) side.classList.add("dropout");
  },
  _bgClick(e) {
    const s = this.s;
    const p = this._pt(e);
    if (s.placingRoom) {
      const room = s.placingRoom;
      this._change(() => {
        this.work.anchors[room] = { x: p.x, y: p.y };
      });
      const next = !EPTS[room] && this._roomsForPlan().find((r) => !r.pos && !r.ignored && r.area_id !== room);
      s.placingRoom = s.queue && next ? next.area_id : null;
      this._render();
      return;
    }
    if (s.placingBox) {
      const [id, eid] = s.placingBox.split("|");
      const pt = { x: Math.round(p.x * 1e3) / 1e3, y: Math.round(p.y * 1e3) / 1e3 };
      if (this.work.positions[id] && eid) this._change(() => this.work.positions[`entity:${eid}`] = { ...pt, of: id });
      else if (this.work.positions[id]) this._change(() => this.work.positions[id].box = pt);
      s.placingBox = null;
      this._render();
      return;
    }
    if (s.placing) {
      const id = s.placing;
      this._change(() => this._placeAt(id, p));
      const next = s.queue ? this._nextUnplaced(id) : null;
      s.placing = next;
      s.sel = null;
      this._placedFeedback(id);
      return;
    }
    if (s.tool === "measure") {
      if (s.refSel !== null && s.refSel !== void 0) {
        s.refSel = null;
        this._render();
        return;
      }
      if (!s.m1 || s.m2) Object.assign(s, { m1: p, m2: null, mh: null, ask: false, skipAuto: false, lenInput: "" });
      else {
        Object.assign(s, { m2: this._snapPoint(s.m1, p, e.shiftKey), mh: null });
        const est = this._scale().x ? this._distM(s.m1, s.m2) : null;
        s.lenInput = est ? est.toFixed(2) : "";
      }
      this._render();
      if (s.m2) setTimeout(() => {
        const inp = this.shadowRoot.getElementById("lenin");
        if (inp) {
          inp.focus({ preventScroll: true });
          inp.select();
        }
      }, 50);
      return;
    }
    if (s.sel || s.fan || s.stack || s.itip) {
      s.sel = null;
      s.fan = null;
      s.stack = null;
      s.itip = null;
      s.memberView = null;
      this._render();
    }
  },
  _placedFeedback(id) {
    const d = this.byId.get(id);
    this._flash(id);
    this._render();
    this._toast(`\u2713 ${d ? d.name : "Device"} placed`);
  },
  _renderOverlay(withControls = false) {
    const layer = this.shadowRoot.getElementById("layer");
    const svg = this.shadowRoot.getElementById("ovsvg");
    if (layer) layer.innerHTML = this._overlayHtml();
    if (svg) svg.innerHTML = this._svgOverlay();
    if (withControls) {
      const canvas = this.shadowRoot.getElementById("canvas");
      if (canvas) {
        canvas.querySelectorAll(".ovctl").forEach((el) => el.remove());
        canvas.insertAdjacentHTML("beforeend", this._canvasCtlHtml());
      }
    }
    this._layout();
    this._hydrate();
  },
  _onDragStart(e) {
    const row = e.target.closest && e.target.closest("[data-dev],[data-room]");
    if (!row) return;
    this._listDrag = row.dataset.dev ? { dev: row.dataset.dev } : { room: row.dataset.room };
    try {
      e.dataTransfer.setData("text/plain", row.dataset.dev || row.dataset.room);
      e.dataTransfer.effectAllowed = "move";
      let ghost = this.shadowRoot.getElementById("dragghost");
      if (!ghost) {
        ghost = document.createElement("div");
        ghost.id = "dragghost";
        this.shadowRoot.appendChild(ghost);
      }
      if (row.dataset.room) {
        const a = this.areaById.get(row.dataset.room);
        ghost.innerHTML = `<span class="pin dragpin">${SVG.pin}${esc(a ? a.name : "")}</span>`;
        const el = ghost.firstElementChild;
        const r = el.getBoundingClientRect();
        e.dataTransfer.setDragImage(el, r.width / 2, r.height / 2);
      } else {
        const d = this.byId.get(row.dataset.dev);
        const v = d ? this._ringVars(d) : { c1: "var(--df-primary)" };
        ghost.innerHTML = `<span class="dragmk" style="--c1:${v.c1}"><span class="ring">${d ? this._iconHtml(d) : ""}</span></span>`;
        this._hydrate();
        e.dataTransfer.setDragImage(ghost.firstElementChild, 20, 20);
      }
    } catch (_e) {
    }
  },
  _onDrop(e) {
    if (!this._vp || !e.target.closest || !e.target.closest("[data-vp]") || !this._listDrag) return;
    e.preventDefault();
    const p = this._pt(e);
    const ld = this._listDrag;
    this._listDrag = null;
    if (ld.room) {
      this._change(() => {
        this.work.anchors[ld.room] = { x: p.x, y: p.y };
      });
      return;
    }
    const d = this.byId.get(ld.dev);
    const lh = this._listHover;
    this._listHover = null;
    clearTimeout(this._bondT);
    if (!d) return;
    const st = this._status(d);
    if (st === "skipped") return;
    this._clearDrop();
    if (lh && lh.bondTo && st !== "elsewhere" && this.work.positions[this._bondLeader(lh.bondTo)]) {
      const target = this._bondLeader(lh.bondTo);
      const tp = this.work.positions[target];
      this._change(() => {
        this._unbond(d.id);
        this._moveTo(d.id, tp.x, tp.y, !!tp.approx);
      });
      this._markSeen([d.id]);
      if (this.s.placing === d.id) this.s.placing = null;
      this.s.sel = null;
      if (this._canBond(d.id, target)) this.s.dialog = { type: "bondask", a: d.id, b: target };
      this._render();
      return;
    }
    if (st === "elsewhere") {
      this.s.sel = d.id;
      this._render();
      this._toast(`${d.name} is on another floor. Use \u201CMove to this floor\u201D first.`, false);
      return;
    }
    this._change(() => this._placeAt(d.id, p));
    if (this.s.placing === d.id) this.s.placing = null;
    this.s.sel = null;
    this._placedFeedback(d.id);
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  _onKey(e) {
    if (!this.isConnected || !this.work) return;
    const path = e.composedPath ? e.composedPath() : [];
    const t = path[0] || e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) {
      if (e.key === "Escape" && t.blur) t.blur();
      return;
    }
    const s = this.s;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) this._redoAct();
      else this._undoAct();
      return;
    }
    if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      this._redoAct();
      return;
    }
    if (e.key === "Escape") {
      if (this._gesture && this._gesture.snap) {
        this._restore(this._gesture.snap);
        this._gesture = null;
      } else if (s.itip) s.itip = null;
      else if (s.menu) s.menu = null;
      else if (s.layersOpen) s.layersOpen = false;
      else if (s.refSel !== null && s.refSel !== void 0) s.refSel = null;
      else if (s.dialog && s.dialog.stMenu) s.dialog.stMenu = null;
      else if (s.dialog && ["prop", "align"].includes(s.dialog.type) && s.dialog.scaleOpen && s.dialog.measured) {
        Object.assign(s.dialog, { scaleOpen: false }, s.dialog.scaleSnap || { k: 1, fit: null, floorsFix: null });
        this._scaleSet(s.dialog);
      } else if (s.dialog) return this._closeDialog();
      else if (s.placing || s.placingRoom || s.placingBox) Object.assign(s, { placing: null, placingRoom: null, placingBox: null, hover: null });
      else if (s.tool === "measure" && s.m1) Object.assign(s, { m1: null, m2: null, mh: null, ask: false });
      else if (s.whatOpen) s.whatOpen = null;
      else if (s.idWhy) s.idWhy = null;
      else if (s.pop) s.pop = null;
      else if (s.fan) s.fan = null;
      else if (s.roomHl && s.tool === "rooms") s.roomHl = null;
      else s.sel = null;
      this._render();
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && s.tool === "measure" && s.refSel !== null && s.refSel !== void 0 && this.work.refs[s.refSel]) {
      e.preventDefault();
      const r = this.work.refs[s.refSel];
      const i = s.refSel;
      this._change(() => this.work.refs.splice(i, 1));
      s.refSel = null;
      this._render();
      this._toast(`${r.dir === "h" ? "Horizontal" : "Vertical"} measurement deleted`);
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && s.sel && this.work.positions[s.sel]) {
      e.preventDefault();
      const d = this.byId.get(s.sel);
      const sel = s.sel;
      this._change(() => {
        this._unbond(sel);
        delete this.work.positions[sel];
      });
      this._toast(`${d ? d.name : "Device"} removed from the plan`);
      return;
    }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[e.key] && s.dialog && s.dialog.type === "align") {
      e.preventDefault();
      const d = s.dialog;
      const step = (e.shiftKey ? 1 : 0.2) / (d._vz && d._vz.z || 1);
      d.x += arrows[e.key][0] * step;
      d.y += arrows[e.key][1] * step;
      const al = this.shadowRoot.querySelector("[data-alimg]");
      if (al) {
        al.style.left = `${(d.x - d.o.x1) / (d.o.x2 - d.o.x1) * 100}%`;
        al.style.top = `${(d.y - d.o.y1) / (d.o.y2 - d.o.y1) * 100}%`;
      }
      return;
    }
    if (!mod && !e.altKey && ["+", "=", "-", "_", "0"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "0") this._zoomTo(1);
      else this._zoomTo(this._zt() * (e.key === "-" || e.key === "_" ? 1 / 1.25 : 1.25));
      return;
    }
    if (arrows[e.key] && !(s.sel && this.work.positions[s.sel]) && s.z > 1) {
      e.preventDefault();
      const [dx, dy] = arrows[e.key];
      const step = e.shiftKey ? 25 : 6;
      const lim = (v) => clamp(v, 100 * (1 - s.z), 0);
      s.tx = lim(s.tx - dx * step);
      s.ty = lim(s.ty - dy * step);
      this._layout();
      clearTimeout(this._zoomT);
      this._zoomT = setTimeout(() => this._render(), 160);
      return;
    }
    if (arrows[e.key] && s.sel && this.work.positions[s.sel]) {
      e.preventDefault();
      const step = (e.shiftKey ? 1 : 0.2) / s.z;
      const [dx, dy] = arrows[e.key];
      const pos = this.work.positions[s.sel];
      const now = Date.now();
      const snap = !this._nudgeT || now - this._nudgeT > 800 ? this._snap() : null;
      this._nudgeT = now;
      if (snap) this._pushUndo(snap);
      pos.x = clamp(pos.x + dx * step, 0, 100);
      pos.y = clamp(pos.y + dy * step, 0, 100);
      delete pos.approx;
      this._syncBond(s.sel);
      this._scheduleSave();
      this._renderOverlay();
    }
  },
  async _saveForm(mode) {
    const root = this.shadowRoot;
    const f = this.s.form || (this.s.form = {});
    const name = root.getElementById("fname").value.trim();
    const where = root.getElementById("fwhere").value;
    const levelEl = root.getElementById("flevel");
    const img = f.img || (mode === "settings" ? this._plan().image_type : "top");
    const fail = (msg) => {
      f.err = msg;
      f.busy = false;
      this._render();
    };
    f.name = name;
    if (!name) return fail("Please give the plan a name.");
    const body = { name, image_type: img };
    const northEl = root.getElementById("fnorth");
    if (northEl && mode === "settings") body.north = northEl.value === "" ? null : Number(northEl.value);
    const ceilEl = root.getElementById("fceiling");
    if (ceilEl && ceilEl.value !== "" && Number(ceilEl.value) >= 1.8) body.ceiling = Number(ceilEl.value);
    if (where === "view") Object.assign(body, { kind: "view", floor_id: null, level: null });
    else if (where === "level") {
      const lv = parseInt(levelEl ? levelEl.value : "0", 10);
      const clash = this.plans.find((p) => p.kind === "floor" && !p.floor_id && p.level === lv && (mode !== "settings" || p.id !== this.s.planId));
      if (clash) return fail(`\u201C${clash.name}\u201D already uses level ${lv}. Open it, or choose another level.`);
      Object.assign(body, { kind: "floor", floor_id: null, level: Number.isNaN(lv) ? 0 : lv });
    } else Object.assign(body, { kind: "floor", floor_id: where.slice(6), level: null });
    f.busy = true;
    f.err = null;
    this._render();
    try {
      let plan;
      if (mode === "settings") {
        await this._flushSave();
        plan = this._plan();
        const oldCeil = Number(plan.ceiling || 2.6);
        const res = await this._ws("plan/update", { plan_id: this.s.planId, ...body });
        Object.assign(plan, res);
        if (body.ceiling && Math.abs(body.ceiling - oldCeil) > 4e-3 && this.work) {
          for (const pos of Object.values(this.work.positions)) for (const rec of [pos, pos.box || {}]) if (typeof rec.h === "number" && Math.abs(rec.h - oldCeil) < 5e-3) rec.h = body.ceiling;
        }
      } else {
        const res = await this._ws("plan/create", body);
        lsSet(`skip1_${res.id}`, null);
        this.plans.push(res);
        plan = res;
        this._openPlan(res.id);
      }
      if (f.image) await this._applyImage(plan, f.image);
      this.plans.sort((a, b) => this._planOrder(a) - this._planOrder(b));
      this.s.dialog = f.image && !this._laterFloor(plan) ? this._frameDialog(plan) : null;
      if (this._structRet && mode !== "settings") {
        const { d, b } = this._structRet;
        this._structRet = null;
        d.stIn = [...d.stIn || [], { id: plan.id, b }];
        if (b) d.linked = [...d.linked || [], { plan_id: plan.id, building: b }];
        this.s.dialog = d;
      }
      if (f.image && this._laterFloor(plan)) this._toast(`This floor follows the house frame of ${this._laterFloor(plan).name}. Measure it to match the scale, then align it.`, false);
      this.s.form = null;
      if (mode !== "settings") this.s.tool = this._firstOpenStep();
      this._signImage(plan);
      this._render();
    } catch (err) {
      fail(errText(err));
    }
  },
  _formPickFile(file) {
    if (!file) return;
    const f = this.s.form || (this.s.form = {});
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      f.err = "Please use a PNG, JPG or WebP image.";
      return this._render();
    }
    if (file.size > 15 * 1024 * 1024) {
      f.err = "That image is larger than 15 MB.";
      return this._render();
    }
    f.err = null;
    f.image = { kind: "file", file, preview: URL.createObjectURL(file) };
    f.opaque = false;
    this._render();
    const im = new Image();
    im.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const g = c.getContext("2d");
        g.drawImage(im, 0, 0);
        const W = c.width - 1;
        const H = c.height - 1;
        const opaque = [[0, 0], [W, 0], [0, H], [W, H]].every(([x, y]) => g.getImageData(x, y, 1, 1).data[3] > 250);
        if (opaque && this.s.form === f && f.image && f.image.file === file) {
          f.opaque = true;
          this._render();
        }
      } catch (_e) {
      }
    };
    im.src = f.image.preview;
  },
  async _applyImage(plan, image) {
    let res;
    if (image.kind === "file") res = await this._uploadFile(plan, image.file, true);
    else if (image.kind === "template") res = await this._ws("plan/image_template", { plan_id: plan.id, template_id: image.id });
    else {
      const size = await this._imageSize(image.url);
      res = await this._ws("plan/image_url", { plan_id: plan.id, url: image.url, width: size.w, height: size.h });
    }
    if (res) Object.assign(plan, res);
    this.s.imgFailed = null;
    this._signImage(plan);
    return plan;
  },
  async _applyCanvasImage() {
    const f = this.s.form;
    const plan = this._plan();
    if (!f || !f.image || !plan) return;
    f.busy = true;
    this._render();
    try {
      await this._applyImage(plan, f.image);
      this.s.form = null;
      this.s.tool = this._firstOpenStep();
    } catch (err) {
      f.busy = false;
      f.err = errText(err);
    }
    this._render();
  },
  async _renamePlan() {
    const p = this._plan();
    const name = ((this.s.dialog && this.s.dialog.name) ?? p.name).trim();
    if (!name) return;
    try {
      await this._flushSave();
      Object.assign(p, await this._ws("plan/update", { plan_id: p.id, name }));
      this.s.dialog = null;
      this._render();
    } catch (err) {
      const e = this.shadowRoot.getElementById("formerr");
      if (e) e.textContent = errText(err);
    }
  },
  async _movePlan(dir) {
    const views = this.plans.filter((p2) => p2.kind !== "floor");
    const p = this._plan();
    const i = views.indexOf(p);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= views.length) return;
    [views[i], views[j]] = [views[j], views[i]];
    await Promise.all(views.map((v, k) => v.sort === k ? null : this._ws("plan/update", { plan_id: v.id, sort: k }).then((r) => Object.assign(v, r))));
    views.forEach((v, k) => v.sort = k);
    this.plans.sort((a, b) => this._planOrder(a) - this._planOrder(b));
    this._render();
  },
  async _deletePlan() {
    const id = this.s.planId;
    clearTimeout(this._saveT);
    this.s.save = "ok";
    await this._ws("plan/delete", { plan_id: id });
    this.plans = this.plans.filter((p) => p.id !== id);
    this.s.dialog = null;
    this._openPlan(this.plans[0] ? this.plans[0].id : null, true);
    this._render();
  },
  async _finishSetup() {
    const f = this.s.setup;
    const real = this.devices.filter((d) => !d.loose || d.physical);
    const skip = real.filter((d) => !this._setupKeep(d, f)).map((d) => d.id);
    const st = await this._ws("setup/complete", { skip_ids: skip, seen_ids: real.map((d) => d.id) });
    this._applyState(st);
    this.s.setup = null;
    this.s.form = null;
    if (this.plans.length) this._openPlan(this.s.planId && this.plans.find((p) => p.id === this.s.planId) ? this.s.planId : this.plans[0].id);
    this._render();
  },
  _imageSize(src) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
      im.onerror = () => reject(new Error("Could not read that image"));
      im.src = src;
    });
  },
  async _turnedImage(plan, q) {
    const src = this._imgSrc(plan);
    if (!src) throw new Error("The picture isn't loaded yet");
    const im = await new Promise((resolve, reject) => {
      const x = new Image();
      x.onload = () => resolve(x);
      x.onerror = () => reject(new Error("Could not read the picture"));
      x.src = src;
    });
    const w = im.naturalWidth || plan.width;
    const h = im.naturalHeight || plan.height;
    const cv = document.createElement("canvas");
    cv.width = q % 2 ? h : w;
    cv.height = q % 2 ? w : h;
    const g = cv.getContext("2d");
    g.translate(cv.width / 2, cv.height / 2);
    g.rotate(q * Math.PI / 2);
    g.drawImage(im, -w / 2, -h / 2, w, h);
    const type = /\.jpe?g(\?|$)/i.test(plan.image_url || "") ? "image/jpeg" : /\.webp(\?|$)/i.test(plan.image_url || "") ? "image/webp" : "image/png";
    const blob = await new Promise((resolve) => cv.toBlob(resolve, type, 0.95));
    if (!blob) throw new Error("Could not turn the picture");
    return new File([blob], `turned.${type.split("/")[1]}`, { type });
  },
  async _uploadFile(plan, file, quiet = false, turn = 0) {
    if (!file || !plan) return null;
    try {
      const url0 = URL.createObjectURL(file);
      const size = await this._imageSize(url0).finally(() => URL.revokeObjectURL(url0));
      this.s.save = "busy";
      this._renderSave();
      const url = `/api/${WS}/upload?plan_id=${encodeURIComponent(plan.id)}&width=${size.w}&height=${size.h}${turn ? `&turn=${turn}` : ""}`;
      const init = { method: "POST", body: file, headers: { "Content-Type": file.type } };
      const resp = this._hass.fetchWithAuth ? await this._hass.fetchWithAuth(url, init) : await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${this._hass.auth.data.access_token}` } });
      if (!resp.ok) {
        let msg = `Upload failed (${resp.status})`;
        try {
          msg = (await resp.json()).message || msg;
        } catch (_e) {
        }
        throw new Error(msg);
      }
      const res = await resp.json();
      Object.assign(plan, res);
      this.s.save = "ok";
      this._renderSave();
      if (!quiet) {
        this.s.dialog = null;
        this.s.tool = this._firstOpenStep();
        this._signImage(plan);
        this._render();
      }
      return res;
    } catch (err) {
      this._saveError(err);
      if (quiet) throw err;
      return null;
    }
  },
  async _openReady(fresh = false) {
    await this._flushSave();
    this.s.dialog = { type: "ready", idx: void 0, fresh };
    this._render();
    try {
      const st = await this._ws("state");
      for (const np of st.plans) {
        const p = this.plans.find((x) => x.id === np.id);
        if (p) Object.assign(p, { device_id: np.device_id, sensor_entity: np.sensor_entity, image_entity: np.image_entity });
      }
    } catch (_e) {
    }
    const idx = await this._dashIndex(true).catch(() => []);
    const key = `readysnap_${this._dashScope().key}`;
    const before = lsGet(key, null);
    const now = this._readySnap();
    let diff = null;
    if (before) {
      diff = { added: 0, removed: 0, moved: 0 };
      for (const [id, p] of Object.entries(now)) {
        const b = before[id];
        if (!b) diff.added++;
        else if (Math.hypot(p[0] - b[0], p[1] - b[1]) > 1.5) diff.moved++;
      }
      for (const id of Object.keys(before)) if (!now[id]) diff.removed++;
    }
    lsSet(key, now);
    if (this.s.dialog && this.s.dialog.type === "ready") {
      Object.assign(this.s.dialog, { idx, diff });
      this._render();
    }
  },
  _planPos(p) {
    return (p.id === this.s.planId ? this.work && this.work.positions : p.positions) || {};
  },
  _readySnap() {
    const out = {};
    for (const pl of this._dashScope().plans) {
      for (const [id, p] of Object.entries(this._planPos(pl))) out[`${pl.id}|${id}`] = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10];
    }
    return out;
  }
});

Object.assign(DeviceFloorplanPanel.prototype, {
  async _dashboards() {
    let list = [];
    try {
      list = await this._hass.callWS({ type: "lovelace/dashboards/list" });
    } catch (_e) {
      list = [];
    }
    return [{ key: "", url_path: null, title: "Overview", mode: "storage" }].concat(list.map((d) => ({ key: d.url_path, url_path: d.url_path, title: d.title || d.url_path, mode: d.mode }))).concat([{ key: "__new", url_path: null, title: "+ New dashboard", mode: "new" }]);
  },
  _dashPath(dash, view, index) {
    return `/${dash.url_path || "lovelace"}/${view && view.path ? view.path : index}`;
  },
  _dashScope(p = this._plan()) {
    const pr = this.property;
    if (!p) return { key: "none", name: "", icon: "mdi:floor-plan", prop: false, plans: [], groups: [], focus: null };
    const site = pr && pr.done ? this.plans.find((x) => x.id === pr.site_plan) : null;
    if (!site || !(p.id === site.id || this._inHouse(p) || this._linkedOf(p))) {
      return { key: p.id, name: p.name, icon: p.kind === "view" ? "mdi:map-outline" : "mdi:floor-plan", prop: false, plans: [p], groups: [{ label: "", plans: [p] }], focus: p.id };
    }
    const lv = (a, b) => (b.level ?? 0) - (a.level ?? 0);
    const groups = [{ label: "", plans: [site] }, { label: this._houseName(), house: true, plans: this.plans.filter((x) => this._inHouse(x)).sort(lv) }];
    for (const g of this._buildings()) groups.push({ label: g.name, plans: g.plans });
    const plans = groups.flatMap((g) => g.plans);
    const onSite = p.id === site.id;
    return { key: `prop_${site.id}`, name: onSite ? pr.name || site.name : p.name, sub: onSite ? "" : `In ${pr.name || site.name}`, icon: onSite ? "dfp:property" : this._linkedOf(p) ? "mdi:office-building-outline" : "mdi:home-outline", prop: true, plans, groups, focus: p.id };
  },
  async _dashIndex(force = false) {
    if (!force && this._dIdx && Date.now() - this._dIdx.t < 6e4) return this._dIdx.v;
    const out = [];
    for (const dash of await this._dashboards()) {
      if (dash.mode === "yaml" || dash.mode === "new") continue;
      const cfg = await this._hass.callWS({ type: "lovelace/config", ...dash.url_path ? { url_path: dash.url_path } : {} }).catch(() => null);
      if (!cfg) continue;
      if (cfg.strategy && cfg.strategy.type === "custom:device-floorplan-mobile") {
        const st = cfg.strategy;
        out.push({ mobile: true, title: dash.title, path: `/${dash.url_path}/home`, plans: Array.isArray(st.plans) && st.plans.length ? st.plans : null, whole: st.property !== false });
        continue;
      }
      (cfg.views || []).forEach((v, i) => {
        const walk = (x) => {
          if (!x || typeof x !== "object") return;
          if (Array.isArray(x)) return x.forEach(walk);
          if (x.type === "custom:device-floorplan-card") {
            out.push({ mobile: false, title: dash.title, path: this._dashPath(dash, v, i), plans: (Array.isArray(x.plans) && x.plans.length ? x.plans : [x.plan]).filter(Boolean), whole: x.property !== false });
            return;
          }
          for (const y of Object.values(x)) if (y && typeof y === "object") walk(y);
        };
        walk(v);
      });
    }
    this._dIdx = { t: Date.now(), v: out };
    return out;
  },
  _dashCovers(e, sc) {
    if (!e.plans) return true;
    const has = (p) => e.plans.includes(p.id) || e.plans.includes(p.name);
    if (sc.prop && e.whole) return sc.plans.some(has);
    return sc.plans.some((p) => p.id === sc.focus && has(p));
  },
  _dashHas() {
    if (!this._dIdx && !this._dIdxBusy && this._hass) {
      this._dIdxBusy = true;
      this._dashIndex().catch(() => null).then(() => {
        this._dIdxBusy = false;
        this._render();
      });
    }
    if (!this._dIdx) return false;
    const sc = this._dashScope();
    return this._dIdx.v.some((e) => this._dashCovers(e, sc));
  },
  async _openAddDash(from = null, fresh = false, scoped = null) {
    await this._flushSave();
    this.s.menu = null;
    const p = this._plan();
    const plans = scoped || (p && p.kind !== "view" ? this.plans.filter((x) => x.kind !== "view").map((x) => x.id) : p ? [p.id] : this.plans.map((x) => x.id));
    const P = this._dashProp();
    this.s.dialog = { type: "adddash", where: "new", key: "", from, plans, ordered: !!scoped, scope: P ? "prop" : "sel", icon: P || scoped && this._dashScope().prop ? "dfp:property" : "mdi:floor-plan", sidebar: true };
    this._render();
    const dashboards = await this._dashboards();
    if (!this.s.dialog || this.s.dialog.type !== "adddash") return;
    this.s.dialog.dashboards = dashboards;
    this.s.dialog.name = this._dashName();
    this._hass.callWS({ type: "lovelace/dashboards/list" }).catch(() => []).then((list) => this._floorplanCards(list || [])).then((cards) => {
      const dd = this.s.dialog;
      if (dd && dd.type === "adddash") {
        dd.srcCards = cards;
        this._render();
      }
    }).catch(() => {
    });
    if (fresh) return this._loadDashCfg("__new");
    await this._loadDashCfg("");
    const d = this.s.dialog;
    if (d && d.type === "adddash" && d.cfgError) {
      await this._loadDashCfg("__new");
      d.note = "Your Overview is generated automatically by Home Assistant, so a new \u201CFloorplan\u201D dashboard will be created (it shows up in the sidebar).";
      this._render();
    }
  },
  async _loadDashCfg(key) {
    const d = this.s.dialog;
    const dash = d.dashboards.find((x) => x.key === key) || d.dashboards[0];
    Object.assign(d, { key: dash.key, config: null, cfgError: null, err: null, note: null });
    this._render();
    if (dash.mode === "new") {
      Object.assign(d, { config: { views: [] }, where: "new" });
      return this._render();
    }
    if (dash.mode === "yaml") {
      d.cfgError = "This dashboard is managed in YAML.";
      return this._render();
    }
    try {
      const cfg = await this._hass.callWS({ type: "lovelace/config", url_path: dash.url_path });
      if (!cfg || cfg.strategy) d.cfgError = "Home Assistant generates this dashboard automatically (you haven't taken control of it), so the card can't be added for you.";
      else d.config = cfg;
    } catch (err) {
      d.cfgError = err && err.code === "config_not_found" ? "Home Assistant generates this dashboard automatically (you haven't taken control of it), so the card can't be added for you." : `Could not open this dashboard (${errText(err)}).`;
    }
    d.view = this._firstFreeView();
    this._render();
  },
  _dashProp() {
    const pr = this.property;
    const site = pr && pr.done ? this.plans.find((x) => x.id === pr.site_plan) : null;
    if (!site) return null;
    const sc = this._dashScope(site);
    const ids = new Set(sc.plans.map((x) => x.id));
    const floors = sc.groups.filter((g) => g.house).reduce((n, g) => n + g.plans.length, 0);
    const blds = sc.groups.filter((g) => g.label && !g.house).map((g) => g.label);
    return { name: pr.name || site.name, site, groups: sc.groups, ids, sub: [`Site plan`, `${this._houseName()} (${floors} floor${floors === 1 ? "" : "s"})`, ...blds].join(", ") };
  },
  _dashScopeHtml(d) {
    const P = this._dashProp();
    const tick = (x, icon) => `<label class="dsrow"><input type="checkbox" data-act="dashplan" value="${esc(x.id)}" ${d.plans.includes(x.id) ? "checked" : ""}><ha-icon icon="${icon}"></ha-icon>${esc(x.name)}</label>`;
    if (!P) return this.plans.length > 1 ? `<div class="f"><span>Plans on the card</span><div class="dsflat">${this.plans.map((x) => tick(x, x.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline")).join("")}</div></div>` : "";
    const opt = (k, icon, title, sub, extra = "") => `<label class="pachoice dsopt ${d.scope === k ? "on" : ""}"><input type="radio" name="dscope" data-act="dashscope" value="${k}" ${d.scope === k ? "checked" : ""}><ha-icon class="dsic" icon="${icon}"></ha-icon><span><b>${title}</b><small>${sub}</small>${extra}</span></label>`;
    let list = "";
    if (d.scope === "sel") {
      const grp = (title, rows) => rows ? `<div class="dsgrp"><span class="ash">${esc(title)}</span>${rows}</div>` : "";
      const ic = (g, x) => x.id === P.site.id ? "mdi:map-outline" : g.house ? "mdi:home-outline" : "mdi:office-building-outline";
      const others = this.plans.filter((x) => !P.ids.has(x.id));
      list = `<div class="dslist">${grp(P.name, P.groups.map((g) => g.plans.map((x) => tick(x, ic(g, x))).join("")).join(""))}${grp("Other plans", others.map((x) => tick(x, x.kind === "view" ? "mdi:map-outline" : "mdi:layers-outline")).join(""))}</div>`;
    }
    return `<div class="f"><span class="dshd">What should the dashboard include?</span>
      ${opt("prop", "dfp:property", `The whole property \xB7 ${esc(P.name)}`, esc(P.sub), `<small class="dsfollow"><ha-icon icon="mdi:sync"></ha-icon>Automatically follows changes to your property.</small>`)}
      ${opt("sel", "mdi:format-list-checks", "Only selected plans", "Choose exactly which floorplans appear on this dashboard.")}${list}</div>`;
  },
  _dashPlansCfg(d, ids) {
    const P = this._dashProp();
    if (P && d.scope === "prop") return { plan: P.site.id };
    const base = ids.length > 1 ? { plans: ids } : { plan: ids[0] };
    return P ? { ...base, property: false } : base;
  },
  _dashName() {
    const d = this.s.dialog;
    const P = d.scope === "prop" && this._dashProp();
    const one = !P && d.plans.length === 1 && this.plans.find((x) => x.id === d.plans[0]);
    const base = P ? P.name : one ? one.name : "Floorplan";
    const taken = new Set((d.dashboards || []).map((x) => String(x.title).toLowerCase()));
    let name = base;
    for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} ${n}`;
    return name;
  },
  _firstFreeView() {
    const d = this.s.dialog;
    const views = d && d.config && d.config.views || [];
    const i = views.findIndex((v) => v.type !== "panel");
    return i < 0 ? 0 : i;
  },
  async _addToDashboard() {
    const d = this.s.dialog;
    const plan = this._plan();
    const dash = d.dashboards.find((x) => x.key === d.key);
    const nameEl = this.shadowRoot.querySelector('[data-act="dashname"]');
    if (nameEl) d.name = nameEl.value;
    const iconEl = this.shadowRoot.querySelector('[data-act="dashicon"]');
    if (iconEl && iconEl.value.trim()) d.icon = iconEl.value.trim();
    const cfg = clone(d.config);
    cfg.views = cfg.views || [];
    const ids = d.ordered ? d.plans.filter((id) => this.plans.some((x) => x.id === id)) : this.plans.map((x) => x.id).filter((id) => d.plans.includes(id));
    if (!ids.length && d.scope !== "prop") {
      d.err = "Tick at least one plan.";
      return this._render();
    }
    const src = d.src && (d.srcCards || []).find((x) => x.key === d.src);
    const { type: _t, plan: _p, plans: _ps, card_id: _c, grid_options: _g, view_layout: _v, ...look } = src && src.cfg || {};
    const card = { type: "custom:device-floorplan-card", ...look, ...this._dashPlansCfg(d, ids) };
    const viewName = d.scope !== "prop" && ids.length === 1 ? (this.plans.find((x) => x.id === ids[0]) || plan).name : d.name || "Floorplan";
    const title = (d.name || "").trim() || "Floorplan";
    let index;
    let urlPath = dash.url_path;
    if (dash.mode === "new") {
      const existing = new Set(d.dashboards.map((x) => x.url_path).filter(Boolean));
      const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "floorplan";
      const base = `floorplan-${slug}`.replace(/^floorplan-floorplan$/, "home-floorplan");
      urlPath = base;
      for (let n = 2; existing.has(urlPath); n++) urlPath = `${base}-${n}`;
    }
    if (d.where === "view") {
      index = Number(d.view) || 0;
      const view = cfg.views[index];
      if (!view || view.type === "panel") {
        d.err = "Choose a view that is not a full-width view.";
        return this._render();
      }
      if (view.type === "sections" || Array.isArray(view.sections)) {
        view.sections = view.sections || [];
        if (!view.sections.length) view.sections.push({ type: "grid", cards: [] });
        const sec = view.sections[view.sections.length - 1];
        sec.cards = sec.cards || [];
        sec.cards.push({ ...card, grid_options: { columns: "full" } });
      } else {
        view.cards = view.cards || [];
        view.cards.push(card);
      }
    } else {
      const used = new Set(cfg.views.map((v) => v.path));
      const pid = ids.length === 1 ? ids[0] : "plans";
      let path = `floorplan-${pid}`.replace(/_/g, "-");
      for (let n = 2; used.has(path); n++) path = `floorplan-${pid}-${n}`.replace(/_/g, "-");
      cfg.views.push({ title: viewName, path, type: "panel", cards: [card] });
      index = cfg.views.length - 1;
    }
    d.busy = true;
    this._render();
    try {
      if (dash.mode === "new") {
        await this._hass.callWS({ type: "lovelace/dashboards/create", url_path: urlPath, title, icon: d.icon || "mdi:floor-plan", mode: "storage", show_in_sidebar: d.sidebar !== false, require_admin: false });
      }
      await this._hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config: cfg });
      const target = { ...dash, url_path: urlPath, title: dash.mode === "new" ? title : dash.title };
      const view = cfg.views[index];
      this.s.dialog = {
        type: "added",
        title: target.title,
        path: this._dashPath(target, view, index),
        view: view.title || view.path || `View ${index + 1}`,
        viewNew: d.where !== "view",
        newDash: dash.mode === "new"
      };
      lsSet(`readysnap_${this._dashScope().key}`, this._readySnap());
      this._dIdx = null;
      this._render();
    } catch (err) {
      d.busy = false;
      d.err = errText(err);
      this._render();
    }
  },
  async _floorplanCards(dashboards) {
    const out = [];
    for (const bd of [{ url_path: null, title: "Overview" }, ...dashboards.filter((d) => d.url_path)]) {
      const cfg = await this._hass.callWS({ type: "lovelace/config", ...bd.url_path ? { url_path: bd.url_path } : {} }).catch(() => null);
      if (!cfg || !Array.isArray(cfg.views)) continue;
      let n = 0;
      cfg.views.forEach((v, vi) => {
        const walk = (x) => {
          if (!x || typeof x !== "object") return;
          if (Array.isArray(x)) return x.forEach(walk);
          if (x.type === "custom:device-floorplan-card") {
            const id = x.card_id ? `id:${x.card_id}` : `n:${n}`;
            n += 1;
            out.push({ key: `${bd.url_path || ""}|${id}`, label: `${bd.title || bd.url_path || "Overview"} \u203A ${v.title || v.path || vi + 1} \xB7 ${this._cardShows(x)}`, cfg: x });
            return;
          }
          for (const y of Object.values(x)) if (y && typeof y === "object") walk(y);
        };
        walk(v);
      });
    }
    const seen = {};
    for (const c of out) {
      seen[c.label] = (seen[c.label] || 0) + 1;
      if (seen[c.label] > 1) c.label += ` (${seen[c.label]})`;
    }
    return out;
  },
  _cardShows(x) {
    const ids = (Array.isArray(x.plans) && x.plans.length ? x.plans : [x.plan]).filter(Boolean);
    const pr = this.property;
    const inPr = (id) => {
      const p = this.plans.find((q) => q.id === id);
      return p && pr && (p.id === pr.site_plan || this._inHouse(p) || this._linkedOf(p));
    };
    if (pr && pr.done && x.property !== false && ids.some(inPr)) return `${pr.name || this._siteName()} (whole property)`;
    return ids.map((id) => (this.plans.find((q) => q.id === id || q.name === id) || {}).name || id).join(" + ") || "Floorplan";
  },
  async _openNewDash(mobile) {
    await this._flushSave();
    const lang = String(this._hass && this._hass.language || "en").slice(0, 2);
    const name = mobile ? { el: "\u039A\u03B9\u03BD\u03B7\u03C4\u03CC", de: "Mobil" }[lang] || "Mobile" : "Floorplan";
    this.s.menu = null;
    const P = this._dashProp();
    this.s.dialog = { type: "newdash", mobile, name: !mobile && P ? P.name : name, autoName: !mobile && P ? P.name : name, icon: mobile ? "dfp:mobile" : P ? "dfp:property" : "mdi:floor-plan", cards: null, scope: P ? "prop" : "sel", plans: this.plans.map((x) => x.id) };
    this._render();
    const list = await this._hass.callWS({ type: "lovelace/dashboards/list" }).catch(() => []);
    const d = this.s.dialog;
    if (!d || d.type !== "newdash") return;
    d.taken = new Set((list || []).map((x) => x.url_path));
    d.cards = mobile ? await this._floorplanCards(list || []) : [];
    this._render();
  },
  async _createDash() {
    const d = this.s.dialog;
    const root = this.shadowRoot;
    const val = (id) => ((root.getElementById(id) || {}).value || "").trim();
    const title = val("nd_name") || d.name;
    const icon = val("nd_icon") || d.icon;
    const source = d.mobile ? val("nd_src") : "";
    const sidebar = !!(root.getElementById("nd_side") || {}).checked;
    const slug = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || (d.mobile ? "mobile" : "floorplan");
    let urlPath = `floorplan-${slug}`.replace(/^floorplan-floorplan$/, "home-floorplan");
    for (let n = 2; d.taken && d.taken.has(urlPath); n++) urlPath = `floorplan-${slug}-${n}`;
    const ids = this.plans.map((p) => p.id).filter((id) => d.plans.includes(id));
    if (!ids.length && d.scope !== "prop") {
      Object.assign(d, { err: "Tick at least one plan." });
      return this._render();
    }
    const pc = this._dashPlansCfg(d, ids);
    const card = { type: "custom:device-floorplan-card", ...pc };
    const mob = d.scope === "prop" ? {} : { plans: ids, ...pc.property === false ? { scope: "selected" } : {} };
    const config = d.mobile ? { strategy: { type: "custom:device-floorplan-mobile", ...source ? { source } : {}, ...mob } } : { views: [{ title, path: "floorplan", type: "panel", cards: [card] }] };
    Object.assign(d, { busy: true, err: null });
    this._render();
    try {
      await this._hass.callWS({ type: "lovelace/dashboards/create", url_path: urlPath, title, icon, mode: "storage", show_in_sidebar: sidebar, require_admin: false });
      await this._hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config });
      this.s.dialog = { type: "newdone", mobile: d.mobile, title, path: `/${urlPath}/${d.mobile ? "home" : "floorplan"}` };
      this._dIdx = null;
    } catch (err) {
      Object.assign(d, { busy: false, err: errText(err) });
    }
    this._render();
  },
  _planRows() {
    const plan = this._plan();
    const sc = this._scale();
    const rows = [];
    for (const [id, pos] of Object.entries(this.work.positions)) {
      const d = this.byId.get(id);
      rows.push({
        id,
        d,
        pos,
        xm: sc.x && plan.width ? pos.x / 100 * plan.width * sc.x : null,
        ym: sc.y && plan.height ? pos.y / 100 * plan.height * sc.y : null
      });
    }
    return rows;
  },
  async _planJsonData() {
    const plan = this._plan();
    let image = null;
    const src = this._imgSrc(plan);
    if (src) {
      const blob = await (await fetch(src)).blob();
      image = await new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.readAsDataURL(blob);
      });
    }
    const out = {
      format: "device_floorplan_plan",
      version: 1,
      exported: ( new Date()).toISOString(),
      plan: {
        name: plan.name,
        kind: plan.kind,
        floor_id: plan.floor_id,
        level: plan.level,
        image_type: plan.image_type,
        width: plan.width,
        height: plan.height,
        north: plan.north ?? null,
        frame: plan.frame || null,
        refs: this.work.refs,
        hidden_rooms: this.work.hidden_rooms.map((a) => ({ area_id: a, name: (this.areaById.get(a) || {}).name || a })),
        anchors: Object.entries(this.work.anchors).map(([a, p]) => ({ area_id: a, name: (this.areaById.get(a) || {}).name || a, x: p.x, y: p.y })),
        devices: this._planRows().map((r) => ({ device_id: r.id, name: r.d ? r.d.name : null, ieee: r.d ? r.d.ieee : null, mac: r.d ? r.d.mac : null, area: r.d ? r.d.area_name : null, x: r.pos.x, y: r.pos.y, approx: !!r.pos.approx, z: r.pos.z || 0, ...r.pos.box ? { box: r.pos.box } : {}, ...r.pos.light ? { light: r.pos.light } : {}, ...r.pos.of ? { of: r.pos.of } : {}, ...r.pos.as ? { as: r.pos.as } : {}, ...r.pos.air ? { air: r.pos.air } : {}, ...r.pos.label ? { label: r.pos.label } : {}, ...r.pos.opening ? { opening: r.pos.opening } : {} })),
        shapes: Object.entries(this.work.shapes || {}).map(([a, pts]) => ({ area_id: a, name: (this.areaById.get(a) || {}).name || a, points: pts })),
        bonds: Object.entries(this.work.bonds || {}).map(([id, m]) => ({ id, members: m, ...(this.work.bond_meta || {})[id] || {} })),
        phantoms: Object.entries(this.work.phantoms || {}).map(([id, ph]) => ({ id, ...ph }))
      },
      image
    };
    return out;
  },
  async _export(fmt) {
    const plan = this._plan();
    const slug = plan.id;
    try {
      if (fmt === "csv") {
        const q = (v) => {
          const t = v === null || v === void 0 ? "" : String(v);
          return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
        };
        const head = ["name", "device_id", "area", "plan", "type", "connection", "manufacturer", "model", "x_percent", "y_percent", "x_m", "y_m", "status", "main_entity", "box_x_percent", "box_y_percent"];
        const lines = [head.join(",")];
        for (const r of this._planRows()) {
          const d = r.d || {};
          lines.push([d.name || "(removed device)", r.id, d.area_name, plan.name, d.category || d.group ? (GROUPS[d.category || d.group] || GROUPS.other)[0] : "", (d.conns || []).map((c) => (CONN[c] || CONN.other).label).join(" + "), d.manufacturer, d.model, r.pos.x.toFixed(2), r.pos.y.toFixed(2), r.xm != null ? r.xm.toFixed(2) : "", r.ym != null ? r.ym.toFixed(2) : "", r.pos.approx ? "approximate" : "placed", this.mainEntity[r.id] || d.main_entity || "", r.pos.box ? r.pos.box.x.toFixed(2) : "", r.pos.box ? r.pos.box.y.toFixed(2) : ""].map(q).join(","));
        }
        download(`device-floorplan-${slug}.csv`, new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv" }));
      } else if (fmt === "json") {
        const out = await this._planJsonData();
        download(`device-floorplan-${slug}.json`, new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
      } else if (fmt === "propjson") {
        const ids = this.plans.filter((x) => x.id === this.property.site_plan || this._inHouse(x) || this._linkedOf(x)).map((x) => x.id);
        const back = this.s.planId;
        const plans = [];
        for (const id of ids) {
          const pl = this.plans.find((x) => x.id === id);
          if (pl && pl.image_url && !this.s.img[pl.image_url]) this.s.img[pl.image_url] = await signUrl(this._hass, pl.image_url);
          if (this.s.planId !== id) this._openPlan(id);
          plans.push(await this._planJsonData());
        }
        if (this.s.planId !== back) this._openPlan(back);
        const out = { format: "device_floorplan_property", version: 1, exported: ( new Date()).toISOString(), property: this.property, plans };
        download(`device-floorplan-property-${slug}.json`, new Blob([JSON.stringify(out, null, 1)], { type: "application/json" }));
      } else if (fmt === "png") {
        download(`device-floorplan-${slug}.png`, await this._renderPng());
      } else if (fmt === "md") {
        await this._flushSave();
        const r = await this._ws("ai_text", { plan_id: plan.id });
        download(`device-floorplan-${slug}-ai.md`, new Blob([r.text], { type: "text/markdown" }));
      }
      this.s.dialog = null;
      this._render();
      this._toast(`Exported ${fmt === "md" ? "AI description" : fmt === "propjson" ? "the property" : fmt.toUpperCase()}`, false);
    } catch (err) {
      this.s.dialog.err = `Export failed: ${errText(err)}`;
      this._render();
    }
  },
  async _renderPng() {
    const plan = this._plan();
    const src = this._imgSrc(plan);
    const im = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("could not load the plan image"));
      i.src = src;
    });
    const W = im.naturalWidth;
    const H = im.naturalHeight;
    const r = Math.max(9, Math.round(Math.max(W, H) / 90));
    const used = CONN_ORDER.filter((c) => this._planRows().some((x) => x.d && x.d.conns.includes(c)));
    const legendH = Math.round(r * 3.2);
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H + legendH;
    const g = cv.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(im, 0, 0, W, H);
    for (const row of this._planRows()) {
      const x = row.pos.x / 100 * W;
      const y = row.pos.y / 100 * H;
      const c1 = row.d ? (CONN[row.d.conns[0]] || CONN.other).color : "#6b7280";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = "#ffffff";
      g.fill();
      g.lineWidth = Math.max(2, r / 4);
      g.strokeStyle = c1;
      g.setLineDash(row.pos.approx ? [r / 2, r / 3] : []);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(x, y, r / 3, 0, Math.PI * 2);
      g.fillStyle = c1;
      g.fill();
    }
    g.font = `${Math.round(r * 1.2)}px Roboto, system-ui, sans-serif`;
    g.textBaseline = "middle";
    let lx = r;
    const ly = H + legendH / 2;
    g.fillStyle = "#1c1c1c";
    g.fillText(`${plan.name} \xB7 ${this._planRows().length} devices`, lx, ly);
    lx += g.measureText(`${plan.name} \xB7 ${this._planRows().length} devices`).width + r * 2;
    for (const c of used) {
      g.beginPath();
      g.arc(lx + r / 2, ly, r / 2, 0, Math.PI * 2);
      g.strokeStyle = CONN[c].color;
      g.lineWidth = Math.max(2, r / 5);
      g.stroke();
      g.fillStyle = "#1c1c1c";
      g.fillText(CONN[c].label, lx + r * 1.4, ly);
      lx += r * 2.4 + g.measureText(CONN[c].label).width;
    }
    return await new Promise((res) => cv.toBlob(res, "image/png"));
  },
  async _importPlan(file) {
    if (!file) return;
    const f = this.s.form || (this.s.form = {});
    try {
      const data = JSON.parse(await file.text());
      if (data.format !== "device_floorplan_plan" || !data.plan) throw new Error("This is not a Device Floorplan plan file");
      f.busy = true;
      this._render();
      const r = await this._importData(data);
      this._toast(`Imported \u201C${r.name}\u201D: ${r.matched} device${r.matched === 1 ? "" : "s"} matched${r.missing ? `, ${r.missing} not found here` : ""}.`, false);
    } catch (err) {
      f.busy = false;
      f.err = `Import failed: ${errText(err)}`;
      this._render();
    }
  },
  async _duplicatePlan() {
    const src = this._plan();
    if (!src) return;
    try {
      await this._flushSave();
      const data = await this._planJsonData();
      Object.assign(data.plan, { kind: "view", floor_id: null, name: `${src.name} \u2013 copy`.slice(0, 60) });
      const r = await this._importData(data);
      this._toast(`\u201C${r.name}\u201D created. Turn it with \u22EE \u2192 90\xB0 left / right, rename it in its settings.`, false);
    } catch (err) {
      this._toast(`Duplicate failed: ${errText(err)}`);
    }
  },
  async _importData(data) {
    {
      const P = data.plan;
      const floorOk = P.floor_id && this.floors.some((x) => x.floor_id === P.floor_id) && !this.plans.some((x) => x.floor_id === P.floor_id);
      let name = P.name || "Imported plan";
      const body = { name, image_type: P.image_type === "angled" ? "angled" : "top" };
      if (P.kind === "view") Object.assign(body, { kind: "view" });
      else if (floorOk) Object.assign(body, { kind: "floor", floor_id: P.floor_id });
      else {
        let lv = Number.isInteger(P.level) ? P.level : 0;
        while (this.plans.some((x) => x.kind === "floor" && x.level === lv)) lv++;
        Object.assign(body, { kind: "floor", floor_id: null, level: lv });
      }
      const plan = await this._ws("plan/create", body);
      this.plans.push(plan);
      if (data.image) {
        const blob = await (await fetch(data.image)).blob();
        const ext = blob.type || "image/png";
        await this._uploadFile(plan, new File([blob], `plan.${ext.split("/")[1] || "png"}`, { type: ext }), true);
      }
      const positions = {};
      const idMap = {};
      let matched = 0;
      let missing = 0;
      const extra = (dv) => ({ ...dv.approx ? { approx: true } : {}, ...dv.z ? { z: dv.z } : {}, ...dv.box ? { box: dv.box } : {}, ...dv.light ? { light: dv.light } : {}, ...dv.as ? { as: dv.as } : {}, ...dv.air ? { air: dv.air } : {}, ...dv.label ? { label: dv.label } : {}, ...dv.opening ? { opening: dv.opening } : {} });
      const spots = [];
      for (const dv of P.devices || []) {
        if (String(dv.device_id).startsWith("entity:")) {
          if (this._hass && this._hass.states[dv.device_id.slice(7)]) spots.push(dv);
          else missing++;
          continue;
        }
        let d = this.byId.get(dv.device_id);
        if (!d && dv.ieee) d = this.devices.find((x) => x.ieee === dv.ieee);
        if (!d && dv.mac) d = this.devices.find((x) => x.mac === dv.mac);
        if (!d && dv.name) d = this.devices.find((x) => x.name === dv.name);
        if (!d) {
          missing++;
          continue;
        }
        matched++;
        idMap[dv.device_id] = d.id;
        positions[d.id] = { x: dv.x, y: dv.y, ...extra(dv) };
      }
      for (const dv of spots) {
        const of = dv.of ? idMap[dv.of] : null;
        if (dv.of && !of) {
          missing++;
          continue;
        }
        matched++;
        positions[dv.device_id] = { x: dv.x, y: dv.y, ...of ? { of } : {}, ...extra(dv) };
      }
      for (const pos of Object.values(positions)) if (pos.opening && pos.opening.link) {
        const to = String(pos.opening.link).startsWith("entity:") ? pos.opening.link : idMap[pos.opening.link];
        if (to && positions[to]) pos.opening.link = to;
        else delete pos.opening;
      }
      const bonds = {};
      const bondMeta = {};
      for (const b of P.bonds || []) {
        const m = (b.members || []).map((x) => idMap[x]).filter(Boolean);
        if (m.length < 2) continue;
        bonds[b.id] = m;
        const meta = {};
        for (const k of ["name", "icon", "tap", "show"]) if (b[k]) meta[k] = b[k];
        if (Object.keys(meta).length) bondMeta[b.id] = meta;
      }
      const phantoms = {};
      for (const ph of P.phantoms || []) {
        const { id, ...rest } = ph;
        phantoms[id] = { ...rest, members: (ph.members || []).map((x) => idMap[x]).filter(Boolean), ...ph.one ? { one: idMap[ph.one] } : {} };
      }
      const areaFor = (a) => this.areaById.get(a.area_id) ? a.area_id : (this.areas.find((x) => x.name === a.name) || {}).area_id;
      const anchors = {};
      for (const a of P.anchors || []) {
        const id = areaFor(a);
        if (id) anchors[id] = { x: a.x, y: a.y };
      }
      const hidden = (P.hidden_rooms || []).map(areaFor).filter(Boolean);
      const shapes = {};
      for (const a of P.shapes || []) {
        const id = areaFor(a);
        if (id && Array.isArray(a.points)) shapes[id] = a.points;
      }
      const res = await this._ws("plan/update", { plan_id: plan.id, positions, anchors, shapes, refs: (P.refs || []).slice(0, 2), hidden_rooms: hidden, bonds, bond_meta: bondMeta, phantoms, ...P.frame ? { frame: P.frame } : {}, ...P.north != null ? { north: P.north } : {} });
      Object.assign(plan, res);
      this.plans.sort((a, b) => this._planOrder(a) - this._planOrder(b));
      this.s.dialog = null;
      this.s.form = null;
      this._openPlan(plan.id);
      this.s.tool = "place";
      this._render();
      return { name, matched, missing };
    }
  },
  _saveRefLen() {
    const s = this.s;
    const i = s.refSel;
    const L = parseFloat(String(s.refLen).replace(",", "."));
    if (i === null || i === void 0 || !(L > 0) || !this.work.refs[i]) return;
    this._change(() => {
      this.work.refs[i].length = L;
    });
    s.refSel = null;
    this._render();
  }
});
if (!customElements.get("device-floorplan-panel")) customElements.define("device-floorplan-panel", DeviceFloorplanPanel);
window.__DEVICE_FLOORPLAN_VERSION__ = VERSION;
