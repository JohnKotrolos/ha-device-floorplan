"""0.14.9.43: people's positions from Sextant (davidcoulson/sextant), on our plans.

Sextant places people and their things in metres on its own floor plans. We ask it with its own service
``sextant.get_map`` (called by the integration itself, so every Home Assistant user can see the positions),
match each Sextant floor to our plans by Home Assistant floor, and fit how its metres sit on our picture from
the rooms both know (the same HA area): scale, turn and shift, least squares. No calibration to set.
"""

from __future__ import annotations

import math
import time
from typing import Any
from urllib.parse import quote

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import PANEL_URL_PATH
from .store import FloorplanData
from .texts import text

CACHE_S = 3.0  # Sextant's positioning cycle is a few seconds
_cache: dict[str, Any] = {"at": 0.0, "out": None}


def _centroid(pts: list[list[float]]) -> tuple[float, float] | None:
    """The centre of a polygon (the average of its corners for a degenerate one)."""
    if not pts or len(pts) < 3:
        return None
    a = cx = cy = 0.0
    for i, (x0, y0) in enumerate(pts):
        x1, y1 = pts[(i + 1) % len(pts)]
        c = x0 * y1 - x1 * y0
        a += c
        cx += (x0 + x1) * c
        cy += (y0 + y1) * c
    if abs(a) < 1e-9:
        return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    return cx / (3 * a), cy / (3 * a)


def fit(pairs: list[tuple[tuple[float, float], tuple[float, float]]]) -> dict[str, float] | None:
    """The similarity (scale, turn, shift) that takes the first points of the pairs onto the second, least
    squares; None with fewer than two pairs. ``err``: the average distance left, in the target's units."""
    if len(pairs) < 2:
        return None
    n = len(pairs)
    mx = sum(p[0][0] for p in pairs) / n
    my = sum(p[0][1] for p in pairs) / n
    nx = sum(p[1][0] for p in pairs) / n
    ny = sum(p[1][1] for p in pairs) / n
    sxx = sxy = ss = 0.0
    for (x, y), (u, v) in pairs:
        a, b, c, d = x - mx, y - my, u - nx, v - ny
        sxx += a * c + b * d
        sxy += a * d - b * c
        ss += a * a + b * b
    if ss < 1e-12:
        return None
    k = math.hypot(sxx, sxy) / ss
    th = math.atan2(sxy, sxx)
    cos, sin = k * math.cos(th), k * math.sin(th)
    t = {"a": cos, "b": -sin, "c": sin, "d": cos, "tx": nx - (cos * mx - sin * my), "ty": ny - (sin * mx + cos * my)}
    t["err"] = sum(math.hypot(*_sub(apply(t, *p[0]), p[1])) for p in pairs) / n
    return t


def _sub(p: tuple[float, float], q: tuple[float, float]) -> tuple[float, float]:
    return p[0] - q[0], p[1] - q[1]


def apply(t: dict[str, float], x: float, y: float) -> tuple[float, float]:
    return t["a"] * x + t["b"] * y + t["tx"], t["c"] * x + t["d"] * y + t["ty"]


def _plan_fit(plan: dict[str, Any], floor: dict[str, Any]) -> dict[str, Any] | None:
    """How a Sextant floor (metres) sits on one of our plans (picture pixels), from the rooms both have."""
    w, h = plan.get("width") or 0, plan.get("height") or 0
    if not w or not h:
        return None
    anchors = plan.get("anchors") or {}
    shapes = plan.get("shapes") or {}
    pairs = []
    for room in floor.get("rooms") or []:
        aid = room.get("area_id")
        if not aid or aid not in anchors:
            continue
        src = _centroid(room.get("outline_m") or []) or tuple(room.get("centre_m") or ())
        if len(src) != 2:
            continue
        shp = shapes.get(aid)
        dst = _centroid([[p[0] * w / 100, p[1] * h / 100] for p in shp]) if shp else None
        if dst is None:
            dst = (anchors[aid]["x"] * w / 100, anchors[aid]["y"] * h / 100)
        pairs.append((src, dst))
    t = fit(pairs)
    if t is None:
        return None
    return {**t, "n": len(pairs), "w": w, "h": h}


