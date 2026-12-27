"""Zigbee2MQTT for the Network overlay (NW1): roles from its device list, links from its network map.

Everything comes over Home Assistant's own MQTT connection, and only once someone opens Network in a home that has
Zigbee2MQTT devices. The device list (`<base>/bridge/devices`) is retained, so roles are there at once. The map is
made by asking every router, which takes a while and slows the network, so DF asks for it only on Refresh and keeps
the last one. A map made from Zigbee2MQTT's own page is taken too.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

DEPTHS = 3  # base topics of up to three levels ("zigbee2mqtt", "home/zigbee2mqtt", …)
FIRST_WAIT = 5  # seconds for the retained device list after subscribing
SCAN_LIMIT = 900  # seconds; Zigbee2MQTT asks one router after the other, big networks take minutes
NO_IEEE = re.compile(r"^(0x)?(0+|f+)$")
DEVICE_ID = re.compile(r"^zigbee2mqtt_(?:bridge_)?(0x[0-9a-f]{16})$")
GROUP_ID = re.compile(r"^zigbee2mqtt_(?!bridge_)(?:.*_)?\d+$")


def _idents(device: Any) -> list[str]:
    return [str(i[1]) for i in getattr(device, "identifiers", ()) or () if len(i) > 1 and i[0] == "mqtt"]


def z2m_ieee(device: Any) -> str | None:
    """The Zigbee address of a Zigbee2MQTT device; for its bridge, the coordinator's."""
    for ident in _idents(device):
        if m := DEVICE_ID.match(ident.lower()):
            return m.group(1)
    return None


def is_z2m_group(device: Any) -> bool:
    """A Zigbee2MQTT group is a device in Home Assistant, but has no radio of its own."""
    return any(GROUP_ID.match(i.lower()) for i in _idents(device))


def _ieee(value: Any) -> str | None:
    v = str(value or "").lower()
    return None if not v or NO_IEEE.match(v) else v


