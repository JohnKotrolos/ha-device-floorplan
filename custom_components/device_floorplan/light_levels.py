"""Light levels for AI assistants (TB27).

The card works the levels out (walls, openings, every lamp's reach: 04v-lightlevels.js); the integration can't. So the
card of an administrator leaves the result here, once per floor and again only when the floor's lamps, rooms or openings
change: what each lamp alone gives each room, and each room's darkest spot. Light adds up, so the level of the lights
that are on now follows from the lamps' states, without a dashboard open. Estimates, never lux (CD5).
"""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.core import HomeAssistant, State
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .spatial import Home

_ID = vol.All(str, vol.Length(max=255))
_POS = vol.All(vol.Coerce(float), vol.Range(min=0, max=100))
_LX = vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))
SCHEMA = vol.Schema(
    {
        vol.Required("lamps"): vol.All([{vol.Required("id"): _ID, vol.Required("ents"): vol.All([_ID], vol.Length(max=50)), vol.Required("lm"): _LX, vol.Required("rooms"): {_ID: _LX}}], vol.Length(max=500)),
        vol.Required("rooms"): vol.All({_ID: vol.Any(None, {vol.Required("x"): _POS, vol.Required("y"): _POS, vol.Required("lm"): _LX})}, vol.Length(max=200)),
    }
)


def _word(lx: float) -> str:
    """The card's scale (LL_WORDS)."""
    return "dark" if lx < 50 else "moderate" if lx < 200 else "bright"


def _on(st: State | None) -> float:
    """How much of its light a lamp gives now: 0 off, 1 full."""
    if st is None or st.state != "on":
        return 0.0
    b = st.attributes.get("brightness")
    return max(0.05, b / 255) if isinstance(b, (int, float)) else 1.0


class LightLevels:
    """The kept results, per plan."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.light_levels")
        self.plans: dict[str, Any] = {}

    async def async_load(self) -> None:
        self.plans = await self._store.async_load() or {}

    def wants(self, plan_id: str, sig: str) -> bool:
        return (self.plans.get(plan_id) or {}).get("sig") != sig

    def put(self, plan_id: str, sig: str, levels: dict[str, Any], known: set[str]) -> None:
        self.plans = {p: v for p, v in self.plans.items() if p in known}
        self.plans[plan_id] = {"sig": sig, **levels}
        self._store.async_delay_save(lambda: self.plans, 5)

    def facts(self, home: Home) -> dict[str, Any]:
        """Per area: the level with every light on at night, with the lights that are on now, and the darkest spot."""
        out: dict[str, Any] = {}
        for P in home.plans:
            if (d := self.plans.get(P["id"])) is None:
                continue
            # a bond is "bond:<id>" on the card, and its first member here
            placed = {k: s for s in home.spots if s["plan"] is P for k in (s["key"], f"bond:{s.get('bond')}")}
            seen = [(ln, s) for ln in d["lamps"] if home.exposed is None or home.exposed(ln["ents"]) for s in [placed.get(ln["id"])]]
            for aid, spot in d["rooms"].items():
                room = P["rooms"].get(aid)
                if room is None or not any(r is room for r in home.rooms.get(aid, [])):
                    continue
                every = sum(ln["rooms"].get(aid, 0) for ln in d["lamps"])
                now = sum(ln["rooms"].get(aid, 0) * sum(_on(self.hass.states.get(e)) for e in ln["ents"]) / (len(ln["ents"]) or 1) for ln, _ in seen)
                mine = [(ln, s) for ln, s in seen if s and s["room"] == aid]
                f: dict[str, Any] = {"with_all_lights_on_at_night": _word(every), "with_the_lights_on_now": _word(now)}
                if any(ln["rooms"].get(aid) and not any(ln is x for x, _ in seen) for ln in d["lamps"]):
                    del f["with_the_lights_on_now"]
                    f["note"] = "Some lights here are not exposed to this assistant, so the level now is not known."
                if mine:
                    f["lights"] = [{"name": s["name"], "approx_lumens": int(round(ln["lm"], -1 if ln["lm"] < 1000 else -2)), "on": any(_on(self.hass.states.get(e)) for e in ln["ents"])} for ln, s in mine]
                elif "note" not in f and not any((s := placed.get(ln["id"])) and s["room"] == aid for ln in d["lamps"]):
                    f["note"] = "No light is placed in this room on the floorplan."
                if spot:
                    at = P["to"](spot["x"], spot["y"])
                    fake = {"plan": P, "room": aid, "at": at, "entities": []}
                    f["darkest_spot"] = {"where": home._spot_place(fake), "a_ceiling_light_there_of_about_lumens": int(round(spot["lm"], -2))}
                out[aid] = f
        return out

    def sensors(self, home: Home) -> dict[str, list[dict[str, Any]]]:
        """Real light sensors, per area: the only place with lux."""
        out: dict[str, list[dict[str, Any]]] = {}
        for s in home.spots:
            if not s["room"] or not home.visible(s):
                continue
            for e in s["entities"]:
                st = self.hass.states.get(e)
                if e.startswith("sensor.") and home._dc(e) == "illuminance" and st and st.state not in ("unknown", "unavailable"):
                    out.setdefault(s["room"], []).append({"name": s["name"], "reading": f"{st.state} {st.attributes.get('unit_of_measurement') or 'lx'}", "updated": f"{dt_util.as_local(st.last_updated):%H:%M}"})
        return out