async def sextant_positions(hass: HomeAssistant, data: FloorplanData) -> dict[str, Any]:
    """Where Sextant has people and things, on our plans: ``things`` {key: {name, plan, x, y (%), area, conf,
    presence, heard}}, ``people`` {person entity: thing key that places them}; ``available`` False without
    Sextant. Cached for a few seconds (one call to Sextant for every card)."""
    if not hass.services.has_service("sextant", "get_map"):
        return {"available": False}
    now = time.monotonic()
    if _cache["out"] is not None and now - _cache["at"] < CACHE_S:
        return _cache["out"]
    try:
        res = await hass.services.async_call("sextant", "get_map", {}, blocking=True, return_response=True)
    except Exception as err:  # noqa: BLE001 - Sextant refuses (no layout yet, an update in progress)
        out = {"available": True, "error": str(err) or type(err).__name__, "things": {}, "people": {}}
        _cache.update(at=now, out=out)
        return out
    res = res or {}
    fits: dict[str, list[tuple[dict[str, Any], dict[str, Any]]]] = {}
    for fl in res.get("floors") or []:
        if not fl.get("scaled"):
            continue
        plans = [p for p in data.plans.values() if fl.get("floor_id") and p.get("floor_id") == fl.get("floor_id") and not p.get("site")]
        for p in plans:
            f = _plan_fit(p, fl)
            if f is not None:
                fits.setdefault(fl["name"], []).append((p, f))
    things: dict[str, Any] = {}
    for t in res.get("things") or []:
        key = t.get("key")
        if not key:
            continue
        row = {"name": t.get("name") or key, "room": t.get("room"), "conf": t.get("confidence"), "presence": t.get("presence"), "heard": t.get("last_heard")}
        area = next((r.get("area_id") for fl in res.get("floors") or [] if fl.get("name") == t.get("floor") for r in fl.get("rooms") or [] if r.get("name") == t.get("room")), None)
        if area:
            row["area"] = area
        x, y = t.get("x_m"), t.get("y_m")
        best = None
        for p, f in fits.get(t.get("floor") or "", []):
            if area and area not in (p.get("anchors") or {}):
                continue
            if best is None or f["err"] < best[1]["err"]:
                best = (p, f)
        if best is not None:
            row["plan"] = best[0]["id"]
            if isinstance(x, (int, float)) and isinstance(y, (int, float)):
                px, py = apply(best[1], x, y)
                row["x"] = round(px * 100 / best[1]["w"], 2)
                row["y"] = round(py * 100 / best[1]["h"], 2)
        things[key] = row
    people = {p["person"]: p.get("via") for p in res.get("people") or [] if p.get("person")}
    out = {"available": True, "things": things, "people": people, "fits": {p["id"]: {"rooms": f["n"], "err_px": round(f["err"], 1)} for lst in fits.values() for p, f in lst}}
    _cache.update(at=now, out=out)
    return out


# Send to Sextant (0.15.11, SPEC-SEXTANT-SYNC): Sextant's own import (sextant.import_layout, Sextant 2026.12.8.1+).
# One small store in Home Assistant with
#  - backup: Sextant's whole layout as it was before our last send (plan, floor, at, layout) + the "sent" state of that
#    floor before it, so "Undo last send" puts both back;
#  - sent: per plan, what we last sent (v 2: rooms by HA area, pins by name, proxies by MAC, in the plan picture's
#    pixels), so a list whose items didn't change is left out of the next import (a sent list replaces DF's items of
#    that kind in Sextant; one left out isn't touched).
_SYNC_KEY = "device_floorplan.sextant_sync"


def _sync_store(hass: HomeAssistant) -> Store:
    return Store(hass, 1, _SYNC_KEY)


async def sync_get(hass: HomeAssistant) -> dict[str, Any]:
    got = await _sync_store(hass).async_load()
    return got if isinstance(got, dict) else {"backup": None, "sent": {}}