class Zigbee2Mqtt:
    """The Zigbee2MQTT networks Home Assistant's MQTT can see."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self._store: Store = Store(hass, 1, f"{DOMAIN}.zigbee2mqtt")
        self._maps: dict[str, dict[str, Any]] | None = None  # base topic -> {"at", "links": [[a, b, lqi, relation]]}
        self._devices: dict[str, dict[str, str]] = {}  # base topic -> {ieee: type}
        self._online: dict[str, bool] = {}
        self._unsub: list[Any] = []
        self._lock = asyncio.Lock()
        self._first = asyncio.Event()
        self._waits: dict[str, asyncio.Future] = {}
        self._scan: asyncio.Task | None = None
        self._failed = False

    def _here(self) -> bool:
        """This home has Zigbee2MQTT devices, and MQTT is set up."""
        return "mqtt" in self.hass.config.components and any(
            z2m_ieee(d) for d in dr.async_get(self.hass).devices.values()
        )

    async def _listen(self) -> bool:
        async with self._lock:
            if self._maps is None:
                self._maps = await self._store.async_load() or {}
            if self._unsub:
                return True
            if not self._here():
                return False
            from homeassistant.components import mqtt

            try:
                for n in range(1, DEPTHS + 1):
                    base = "/".join("+" * n)
                    for tail, cb in (
                        ("bridge/devices", self._on_devices),
                        ("bridge/state", self._on_state),
                        ("bridge/response/networkmap", self._on_map),
                    ):
                        self._unsub.append(await mqtt.async_subscribe(self.hass, f"{base}/{tail}", cb))
            except HomeAssistantError as err:
                _LOGGER.debug("MQTT is not ready for Zigbee2MQTT: %s", err)
                self.stop()
                return False
        try:
            async with asyncio.timeout(FIRST_WAIT):
                await self._first.wait()
        except TimeoutError:
            pass
        return True

    @callback
    def stop(self) -> None:
        for unsub in self._unsub:
            unsub()
        self._unsub = []
        if self._scan:
            self._scan.cancel()

    @staticmethod
    def _json(msg: Any) -> Any:
        try:
            return json.loads(msg.payload)
        except (TypeError, ValueError):
            return None

    @callback
    def _on_devices(self, msg: Any) -> None:
        rows = self._json(msg)
        if not isinstance(rows, list):
            return
        self._devices[msg.topic.removesuffix("/bridge/devices")] = {
            k: str(d.get("type") or "")
            for d in rows
            if isinstance(d, dict) and not d.get("disabled") and (k := _ieee(d.get("ieee_address")))
        }
        self._first.set()

    @callback
    def _on_state(self, msg: Any) -> None:
        st = self._json(msg)
        st = st.get("state") if isinstance(st, dict) else msg.payload
        self._online[msg.topic.removesuffix("/bridge/state")] = st != "offline"

    @callback
    def _on_map(self, msg: Any) -> None:
        base = msg.topic.removesuffix("/bridge/response/networkmap")
        res = self._json(msg)
        data = res.get("data") if isinstance(res, dict) else None
        ok = False
        if isinstance(data, dict) and res.get("status") == "ok":
            if data.get("type") != "raw":
                return  # someone asked for a picture of the map
            value = data.get("value")
            if isinstance(value, dict) and isinstance(value.get("links"), list):
                self._maps[base] = {"at": dt_util.utcnow().timestamp(), "links": self._links(value["links"])}
                self._maps = {b: m for b, m in self._maps.items() if b == base or b in self._devices}
                self._store.async_delay_save(lambda: self._maps, 2)
                ok = True
                self._failed = False
        if (wait := self._waits.get(base)) and not wait.done():
            wait.set_result(ok)

    @staticmethod
    def _links(rows: list[Any]) -> list[list[Any]]:
        """[neighbour, the router that hears it, LQI, relation]: a relation of 1 = the router's own child."""
        out = []
        for ln in rows:
            if not isinstance(ln, dict):
                continue
            a = _ieee((ln.get("source") or {}).get("ieeeAddr") or ln.get("sourceIeeeAddr"))
            b = _ieee((ln.get("target") or {}).get("ieeeAddr") or ln.get("targetIeeeAddr"))
            lqi = ln.get("lqi", ln.get("linkquality"))
            if a and b and a != b and isinstance(lqi, (int, float)):
                out.append([a, b, int(lqi), ln.get("relationship")])
        return out

    async def async_devices(self) -> dict[str, Any]:
        """The devices in the shape of `zha/devices`; `z2m` is None in a home without Zigbee2MQTT."""
        if not await self._listen():
            return {"devices": [], "z2m": None}
        out: list[dict[str, Any]] = []
        at = None
        for base, types in self._devices.items():
            rows = {
                k: {"ieee": k, "device_type": t, "lqi": None, "rssi": None, "available": None, "neighbors": []}
                for k, t in types.items()
            }
            saved = self._maps.get(base)
            if saved:
                at = min(at or saved["at"], saved["at"])
                best: dict[str, tuple[bool, int, str]] = {}
                for a, b, lqi, rel in saved["links"]:
                    if a not in rows or b not in rows:
                        continue  # left the network since
                    rows[a]["neighbors"].append({"ieee": b, "lqi": lqi})
                    if types[a] == "EndDevice" and (cand := (rel == 1, lqi, b)) > best.get(a, (False, -1, "")):
                        best[a] = cand
                for k, (_, lqi, parent) in best.items():
                    rows[k].update(parent=parent, lqi=lqi)
            out.extend(rows.values())
        return {
            "devices": out,
            "z2m": {"at": at, "scanning": bool(self._scan and not self._scan.done()), "failed": self._failed},
        }

    async def async_scan(self) -> dict[str, Any]:
        """Ask every network for a new map. A second Refresh waits for the scan that is running."""
        if await self._listen():
            if not self._scan or self._scan.done():
                self._scan = self.hass.async_create_background_task(self._run_scan(), f"{DOMAIN} zigbee2mqtt map")
            await asyncio.shield(self._scan)
        return await self.async_devices()

    async def _run_scan(self) -> None:
        got = await asyncio.gather(*(self._scan_one(b) for b in self._devices))
        self._failed = not got or not all(got)

    async def _scan_one(self, base: str) -> bool:
        from homeassistant.components import mqtt

        if self._online.get(base) is False:
            return False
        wait = self._waits[base] = self.hass.loop.create_future()
        try:
            await mqtt.async_publish(
                self.hass, f"{base}/bridge/request/networkmap", json.dumps({"type": "raw", "routes": False})
            )
            async with asyncio.timeout(SCAN_LIMIT):
                return await wait
        except (TimeoutError, HomeAssistantError) as err:
            _LOGGER.warning("Zigbee2MQTT (%s) did not send its network map: %s", base, err or "no answer")
            return False
        finally:
            self._waits.pop(base, None)
