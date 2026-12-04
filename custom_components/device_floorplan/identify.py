"""0.15.4: device identification: what a device physically is (SPEC-DEVICE-IDENTIFICATION).

The capabilities of all its entities (disabled ones included) are sorted in four roles: primary (what it exists to
do), supporting, external (outputs that act elsewhere: relays, outlets) and infrastructure (battery, its own tracker,
devices behind it). Ordered rules turn them into a category, a kind, a confidence and the reasons. Only operational
entities decide; names count only together with structure, and only the integration's own names (never a rename).

Effective category = the user's choice › the pinned category (what an older version showed, for every device set up
before 0.15.4) › this detection. A pinned device whose detection differs is offered as an improvement; nothing changes
until the user accepts it.
"""

from __future__ import annotations

import re
from typing import Any

PRINTER = {"bambu_lab", "octoprint", "prusalink", "moonraker", "creality"}
ENERGY = {
    "enphase_envoy", "solaredge", "solaredge_local", "fronius", "sma", "huawei_solar", "solax", "goodwe",
    "growatt_server", "sungrow", "victron", "powerwall", "tesla_wall_connector", "easee", "wallbox", "zaptec",
    "ocpp", "go_echarger", "openevse", "evse", "sense", "emporia_vue", "iotawatt", "p1_monitor", "dsmr",
    "homewizard", "solarman", "foxess", "deye", "apsystems", "hoymiles", "opendtu", "alfen_wallbox", "keba",
}
GARDEN = {"plant", "miflora", "rainbird", "hydrawise", "rachio", "gardena_bluetooth", "opensprinkler", "fyta"}
COMPUTERS = {
    "synology_dsm", "qnap", "qnap_qsw", "unraid", "truenas", "nut", "apcupsd", "asuswrt_pc", "pi_hole", "adguard",
    "elkm1_pc", "remote_rpi_gpio", "rpi_power", "proxmoxve", "glances", "system_bridge", "hass_agent", "iotlink",
}
NETWORK = {
    "fritz", "upnp", "unifi", "tplink_omada", "omada", "netgear", "asuswrt", "openwrt", "luci", "mikrotik", "ubus",
    "keenetic_ndms2", "vodafone_station",
}
# Identity hints: only when the entities give no clear answer (ambiguous), a word in the model names what it is.
# Integrations that expose no device classes (xiaomi_home) need them. Extended only for real cases.
IDENTITY_HINTS = (
    ("camera", "cameras", "Camera"), ("airpurifier", "climate", "Air purifier"), ("gateway", "network", "Hub / gateway"),
    ("sensor_motion", "motion", "Motion sensor"), ("sensor_magnet", "contacts", "Door / window contact"),
    ("plug", "plugs_switches", "Smart plug"), ("doorbell", "security", "Doorbell"), ("cateye", "security", "Doorbell"),
)

SAFETY = {"smoke", "gas", "carbon_monoxide", "moisture", "safety"}
CONTACT = {"door", "window", "opening", "garage_door"}
PRESENCE = {"motion", "occupancy", "presence", "moving"}
METER = {"power", "energy", "voltage", "current", "power_factor", "frequency", "apparent_power", "reactive_power"}
AIR = {"pm25", "pm10", "pm1", "co2", "volatile_organic_compounds", "volatile_organic_compounds_parts", "aqi", "nitrogen_dioxide"}

R_DISPLAY = re.compile(r"\b(display|screen|tft|lcd|backlight|page|wallpaper)\b", re.IGNORECASE)
R_SUPPORT_LIGHT = re.compile(r"(backlight|display|screen|indicator|status|led|chamber|night ?light|ring)", re.IGNORECASE)
R_RELAY = re.compile(r"(relay|channel|output|socket|outlet|plug|\bswitch ?\d|\bl\d\b|\bch\d|\bout\d|switch status|^\s*switch\s*$)", re.IGNORECASE)
R_INPUT = re.compile(r"(button|input|key|press|click|action|scene)", re.IGNORECASE)
R_PROGRAMME = re.compile(r"(run_state|operation_state|current_status|\bprogram|remaining time)", re.IGNORECASE)
R_CAR = re.compile(r"(mileage|odometer|range|tire|tyre|fuel|tank|charging|state of charge|\bsoc\b)", re.IGNORECASE)
R_VIN = re.compile(r"^[A-HJ-NPR-Z0-9]{17}$")

