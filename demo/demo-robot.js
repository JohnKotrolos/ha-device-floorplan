// 0.10: a virtual robot vacuum for the demo. Its route was made from the demo plan's floor (lanes per room, around
// the furniture), in robot units (mm) like a real map integration reports them; m places them on the plan.
const R = {"P":[[7760,2540],[7760,4740],[7200,5300],[8440,5300],[8440,5260],[8520,5180],[8720,5180],[8840,5060],[6800,5060],[6800,4820],[8440,4820],[8440,4580],[6800,4580],[7080,4580],[7160,4500],[7160,4380],[7200,4340],[8440,4340],[8440,4100],[7200,4100],[7200,3860],[8600,3860],[8840,3620],[7200,3620],[7200,3380],[8440,3380],[8440,3140],[7200,3140],[7200,2900],[8440,2900],[8440,2660],[7200,2660],[7200,2460],[7240,2420],[8440,2420],[8440,2180],[7240,2180],[7240,4420],[7120,4540],[4280,4540],[4080,4740],[3960,4740],[3880,4820],[2560,4820],[2520,4860],[6760,4860],[6760,4620],[4160,4620],[4160,4660],[4080,4740],[3960,4740],[3880,4820],[2920,4820],[2880,4780],[2880,4700],[2800,4620],[2520,4620],[2520,4380],[2800,4380],[2800,4700],[2920,4820],[4000,4820],[4120,4700],[4120,4420],[4160,4380],[6600,4380],[6360,4380],[6240,4260],[6240,4180],[6200,4140],[4160,4140],[4160,4660],[4080,4740],[3960,4740],[3880,4820],[2920,4820],[2880,4780],[2880,4220],[2800,4140],[2520,4140],[2520,3900],[2800,3900],[2800,4700],[2920,4820],[4000,4820],[4120,4700],[4120,3900],[4200,3900],[4400,4100],[4440,4100],[4480,4140],[5080,4140],[5320,3900],[6200,3900],[6200,3660],[5320,3660],[5320,3860],[5080,4100],[5040,4100],[5000,4140],[4440,4140],[4280,3940],[4280,3740],[4200,3660],[4120,3660],[4120,4700],[4080,4740],[3960,4740],[3880,4820],[2920,4820],[2880,4780],[2880,3740],[2800,3660],[2520,3660],[2520,3420],[2800,3420],[2800,4700],[2920,4820],[4000,4820],[4120,4700],[4120,3420],[4200,3420],[4200,3900],[4400,4100],[4440,4100],[4480,4140],[5040,4140],[5280,3900],[5280,3460],[5320,3420],[6200,3420],[6200,3180],[5200,3180],[5200,3340],[5280,3420],[5280,3900],[5080,4100],[5040,4100],[5000,4140],[4680,4140],[4080,4740],[3960,4740],[3880,4820],[2920,4820],[2880,4780],[2880,3260],[2800,3180],[2520,3180],[2520,2940],[2800,2940],[2800,4700],[2920,4820],[4360,4820],[5280,3900],[5280,3100],[5120,2940],[6200,2940],[6200,2700],[5160,2700],[5160,3260],[5200,3300],[5200,3340],[5280,3420],[5280,3900],[5080,4100],[5040,4100],[5000,4140],[4680,4140],[4080,4740],[3960,4740],[3880,4820],[2920,4820],[2880,4780],[2880,2780],[2800,2700],[2520,2700],[2520,4420],[2920,4820],[4360,4820],[5280,3900],[5280,2580],[5160,2460],[6200,2460],[6200,2220],[5160,2220],[5160,3260],[5200,3300],[5200,3340],[5280,3420],[5280,3900],[5080,4100],[5040,4100],[5000,4140],[4920,4140],[3840,5220],[3840,5580],[3720,5700],[3720,6780],[3200,7300],[5600,7300],[5600,7060],[3200,7060],[3200,6820],[5600,6820],[5720,6700],[6000,6700],[6120,6580],[5280,6580],[5280,6620],[5200,6700],[5160,6700],[5120,6740],[3840,6740],[3680,6580],[3200,6580],[3200,6340],[3680,6340],[3680,6540],[3880,6740],[5160,6740],[5240,6660],[5240,6380],[5280,6340],[6120,6340],[6120,6100],[5280,6100],[5280,6620],[5200,6700],[5160,6700],[5120,6740],[3880,6740],[3720,6580],[3720,6140],[3680,6100],[3200,6100],[3200,5860],[3680,5860],[3680,5380],[3880,5180],[5200,5180],[5240,5220],[5240,5820],[5280,5860],[6120,5860],[6120,5620],[5280,5620],[5280,5260],[5200,5180],[3880,5180],[3840,5220],[3840,5540],[3760,5620],[2520,5620],[2520,5380],[3760,5380],[3760,5300],[3880,5180],[5200,5180],[5240,5220],[5240,5340],[5280,5380],[6600,5380],[6600,5140],[2520,5140],[2520,4900],[9160,4900],[9480,5220],[9480,7980],[9520,8020],[9800,8020],[9800,7780],[9520,7780],[9520,7540],[9800,7540],[9800,7300],[9520,7300],[9520,7060],[10280,7060],[10280,5340],[10360,5260],[12640,5260],[12680,5300],[12680,7020],[12720,7060],[13160,7060],[13160,6820],[12720,6820],[12720,5340],[12640,5260],[10360,5260],[10320,5300],[10320,6780],[10280,6820],[9520,6820],[9520,6580],[10280,6580],[10280,5340],[10360,5260],[12640,5260],[12680,5300],[12680,6540],[12720,6580],[13160,6580],[13160,6340],[12720,6340],[12720,5340],[12640,5260],[10360,5260],[10320,5300],[10320,6300],[10280,6340],[9520,6340],[9520,6100],[10280,6100],[10280,5340],[10360,5260],[12640,5260],[12680,5300],[12680,6060],[12720,6100],[13160,6100],[13160,5860],[12720,5860],[12720,5340],[12640,5260],[10360,5260],[10320,5300],[10320,5820],[10280,5860],[9520,5860],[9520,5620],[10280,5620],[10280,5340],[10360,5260],[12640,5260],[12680,5300],[12680,5580],[12720,5620],[13160,5620],[13000,5620],[12640,5260],[10360,5260],[10280,5380],[9520,5380],[9520,5260],[9440,5180],[8920,5180],[8880,5140],[12720,5140],[12720,4900],[8600,4900],[8480,4780],[8480,3900],[8520,3860],[9240,3860],[9560,4180],[10120,4180],[10120,3700],[10480,3340],[10920,3340],[10960,3300],[11040,3300],[11120,3380],[11120,3460],[11400,3740],[11400,4140],[11440,4180],[13160,4180],[12200,4180],[11960,3940],[11440,3940],[11440,3700],[11040,3300],[10520,3300],[10440,3380],[10440,3460],[10160,3740],[10160,3900],[10120,3940],[9120,3940],[8880,3700],[10120,3700],[10480,3340],[10920,3340],[10960,3300],[11040,3300],[11440,3700],[11960,3700],[11960,3460],[11200,3460],[11040,3300],[10520,3300],[10440,3380],[10440,3420],[10400,3460],[9040,3460],[9400,3460],[9640,3220],[11960,3220],[10480,3220],[10240,2980],[9640,2980],[9640,2740],[10240,2740],[10240,2500],[9640,2500],[9640,2260],[10240,2260],[10240,2020],[9640,2020],[9640,3180],[9520,3300],[9080,3300],[8960,3420],[8520,3420],[8480,3380],[8480,3260],[7760,2540]],"S":[[7760,2540,90,1,"hallway"],[7760,3765,90,1,"hallway"],[7583,4917,135,2,"hallway"],[7884,5300,0,3,"hallway"],[8694,5060,180,8,"hallway"],[7468,5060,180,8,"hallway"],[7117,4820,0,10,"hallway"],[8342,4820,0,10,"hallway"],[7553,4580,180,12,"hallway"],[7160,4421,-90,15,"hallway"],[8328,4340,0,17,"hallway"],[7567,4100,180,19,"hallway"],[7819,3860,0,21,"hallway"],[8735,3620,180,23,"hallway"],[7510,3620,180,23,"hallway"],[7875,3380,0,25,"hallway"],[8020,3140,180,27,"hallway"],[7366,2900,0,29,"hallway"],[8440,2749,-90,30,"hallway"],[7304,2660,180,31,"hallway"],[8105,2420,0,34,"hallway"],[7790,2180,180,36,"hallway"],[7240,2855,90,37,"hallway"],[7240,4081,90,37,"hallway"],[6404,4540,180,39,"living_room"],[5179,4540,180,39,"living_room"],[4036,4740,180,41,"living_room"],[2844,4820,180,43,"living_room"],[3405,4860,0,45,"living_room"],[4630,4860,0,45,"living_room"],[5855,4860,0,45,"living_room"],[6680,4620,180,47,"living_room"],[5454,4620,180,47,"living_room"],[4229,4620,180,47,"living_room"],[3110,4820,180,52,"living_room"],[2786,4380,0,58,"living_room"],[3641,4820,0,61,"living_room"],[4520,4380,0,65,"living_room"],[5745,4380,0,65,"living_room"],[6268,4288,-135,67,"living_room"],[5150,4140,180,70,"living_room"],[4160,4375,90,71,"living_room"],[3286,4820,180,75,"living_room"],[2671,4140,180,79,"living_room"],[2800,4455,90,82,"living_room"],[3730,4820,0,84,"living_room"],[4120,3914,-90,86,"living_room"],[5187,4033,-45,92,"living_room"],[6200,3742,-90,94,"living_room"],[5276,3904,135,97,"living_room"],[4280,3904,-90,102,"living_room"],[4120,4528,90,105,"living_room"],[3116,4820,180,109,"living_room"],[2880,3808,-90,111,"living_room"],[2800,3665,90,116,"living_room"],[2940,4820,0,118,"living_room"],[4117,4703,-45,119,"living_room"],[4120,3479,-90,120,"living_room"],[4707,4140,0,126,"living_room"],[5376,3420,0,130,"living_room"],[6039,3180,180,132,"living_room"],[5280,3533,90,135,"living_room"],[4567,4253,135,140,"living_room"],[3577,4820,180,143,"living_room"],[2880,4268,-90,145,"living_room"],[2696,3180,180,147,"living_room"],[2800,3469,90,150,"living_room"],[2800,4694,90,150,"living_room"],[3970,4820,0,152,"living_room"],[4950,4230,-45,153,"living_room"],[5280,3141,-90,154,"living_room"],[6078,2940,0,156,"living_room"],[5336,2700,180,158,"living_room"],[5280,3699,90,163,"living_room"],[4450,4370,135,168,"living_room"],[3411,4820,180,171,"living_room"],[2880,4103,-90,173,"living_room"],[2880,2878,-90,173,"living_room"],[2520,3435,90,176,"living_room"],[2690,4590,45,177,"living_room"],[3819,4820,0,178,"living_room"],[4844,4336,-45,179,"living_room"],[5280,3291,-90,180,"living_room"],[5504,2460,0,182,"living_room"],[5910,2220,180,184,"living_room"],[5160,2695,90,185,"living_room"],[5280,3871,90,189,"living_room"],[4399,4661,135,194,"living_room"],[3787,5633,135,196,"kitchen"],[3685,6815,135,198,"kitchen"],[3740,7300,0,199,"kitchen"],[4965,7300,0,199,"kitchen"],[5250,7060,180,201,"kitchen"],[4024,7060,180,201,"kitchen"],[3361,6820,0,203,"kitchen"],[4586,6820,0,203,"kitchen"],[5762,6700,0,205,"kitchen"],[5303,6580,180,207,"kitchen"],[4167,6740,180,212,"kitchen"],[3200,6388,-90,215,"kitchen"],[4094,6740,0,219,"kitchen"],[5240,6614,-90,221,"kitchen"],[6120,6245,-90,224,"kitchen"],[5280,6340,90,226,"kitchen"],[4384,6740,180,230,"kitchen"],[3681,6101,-135,233,"kitchen"],[3680,5836,-90,237,"kitchen"],[4366,5180,0,239,"kitchen"],[5240,5555,90,241,"kitchen"],[6120,5797,-90,244,"kitchen"],[5280,5411,-90,246,"kitchen"],[4239,5180,180,248,"kitchen"],[3384,5620,180,252,"kitchen"],[2642,5380,0,254,"kitchen"],[3779,5281,-45,256,"kitchen"],[4962,5180,0,257,"kitchen"],[6035,5380,0,261,"kitchen"],[6180,5140,180,263,"kitchen"],[4955,5140,180,263,"kitchen"],[3730,5140,180,263,"kitchen"],[2520,5124,-90,264,"kitchen"],[3521,4900,0,265,"kitchen"],[4746,4900,0,265,"kitchen"],[5971,4900,0,265,"kitchen"],[7197,4900,0,265,"hallway"],[8422,4900,0,265,"hallway"],[9480,5255,90,267,"bedroom"],[9480,6480,90,267,"bedroom"],[9480,7705,90,267,"bedroom"],[9520,7686,-90,272,"bedroom"],[9559,7060,0,277,"bedroom"],[10280,6556,-90,278,"bedroom"],[10287,5333,-45,279,"bedroom"],[11482,5260,0,280,"bedroom"],[12680,5310,90,282,"bedroom"],[12680,6536,90,282,"bedroom"],[13156,6820,180,286,"bedroom"],[12720,6030,-90,287,"bedroom"],[12218,5260,180,289,"bedroom"],[10993,5260,180,289,"bedroom"],[10320,5836,90,291,"bedroom"],[10055,6820,180,293,"bedroom"],[9970,6580,0,295,"bedroom"],[10280,5665,-90,296,"bedroom"],[11147,5260,0,298,"bedroom"],[12372,5260,0,298,"bedroom"],[12680,6201,90,300,"bedroom"],[13010,6340,180,304,"bedroom"],[12720,5405,-90,305,"bedroom"],[11593,5260,180,307,"bedroom"],[10368,5260,180,307,"bedroom"],[10175,6340,180,311,"bedroom"],[9850,6100,0,313,"bedroom"],[10305,5315,-45,315,"bedroom"],[11507,5260,0,316,"bedroom"],[12680,5336,90,318,"bedroom"],[13160,6095,-90,321,"bedroom"],[12699,5319,-135,324,"bedroom"],[11498,5260,180,325,"bedroom"],[10320,5331,90,327,"bedroom"],[9601,5860,180,329,"bedroom"],[10280,5475,-90,332,"bedroom"],[11337,5260,0,334,"bedroom"],[12562,5260,0,334,"bedroom"],[12891,5511,-135,340,"bedroom"],[11770,5260,180,341,"bedroom"],[10544,5260,180,341,"bedroom"],[9508,5248,-135,345,"bedroom"],[9432,5140,0,348,"bedroom"],[10658,5140,0,348,"bedroom"],[11883,5140,0,348,"bedroom"],[12572,4900,180,350,"bedroom"],[11347,4900,180,350,"bedroom"],[10121,4900,180,350,"bedroom"],[8896,4900,180,350,"bedroom"],[8480,4021,-90,352,"hallway"],[9472,4092,45,355,"bedroom_2"],[10163,3657,-45,358,"bedroom_2"],[11125,3465,45,364,"bedroom_2"],[11820,4180,0,367,"bedroom_2"],[13045,4180,0,367,"bedroom_2"],[12094,4074,-135,369,"bedroom_2"],[11245,3505,-135,372,"bedroom_2"],[10282,3618,135,376,"bedroom_2"],[9284,3940,180,379,"bedroom_2"],[9601,3700,0,381,"bedroom_2"],[10678,3340,0,383,"bedroom_2"],[11721,3700,0,387,"bedroom_2"],[11214,3460,180,389,"bedroom_2"],[10145,3460,180,395,"bedroom_2"],[9160,3460,0,396,"bedroom_2"],[10286,3220,0,398,"bedroom_2"],[11511,3220,0,398,"bedroom_2"],[11183,3220,180,399,"bedroom_2"],[10057,2980,180,401,"bedroom_2"],[10208,2740,0,403,"bedroom_2"],[9753,2260,0,407,"bedroom_2"],[9742,2020,180,409,"bedroom_2"],[9640,3144,90,410,"bedroom_2"],[8550,3420,180,414,"hallway"],[7760,2540,-135,417,"hallway"]],"R":{"1":{"room_id":1,"name":"Hallway","area":"hallway","x0":6780,"y0":2000,"x1":8860,"y1":5320},"2":{"room_id":2,"name":"Living room","area":"living_room","x0":2500,"y0":2000,"x1":6780,"y1":4880},"3":{"room_id":3,"name":"Kitchen","area":"kitchen","x0":2500,"y0":4880,"x1":6780,"y1":7320},"4":{"room_id":4,"name":"Bedroom","area":"bedroom","x0":8860,"y0":4840,"x1":13180,"y1":8040},"5":{"room_id":5,"name":"Bedroom 2","area":"bedroom_2","x0":8860,"y0":2000,"x1":13180,"y1":4200}},"m":[0.007315289,0,-3.657644477,0,-0.012406948,111.662531017],"dock":[7745,2552]};
const VAC = 'vacuum.demo_robot', MAP = 'sensor.demo_robot_map', BAT = 'sensor.demo_robot_battery';
const N = R.S.length - 1;
const ENT = (entity_id, name, device_class = null, entity_category = null) => ({ entity_id, name, domain: entity_id.split('.')[0], device_class, entity_category, disabled_by: null, hidden_by: null });
const ago = (ms) => new Date(Date.now() - ms).toISOString();