async def sync_set(hass: HomeAssistant, backup: Any = ..., sent: dict[str, Any] | None = None) -> None:
    """Replace the backup (None clears it; ... leaves it) and merge per-plan sent states (a None value removes one)."""
    cur = await sync_get(hass)
    if backup is not ...:
        cur["backup"] = backup
    all_sent = cur.setdefault("sent", {})
    for plan_id, state in (sent or {}).items():
        if state is None:
            all_sent.pop(plan_id, None)
        else:
            all_sent[plan_id] = state
    await _sync_store(hass).async_save(cur)


SOURCE = "device_floorplan"
IMPORT_DIR = "device_floorplan/sextant"  # under config/www, i.e. /local/device_floorplan/sextant/


def _write_if_changed(path: Any, blob: bytes) -> None:
    """Write the file only when its bytes changed (Sextant copies the picture in only when it changes)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file() and path.read_bytes() == blob:
        return
    path.write_bytes(blob)


async def import_floor(hass: HomeAssistant, data: FloorplanData, plan_id: str, floor: dict[str, Any], dry_run: bool, picture: bool = False) -> dict[str, Any]:
    """One floor through Sextant's import: the plan's own picture goes under /local/ (Sextant takes it as the floor's
    plan; coordinates are that picture's pixels at ``scale``), then sextant.import_layout with source
    device_floorplan. Returns Sextant's report (created / updated / removed / skipped per floor and kind, confined,
    orphaned_spots, lost, version)."""
    from pathlib import Path

    plan = data.plans.get(plan_id)
    if plan is None:
        raise ValueError(f"Unknown plan {plan_id}")
    if not hass.services.has_service("sextant", "import_layout"):
        raise ValueError("Sextant 2026.12.8.1 or newer is needed (sextant.import_layout)")
    floor = dict(floor)
    def _source() -> tuple[bytes, str] | None:
        """The plan picture's bytes and file suffix (as read_image picks it: HA's www copy, its backup, DF's own)."""
        cands = []
        if plan.get("image_external"):
            if (www := data.www_path(plan["image_external"])) is not None:
                cands.append(www)
            if plan.get("image_backup"):
                cands.append(data.images_path / plan["image_backup"])
        elif plan.get("image"):
            cands.append(data.images_path / plan["image"])
        for path in cands:
            if path.is_file():
                return path.read_bytes(), (path.suffix.lower().lstrip(".") or "png")
        return None

    img = await hass.async_add_executor_job(_source) if picture else None   # only with option 1 (John 23-24 Dec)
    if img is not None:
        blob, ext = img
        name = f"{plan_id}.{'jpg' if ext == 'jpeg' else ext}"
        # Written for a dry run too: Sextant may check that the picture exists (DF's own folder; same bytes = no write).
        target = Path(hass.config.path("www")) / IMPORT_DIR / name
        await hass.async_add_executor_job(_write_if_changed, target, blob)
        floor["image"] = f"/local/{IMPORT_DIR}/{name}"
    res = await hass.services.async_call(
        "sextant",
        "import_layout",
        {"source": SOURCE, "dry_run": dry_run, "floors": [floor]},
        blocking=True,
        return_response=True,
    )
    return res or {}


# ---------------------------------------------------------------------------------------------- sync settings (0.16.10)
# SPEC-SEXTANT-SYNC, decisions 23 Dec: per floor and per kind one direction ("off", "df": DF → Sextant, "sx": Sextant →
# DF) and when ("auto": False = only when the user presses Sync). A kind set to Sextant → DF, automatically, follows
# Sextant in the background, DF open or not (Sextant's sextant_layout_changed, and once after HA starts). Only proxies
# can follow Sextant automatically in the first version; the rest is the user's choice in the Sync screen.
KINDS = ("picture", "rooms", "anchors", "proxies")
DEFAULT_KIND = {"dir": "df", "auto": False}
PROXY_MOVE_M = 0.05  # a proxy moved less than this in Sextant stays where it is in DF (rounding on either side)


