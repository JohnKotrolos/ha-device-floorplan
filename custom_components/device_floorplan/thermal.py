"""Thermal behaviour (claude/DECISIONS-DF-THERMAL.md, TB1-TB25): how each room cools without heating, warms with
heating, cools with AC and warms up without it, and what the outside temperature and an open door or window do to it.

- Which heating reaches a room: its own radiators, underfloor heating or thermostat, else its floor's heater, else the
  house's (TB6, TB17); rooms open to each other belong together, any number of them (TB20).
- Heating and cooling: the status Home Assistant gives (TB23); for heaters DF's one "heating now" rule (HT6).
- One short line is kept per run, per pause and per opening, for two years, never temperatures (TB12, TB26). It starts by
  itself, filled from the history Home Assistant still has, and again when a room got something new (TB25).
- Stuck readings (TB4, TB5, TB16): sensors whose value must move but doesn't; Health shows them, Comfort leaves them out.
"""

from __future__ import annotations

import asyncio
import logging
import re
from collections.abc import Callable
from datetime import datetime, timedelta
from itertools import pairwise
from math import atan2, cos, degrees, floor, hypot, isnan, radians
from statistics import median
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED, UnitOfTemperature
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import (
    async_track_state_change_event,
    async_track_time_interval,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import TemperatureConverter

from .const import DOMAIN, SIGNAL_PLAN_UPDATED
from .spatial import Home, _pip
from .store import FloorplanData

_LOGGER = logging.getLogger(__name__)

DAYS = 30  # the results always cover the latest 30 days (TB9)
KEEP = 730  # days the lines are kept, to compare a winter with the one before (TB26)
LEAST = 3  # measurements a number needs
STEP = 300  # s: the grid the temperatures are read on
GAP = 1200  # s: a gap this long with the same state before and after counts as that state (TB12)
RUN_MIN = 1200  # s: a run (or an opening) shorter than this says nothing about a room
OPEN_MIN = 900
OPEN_OK = 120  # s: open for less than this doesn't spoil a measurement
PEAK = 4800  # s: after the heating stops the room can still warm up this long; the pause counts from its warmest point
PAUSE = 7200  # s: "in 2 hours"
OVERLAP = 36 * 3600  # s: history read again at each update, so a run that was going on is counted once, whole
DEAD = ("unavailable", "unknown", None, "")
STUCK_FINE = 24 * 3600  # s without a change: readings with decimals (TB16)
STUCK_COARSE = 5 * 86400  # readings in whole or half steps
STUCK_DC = re.compile(r"^(temperature|humidity|carbon_dioxide|carbon_monoxide|pm1|pm25|pm4|pm10|volatile_organic_compounds(_parts)?|nitrogen_dioxide|ozone|aqi)$")
_CHIP = re.compile(r"device_temperature|internal_temperature|cpu_temperature|processor_temperature|chip_temperature|_temperature_internal", re.IGNORECASE)
_UNIT = re.compile(r"outdoor|outside|coil|compressor|defrost|exhaust|refrigerant", re.IGNORECASE)  # an AC's outdoor unit is not the room
_WX = {"sunny", "windy", "exceptional", "windy-variant", "partlycloudy"}

Span = tuple[float, float]


# ------------------------------------------------------------------ states and spans (pure)
def heat_state(state: str | None, attrs: dict[str, Any], kind: str, modes: list[str]) -> str | None:
    """What a unit does: heat / cool / off / other (it runs, not heating or cooling) / None (no data).
    kind: ac, climate, reported (only its own report counts, HT6), switch."""
    if state in DEAD:
        return None
    if kind == "switch":
        return "heat" if state == "on" else "off"
    act = attrs.get("hvac_action")
    if act:
        return {"heating": "heat", "preheating": "heat", "cooling": "cool", "idle": "off", "off": "off", "fan": "off"}.get(act, "other")
    if kind == "reported" or state == "off":
        return "off"
    if kind == "ac":
        return state if state in ("heat", "cool") else "other"
    heat_only = not any(m in ("cool", "heat_cool", "dry", "fan_only") for m in modes)
    return "heat" if state == "heat" or (state == "auto" and heat_only) else "off"


def spans(rows: list[tuple[float, Any]], t0: float, t1: float) -> list[tuple[float, float, Any]]:
    """Rows (time, state) as spans; None = no data. A gap up to 20 minutes with the same state on both sides is that
    state."""
    out: list[list[Any]] = []
    for i, (t, v) in enumerate(rows):
        a, b = max(t, t0), min(rows[i + 1][0] if i + 1 < len(rows) else t1, t1)
        if b <= a:
            continue
        if out and out[-1][2] == v:
            out[-1][1] = b
        else:
            out.append([a, b, v])
    if out and out[0][0] > t0:
        out.insert(0, [t0, out[0][0], None])
    i = 1
    while i < len(out) - 1:
        if out[i][2] is None and out[i][1] - out[i][0] <= GAP and out[i - 1][2] == out[i + 1][2]:
            out[i - 1][1] = out[i + 1][1]
            del out[i : i + 2]
        else:
            i += 1
    return [tuple(x) for x in out]


def union(sp: list[Span]) -> list[Span]:
    out: list[list[float]] = []
    for a, b in sorted(sp):
        if out and a <= out[-1][1]:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return [(a, b) for a, b in out]


def overlap(sp: list[Span], a: float, b: float) -> float:
    return sum(max(0.0, min(b, y) - max(a, x)) for x, y in sp)


def grid(rows: list[tuple[float, float | None]], t0: float, n: int) -> list[float | None]:
    """The average of each 5 minutes; None where there was no value for more than half of them."""
    out: list[float | None] = [None] * n
    sums, secs = [0.0] * n, [0.0] * n
    for i, (t, v) in enumerate(rows):
        if v is None:
            continue
        a = max(t, t0)
        b = min(rows[i + 1][0] if i + 1 < len(rows) else t0 + n * STEP, t0 + n * STEP)
        k = int((a - t0) // STEP)
        while a < b and k < n:
            e = min(b, t0 + (k + 1) * STEP)
            sums[k] += v * (e - a)
            secs[k] += e - a
            a = e
            k += 1
    for k in range(n):
        if secs[k] >= STEP / 2:
            out[k] = sums[k] / secs[k]
    return out


def is_fine(v: float) -> bool:
    return abs(v * 2 - round(v * 2)) > 1e-6


def cut_stuck(rows: list[tuple[float, float | None]], end: float) -> list[tuple[float, float | None]]:
    """The times a reading was stuck (TB16) count as no data."""
    lim = STUCK_FINE if any(v is not None and is_fine(v) for _, v in rows) else STUCK_COARSE
    out: list[tuple[float, float | None]] = []
    for i, (t, v) in enumerate(rows):
        b = rows[i + 1][0] if i + 1 < len(rows) else end
        out.append((t, None if v is not None and b - t >= lim else v))
    return out


class Series:
    """A room's thermometers on the 5-minute grid. A change is worked out per thermometer, so one that goes offline
    never looks like a change of the room."""

    def __init__(self, t0: float, grids: list[list[float | None]]) -> None:
        self.t0, self.grids = t0, grids
        self.n = len(grids[0]) if grids else 0

    def _k(self, t: float) -> int:
        return int((t - self.t0) // STEP)

    def at(self, g: list[float | None], t: float) -> float | None:
        k = self._k(t)
        for d in (0, -1, 1, -2):
            if 0 <= k + d < self.n and g[k + d] is not None:
                return g[k + d]
        return None

    def change(self, a: float, b: float) -> float | None:
        ds = [y - x for g in self.grids if (x := self.at(g, a)) is not None and (y := self.at(g, b)) is not None]
        return sum(ds) / len(ds) if ds else None

    def mean(self, a: float, b: float) -> float | None:
        v = [x for g in self.grids for x in g[max(0, self._k(a)) : max(0, self._k(b)) + 1] if x is not None]
        return sum(v) / len(v) if v else None

    def value(self, k: int) -> float | None:
        v = [g[k] for g in self.grids if g[k] is not None]
        return sum(v) / len(v) if v else None

    def extreme(self, a: float, b: float, sign: int) -> float | None:
        """The time of the warmest (sign 1) or coolest (-1) point between a and b."""
        best = None
        for k in range(max(0, self._k(a)), min(self.n - 1, self._k(b)) + 1):
            v = self.value(k)
            if v is not None and (best is None or v * sign > best[0]):
                best = (v * sign, self.t0 + k * STEP)
        return best[1] if best else None


def analyse(groups: dict[str, dict[str, Any]], rooms: dict[str, Series], out: Series, t0: float, t1: float) -> list[dict[str, Any]]:
    """The lines of one stretch of history. A group = rooms open to each other: {areas, src: {name: spans}, block: spans
    of other heating that reaches in, open: [(from, to, id)], dark: spans in which a sensor had no data}.
    Lines: w warms with heating (per hour), c cools with AC (per hour), d cools down without heating (2 h), u warms up
    without AC (2 h), o a door or window open."""
    lines: list[dict[str, Any]] = []
    for gid, g in groups.items():
        areas = [a for a in g["areas"] if a in rooms]
        if not areas:
            continue
        opens = union([(a, b) for a, b, _ in g["open"]])
        cuts = sorted({t0, t1, *(x for sp in g["src"].values() for s in sp for x in s[:2])})
        pieces: list[list[Any]] = []  # [from, to, heating by, cooling by, no data, something else runs]
        for a, b in pairwise(cuts):
            mid = (a + b) / 2
            now = {k: next((s[2] for s in sp if s[0] <= mid < s[1]), None) for k, sp in g["src"].items()}
            st = [tuple(sorted(k for k, v in now.items() if v == "heat")), tuple(sorted(k for k, v in now.items() if v == "cool")), any(v is None for v in now.values()), any(v == "other" for v in now.values())]
            if pieces and pieces[-1][2:] == st:
                pieces[-1][1] = b
            else:
                pieces.append([a, b, *st])
        spoil = [opens, g["dark"]]
        busy = union([(p[0], p[1]) for p in pieces if any(p[2:])] + list(g["block"]))
        for i, (a, b, heat, cool, dark, other) in enumerate(pieces):
            if dark or other or bool(heat) == bool(cool) or b - a < RUN_MIN or b >= t1:
                continue
            src = heat or cool
            o = out.mean(a, b)
            if all(overlap(x, a, b) <= OPEN_OK for x in spoil):
                r = {x: round(d / ((b - a) / 3600), 2) for x in areas if (d := rooms[x].change(a, b)) is not None}
                if r:
                    lines.append({"k": "w" if heat else "c", "t": round(a), "e": round(b), "g": gid, "s": "+".join(src), "o": None if o is None else round(o, 1), "r": r})
            nxt = pieces[i + 1] if i + 1 < len(pieces) else None
            if nxt and any(nxt[2:]):
                continue  # it goes on with another source, or without data: not a pause yet
            r = {}
            for x in areas:
                p = rooms[x].extreme(b, min(b + PEAK, t1), 1 if heat else -1)
                if p is None or p + PAUSE > t1 or overlap(busy, b, p + PAUSE) > 0 or any(overlap(z, b, p + PAUSE) > OPEN_OK for z in spoil):
                    continue
                if (d := rooms[x].change(p, p + PAUSE)) is not None:
                    r[x] = round(d, 2)
            o = out.mean(b, b + PAUSE)
            if r and o is not None:
                lines.append({"k": "d" if heat else "u", "t": round(b), "e": round(b + PAUSE), "g": gid, "o": round(o, 1), "r": r})
        for a, b in opens:
            if b - a < OPEN_MIN or a <= t0 or b >= t1:
                continue
            # from the moment it opened to the coolest point until a little after it closed
            r = {x: round(d, 2) for x in areas if (p := rooms[x].extreme(a, min(b + 900, t1), -1)) is not None and (d := rooms[x].change(a, p)) is not None}
            o = out.mean(a, b)
            if r:
                lines.append({"k": "o", "t": round(a), "e": round(b), "g": gid, "o": None if o is None else round(o, 1), "n": sorted({i for x, y, i in g["open"] if x < b and y > a}), "r": r})
    return lines


# ------------------------------------------------------------------ the home (what to read, for which room)
def outside_source(hass: HomeAssistant, data: FloorplanData, plan: dict[str, Any] | None) -> dict[str, Any]:
    """TB1: the outside temperature of a plan: the property's setting, else the plan's own; nothing chosen (or the
    thermometer offline, for showing only): the weather service. Always with its name."""
    own = data.outside_of(plan)
    pick = own if own and hass.states.get(own) else None

    def rec(eid: str | None) -> dict[str, Any] | None:
        st = hass.states.get(eid) if eid else None
        if st is None:
            return None
        wx = eid.startswith("weather.")
        v = st.attributes.get("temperature") if wx else st.state
        unit = st.attributes.get("temperature_unit" if wx else "unit_of_measurement")
        try:
            v = float(v) if st.state not in DEAD else None
        except (TypeError, ValueError):
            v = None
        return {"entity": eid, "name": st.name if wx else _device_name(hass, eid) or st.name, "value": None if v is None else round(_conv(hass, v, unit), 1), "weather": wx}

    first = next(iter(sorted(hass.states.async_entity_ids("weather"))), None)
    use = rec(pick) or rec(first) or {"entity": None, "name": None, "value": None, "weather": True}
    shown = use
    if use["value"] is None and use["entity"] != first and (w := rec(first)) and w["value"] is not None:
        shown = w
    return {**shown, "set": own, "use": use["entity"], "default": rec(first), "unit": hass.config.units.temperature_unit}


def _device_name(hass: HomeAssistant, eid: str) -> str | None:
    """A thermometer goes by its device's name ("Thermometer Outside", not "... Temperature")."""
    ent = er.async_get(hass).async_get(eid)
    dev = dr.async_get(hass).async_get(ent.device_id) if ent and ent.device_id else None
    return (dev.name_by_user or dev.name) if dev else None


def _conv(hass: HomeAssistant, v: float, unit: str | None) -> float:
    to = hass.config.units.temperature_unit
    return TemperatureConverter.convert(v, unit, to) if unit in ("°C", "°F", "K") and unit != to else v


def _range_step(hass: HomeAssistant) -> int:
    return 10 if hass.config.units.temperature_unit == UnitOfTemperature.FAHRENHEIT else 5


class Model:
    """Which thermometers, heaters and openings belong to which room, from the plans as they are now."""

    def __init__(self, hass: HomeAssistant, data: FloorplanData, stuck: set[str]) -> None:
        self.hass, self.data = hass, data
        self.ent_reg = er.async_get(hass)
        self.area_reg = ar.async_get(hass)
        home = Home(hass, data)
        self.rooms: dict[str, dict[str, Any]] = {}
        self.plan_rooms: dict[str, list[str]] = {}
        for aid, rs in home.rooms.items():
            self.rooms[aid] = {"id": aid, "name": rs[0]["name"], "room": rs[0], "P": rs[0]["plan"], "t": [], "own": [], "stuck": [], "heat": set(), "ac": set()}
        for P in home.plans:
            self.plan_rooms[P["id"]] = [a for a in P["rooms"] if a in self.rooms]
        self.heaters: dict[str, dict[str, Any]] = {}
        self.openings: dict[str, dict[str, Any]] = {}
        plans = [P for P in home.plans if any(self.rooms[a]["P"] is P for a in self.plan_rooms[P["id"]])]
        seen: set[str] = set()
        for P in plans:
            pay = P["payload"]
            for key, item in [*pay["devices"].items(), *((k, {**v, "standalone": True}) for k, v in pay["entities"].items())]:
                if item.get("linked") or key in seen:
                    continue
                seen.add(key)
                aid = home._room_at(P, P["to"](item["x"], item["y"])) or item.get("area_id")
                if aid in self.rooms:
                    self._thermometers(self.rooms[aid], item, stuck)
                self._heater(P, key, item, aid if aid in self.rooms else None, home)
            self._openings(P)
        self._area_sensors()
        self._reach(home, plans)
        self._groups(home, plans)

    def _st(self, eid: str | None) -> Any:
        return self.hass.states.get(eid) if eid else None

    def _thermometers(self, room: dict[str, Any], item: dict[str, Any], stuck: set[str]) -> None:
        """The room's thermometers, by the card's Comfort rule (ambientTemp); an AC's own reading counts only in a room
        without a thermometer (Comfort: a real thermometer beats the unit's), a thermostat's always."""
        if not item.get("standalone") and item.get("group") not in ("sensors", "climate", "motion"):
            return
        units = [e for e in item.get("entities") or [] if e.startswith("climate.") and self._st(e)]
        ac = any(m in ("cool", "heat_cool") for e in units for m in self._st(e).attributes.get("hvac_modes") or [])
        n = len(room["t"]) + len(room["own"]) + len(room["stuck"])
        for eid in item.get("entities") or []:
            st = self._st(eid)
            if st is None or eid in units:
                continue
            ent = self.ent_reg.async_get(eid)
            if not eid.startswith("sensor.") or st.attributes.get("device_class") != "temperature" or _CHIP.search(eid) or (ent and ent.entity_category):
                continue
            if item.get("group") == "climate" and _UNIT.search(f"{eid} {st.name}"):
                continue
            if eid in stuck:
                room["stuck"].append(eid)
            else:
                room["own" if ac else "t"].append(eid)
        if len(room["t"]) + len(room["own"]) + len(room["stuck"]) == n:  # no reading of its own as a sensor: the unit's
            room["own" if ac else "t"] += [e for e in units if self._st(e).attributes.get("current_temperature") is not None]

    def _area_sensors(self) -> None:
        """A temperature chosen for the area in Home Assistant is the room's, as in Comfort; not while one of its
        thermometers is stuck (it may average that one in)."""
        for aid, r in self.rooms.items():
            area = self.area_reg.async_get_area(aid)
            e = getattr(area, "temperature_entity_id", None) if area else None
            if e and self._st(e) and not r["stuck"]:
                r["t"] = [e]
            elif not r["t"]:
                r["t"] = r["own"]

    def _heater(self, P: dict[str, Any], key: str, item: dict[str, Any], aid: str | None, home: Home) -> None:
        heat = item.get("heat") or {}
        ents = [item.get("main_entity"), *(item.get("entities") or [])]
        clim = next((e for e in ents if e and e.startswith("climate.") and self._st(e)), None)
        main = clim or (item.get("main_entity") if item.get("as") == "heater" or heat.get("rads") or heat.get("ufh") else None)
        if not main:
            return
        modes = (self._st(main).attributes.get("hvac_modes") or []) if clim and self._st(main) else []
        ac = bool(clim) and any(m in ("cool", "heat_cool") for m in modes) and not (heat.get("rads") or heat.get("ufh"))
        ent = heat["ent"] if heat.get("src") == "entity" and heat.get("ent") else main
        kind = "ac" if ac else ("reported" if ent != main or heat.get("src") == "reported" else "climate") if ent.startswith("climate.") else "switch"
        h = {"id": key, "ent": ent, "kind": kind, "ac": ac, "modes": modes, "name": item.get("name") or main, "at": aid, "plan": P["id"], "rooms": set(), "floors": set(), "set": "floors" in heat or heat.get("own") is False}
        self.heaters[key] = h
        if ac:
            return
        house = {q["id"] for q in self.data.house_plans()}
        fl = heat.get("floors")
        h["floors"] = (house if fl == "house" else set(fl or [])) | ({P["id"]} if heat.get("own") is not False else set())
        for Q in home.plans:
            part = (heat if heat.get("own") is not False else None) if Q is P else next((x for x in Q["payload"].get("heating_ext") or [] if x["id"] == key), None)
            if part:
                h["rooms"] |= self._elements(home, Q, part)

    def _elements(self, home: Home, P: dict[str, Any], heat: dict[str, Any]) -> set[str]:
        out: set[str] = set()
        for r in heat.get("rads") or []:
            (ax, ay), (bx, by) = P["to"](r["x1"], r["y1"]), P["to"](r["x2"], r["y2"])
            ln = hypot(bx - ax, by - ay) or 1.0
            nx, ny, cx, cy = -(by - ay) / ln, (bx - ax) / ln, (ax + bx) / 2, (ay + by) / 2
            for d in (0.3, 0.6, 1.0, 1.6, 2.6):  # out from the wall, until one side is in a room
                a, b = (home._room_at(P, (cx + s * nx * d * P["tol"]["wall"], cy + s * ny * d * P["tol"]["wall"])) for s in (1, -1))
                hit = (b or a) if r.get("flip") and a and b else (a or b)
                if hit:
                    out.add(hit)
                    break
        for u in heat.get("ufh") or []:
            if u.get("all"):
                out |= {a for a in self.plan_rooms[P["id"]] if a not in (u.get("skip") or [])}
            elif u.get("area"):
                out.add(u["area"])
            elif u.get("pts"):
                pts = [P["to"](*p) for p in u["pts"]]
                out |= {a for a, r in P["rooms"].items() if r["poly"] and _pip(r["centre"], pts)}
        return {a for a in out if a in self.rooms}

    def _reach(self, home: Home, plans: list[dict[str, Any]]) -> None:
        """TB6 / TB17: a room's own elements or thermostat; else its floor's heater; else the house's."""
        heat = [h for h in self.heaters.values() if not h["ac"]]
        for h in self.heaters.values():
            if h["ac"] and h["at"]:
                self.rooms[h["at"]]["ac"].add(h["id"])
        for h in heat:
            alone = not any(x is not h and x["plan"] == h["plan"] for x in heat)
            h["central"] = bool(h["set"] or len(h["rooms"]) > 1 or alone or not h["at"])
            for a in h["rooms"] or (set() if h["central"] else {h["at"]}):
                self.rooms[a]["heat"].add(h["id"])
        central = [h for h in heat if h["central"]]
        whole = central[0] if len(central) == 1 and not central[0]["set"] else None
        house = {q["id"] for q in self.data.house_plans()}
        for r in self.rooms.values():
            pid = r["P"]["id"]
            r["floor"] = {h["id"] for h in central if pid in h["floors"]} or ({whole["id"]} if whole and pid in house else set())
        names: dict[str, int] = {}
        for h in heat:
            names[h["name"]] = names.get(h["name"], 0) + 1
        for h in self.heaters.values():
            # the words for users: Central heating, AC; more than one central heating, or a room's own heater: its name
            h["src"] = "ac" if h["ac"] else "central" if h["central"] and len(central) == 1 else f"n:{h['name']}"

    def _groups(self, home: Home, plans: list[dict[str, Any]]) -> None:
        """TB20: rooms that are one open space, a wide passage or a Passage in Doors & windows belong together."""
        up: dict[str, str] = {a: a for a in self.rooms}

        def root(a: str) -> str:
            while up[a] != a:
                a = up[a]
            return a

        self.near: dict[str, set[str]] = {a: set() for a in self.rooms}
        for P in plans:
            kinds: dict[tuple[str, str], set[str]] = {}
            for o in (self.data.plans[P["id"]].get("openings") or {}).values():
                if o.get("a") in self.rooms and o.get("b") in self.rooms:
                    kinds.setdefault(tuple(sorted((o["a"], o["b"]))), set()).add(o["k"])
            pairs = {tuple(sorted((a, b))): ln["type"] for a, r in P["rooms"].items() for b, ln in r["links"].items() if a in self.rooms and b in self.rooms and self.rooms[a]["P"] is P}
            # a doorway without a door in Doors & windows is open, once the plan's inside doors are set up there
            doors = any("door" in k for k in kinds.values())
            for pr in {*pairs, *kinds}:
                t, k = pairs.get(pr), kinds.get(pr, set())
                door = "door" in k or t == "door"
                if "passage" in k or t == "open_space" or (not door and (t == "wide_passage" or (t == "passage" and doors))):
                    up[root(pr[0])] = root(pr[1])
                    self.near[pr[0]].add(pr[1])
                    self.near[pr[1]].add(pr[0])
        self.groups: dict[str, dict[str, Any]] = {}
        for a in sorted(self.rooms):
            self.groups.setdefault(root(a), {"areas": []})["areas"].append(a)
        self.groups = {min(g["areas"]): g for g in self.groups.values()}
        for gid, g in self.groups.items():
            rs = [self.rooms[a] for a in g["areas"]]
            for r in rs:
                r["g"] = gid
            own = set().union(*(r["heat"] for r in rs))
            g["heaters"] = (own or set().union(*(r["floor"] for r in rs))) | set().union(*(r["ac"] for r in rs))
        for g in self.groups.values():
            # heating in a room next door reaches in: it never counts as this room's, but it isn't a pause either
            nb = {b for a in g["areas"] for b, ln in self.rooms[a]["room"]["links"].items() if b in self.rooms and b not in g["areas"] and ln["type"] != "shared_wall"}
            g["next"] = set() if any(not self.heaters[h]["ac"] for h in g["heaters"]) else {h for b in nb for h in self.rooms[b]["heat"] | self.rooms[b]["ac"]} - g["heaters"]

    def _openings(self, P: dict[str, Any]) -> None:
        """The doors and windows to outside with a sensor (TB8): never a shutter; and those the sun can come through."""
        plan = self.data.plans[P["id"]]
        for oid, o in (plan.get("openings") or {}).items():
            dr = o.get("dr") or {}
            side = [x for x in (o.get("a"), o.get("b")) if x in self.rooms]
            if not dr.get("outer") or not side or o.get("k") == "passage":
                continue
            sla = dr.get("sla") or o.get("sl") or {}
            panel, shut = [], []
            for c in o.get("c") or []:
                e, slot = c[0], sla.get(c[0]) or ""
                if slot.startswith("s") or c[1] == "shutter":
                    if not slot.startswith("c"):
                        shut.append(e)
                elif c[1] == "state" and slot[:1] in ("p", ""):
                    panel.append(e)
            into = (o.get("sw") or {}).get("into")
            room = into if into in side else next((x for x in side if self._inner(P, o, x)), side[0])
            self.openings[oid] = {"id": oid, "room": room, "k": o["k"], "mo": dr.get("mo") or o.get("mo"), "nm": o.get("nm"), "name": dr.get("dn") or "", "panel": panel, "shut": shut,
                                  "glass": o["k"] == "window" or (o["k"] == "door" and o.get("mt") == "glass"), "az": self._azimuth(plan, o, dr)}

    @staticmethod
    def _inner(P: dict[str, Any], o: dict[str, Any], a: str) -> bool:
        """Of two rooms at an outside door (a room and its balcony), the one the door belongs to: with more walls to
        other rooms."""
        links = {x: len(P["rooms"][x]["links"]) for x in (o.get("a"), o.get("b")) if x in P["rooms"]}
        return bool(links) and links.get(a, 0) == max(links.values())

    @staticmethod
    def _azimuth(plan: dict[str, Any], o: dict[str, Any], dr: dict[str, Any]) -> float | None:
        """Where the opening looks out to, ° from north; None without a north (the outside is out x (-uy, ux))."""
        if plan.get("north") is None or not dr.get("out"):
            return None
        dx, dy = (o["x2"] - o["x1"]) * (plan.get("width") or 100), (o["y2"] - o["y1"]) * (plan.get("height") or 100)
        nx, ny = -dy * dr["out"], dx * dr["out"]
        return (degrees(atan2(nx, -ny)) - float(plan["north"])) % 360


# ------------------------------------------------------------------ the watcher
class Thermal:
    """Keeps the lines and the stuck readings up to date."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, data: FloorplanData) -> None:
        self.hass, self.entry, self.data = hass, entry, data
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.thermal")
        # TB25: what each room was already read with (thermometers, heaters, openings); something new = read again
        self.seen: dict[str, set[str]] = {}
        self._filling = False
        self._failed = 0.0
        self.lines: list[dict[str, Any]] = []
        self.first: float | None = None  # the oldest time the lines cover
        self.done: float = 0.0
        self.since: dict[str, list[Any]] = {}  # reading: [value, since, has shown decimals, no data since]
        self.stuck: dict[str, dict[str, Any]] = {}
        self._start: dict[str, float] = {}  # a room's usual temperature when a pause starts, from the last history read
        self._lock = asyncio.Lock()  # one update at a time
        self._unsub: Callable[[], None] | None = None

    async def async_start(self) -> None:
        d = await self._store.async_load() or {}
        self.first, self.done = d.get("first"), d.get("done") or 0.0
        self.seen = {str(a): set(v) for a, v in (d.get("seen") or {}).items()}
        self.lines = [x for x in d.get("lines") or [] if isinstance(x, dict) and "r" in x]
        self.since = {k: v for k, v in (d.get("since") or {}).items() if isinstance(v, list) and len(v) == 4}
        self.data.thermal = self
        self._judge(notify=False)  # known from before: the cards have them from the first draw
        self.entry.async_on_unload(lambda: self._unsub and self._unsub())
        self.entry.async_on_unload(async_track_time_interval(self.hass, self._tick, timedelta(hours=1)))

        @callback
        def _go(_event: Event | None = None) -> None:
            self.entry.async_create_background_task(self.hass, self.async_update(), "device_floorplan thermal")

        if self.hass.is_running:
            _go()
        else:
            self.entry.async_on_unload(self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, _go))

    async def _tick(self, _now: datetime) -> None:
        await self.async_update()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: {"seen": {a: sorted(v) for a, v in self.seen.items()}, "first": self.first, "done": self.done, "lines": self.lines, "since": self.since}, 5)

    async def async_update(self) -> None:
        async with self._lock:
            try:
                await self._stuck_update()
                await self._lines_update()
                self._save()
            except Exception:
                self._failed = dt_util.utcnow().timestamp()
                _LOGGER.warning("Thermal behaviour could not be updated", exc_info=True)
            finally:
                self._filling = False

    def _outside_of(self, m: Model, a: str) -> str | None:
        return outside_source(self.hass, self.data, self.data.plans.get(m.rooms[m.rooms[a]["g"]]["P"]["id"]))["use"]

    def _setup(self, m: Model) -> dict[str, set[str]]:
        """The rooms that can have results, each with what they come from."""
        out: dict[str, set[str]] = {}
        for a, r in m.rooms.items():
            g = m.groups[r["g"]]
            doors = {str(e) for o in m.openings.values() if m.rooms[o["room"]]["g"] == r["g"] for e in o["panel"]}
            heat = {str(h) for h in g["heaters"] | g["next"]}
            if r["t"] and heat or doors:
                out[a] = {*map(str, r["t"]), *heat, *doors, f"outside {self._outside_of(m, a)}"}
        return out

    def _news(self, setup: dict[str, set[str]]) -> bool:
        return any(not v <= self.seen.get(a, set()) for a, v in setup.items())

    # -------------------------------------------------------------- history
    async def _read(self, eids: list[str], t0: float, t1: float, attrs: bool = False) -> dict[str, list[dict[str, Any]]]:
        """Home Assistant's history, one entity at a time (nothing large in memory), oldest first."""
        if "recorder" not in self.hass.config.components or not eids:
            return {}
        from homeassistant.components.recorder import get_instance, history

        a, b = dt_util.utc_from_timestamp(t0), dt_util.utc_from_timestamp(t1)
        out = {}
        for e in eids:
            res = await get_instance(self.hass).async_add_executor_job(
                lambda e=e: history.get_significant_states(self.hass, a, b, [e], None, True, not attrs, False, not attrs, True)
            )
            out[e] = res.get(e) or []
        return out

    def _nums(self, rows: list[dict[str, Any]], eid: str) -> list[tuple[float, float | None]]:
        st = self.hass.states.get(eid)
        unit = st.attributes.get("unit_of_measurement") if st else None
        clim = eid.startswith(("climate.", "weather."))
        out: list[tuple[float, float | None]] = []
        for r in rows:
            v: Any = r["s"]
            if clim:
                a = r.get("a") or {}
                v = None if v in DEAD else a.get("temperature" if eid.startswith("weather.") else "current_temperature")
            try:
                v = float(v)
                v = None if isnan(v) else v if clim else _conv(self.hass, v, unit)
            except (TypeError, ValueError):
                v = None
            if out and out[-1][1] == v:
                continue
            out.append((float(r["lu"]), v))
        # a short gap with a value on both sides: the last value goes on
        keep = [x for i, x in enumerate(out) if not (x[1] is None and 0 < i < len(out) - 1 and out[i + 1][0] - x[0] <= GAP)]
        return keep

    async def _load(self, m: Model, areas: set[str], t0: float, t1: float, out_eid: str | None) -> dict[str, Any]:
        """Everything the analysis of these rooms needs, for one stretch of time."""
        n = max(1, int((t1 - t0) // STEP) + 1)
        gids = {m.rooms[a]["g"] for a in areas}
        therm = sorted({e for a in areas for e in m.rooms[a]["t"]})
        rows = await self._read([e for e in therm if not e.startswith("climate.")], t0, t1)
        rows |= await self._read([e for e in therm if e.startswith("climate.")], t0, t1, attrs=True)
        nums = {e: self._nums(r, e) for e, r in rows.items()}
        # stuck is judged over the known time without a change, also from before this stretch
        for e, v in nums.items():
            k = self.since.get(e)
            if k and v and k[1] < t0 and v[0][1] is not None:
                v[0] = (k[1], v[0][1])
        grids = {e: grid(cut_stuck(v, t1), t0, n) for e, v in nums.items()}
        oser = Series(t0, [])
        if out_eid:
            o = await self._read([out_eid], t0, t1, attrs=out_eid.startswith("weather."))
            oser = Series(t0, [grid(self._nums(o.get(out_eid) or [], out_eid), t0, n)])
        hids = {h for g in gids for h in m.groups[g]["heaters"] | m.groups[g]["next"]}
        hrows = await self._read(sorted({m.heaters[h]["ent"] for h in hids}), t0, t1, attrs=True)
        act: dict[str, list[tuple[float, float, Any]]] = {}
        for h in hids:
            H = m.heaters[h]
            act[h] = spans([(float(r["lu"]), heat_state(r["s"], r.get("a") or {}, H["kind"], H["modes"])) for r in hrows.get(H["ent"]) or []], t0, t1) or [(t0, t1, None)]
        ops = [o for o in m.openings.values() if m.rooms[o["room"]]["g"] in gids]
        orows = await self._read(sorted({e for o in ops for e in o["panel"]}), t0, t1)
        cont = {e: spans([(float(r["lu"]), None if r["s"] in DEAD else r["s"] not in ("off", "closed")) for r in rr], t0, t1) for e, rr in orows.items()}
        groups = {}
        for gid in gids:
            g = m.groups[gid]
            src: dict[str, Any] = {}
            for h in sorted(g["heaters"]):
                if all(v is None for _, _, v in act[h]):
                    continue  # no data at all (a boiler switched off for the summer): it says nothing
                name = m.heaters[h]["src"]
                src[name if name not in src else f"{name}#{h[:6]}"] = act[h]
            mine = [o for o in ops if m.rooms[o["room"]]["g"] == gid]
            groups[gid] = {
                "areas": g["areas"], "src": src,
                "block": [(a, b) for h in g["next"] for a, b, v in act[h] if v in ("heat", "cool")],
                "open": [(a, b, o["id"]) for o in mine for e in o["panel"] for a, b, v in cont.get(e) or [] if v],
                # a sensor that had a state and lost it: not known, not used; one that never had any says nothing
                "dark": [(a, b) for o in mine for e in o["panel"] if any(v is not None for _, _, v in cont.get(e) or []) for a, b, v in cont[e] if v is None and a > t0],
            }
        rooms = {a: Series(t0, [grids[e] for e in m.rooms[a]["t"] if e in grids]) for a in areas if any(e in grids and any(v is not None for v in grids[e]) for e in m.rooms[a]["t"])}
        return {"rooms": rooms, "out": oser, "groups": groups, "ops": ops, "nums": nums}

    async def _lines_update(self) -> None:
        now = dt_util.utcnow().timestamp()
        m = Model(self.hass, self.data, set(self.stuck))
        setup = self._setup(m)
        # TB25: the first time, and when a room got something new (a thermometer, a heater, a door, another outside temperature): all the history
        news = self._news(setup)
        if news:
            self._filling = True
            self.done = 0.0
        full = not self.done or now - self.done > OVERLAP - 6 * 3600
        t0 = max(now - DAYS * 86400, self.done - OVERLAP) if full and self.done else now - (DAYS * 86400 if full else OVERLAP)
        by_out: dict[str | None, set[str]] = {}
        for a in setup:
            by_out.setdefault(self._outside_of(m, a), set()).add(a)
        fresh: list[dict[str, Any]] = []
        begin = now
        starts: dict[str, list[float]] = {}
        for o_eid, areas in by_out.items():
            d = await self._load(m, areas, t0, now, o_eid)
            got = await self.hass.async_add_executor_job(analyse, d["groups"], d["rooms"], d["out"], t0, now)
            fresh += got
            begin = min([begin, *(v[0][0] for v in d["nums"].values() if v)])
            for x in got:
                if x["k"] in ("d", "u"):
                    for a in x["r"]:
                        if (v := d["rooms"][a].mean(x["t"], x["t"] + 900)) is not None:
                            starts.setdefault(a, []).append(v)
        self._start.update({a: median(v) for a, v in starts.items()})
        # the last stretch again: whole runs replace what the update before saw of them; older lines stay
        begin = max(t0, begin)
        cut = begin + (0 if full and not self.done else 12 * 3600)
        # read again from the start: a room that can't be read now (its thermometer is stuck) keeps what it had
        old = [x for x in self.lines if (x["t"] < cut or news and not setup.keys() & x["r"].keys()) and x["t"] > now - KEEP * 86400]
        have = {(x["k"], x["g"], x["t"]) for x in old}
        self.lines = sorted(old + [x for x in fresh if x["t"] >= cut and (x["k"], x["g"], x["t"]) not in have], key=lambda x: x["t"])
        self.first = max(min(self.first or begin, begin), now - KEEP * 86400)
        self.done = now
        for a, v in setup.items():
            self.seen[a] = self.seen.get(a, set()) | v

    # -------------------------------------------------------------- stuck readings
    def _watched(self) -> list[str]:
        """The readings of every placed device whose value must move (never contacts, motion, smoke or leak)."""
        reg = er.async_get(self.hass)
        out: set[str] = set()
        for plan in self.data.plans.values():
            for key in plan.get("positions") or {}:
                ents = [key[7:]] if key.startswith("entity:") else [e.entity_id for e in er.async_entries_for_device(reg, key) if not e.disabled_by and not e.entity_category]
                for e in ents:
                    st = self.hass.states.get(e)
                    dc = str(st.attributes.get("device_class") or "") if st and e.startswith("sensor.") else ""
                    if STUCK_DC.match(dc) and not _CHIP.search(e):
                        out.add(e)
        return sorted(out)

    @staticmethod
    def _num(state: Any) -> float | None:
        try:
            v = float(state)
            return None if isnan(v) else v
        except (TypeError, ValueError):
            return None

    @callback
    def _moved(self, event: Event) -> None:
        st = event.data.get("new_state")
        if st is not None:
            self._note(event.data["entity_id"], st.state, st.last_updated.timestamp())

    def _note(self, eid: str, state: Any, t: float) -> None:
        v, k = self._num(state), self.since.get(eid)
        if v is None:
            if k and not k[3]:
                k[3] = t
            return
        away = bool(k and k[3] and t - k[3] > 3600)  # back after an hour offline: watched anew
        if k is None or k[0] != v or away:
            self.since[eid] = [v, t, bool(k and k[2]) or is_fine(v), None]
            if eid in self.stuck:
                self._judge()
        else:
            k[3] = None

    async def _stuck_update(self) -> None:
        eids, now = self._watched(), dt_util.utcnow().timestamp()
        self.since = {e: k for e, k in self.since.items() if e in set(eids)}
        for e in eids:
            st = self.hass.states.get(e)
            if e not in self.since and st and (v := self._num(st.state)) is not None:
                # new here: since when, from the history (a day is enough for a healthy one)
                since, fine = st.last_changed.timestamp(), is_fine(v)
                for days in (1, 10):
                    rows = (await self._read([e], now - days * 86400, now)).get(e) or []
                    vals = [(float(r["lu"]), x) for r in rows if (x := self._num(r["s"])) is not None]
                    fine = fine or any(is_fine(x) for _, x in vals)
                    i = len(vals)
                    while i and vals[i - 1][1] == v:
                        i -= 1
                    if i < len(vals):
                        since = min(since, vals[i][0])
                    if i:
                        break
                self.since[e] = [v, since, fine, None]
            elif st:
                self._note(e, st.state, now)
        if self._unsub:
            self._unsub()
        self._unsub = async_track_state_change_event(self.hass, eids, self._moved) if eids else None
        self._judge()

    def _judge(self, notify: bool = True) -> None:
        now = dt_util.utcnow().timestamp()
        out: dict[str, dict[str, Any]] = {}
        for e, (v, since, fine, dead) in self.since.items():
            st = self.hass.states.get(e)
            dc = st.attributes.get("device_class") if st else None
            if dead or v == 0 and dc != "temperature" or dc == "humidity" and v >= 100:
                continue
            if v == 0 and not fine and now - since >= STUCK_COARSE and now - since > 9 * 86400:
                continue  # always 0: not a reading
            if now - since >= (STUCK_FINE if fine else STUCK_COARSE):
                out[e] = {"v": v, "since": round(since)}
        if out != self.stuck:
            self.stuck = out
            if notify:
                for pid in self.data.plans:
                    async_dispatcher_send(self.hass, SIGNAL_PLAN_UPDATED, pid)

    # -------------------------------------------------------------- answers
    def _table(self, only: set[str] | None = None, span: tuple[float, float] | None = None) -> dict[str, dict[str, Any]]:
        step = _range_step(self.hass)
        now = dt_util.utcnow().timestamp()
        t0, t1 = span or (now - DAYS * 86400, now)
        acc: dict[str, dict[str, dict[Any, list[float]]]] = {}
        for x in self.lines:
            if not t0 <= x["t"] <= t1 or x["k"] == "o":
                continue
            key = int(floor(x["o"] / step) * step) if x["k"] in "du" else re.sub(r"#\w+", "", x["s"])
            for a, v in x["r"].items():
                if only is None or a in only:
                    acc.setdefault(a, {}).setdefault(x["k"], {}).setdefault(key, []).append(v)
        return {
            a: {k: [{"key": q, "n": len(v), "v": round(median(v), 2) if len(v) >= LEAST else None} for q, v in sorted(t.items(), key=lambda z: str(z[0]) if isinstance(z[0], str) else z[0])] for k, t in ks.items()}
            for a, ks in acc.items()
        }

    def _coarse(self, r: dict[str, Any]) -> bool:
        """TB21: only whole-degree thermometers: the result in whole degrees."""
        def whole(e: str) -> bool:
            k, st = self.since.get(e), self.hass.states.get(e)
            v = self._num(st.attributes.get("current_temperature") if st and e.startswith("climate.") else st.state if st else None)
            return not (k and k[2]) and (v is None or float(v).is_integer())

        return bool(r["t"]) and all(whole(e) for e in r["t"])

    def _span(self) -> int:
        now = dt_util.utcnow().timestamp()
        return min(DAYS, max(1, round((now - self.first) / 86400))) if self.first else 0

    def _common(self, plan: dict[str, Any] | None) -> dict[str, Any]:
        f = self.hass.config.units.temperature_unit == UnitOfTemperature.FAHRENHEIT
        return {
            "busy": self._filling, "days": self._span(), "step": _range_step(self.hass), "least": LEAST,
            "unit": self.hass.config.units.temperature_unit, "outside": outside_source(self.hass, self.data, plan),
            "scale": {"d": 7 if f else 4, "w": 9 if f else 5, "c": 9 if f else 5, "u": 7 if f else 4},
        }

    @callback
    def plan_view(self, plan_id: str) -> dict[str, Any]:
        """TB13: every room of a plan with its results; an open room without a thermometer takes those of the open rooms
        next to it (TB20)."""
        m = Model(self.hass, self.data, set(self.stuck))
        setup = self._setup(m)
        if not self._filling and self._news(setup) and dt_util.utcnow().timestamp() - self._failed > 600:  # just set up in the Editor: not waiting for the hourly update
            self._filling = True
            self.entry.async_create_background_task(self.hass, self.async_update(), "device_floorplan thermal")
        table = self._table()
        rooms: dict[str, Any] = {}
        for a in m.plan_rooms.get(plan_id, []):
            res = self._res(m, table, a)
            rooms[a] = {"name": m.rooms[a]["name"], "coarse": self._coarse(m.rooms[a]), "can": a in setup or bool(res), **(res or {})}
        return {**self._common(self.data.plans.get(plan_id)), "rooms": rooms}

    def _res(self, m: Model, table: dict[str, dict[str, Any]], a: str) -> dict[str, Any] | None:
        """A room's results; an open room without a thermometer takes those of the open rooms next to it."""
        res = table.get(a)
        if not res and not m.rooms[a]["t"]:
            src = [b for b in m.near[a] if b in table] or [b for b in m.groups[m.rooms[a]["g"]]["areas"] if b in table]
            res = self._merge([table[b] for b in src])
        return res

    @callback
    def facts(self, month: str | None = None, shared: Callable[[list[str]], bool] | None = None) -> dict[str, Any]:
        """TB27: the results in plain words for an AI assistant, per area; month (YYYY-MM): that month instead of the
        latest 30 days. shared: whether one of these thermometers may be used for the one asking."""
        m = Model(self.hass, self.data, set(self.stuck))
        unit, step = self.hass.config.units.temperature_unit, _range_step(self.hass)
        local = [dt_util.as_local(dt_util.utc_from_timestamp(x["t"])) for x in self.lines]
        months = sorted({f"{d:%Y-%m}" for d in local})
        out: dict[str, Any] = {"period": f"the last {self._span()} days", "months_available": months, "rooms": {}}
        span = None
        if month:
            if month not in months:
                return {"error": f"No thermal results for {month}.", "months_available": months}
            d0 = dt_util.start_of_local_day(dt_util.parse_date(f"{month}-01") or dt_util.now().date())
            span = (d0.timestamp(), dt_util.start_of_local_day((d0 + timedelta(days=32)).date().replace(day=1)).timestamp() - 1)
            out["period"] = month
        table = self._table(span=span)
        t0 = span[0] if span else dt_util.utcnow().timestamp() - DAYS * 86400
        names = {"central": "central heating", "ac": "AC"}
        for a, r in m.rooms.items():
            therms = r["t"] or [e for b in m.near[a] or m.groups[r["g"]]["areas"] for e in m.rooms[b]["t"]]
            if shared and not shared([*therms, *r["stuck"]]):
                continue  # none of its thermometers is for this assistant, or none is known any more
            f: dict[str, Any] = {}
            for k, key, hours in (("d", "cools_without_heating", 2), ("w", "warms_with_heating", 1), ("c", "cools_with_ac", 1), ("u", "warms_without_ac", 2)):
                rows = []
                for q in (self._res(m, table, a) or {}).get(k, []):
                    if q["v"] is None:
                        continue
                    row = {"change": f"{q['v']:+.1f} {unit} in {hours} hour{'s' if hours > 1 else ''}", "measurements": q["n"]}
                    if k in "du":
                        row = {"outside": f"{q['key']} to {q['key'] + step} {unit}", **row}
                    else:
                        row = {"by": " + ".join(names.get(s, s.removeprefix("n:")) for s in str(q["key"]).split("+")), **row}
                    rows.append(row)
                if rows:
                    f[key] = rows
            opens = [
                {"when": f"{dt_util.as_local(dt_util.utc_from_timestamp(x['t'])):%Y-%m-%d %H:%M}", "open_minutes": round((x["e"] - x["t"]) / 60), "change": f"{x['r'][a]:+.1f} {unit}"}
                for x in self.lines if x["k"] == "o" and a in x["r"] and x["r"][a] <= -0.05 and t0 <= x["t"] <= (span[1] if span else x["t"])
            ][-3:]
            if opens:
                f["door_or_window_open"] = opens
            if f:
                out["rooms"][a] = f
        return out

    @staticmethod
    def _merge(ts: list[dict[str, Any]]) -> dict[str, Any]:
        out: dict[str, dict[Any, list[dict[str, Any]]]] = {}
        for t in ts:
            for k, rows in t.items():
                for q in rows:
                    out.setdefault(k, {}).setdefault(q["key"], []).append(q)
        res = {}
        for k, qs in out.items():
            rows = []
            for key, v in qs.items():
                vals = [q["v"] for q in v if q["v"] is not None]
                rows.append({"key": key, "n": max(q["n"] for q in v), "v": round(sum(vals) / len(vals), 2) if vals else None})
            res[k] = rows
        return res

    def _opening(self, m: Model, oid: str) -> dict[str, Any]:
        o = m.openings.get(oid) or {}
        return {"k": o.get("k"), "mo": o.get("mo"), "nm": o.get("nm"), "name": o.get("name") or "", "room": o.get("room")}

    async def room_view(self, area_id: str, day: str | None) -> dict[str, Any] | None:
        """TB11: the room profile: one day from Home Assistant's history, and the results."""
        m = Model(self.hass, self.data, set(self.stuck))
        r = m.rooms.get(area_id)
        if r is None:
            return None
        plan = self.data.plans.get(r["P"]["id"])
        base = self._common(plan)
        today = dt_util.now().date()
        d0 = dt_util.parse_date(day or "") or today
        keep = 10
        if "recorder" in self.hass.config.components:
            from homeassistant.components.recorder import get_instance

            keep = getattr(get_instance(self.hass), "keep_days", None) or 10
        oldest = today - timedelta(days=max(1, min(keep, DAYS)) - 1)
        d0 = min(max(d0, oldest), today)
        a = dt_util.start_of_local_day(d0).timestamp()
        b = dt_util.start_of_local_day(d0 + timedelta(days=1)).timestamp()
        end = min(b, dt_util.utcnow().timestamp())
        borrowed = not r["t"] and not r["stuck"]
        areas = {area_id} if r["t"] else {x for x in m.near[area_id] or m.groups[r["g"]]["areas"] if m.rooms[x]["t"]}
        d = await self._load(m, areas or {area_id}, a, end, base["outside"]["use"])
        n = max(1, int((end - a) // STEP))
        ser = [d["rooms"][x] for x in areas if x in d["rooms"]]

        def val(k: int) -> float | None:
            v = [x for s in ser if (x := s.value(k)) is not None]
            return sum(v) / len(v) if v else None

        pts = lambda f: [[k * STEP, round(v, 2)] for k in range(0, n, 2) if (v := f(k)) is not None]
        g = d["groups"].get(r["g"], {"src": {}, "open": [], "dark": []})
        rel = lambda sp: [[round(x - a), round(y - a)] for x, y in sp]
        heat = {k: [(x, y) for x, y, v in sp if v == "heat"] for k, sp in g["src"].items()}
        cool = {k: [(x, y) for x, y, v in sp if v == "cool"] for k, sp in g["src"].items()}
        gaps = {k: [(x, y) for x, y, v in sp if v is None] for k, sp in g["src"].items()}
        opened = [(x, y, i) for x, y, i in g["open"] if y - x >= 60]
        table = self._table()
        res = table.get(area_id) or (self._merge([table[x] for x in areas if x in table]) if borrowed else {})
        opens = [{"t": x["t"], "e": x["e"], "v": x["r"][k], "o": x["o"]} for x in reversed(self.lines) if x["k"] == "o" and x["t"] > dt_util.utcnow().timestamp() - DAYS * 86400 for k in [area_id if area_id in x["r"] else next((q for q in areas if q in x["r"]), None)] if k and x["r"][k] <= -0.05][:3]
        stuck = {e: self.stuck[e] for e in r["stuck"] if e in self.stuck}
        ts = [(e, self.hass.states.get(e)) for e in [*r["t"], *r["stuck"]]]
        now_v = [v for e, st in ts if st and e not in stuck and (v := self._num(st.attributes.get("current_temperature") if e.startswith("climate.") else st.state)) is not None]
        now_v = now_v or ([v for s in ser if (v := s.value(n - 1)) is not None] if borrowed and d0 == today else [])
        return {
            **base,
            "area": area_id, "name": r["name"], "day": d0.isoformat(), "oldest": oldest.isoformat(), "today": today.isoformat(), "len": round(b - a),
            "now": round(sum(now_v) / len(now_v), 1) if now_v else None, "coarse": self._coarse(r),
            "room": pts(val), "out": pts(d["out"].value) if d["out"].grids else [],
            "heat": [{"src": k, "on": rel(v), "gap": rel(gaps[k])} for k, v in heat.items() if v or k != "ac"],
            "cool": [{"src": k, "on": rel(v), "gap": rel(gaps[k])} for k, v in cool.items() if v],
            "sun": rel(await self._sun(m, areas | {area_id}, d["ops"], a, end)),
            "open": rel(union([(x, y) for x, y, _ in opened])), "opened": [self._opening(m, i) for i in sorted({i for _, _, i in opened})],
            "has_openings": any(o["panel"] for o in d["ops"]),
            "insight": self._day_insight(m, heat, cool, opened) or self._room_insight(m, area_id, table),
            "res": res, "opens": opens,
            "bad": [{"name": _device_name(self.hass, e) or (st.name if st else e), "stuck": stuck.get(e), "since": st.last_changed.timestamp() if st else None} for e, st in ts if e in stuck or st is None or st.state in DEAD],
        }

    def _day_insight(self, m: Model, heat: dict[str, list[Span]], cool: dict[str, list[Span]], opened: list[tuple[float, float, str]]) -> dict[str, Any] | None:
        """TB10 (1) and (2): the heating, or the cooling, ran while something to outside was open; at least 10 min."""
        for k, runs in (("heat_open", heat), ("cool_open", cool)):
            on = union([s for v in runs.values() for s in v])
            best: tuple[float, str] | None = None
            for i in {i for _, _, i in opened}:
                t = sum(overlap(on, x, y) for x, y in union([(x, y) for x, y, j in opened if j == i]))
                if t >= 600 and (best is None or t > best[0]):
                    best = (t, i)
            if best:
                return {"k": k, "min": round(best[0] / 60), "op": self._opening(m, best[1])}
        return None

    def _room_insight(self, m: Model, area_id: str, table: dict[str, dict[str, Any]]) -> dict[str, Any] | None:
        """TB10 (3) and (4): clearly the fastest or slowest to cool down of the rooms that can be compared: the same
        outside range, similar temperatures at the start, at least 3 of them."""
        mine, t0 = table.get(area_id, {}).get("d") or [], self._start.get(area_id)
        q = max((x for x in mine if x["v"] is not None), key=lambda x: x["n"], default=None)
        if q is None or t0 is None:
            return None
        tol = 5 if self.hass.config.units.temperature_unit == UnitOfTemperature.FAHRENHEIT else 3
        rest = []
        for a, t in table.items():
            v = next((x["v"] for x in t.get("d") or [] if x["key"] == q["key"]), None)
            if a != area_id and a in m.rooms and m.rooms[a]["g"] != m.rooms[area_id]["g"] and v is not None and abs(self._start.get(a, 1e9) - t0) <= tol:
                rest.append(-v)
        me = -q["v"]
        if len(rest) < 2 or me <= 0:
            return None
        if me >= max(rest) * 1.5 and me - max(rest) >= 0.3:
            return {"k": "fast"}
        if me * 1.5 <= min(rest) and min(rest) - me >= 0.3:
            return {"k": "slow"}
        return None

    async def _sun(self, m: Model, areas: set[str], ops: list[dict[str, Any]], a: float, b: float) -> list[Span]:
        """When the sun shone in: as the plan's own sunlight (the sun on the window's side, clear enough weather), and
        not while its shutter was closed."""
        wins = [o for o in m.openings.values() if o["room"] in areas and o["glass"] and o["az"] is not None]
        if not wins:
            return []
        from astral import LocationInfo
        from astral.sun import azimuth, elevation

        obs = LocationInfo("", "", "UTC", self.hass.config.latitude, self.hass.config.longitude).observer
        shut_e = sorted({e for o in wins for e in o["shut"]})
        rows = await self._read([e for e in shut_e if not e.startswith("cover.")], a, b)
        rows |= await self._read([e for e in shut_e if e.startswith("cover.")], a, b, attrs=True)
        shut = {e: [(x, y) for x, y, v in spans([(float(r["lu"]), None if r["s"] in DEAD else r["s"] in ("off", "closed") or (r.get("a") or {}).get("current_position") == 0) for r in rr], a, b) if v] for e, rr in rows.items()}
        wx = next(iter(sorted(self.hass.states.async_entity_ids("weather"))), None)
        clear = None
        if wx:
            w = (await self._read([wx], a, b)).get(wx) or []
            clear = [(x, y) for x, y, v in spans([(float(r["lu"]), None if r["s"] in DEAD else r["s"] in _WX) for r in w], a, b) if v is not False]

        def work() -> list[Span]:
            out: list[Span] = []
            t = a
            while t < b:
                when = dt_util.utc_from_timestamp(t + 300)
                e = elevation(obs, when)
                if e > 0.5:
                    az = azimuth(obs, when)
                    for o in wins:
                        if cos(radians(az - o["az"])) * cos(radians(e)) > 0.05 and not any(overlap(shut.get(s) or [], t, t + 600) > 300 for s in o["shut"]) and (clear is None or overlap(clear, t, t + 600) > 300):
                            out.append((t, min(b, t + 600)))
                            break
                t += 600
            return [s for s in union(out) if s[1] - s[0] >= 1200]

        return await self.hass.async_add_executor_job(work)

    # -------------------------------------------------------------- backup
    def export(self, areas: list[str]) -> list[dict[str, Any]]:
        return [x for x in self.lines if any(a in areas for a in x["r"])]

    @callback
    def restore(self, lines: list[Any]) -> int:
        """Lines of a backup that are not here yet (checked as plain numbers); older than two years are left out."""
        now, have, n = dt_util.utcnow().timestamp(), {(x["k"], x["g"], x["t"]) for x in self.lines}, 0
        for x in lines[:30000]:
            try:
                y = {"k": str(x["k"]), "t": int(x["t"]), "e": int(x["e"]), "g": str(x["g"])[:64], "o": None if x.get("o") is None else float(x["o"]), "r": {str(a)[:64]: float(v) for a, v in x["r"].items()}}
                if x["k"] in ("w", "c"):
                    y["s"] = str(x["s"])[:120]
                if x["k"] == "o":
                    y["n"] = [str(i)[:64] for i in x.get("n") or []][:20]
            except (KeyError, TypeError, ValueError, AttributeError):
                continue
            if y["k"] not in "wcduo" or (y["k"] in "du" and y["o"] is None) or not now - KEEP * 86400 < y["t"] < now or (y["k"], y["g"], y["t"]) in have:
                continue
            self.lines.append(y)
            n += 1
        if n:
            self.lines.sort(key=lambda x: x["t"])
            self.first = min(self.first or now, self.lines[0]["t"])
            self._save()
        return n