/** Adds the robot to a demo (new or saved in this browser). Returns true when something was added. */
export function ensureRobot(db) {
  if (db.devices.some((d) => d.id === 'demo_robot')) return false;
  const ents = [ENT(VAC, 'Robot vacuum'), ENT(MAP, 'Map'), ENT(BAT, 'Battery', 'battery'), ENT('sensor.demo_robot_main_brush_left', 'Main brush left'), ENT('sensor.demo_robot_side_brush_left', 'Side brush left'), ENT('sensor.demo_robot_filter_left', 'Filter left'), ENT('sensor.demo_robot_dust_bag_status', 'Dust bag status'), ENT('sensor.demo_robot_last_clean_end', 'Last clean end', 'timestamp'), ENT('sensor.demo_robot_cleaning_time', 'Cleaning time')];
  db.devices.push({ id: 'demo_robot', name: 'Robot vacuum', area_id: 'hallway', area_name: 'Hallway', floor_id: 'demo_floor', manufacturer: 'Demo appliances', model: 'Virtual robot vacuum', integration: null, conns: ['network'], group: 'appliances', virtual: false, physical: true, main_entity: VAC, entities: ents, merged: [], parts: [], via: null, search: 'vacuum robot ' + ents.map((e) => e.entity_id + ' ' + e.name).join(' ') });
  const st = (id, state, attributes) => { db.states[id] = { entity_id: id, state: String(state), attributes, last_changed: ago(0), last_updated: ago(0) }; };
  st(VAC, 'docked', { friendly_name: 'Robot vacuum', icon: 'mdi:robot-vacuum', supported_features: 16384 | 12284 });
  st(MAP, 'idle', { friendly_name: 'Robot vacuum Map', icon: 'mdi:map-outline', ...mapAttrs(0, 0) });
  st(BAT, 100, { friendly_name: 'Robot vacuum Battery', device_class: 'battery', unit_of_measurement: '%' });
  st('sensor.demo_robot_main_brush_left', 63, { friendly_name: 'Robot vacuum Main brush left', unit_of_measurement: '%' });
  st('sensor.demo_robot_side_brush_left', 41, { friendly_name: 'Robot vacuum Side brush left', unit_of_measurement: '%' });
  st('sensor.demo_robot_filter_left', 8, { friendly_name: 'Robot vacuum Filter left', unit_of_measurement: '%' });
  st('sensor.demo_robot_dust_bag_status', 'ok', { friendly_name: 'Robot vacuum Dust bag status' });
  st('sensor.demo_robot_last_clean_end', ago(5 * 3600e3), { friendly_name: 'Robot vacuum Last clean end', device_class: 'timestamp' });
  st('sensor.demo_robot_cleaning_time', 38, { friendly_name: 'Robot vacuum Cleaning time', unit_of_measurement: 'min' });
  const p = db.plans.find((x) => x.id === 'demo_apartment') || db.plans[0];
  if (p) {
    const q = { x: R.m[0] * R.dock[0] + R.m[1] * R.dock[1] + R.m[2], y: R.m[3] * R.dock[0] + R.m[4] * R.dock[1] + R.m[5] };
    p.positions.demo_robot = { x: +q.x.toFixed(2), y: +q.y.toFixed(2), approx: false };
    p.robots = { [VAC]: { source: MAP, m: R.m, map: { name: null, rooms: Object.keys(R.R) }, seg: Object.fromEntries(Object.entries(R.R).map(([k, r]) => [k, r.area])) } };
    p.cleaned = { hallway: { t: ago(5 * 3600e3), by: VAC }, living_room: { t: ago(5 * 3600e3), by: VAC }, kitchen: { t: ago(5 * 3600e3), by: VAC }, bedroom: { t: ago(3 * 86400e3), by: VAC }, bedroom_2: { t: ago(9 * 86400e3), by: VAC } };
  }
  if (Array.isArray(db.seen) && !db.seen.includes('demo_robot')) db.seen.push('demo_robot');
  // Saved demo dashboards: add the Cleaning overlay to floorplan cards that list their overlays.
  const scan = (x) => { if (!x || typeof x !== 'object') return; if (x.type === 'custom:device-floorplan-card' && Array.isArray(x.overlays) && !x.overlays.includes('cleaning')) x.overlays.push('cleaning'); for (const v of Object.values(x)) if (v && typeof v === 'object') scan(v); };
  scan(db.dashboards);
  return true;
}