def settings_of(state: dict[str, Any], plan_id: str) -> dict[str, dict[str, Any]]:
    """A floor's ongoing sync per kind (SPEC-SEXTANT-SYNC, screen B of 21:32): after the initial sync only the
    Bluetooth proxies are kept in step, and only when the user switched it on ("keep"), in "pdir" ("sx" / "df"),
    manually or automatically ("auto"). Nothing else is ever synced again. No connection: DF → Sextant, manually
    (what a plain send does)."""
    c = ((state.get("settings") or {}).get(plan_id)) or {}
    off = {"dir": "off", "auto": False}
    if not c.get("mode"):
        return {kind: dict(DEFAULT_KIND) for kind in KINDS}
    prox = {"dir": "df" if c.get("pdir") == "df" else "sx", "auto": bool(c.get("auto"))} if c.get("keep") else dict(off)
    return {"picture": dict(off), "rooms": dict(off), "anchors": dict(off), "proxies": prox}


async def sync_update(hass: HomeAssistant, **parts: Any) -> dict[str, Any]:
    """Merge settings / last / names / dfbackup (a floor's backup before it took Sextant's floorplan) per plan into the sync store (a None value removes a plan's entry)."""
    cur = await sync_get(hass)
    for key in ("settings", "last", "names", "dfbackup", "agreed", "waiting", "hist"):
        for plan_id, v in (parts.get(key) or {}).items():
            box = cur.setdefault(key, {})
            if v is None:
                box.pop(plan_id, None)
            else:
                box[plan_id] = v
    await _sync_store(hass).async_save(cur)
    return cur


def _slug(text: Any) -> str:
    return "".join(c if c.isalnum() else "_" for c in str(text or "").lower()).strip("_")


def _proxy_device(hass: HomeAssistant, plan: dict[str, Any], name: str, names: dict[str, str]) -> str | None:
    """The placed DF device that is Sextant's proxy ``name`` (its receiver slug): the DF device the Editor chose for
    that slug (``names``: slug → device id; older entries hold a MAC), else by its slugged device name. When several
    placed devices fit (one board as ESPHome and as a FRITZ!Box tracker), a confirmed place wins over an approximate one
    (John 24 Dec 02:32)."""
    from homeassistant.helpers import device_registry as dr

    reg = dr.async_get(hass)
    placed = plan.get("positions") or {}
    val = str(names.get(name) or "")
    if val in placed:
        return val
    mac = "".join(c for c in val.lower() if c in "0123456789abcdef")

    def best(ids: list[str]) -> str | None:
        return min(ids, key=lambda d: 1 if (placed.get(d) or {}).get("approx") else 0) if ids else None

    hits = []
    for did in placed:
        dev = reg.async_get(did)
        if dev is not None and mac and any("".join(c for c in str(v).lower() if c in "0123456789abcdef") == mac for _, v in dev.connections):
            hits.append(did)
    if hits:
        return best(hits)
    return best([did for did in placed if (dev := reg.async_get(did)) is not None and _slug(dev.name_by_user or dev.name) == name])


def _proxy_new(hass: HomeAssistant, data: FloorplanData, plan: dict[str, Any], name: str, names: dict[str, str]) -> str | None:
    """The DF device of a Sextant proxy that is on no DF plan yet: the one the Editor matched to that slug, else the only
    device with that name. Never one the user skipped, one already placed (or bonded) somewhere, or a guess between two."""
    from homeassistant.helpers import device_registry as dr

    reg = dr.async_get(hass)
    did = str(names.get(name) or "")
    if not did or reg.async_get(did) is None:
        same = [d.id for d in reg.devices.values() if d.disabled_by is None and _slug(d.name_by_user or d.name) == name]
        if len(same) != 1:
            return None
        did = same[0]
    if did in data.skipped or any(did in (p.get("positions") or {}) for p in data.plans.values()):
        return None
    if any(did in (m or []) for p in data.plans.values() for m in (p.get("bonds") or {}).values()):
        return None
    return did


def _device_name(hass: HomeAssistant, did: str) -> str:
    from homeassistant.helpers import device_registry as dr

    dev = dr.async_get(hass).async_get(did)
    return (dev.name_by_user or dev.name or did) if dev is not None else did