# The detected kind → the "What is it?" line of the Editor ("category:sub"). Lines that need the device classes
# (door / window, TV / speaker) are refined in what_line().
KIND_LINE = {
    "Software service": "helpers:service", "Room presence (software)": "helpers:room", "Car": "moving:car",
    "Network client": "network:", "3D printer": "appliances:printer", "Phone / watch": "moving:phone",
    "Energy device": "energy:", "Garden device": "garden:", "Robot vacuum": "appliances:vacuum",
    "Robot mower": "appliances:mower", "Thermostat": "climate:ac", "Climate device": "climate:ac",
    "Water heater": "climate:ac", "Humidifier": "appliances:dehumidifier", "Lock": "security:lock",
    "Alarm panel": "security:alarm", "Doorbell": "security:doorbell", "Control panel": "buttons:panel",
    "Camera": "cameras:camera", "Media player": "media:", "Garage door / gate": "contacts:garage",
    "Shutter / blind controller": "covers:shutter", "Cover": "covers:shutter", "Valve": "garden:valve",
    "Air purifier": "appliances:air_purifier", "Fan": "climate:fan", "Computer / server": "computers:",
    "Wall switch": "lights:wall_switch", "Light": "lights:light", "Power strip": "plugs_switches:strip",
    "Smart plug": "plugs_switches:plug", "Relay module": "plugs_switches:relay", "Switch / relay": "plugs_switches:plug",
    "Hub with relay": "network:hub", "Appliance": "appliances:", "Safety sensor": "safety:smoke",
    "Door / window contact": "contacts:door", "Presence sensor": "motion:motion", "Motion sensor": "motion:motion",
    "Vibration sensor": "motion:", "Plant sensor": "garden:plant", "Remote / button": "buttons:remote",
    "Siren": "safety:", "Energy meter": "energy:meter", "Hub / bridge": "network:hub", "Hub / gateway": "network:hub",
    "Environment sensor": "sensors:temp", "Air quality sensor": "sensors:", "Light sensor": "sensors:",
    "Tracker": "moving:", "Sensor": "sensors:", "Switch": "plugs_switches:plug", "Network device": "network:",
    "Bluetooth proxy": "network:bt_proxy", "Repeater / router": "network:router", "Bluetooth adapter": "network:",
    "Network node": "network:", "Device": "network:",
}
# A category the "What is it?" line stores differently (the Editor lists the air purifier and the dehumidifier as
# appliances): the detected category follows its line so both always agree.
LINE_CATEGORY = {"appliances:air_purifier": "appliances", "appliances:dehumidifier": "appliances"}


def _dom(e: dict) -> str:
    return e["entity_id"].split(".", 1)[0]


def _dc(e: dict) -> str | None:
    return e.get("device_class") or e.get("original_device_class")


def _ename(e: dict) -> str:
    """The integration's own name (never the user's rename): structure must not depend on renaming."""
    return e.get("original_name") or (e.get("translation_key") or "").replace("_", " ")


