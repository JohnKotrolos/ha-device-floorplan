// Thermal behaviour in the demo: the results of an invented winter (heating) and summer (AC), and one invented day.
const D = { hallway: [[-1.4, -0.9], 1.6], living_room: [[-3.4, -2.9], 4.0], bathroom: [[-0.6, -0.5], 0.8], bedroom: [[-0.5, -0.3], 0.5] };
const NAMES = { kitchen: 'Kitchen', living_room: 'Living room', hallway: 'Hallway', bathroom: 'Bathroom', bedroom: 'Bedroom', bedroom_2: 'Bedroom 2' };
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const res = (id) => {
  const r = D[id];
  if (!r) return {};
  return {
    d: [{ key: 5, n: 9, v: r[0][0] }, { key: 10, n: 21, v: r[0][1] }],
    w: [{ key: 'central', n: 46, v: r[1] }, ...(id === 'living_room' ? [{ key: 'ac+central', n: 1, v: null }] : [])],
    ...(id === 'bedroom' || id === 'living_room' ? { c: [{ key: 'ac', n: 22, v: id === 'bedroom' ? -2.3 : -1.6 }], u: [{ key: 25, n: 14, v: 1.6 }, { key: 30, n: 6, v: 1.8 }] } : {}),
  };
};
export function outside(db) {
  const set = (db.property && db.property.outside) || (db.plans[0] || {}).outside || null;
  const s = set && db.states[set];
  return { entity: set, name: s ? 'Thermometer Outside' : 'Home', value: 9.4, weather: !s, set, use: set, default: { entity: 'weather.home', name: 'Home', value: 7, weather: true }, unit: '°C' };
}
const base = (db) => ({ busy: false, days: 30, step: 5, least: 3, unit: '°C', outside: outside(db), scale: { d: 4, w: 5, c: 5, u: 4 } });
export const planView = (db) => ({ ...base(db), rooms: Object.fromEntries(Object.entries(NAMES).map(([id, name]) => [id, { name, coarse: false, can: !!D[id], ...res(id) }])) });
export function roomView(db, area, day) {
  const now = new Date(), today = iso(now), old = new Date(now);
  old.setDate(old.getDate() - 9);
  const d = day || today, end = d === today ? now.getHours() * 3600 + now.getMinutes() * 60 : 86400, live = area === 'living_room', k = { living_room: 1, hallway: 0.5, bathroom: 0.3, bedroom: 0.2 }[area];
  const heat = [[600, 900], [38400, 41800], [51000, 53900], [73500, 77100], [83000, 86400]].filter((x) => x[0] < end).map(([a, b]) => [a, Math.min(b, end)]);
  const open = area === 'bedroom' && end > 46200 ? [[40100, 46200]] : [];
  const room = [], out = [];
  let v = 17.4 + (live ? 4 : 0);
  for (let t = 0; t <= end; t += 600) {
    const on = heat.some(([a, b]) => t >= a && t < b), op = open.some(([a, b]) => t >= a && t < b);
    if (k) v += (on ? 0.72 * k : -(v - 16.4 - (live ? 0.8 : 0)) * 0.03 * (1 + k)) - (op ? 0.09 : 0);
    if (k) room.push([t, Math.round(v * 100) / 100]);
    out.push([t, Math.round((11 - 2.2 * Math.cos(((t - 7200) / 86400) * 2 * Math.PI) + 0.3 * Math.sin(t / 5000)) * 100) / 100]);
  }
  return {
    ...base(db), area, name: NAMES[area] || area, day: d, oldest: iso(old), today, len: 86400, now: k ? Math.round(v * 10) / 10 : null, coarse: false, room, out,
    heat: k ? [{ src: 'central', on: heat, gap: [] }] : [], cool: [], sun: live ? [[34200, 49200]].filter((x) => x[0] < end) : [],
    open, opened: open.length ? [{ k: 'door', mo: 'sliding', nm: null, name: 'Bedroom door', room: 'bedroom' }] : [], has_openings: !!k,
    insight: open.length ? { k: 'heat_open', min: 28, op: { k: 'door', mo: 'sliding', nm: null, name: 'Bedroom door', room: 'bedroom' } } : live ? { k: 'fast' } : null,
    res: res(area), opens: open.length ? [{ t: Date.parse(`${d}T11:08:00`) / 1000, e: Date.parse(`${d}T12:50:00`) / 1000, v: -0.8, o: 12.1 }] : [],
    bad: k ? [] : [{ name: `${NAMES[area]} thermometer`, stuck: area === 'bedroom_2' ? { v: 17.4, since: Date.now() / 1000 - 12 * 86400 } : null, since: null }],
  };
}