def _hist_add(state: dict[str, Any], plan_id: str, entry: dict[str, Any]) -> list[dict[str, Any]]:
    """A floor's sync history, newest first, the last 10."""
    return ([entry] + list(((state.get("hist") or {}).get(plan_id)) or []))[:10]


async def follow_sextant(hass: HomeAssistant, data: FloorplanData, why: str = "") -> list[dict[str, Any]]:
    """Floors whose proxies are kept in step Sextant → DF (screen B): what moved in Sextant since the last agreed
    state. Automatically: applied to the placed devices, unless the device was also moved in DF since (that one waits
    for the user); a history line with what Undo puts back. Manually: nothing changes; the floor's waiting list is kept
    and a Home Assistant notification says so (dismissed when nothing waits)."""
    from homeassistant.components import persistent_notification

    if not hass.services.has_service("sextant", "get_map"):
        return []
    state = await sync_get(hass)
    plans = [p for pid, p in data.plans.items() if settings_of(state, pid)["proxies"]["dir"] == "sx" and ((state.get("settings") or {}).get(pid) or {}).get("keep")]
    if not plans:
        return []
    try:
        res = await hass.services.async_call("sextant", "get_map", {}, blocking=True, return_response=True)
    except Exception:  # noqa: BLE001 - Sextant busy / no layout: try again on the next change
        return []
    out = []
    for plan in plans:
        pid = plan["id"]
        auto = settings_of(state, pid)["proxies"]["auto"]
        fl = next((f for f in (res or {}).get("floors") or [] if f.get("scaled") and plan.get("floor_id") and f.get("floor_id") == plan.get("floor_id")), None)
        if fl is None:
            continue
        fit_ = _plan_fit(plan, fl)
        if fit_ is None or fit_["n"] < 2:
            continue
        w, h = fit_["w"], fit_["h"]
        sc = FloorplanData.scale(plan)
        mpp = ((sc.get("x") or 0) + (sc.get("y") or 0)) / 2 or None
        names = (state.get("names") or {}).get(pid) or {}
        agreed = (((state.get("agreed") or {}).get(pid)) or {}).get("proxies") or {}
        moves, waiting, seen = [], [], set()
        for px in fl.get("proxies") or []:
            did = _proxy_device(hass, plan, px.get("name") or "", names)
            seen.add(did or names.get(px.get("name") or ""))
            if not isinstance(px.get("x_m"), (int, float)) or not isinstance(px.get("y_m"), (int, float)):
                continue
            pos = (plan.get("positions") or {}).get(did) if did else None
            if not pos:
                # Added in Sextant (John 28 Dec 11:42): placed in DF, or waiting for the user. One that was in DF at the last
                # sync, or that the user left out, comes back only when Sextant moved it since; then the user chooses.
                did = _proxy_new(hass, data, plan, px.get("name") or "", names)
                if did is None:
                    continue
                ag = agreed.get(did)
                if ag and ag.get("sx") and math.hypot(px["x_m"] - ag["sx"][0], px["y_m"] - ag["sx"][1]) < PROXY_MOVE_M:
                    continue
                nx, ny = apply(fit_, px["x_m"], px["y_m"])
                to = [round(min(100.0, max(0.0, nx * 100 / w)), 3), round(min(100.0, max(0.0, ny * 100 / h)), 3)]
                row = {"device": did, "name": px.get("name"), "kind": "new", "from": None, "to": to, "sx": [px["x_m"], px["y_m"]], "df_moved": bool(ag)}
                if isinstance(px.get("height_m"), (int, float)):
                    row.update(h_from=None, h_to=float(px["height_m"]))
                (waiting if (not auto or ag) else moves).append(row)
                continue
            ag = agreed.get(did)
            h_sx = px.get("height_m") if isinstance(px.get("height_m"), (int, float)) else None
            # A height set or changed in Sextant since the last sync counts as a change too (John 24 Dec 15:15).
            h_new = bool(ag) and h_sx is not None and (not isinstance(ag.get("hsx"), (int, float)) or abs(ag["hsx"] - h_sx) >= PROXY_MOVE_M)
            if ag and ag.get("sx") and math.hypot(px["x_m"] - ag["sx"][0], px["y_m"] - ag["sx"][1]) < PROXY_MOVE_M and not h_new:
                continue  # not moved in Sextant since the last sync
            nx, ny = apply(fit_, px["x_m"], px["y_m"])
            x2, y2 = round(min(100.0, max(0.0, nx * 100 / w)), 3), round(min(100.0, max(0.0, ny * 100 / h)), 3)
            dist_m = math.hypot((x2 - pos["x"]) * w / 100, (y2 - pos["y"]) * h / 100) * mpp if mpp else None
            h_diff = h_sx is not None and (not isinstance(pos.get("h"), (int, float)) or abs(pos["h"] - h_sx) >= PROXY_MOVE_M)
            if dist_m is not None and dist_m < PROXY_MOVE_M and not h_diff:
                continue
            df_moved = bool(ag and ag.get("df") and mpp and math.hypot((pos["x"] - ag["df"][0]) * w / 100, (pos["y"] - ag["df"][1]) * h / 100) * mpp >= PROXY_MOVE_M)
            if ag and isinstance(pos.get("h"), (int, float)) and (not isinstance(ag.get("hdf"), (int, float)) or abs(pos["h"] - ag["hdf"]) >= PROXY_MOVE_M):
                df_moved = True  # its height changed in DF since the last sync: the user chooses
            row = {"device": did, "name": px.get("name"), "kind": "moved" if dist_m is None or dist_m >= PROXY_MOVE_M else "height", "from": [pos["x"], pos["y"]], "to": [x2, y2], "sx": [px["x_m"], px["y_m"]], "cm": round(dist_m * 100) if dist_m is not None else None, "df_moved": df_moved}
            if isinstance(px.get("height_m"), (int, float)):
                row.update(h_from=pos.get("h") if isinstance(pos.get("h"), (int, float)) else None, h_to=float(px["height_m"]))
            (waiting if (not auto or df_moved) else moves).append(row)
        # Removed in Sextant: always waits for the user (Sextant's calibration and DF's settings go with a proxy).
        slugs = {str(px.get("name") or "") for px in fl.get("proxies") or []}
        for did, ag in agreed.items():
            pos = (plan.get("positions") or {}).get(did)
            if not pos or did in seen or not isinstance(ag, dict) or not ag.get("df") or not ag.get("sx"):
                continue
            if any(v == did and k in slugs for k, v in names.items()):
                continue
            waiting.append({"device": did, "name": _device_name(hass, did), "kind": "removed", "from": [pos["x"], pos["y"]], "to": None, "df_moved": False})
        nid = f"device_floorplan_sextant_{pid}"
        upd: dict[str, Any] = {"waiting": {pid: {"at": int(time.time() * 1000), "dir": "sx", "rows": waiting} if waiting else None}}
        if moves:
            for m in moves:
                if m["kind"] == "new":
                    plan["positions"][m["device"]] = {"approx": True}  # as when the user reviews it: to confirm in the Editor
                pos = plan["positions"][m["device"]]
                pos["x"], pos["y"] = m["to"]
                if m["kind"] != "new":
                    pos.pop("approx", None)
                if m.get("h_to") is not None:
                    pos["h"] = m["h_to"]
                agreed[m["device"]] = {"df": m["to"], "sx": m["sx"], "hdf": m.get("h_to"), "hsx": m.get("h_to")}
            data.touch_plan(pid)
            entry = {"at": int(time.time() * 1000), "dir": "sx", "kind": "sync", "why": why, "moves": [{k: v for k, v in m.items() if k in ("device", "name", "kind", "cm", "from", "to", "h_from", "h_to")} for m in moves]}
            upd["agreed"] = {pid: {"at": entry["at"], "proxies": agreed}}
            upd["hist"] = {pid: _hist_add(state, pid, entry)}
            upd["last"] = {pid: entry}
            hass.bus.async_fire("device_floorplan_sextant_synced", {"plan_id": pid, "dir": "sx", "moves": entry["moves"]})
            out.append({"plan_id": pid, **entry})
        await sync_update(hass, **upd)
        if waiting:
            n = len(waiting)
            persistent_notification.async_create(
                hass,
                text(hass, "sextant", n=n, plan=plan.get("name"), path=f"/{PANEL_URL_PATH}?sextant={quote(str(pid))}"),
                "Device Floorplan · Sextant",
                nid,
            )
            hass.bus.async_fire("device_floorplan_sextant_waiting", {"plan_id": pid, "n": n})
        else:
            persistent_notification.async_dismiss(hass, nid)
    return out