def fingerprint(ents: list[dict], children: int, sax_targets: set[str]) -> dict[str, dict[str, list[str]]]:
    """Capabilities in four roles; each with the entities that show it."""
    cap: dict[str, dict[str, list[str]]] = {"primary": {}, "support": {}, "external": {}, "infra": {}}

    def add(role: str, k: str, e: dict) -> None:
        cap[role].setdefault(k, []).append(e["entity_id"])

    for e in ents:
        if e.get("entity_category") is not None:
            continue  # only operational entities (disabled included) say what it is
        d, dc, nm = _dom(e), _dc(e), _ename(e)
        if e.get("platform") == "switch_as_x":
            if d == "light":
                add("primary", "light", e)  # the user said this output is a light
            continue
        if d in ("climate", "water_heater", "humidifier", "vacuum", "lawn_mower", "lock", "alarm_control_panel",
                 "camera", "media_player", "valve", "siren", "fan"):
            add("primary", d, e)
        elif d == "cover":
            add("primary", f"cover:{dc or 'cover'}", e)
        elif d == "light":
            part = bool(R_SUPPORT_LIGHT.search(nm))
            add("support" if part else "primary", "light_part" if part else "light", e)
        elif d == "switch":
            if dc == "outlet":
                add("external", "outlet", e)
            elif e["entity_id"] in sax_targets or (not e.get("original_name") and e.get("translation_key") in (None, "switch", "relay")):
                add("external", "relay", e)
            elif R_RELAY.search(nm):
                add("external", "relay_by_name", e)
            else:
                add("support", "feature_switch", e)
        elif d in ("event", "remote"):
            if dc == "doorbell":
                add("primary", "doorbell", e)
            elif d == "remote" or dc == "button" or R_INPUT.search(nm):
                add("support", "input", e)
            else:
                add("support", "event", e)
        elif d == "binary_sensor":
            if dc in SAFETY:
                add("primary", f"safety:{dc}", e)
            elif dc in CONTACT:
                add("primary", "contact", e)
            elif dc in PRESENCE:
                add("primary", "presence", e)
            elif dc == "vibration":
                add("primary", "vibration", e)
            elif not dc and R_INPUT.search(nm):
                add("support", "input", e)
            else:
                add("support", f"bs:{dc or '-'}", e)
        elif d == "sensor":
            if dc == "battery":
                pass
            elif dc in METER:
                add("support", "metering", e)
            elif dc in ("temperature", "humidity"):
                add("support", dc, e)
            elif dc in AIR:
                add("support", "air", e)
            elif dc == "illuminance":
                add("support", "illuminance", e)
            elif dc in ("moisture", "conductivity"):
                add("support", "soil", e)
            elif R_PROGRAMME.search(f"{e.get('translation_key') or ''} {nm}"):
                add("support", "programme", e)
            elif not dc and nm.lower() == "action":
                add("support", "input", e)
            else:
                add("support", "sensor", e)
        elif d == "device_tracker":
            add("support", "tracker", e)
    for e in ents:
        if _dc(e) == "battery":
            add("infra", "battery", e)
            break
    for e in ents:  # any tracker of its own (diagnostic ones too): only the car rule reads this
        if _dom(e) == "device_tracker":
            add("infra", "own_tracker", e)
            break
    for e in ents:  # the display: by name, from any entity (config ones too), only ever supporting
        if R_DISPLAY.search(_ename(e)):
            add("support", "display", e)
            break
    if children >= 2:
        cap["infra"]["hub"] = [f"{children} devices behind it"]
    return cap


def classify(dev: dict, ents: list[dict], integration: str | None, children: int, sax_targets: set[str], flags: dict) -> dict[str, Any]:
    """What the device is: {category, kind, confidence, reasons, line}. dev: entry_type, identifiers, model,
    model_id; ents: dicts with entity_id, entity_category, platform, original_name, translation_key, device_class,
    original_device_class; flags: net_client, room_device, conns, names (the integration's entity names)."""
    r = _classify(dev, ents, integration or "", children, sax_targets, flags)
    if r["confidence"] == "ambiguous":
        model = f"{dev.get('model_id') or ''} {dev.get('model') or ''}".lower()
        for word, cat, kind in IDENTITY_HINTS:
            if word in model:
                r = {**r, "category": cat, "kind": kind, "confidence": "medium",
                     "reasons": [f"Identity hint: the model contains '{word}'"] + r["reasons"]}
                break
    r["line"] = what_line(r["kind"], r["category"], ents)
    r["category"] = LINE_CATEGORY.get(r["line"], r["category"])
    return r


def what_line(kind: str, category: str, ents: list[dict]) -> str:
    line = KIND_LINE.get(kind) or f"{category}:"
    if line == "contacts:door":
        dcs = {_dc(e) for e in ents if _dom(e) == "binary_sensor" and e.get("entity_category") is None}
        if "window" in dcs and "door" not in dcs:
            return "contacts:window"
    if line == "media:":
        dcs = {_dc(e) for e in ents if _dom(e) == "media_player"}
        return "media:tv" if "tv" in dcs else "media:speaker" if "speaker" in dcs else line
    return line