/** 0.11 (#7): rounded turns, like a real robot drives (two passes of corner cutting). */
function smooth(pts) {
  let p = pts;
  for (let k = 0; k < 2 && p.length > 2; k++) {
    const o = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1];
      o.push([Math.round(ax * 0.75 + bx * 0.25), Math.round(ay * 0.75 + by * 0.25)], [Math.round(ax * 0.25 + bx * 0.75), Math.round(ay * 0.25 + by * 0.75)]);
    }
    o.push(p[p.length - 1]);
    p = o;
  }
  return p;
}

/** The map entity's attributes at step n (from = where this run started, for "Clean this room"). */
function mapAttrs(n, from, back) {
  const s = R.S[n];
  const pos = back ? { x: back[0], y: back[1], a: back[2] } : { x: s[0], y: s[1], a: s[2] };
  const path = n || back ? [...R.P.slice(Math.max(0, R.S[from][3] - 1), s[3]), [s[0], s[1]], ...(back ? [[back[0], back[1]]] : [])] : [];
  return { vacuum_position: pos, charger_position: { x: R.dock[0], y: R.dock[1], a: 0 }, path: smooth(path), rooms: Object.fromEntries(Object.entries(R.R).map(([k, r]) => [k, { room_id: r.room_id, name: r.name, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1 }])) };
}