async def undo_follow(hass: HomeAssistant, data: FloorplanData, plan_id: str) -> bool:
    """Undo a Sextant → DF sync: the moved devices go back where they were (only those still where Sextant put them)."""
    state = await sync_get(hass)
    last = (state.get("last") or {}).get(plan_id)
    plan = data.plans.get(plan_id)
    if not last or last.get("dir") != "sx" or plan is None:
        return False
    for m in last.get("moves") or []:
        if m.get("was"):  # taken off the plan by the sync: back as it was, with its parts (unless placed again since)
            for key, old in m["was"].items():
                plan.setdefault("positions", {}).setdefault(key, old)
            continue
        if not m.get("to"):
            continue
        pos = (plan.get("positions") or {}).get(m["device"])
        if not pos or abs(pos["x"] - m["to"][0]) >= 0.01 or abs(pos["y"] - m["to"][1]) >= 0.01:
            continue  # moved again since: left where the user put it
        if m.get("from"):
            pos["x"], pos["y"] = m["from"]
            if "h_to" in m:
                if m.get("h_from") is None:
                    pos.pop("h", None)
                else:
                    pos["h"] = m["h_from"]
        else:
            plan["positions"].pop(m["device"], None)  # placed by the sync: off the plan again
    data.touch_plan(plan_id)
    undone = {**last, "undone": int(time.time() * 1000)}
    hist = list(((state.get("hist") or {}).get(plan_id)) or [])
    if hist and hist[0].get("at") == last.get("at"):
        hist[0] = undone
    await sync_update(hass, last={plan_id: undone}, hist={plan_id: hist})
    hass.bus.async_fire("device_floorplan_sextant_synced", {"plan_id": plan_id, "dir": "sx", "undo": True, "moves": [{**m, "to": m.get("from"), "from": m.get("to"), **({"h_to": m.get("h_from"), "h_from": m.get("h_to")} if "h_to" in m else {})} for m in last.get("moves") or []]})
    return True