def _classify(dev: dict, ents: list[dict], integration: str, children: int, sax_targets: set[str], flags: dict) -> dict[str, Any]:
    cap = fingerprint(ents, children, sax_targets)
    P, S, X = cap["primary"], cap["support"], cap["external"]
    pk = set(P)

    def has(role: str, k: str) -> bool:
        return k in cap[role]

    def out(cat: str, kind: str, conf: str, *why: str) -> dict[str, Any]:
        return {"category": cat, "kind": kind, "confidence": conf, "reasons": list(why)}

    # 0. what Home Assistant and DF already know structurally
    if dev.get("entry_type") == "service" and integration not in COMPUTERS:
        return out("helpers", "Software service", "high", "Home Assistant marks it a service (no hardware)")
    if integration in PRINTER:
        return out("appliances", "3D printer", "high", f"From the {integration} integration")
    if integration == "mobile_app":
        return out("moving", "Phone / watch", "high", "Home Assistant Companion app")
    if integration in ENERGY:
        return out("energy", "Energy device", "high", f"From the {integration} integration")
    if integration in GARDEN:
        return out("garden", "Garden device", "high", f"From the {integration} integration")
    if flags.get("room_device") and not (pk & {"camera", "media_player"}):
        return out("helpers", "Room presence (software)", "high", "Named like a room, no hardware link")
    if has("infra", "own_tracker") and "contact" in pk and any(R_CAR.search(n or "") for n in flags.get("names", [])):
        why = ["Own location tracker", "Doors / windows", "Range, mileage or charge"]
        if any(R_VIN.match(str(v)) for _, v in dev.get("identifiers") or []):
            why.append("A vehicle number (VIN) as its identifier")
        return out("moving", "Car", "high", *why)
    if flags.get("net_client"):
        return out("network", "Network client", "high", "Seen by a router only")
    # 1. what it exists to do: the primary domain
    if "vacuum" in pk:
        return out("appliances", "Robot vacuum", "high", "A vacuum")
    if "lawn_mower" in pk:
        return out("appliances", "Robot mower", "high", "A lawn mower")
    if pk & {"climate", "water_heater", "humidifier"}:
        kind = "Water heater" if "water_heater" in pk else "Humidifier" if "humidifier" in pk else "Thermostat" if not X else "Climate device"
        return out("climate", kind, "high", "A climate control")
    if "lock" in pk or "alarm_control_panel" in pk:
        if "lock" in pk and has("support", "tracker"):
            return out("moving", "Car", "high", "A lock and a location tracker")
        return out("security", "Lock" if "lock" in pk else "Alarm panel", "high", "A lock" if "lock" in pk else "An alarm panel")
    if "doorbell" in pk:
        return out("security", "Doorbell", "high", "A doorbell press")
    relays = len(X.get("relay", [])) + len(X.get("outlet", [])) + len(X.get("relay_by_name", []))
    inputs = has("support", "input")
    if relays and inputs and has("support", "display"):
        return out("buttons", "Control panel", "high", f"{_count(relays, 'output')} switching other things", "Buttons", "A display")
    if "camera" in pk:
        return out("cameras", "Camera", "high", "A camera")
    if "media_player" in pk:
        return out("media", "Media player", "high", "A media player")
    covers = [k for k in pk if k.startswith("cover:")]
    if covers:
        if {c.split(":")[1] for c in covers} & {"garage", "gate", "door"}:
            return out("contacts", "Garage door / gate", "high", "A garage door or gate")
        if has("support", "metering"):
            return out("covers", "Shutter / blind controller", "high", "A cover", "Power metering")
        return out("covers", "Cover", "high", "A cover")
    if "valve" in pk:
        return out("garden", "Valve", "high", "A valve")
    if "fan" in pk:
        if has("support", "air"):
            return out("climate", "Air purifier", "high", "A fan", "Air quality sensors")
        return out("climate", "Fan", "high", "A fan")
    if integration in COMPUTERS:
        return out("computers", "Computer / server", "high", f"From the {integration} integration")
    # 2. lights and outputs
    if "light" in pk:
        if (relays or inputs) and has("support", "metering"):
            return out("lights", "Wall switch", "high", "A light output", "Power metering", "Buttons" if inputs else "A relay")
        return out("lights", "Light", "high" if not relays else "medium", "A light")
    if relays:
        if len(X.get("outlet", [])) >= 2:
            return out("plugs_switches", "Power strip", "high", f"{len(X['outlet'])} outlets")
        if X.get("outlet"):
            return out("plugs_switches", "Smart plug", "high", "An outlet")
        if cap["infra"].get("hub"):
            return out("network", "Hub with relay", "medium", cap["infra"]["hub"][0], "A relay")
        by_name = not X.get("relay") and not X.get("outlet")
        conf = "ambiguous" if by_name and not has("support", "metering") else "high" if relays >= 2 or inputs or has("support", "metering") else "medium"
        why = [f"{_count(relays, 'relay output')}" + (" (by its name only)" if by_name else "")]
        if inputs:
            why.append("Buttons")
        return out("plugs_switches", "Relay module" if relays >= 2 or inputs else "Switch / relay", conf, *why)
    if has("support", "programme") and (has("support", "metering") or has("support", "feature_switch") or has("support", "temperature")):
        return out("appliances", "Appliance", "medium", "Programme / run state")
    # 3. dedicated sensors
    saf = sorted(k.split(":")[1] for k in pk if k.startswith("safety:"))
    if saf:
        return out("safety", "Safety sensor", "high", f"A {' / '.join(saf).replace('_', ' ')} sensor")
    if "contact" in pk:
        return out("contacts", "Door / window contact", "high", "A door / window sensor")
    if "presence" in pk:
        if has("support", "illuminance"):
            return out("motion", "Presence sensor", "high", "A motion / presence sensor", "Light level")
        return out("motion", "Motion sensor", "high", "A motion / presence sensor")
    if "vibration" in pk:
        return out("motion", "Vibration sensor", "high", "A vibration sensor")
    if has("support", "soil"):
        return out("garden", "Plant sensor", "high", "Soil moisture / fertility")
    if inputs:
        return out("buttons", "Remote / button", "high", "Buttons")
    if "siren" in pk:
        return out("safety", "Siren", "high", "A siren")
    if has("support", "metering") and set(S) <= {"metering", "sensor", "temperature"}:
        return out("energy", "Energy meter", "medium", "Only power / energy sensors")
    if cap["infra"].get("hub"):
        return out("network", "Hub / bridge", "high", cap["infra"]["hub"][0])
    if has("support", "temperature") or has("support", "humidity"):
        return out("sensors", "Environment sensor", "high", "Temperature / humidity")
    if has("support", "air"):
        return out("sensors", "Air quality sensor", "high", "Air quality sensors")
    if has("support", "illuminance"):
        return out("sensors", "Light sensor", "high", "Light level")
    if "light_part" in S:
        return out("lights", "Light", "medium", "Only a light of its own (a display or status light)")
    if has("support", "tracker") and set(S) <= {"tracker", "sensor"}:
        return out("moving", "Tracker", "medium", "A location tracker")
    if any(k.startswith("bs:") or k == "sensor" for k in S):
        return out("sensors", "Sensor", "ambiguous", "Sensors without a type")
    if has("support", "feature_switch"):
        return out("plugs_switches", "Switch", "ambiguous", "Switches, but no relay or outlet")
    if has("infra", "battery"):
        return out("buttons", "Remote / button", "medium", "A battery and nothing else (events only)")
    # 4. fallbacks: a link without entities
    links = set(flags.get("conns") or []) - {"other"}
    if integration in NETWORK:
        return out("network", "Network device", "medium", f"From the {integration} integration")
    if links:
        kind = (
            "Bluetooth proxy" if {"network", "bluetooth"} <= links
            else "Repeater / router" if links & {"zigbee", "matter", "thread", "zwave"}
            else "Bluetooth adapter" if links == {"bluetooth"}
            else "Network node"
        )
        return out("network", kind, "medium", f"No entities of its own, but a {' / '.join(sorted(links))} link")
    return out("network", "Device", "ambiguous", "No entities that say what it is")