/** What Home Assistant recorded of the last run (for Home Replay): the robot's state, and its places on the map entity. */
export function robotHistory(db, eid) {
  if (eid !== VAC && eid !== MAP) return null;
  const s = db.states[eid], end = Date.parse((db.states['sensor.demo_robot_last_clean_end'] || {}).state);
  if (!s || !Number.isFinite(end)) return null;
  const start = end - 38 * 60000, lu = (t) => Math.floor(t / 1000), day = lu(Date.now() - 86400000);
  if (eid === VAC) return [['docked', day], ['cleaning', lu(start)], ['docked', lu(end)]].map(([st, t]) => ({ entity_id: eid, s: st, lu: t, a: s.attributes }));
  const at = (t, x, y, a) => ({ entity_id: eid, s: 'idle', lu: t, a: { friendly_name: s.attributes.friendly_name, vacuum_position: { x, y, a } } });
  const way = smooth(R.P.slice(0, R.S[N][3]));
  return [at(day, R.dock[0], R.dock[1], 0), ...way.map((p, i) => at(lu(start + ((end - start) * i) / way.length), p[0], p[1], 0)), at(lu(end), R.dock[0], R.dock[1], 0)];
}

/** Drives the robot: start / pause / return_to_base / stop / clean_area, one step every 0.7 s. */
export class RobotSim {
  constructor(home) { this.home = home; this.n = 0; this.from = 0; this.to = N; this.timer = null; this.back = null; }
  get db() { return this.home.db; }
  set(id, state, attrs) { const s = this.db.states[id]; if (!s) return; s.state = String(state); if (attrs) s.attributes = { ...s.attributes, ...attrs }; s.last_updated = new Date().toISOString(); }
  service(service, data) {
    const vac = this.db.states[VAC];
    if (!vac) return;
    if (service === 'start') { if (vac.state !== 'paused') { this.n = 0; this.from = 0; this.to = N; } this.back = null; this.set(VAC, 'cleaning'); }
    else if (service === 'clean_area') {
      const area = [].concat(data.cleaning_area_id || [])[0];
      const idx = R.S.map((s, i) => (s[4] === area ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) return;
      this.n = this.from = idx[0]; this.to = idx[idx.length - 1]; this.back = null; this.set(VAC, 'cleaning');
    } else if (service === 'pause') this.set(VAC, 'paused');
    else if (service === 'return_to_base' || service === 'stop') { this.set(VAC, 'returning'); this.back = this.back || { k: R.S[this.n][3] }; }
    this.run();
  }
  run() { if (!this.timer) this.timer = setInterval(() => this.tick(), 700); this.tick(true); }
  tick(first) {
    const db = this.db; const vac = db.states[VAC]; const bat = db.states[BAT];
    let b = Number(bat.state);
    if (vac.state === 'cleaning' && !first) {
      if (this.n < this.to) { this.n++; b = Math.max(5, b - 0.25); const area = R.S[this.n][4]; const p = db.plans.find((x) => x.robots && x.robots[VAC]); if (area && p) p.cleaned = { ...(p.cleaned || {}), [area]: { t: new Date().toISOString(), by: VAC } }; }
      else if (this.to < N) { this.set(VAC, 'returning'); this.back = { k: R.S[this.n][3] }; }
      else { this.done(); }
    } else if (vac.state === 'returning' && !first) {
      // Back along the route it came (a drivable way home), a few corners per step.
      this.back.k = Math.max(0, this.back.k - 6);
      if (this.back.k === 0) this.done();
    } else if (vac.state === 'docked') { b = Math.min(100, b + 2); if (b >= 100) { clearInterval(this.timer); this.timer = null; } }
    else if (vac.state === 'paused' || vac.state === 'error') { clearInterval(this.timer); this.timer = null; }
    this.set(BAT, Math.round(b));
    vac.attributes = { ...vac.attributes, battery_level: Math.round(b) };
    const back = vac.state === 'returning' && this.back ? R.P[this.back.k] : null;
    const docked = vac.state === 'docked';
    this.set(MAP, 'idle', docked ? { ...mapAttrs(this.n ? Math.min(this.n, N) : 0, this.from), vacuum_position: { x: R.dock[0], y: R.dock[1], a: 0 } } : mapAttrs(this.n, this.from, back ? [back[0], back[1], 0] : null));
    this.home.emit();
  }
  done() {
    this.set(VAC, 'docked'); this.back = null;
    this.set('sensor.demo_robot_last_clean_end', new Date().toISOString());
    if (!this.timer) this.run();
  }
}