class SextantWatcher:
    """Follows Sextant in the background for the kinds set to Sextant → DF, automatically (SPEC-SEXTANT-SYNC c)."""

    def __init__(self, hass: HomeAssistant, entry: Any, data: FloorplanData) -> None:
        self.hass, self.entry, self.data = hass, entry, data
        self._timer = None

    def async_start(self) -> None:
        from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
        from homeassistant.core import CoreState, callback
        from homeassistant.helpers.event import async_call_later

        @callback
        def _changed(event) -> None:
            src = (event.data or {}).get("source")
            if src == SOURCE or (isinstance(src, dict) and src.get("integration") == SOURCE):
                return  # our own import
            self._later(3, "changed in Sextant")

        self.entry.async_on_unload(self.hass.bus.async_listen("sextant_layout_changed", _changed))
        self._call_later = async_call_later
        # Once after HA starts (Sextant needs a moment to load its layout), to catch up on what changed meanwhile.
        if self.hass.state is CoreState.running:
            self._later(30, "catch up")
        else:
            self.entry.async_on_unload(self.hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, lambda _e: self._later(60, "after a restart")))
        self.entry.async_on_unload(self._cancel)

    def _cancel(self) -> None:
        if self._timer:
            self._timer()
            self._timer = None

    def _later(self, secs: float, why: str) -> None:
        self._cancel()

        async def _run(_now) -> None:
            self._timer = None
            await follow_sextant(self.hass, self.data, why)

        self._timer = self._call_later(self.hass, secs, _run)