def _count(n: int, word: str) -> str:
    words = {1: "One", 2: "Two", 3: "Three", 4: "Four"}
    return f"{words.get(n, n)} {word}{'s' if n != 1 else ''}"


# ---------------------------------------------------------------- Home Assistant adapter
def entity_facts(ent: Any, state_dc: str | None = None) -> dict[str, Any]:
    """The facts of an entity registry entry the rules read (disabled ones too)."""
    return {
        "entity_id": ent.entity_id,
        "entity_category": ent.entity_category,
        "platform": ent.platform,
        "original_name": ent.original_name,
        "translation_key": ent.translation_key,
        "device_class": ent.device_class,
        "original_device_class": ent.original_device_class or state_dc,
    }


def switch_as_x_sources(hass: Any) -> set[str]:
    """The switches that a "Show as" (switch_as_x) entity is made from: real outputs."""
    return {src for entry in hass.config_entries.async_entries("switch_as_x") if (src := (entry.options or {}).get("entity_id"))}


def device_facts(device: Any) -> dict[str, Any]:
    et = getattr(device, "entry_type", None)
    return {
        "entry_type": getattr(et, "value", et),
        "identifiers": list(getattr(device, "identifiers", ()) or ()),
        "model": getattr(device, "model", None),
        "model_id": getattr(device, "model_id", None),
    }
