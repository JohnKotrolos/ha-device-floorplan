#!/usr/bin/env python3
"""Device Knowledge Base generator + validator (development only; never runs in Home Assistant).

  python3 tools/dkb/build.py [--ha-wheel homeassistant-X.whl] [--z2m zigbee-herdsman-converters-X.tgz]

Reads the hand-written sources in tools/dkb/, imports the generated parts (Home Assistant translations, Zigbee2MQTT
device descriptions) when their files are given (else keeps the last generated copy), validates everything and writes
custom_components/device_floorplan/dkb.json. Third-party data is read as text, never executed.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import tarfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "tools" / "dkb"
OUT = ROOT / "custom_components" / "device_floorplan" / "dkb.json"
DKB_VERSION = "1.2"
LANGS = ["en", "de", "fr", "es", "it", "el", "nl", "pl", "pt", "sv", "cs", "zh"]
HA_LANG = {"zh": "zh-Hans"}
UNVALIDATED = 0.5  # drafted words count half until a native speaker confirms them

# Home Assistant terms that name a kind of device (domain / device class → kind), imported in every language
HA_TERMS = {
    ("light", "_"): "light", ("lock", "_"): "lock", ("vacuum", "_"): "robot_vacuum", ("lawn_mower", "_"): "robot_mower",
    ("camera", "_"): "camera", ("fan", "_"): "fan", ("valve", "_"): "valve", ("siren", "_"): "siren", ("water_heater", "_"): "water_heater",
    ("humidifier", "_"): "dehumidifier", ("remote", "_"): "remote", ("alarm_control_panel", "_"): "alarm_panel",
    ("cover", "blind"): "shutter", ("cover", "shutter"): "shutter", ("cover", "curtain"): "shutter", ("cover", "awning"): "shutter", ("cover", "shade"): "shutter",
    ("cover", "garage"): "garage_door", ("cover", "gate"): "garage_door",
    ("binary_sensor", "smoke"): "smoke_leak", ("binary_sensor", "moisture"): "smoke_leak", ("binary_sensor", "gas"): "smoke_leak",
    ("binary_sensor", "carbon_monoxide"): "smoke_leak", ("binary_sensor", "motion"): "motion_sensor", ("binary_sensor", "occupancy"): "motion_sensor",
    ("binary_sensor", "presence"): "motion_sensor", ("binary_sensor", "vibration"): "vibration_sensor", ("binary_sensor", "garage_door"): "garage_door",
    ("media_player", "tv"): "tv", ("media_player", "speaker"): "speaker",
}


def load(name: str):
    return json.loads((SRC / name).read_text(encoding="utf-8"))


def editor_lines() -> tuple[set[str], set[str], dict[str, str]]:
    """The Editor's categories, 'What is it?' lines and line icons (validation against the real UI tables)."""
    head = (ROOT / "src" / "panel" / "00-head.js").read_text(encoding="utf-8")
    cats = set(re.findall(r"^  (\w+): \[\"[^\"]+\", \"mdi:", head.split("const GROUPS = {")[1].split("};")[0], re.MULTILINE))
    what = head.split("const WHAT = [")[1].split("];")[0]
    lines = set(re.findall(r'\["([a-z_]+:[a-z_]*)", "', what))
    icons = dict(re.findall(r'"([a-z_]+:[a-z_]*)": \["(mdi:[a-z0-9-]+)"', (ROOT / "src" / "shared" / "what-icon.js").read_text(encoding="utf-8")))
    return cats, lines, icons


def import_ha(wheel: Path) -> dict:
    out = {"_source": f"Home Assistant translations ({wheel.name}), Apache-2.0", "words": {}}
    with zipfile.ZipFile(wheel) as z:
        for lang in LANGS:
            words: dict[str, dict[str, float]] = {}
            for (domain, key), kind in HA_TERMS.items():
                try:
                    data = json.loads(z.read(f"homeassistant/components/{domain}/translations/{HA_LANG.get(lang, lang)}.json"))
                except KeyError:
                    continue
                name = ((data.get("entity_component") or {}).get(key) or {}).get("name")
                if name and len(name) >= 2:
                    words.setdefault(name.lower(), {})[kind] = 1.0
            out["words"][lang] = words
    return out


def import_z2m(tgz: Path, match) -> dict:
    """Zigbee2MQTT definitions: zigbee model id → description → kind (only clear, specific matches)."""
    pat = re.compile(r'zigbeeModel:\s*\[([^\]]*)\][\s\S]{0,400}?description:\s*"([^"]+)"')
    models: dict[str, str] = {}
    seen = 0
    with tarfile.open(tgz) as t:
        for m in t.getmembers():
            if not (m.isfile() and m.name.startswith("package/dist/devices/") and m.name.endswith(".js")):
                continue
            text = t.extractfile(m).read().decode("utf-8", "ignore")
            for hit in pat.finditer(text):
                seen += 1
                kind = match(hit.group(2))
                if kind:
                    for z in re.findall(r'"([^"]+)"', hit.group(1)):
                        models[z] = kind
    return {"_source": f"Zigbee2MQTT device definitions ({tgz.name}), MIT, Copyright (c) 2018 Koen Kanters",
            "_definitions": seen, "models": dict(sorted(models.items()))}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ha-wheel", type=Path)
    ap.add_argument("--z2m", type=Path)
    args = ap.parse_args()
    tax, ident, caps, hints, vis = load("taxonomy.json"), load("identification.json"), load("capabilities.json"), load("integration_hints.json"), load("visuals.json")
    kinds = tax["kinds"]
    vocab = {lang: load(f"vocabulary/{lang}.json") for lang in LANGS}
    errors: list[str] = []
    cats, lines, line_icons = editor_lines()

    # words: hand-written (validated or not) + Matter names (en) + HA translations
    words: dict[str, dict[str, dict[str, float]]] = {}
    for lang, v in vocab.items():
        mult = 1.0 if v.get("validated") else UNVALIDATED
        words[lang] = {w: {k: round(x * mult, 2) for k, x in ks.items()} for w, ks in v["words"].items()}
    for name, kind in ident["standard_names"].items():
        if not name.startswith("_"):
            words["en"].setdefault(name.lower(), {}).setdefault(kind, 1.0)
    ha_path = SRC / "generated" / "ha_terms.json"
    if args.ha_wheel:
        ha_path.write_text(json.dumps(import_ha(args.ha_wheel), ensure_ascii=False, indent=1), encoding="utf-8")
    ha = json.loads(ha_path.read_text(encoding="utf-8")) if ha_path.exists() else {"words": {}}
    for lang, ws in ha["words"].items():
        for w, ks in ws.items():
            for k, x in ks.items():
                words.setdefault(lang, {}).setdefault(w, {})[k] = max(words[lang].get(w, {}).get(k, 0), x)

    # Zigbee index: descriptions matched with the English words (only a single specific kind counts)
    en = sorted(words["en"].items(), key=lambda t: -len(t[0]))
    def match(text: str):
        t = f" {re.sub(r'[^a-z0-9.+/]+', ' ', text.lower())} "
        found = {}
        for w, ks in en:
            if f" {w} " in t:
                t = t.replace(f" {w} ", " # ")
                for k, x in ks.items():
                    found[k] = max(found.get(k, 0), x)
        best = sorted(((x * (kinds[k]["spec"] >= 2), k) for k, x in found.items() if k in kinds), reverse=True)
        if best and best[0][0] >= 0.9 and (len(best) == 1 or best[1][0] < best[0][0]):
            return best[0][1]
        return None
    z_path = SRC / "generated" / "zigbee_models.json"
    if args.z2m:
        z_path.write_text(json.dumps(import_z2m(args.z2m, match), ensure_ascii=False, indent=0), encoding="utf-8")
    zig = json.loads(z_path.read_text(encoding="utf-8")) if z_path.exists() else {"models": {}}

    # ---- validation
    alias: dict[str, str] = {}
    for kid, k in kinds.items():
        if not re.fullmatch(r"[a-z0-9_]+", kid):
            errors.append(f"kind id {kid}")
        if k["category"] not in cats:
            errors.append(f"{kid}: category {k['category']} is not an Editor category")
        if k["line"] not in lines:
            errors.append(f"{kid}: line {k['line']} is not in the Editor's 'What is it?' list")
        if k["line"].split(":")[0] != k["category"] and k["line"].split(":")[0] not in cats:
            errors.append(f"{kid}: line category")
        if not 0 <= k["spec"] <= 3:
            errors.append(f"{kid}: spec")
        for a in [k["label"], *k.get("aliases", [])]:
            if a in alias and alias[a] != kid:
                errors.append(f"alias '{a}' used by {alias[a]} and {kid}")
            alias[a] = kid
    for kid, v in vis["kinds"].items():
        if kid not in kinds:
            errors.append(f"visuals: unknown kind {kid}")
        elif line_icons.get(kinds[kid]["line"]) and kinds[kid]["line"].split(":")[1] and line_icons[kinds[kid]["line"]] != v["icon"]:
            errors.append(f"visuals: {kid} icon {v['icon']} differs from the Editor's {line_icons[kinds[kid]['line']]}")
    for kid in caps["profiles"]:
        if kid not in kinds:
            errors.append(f"capabilities: unknown kind {kid}")
    for integ, kid in hints["hints"].items():
        if kid not in kinds:
            errors.append(f"hint {integ}: unknown kind {kid}")
    for name, kid in ident["standard_names"].items():
        if not name.startswith("_") and kid not in kinds:
            errors.append(f"standard name {name}: unknown kind {kid}")
    for lang, ws in words.items():
        if lang not in LANGS:
            errors.append(f"language {lang}")
        for w, ks in ws.items():
            for k, x in ks.items():
                if k not in kinds:
                    errors.append(f"{lang} '{w}': unknown kind {k}")
                if not 0 < x <= 1:
                    errors.append(f"{lang} '{w}': weight {x}")
    for z, k in zig["models"].items():
        if k not in kinds:
            errors.append(f"zigbee {z}: unknown kind {k}")
    for p in ident["type_patterns"]:
        re.compile(p["regex"])
    if errors:
        print("DKB INVALID:\n  " + "\n  ".join(errors))
        return 1

    icons, tkeys = {}, {}
    for kid, prof in caps["profiles"].items():
        for i in prof.get("icons", []):
            icons[i] = kid
        for t in prof.get("translation_keys", []):
            tkeys[t] = kid
    dkb = {
        "version": DKB_VERSION, "built": dt.datetime.now(dt.timezone.utc).date().isoformat(),
        "sources": {"ha": ha.get("_source"), "zigbee": zig.get("_source"), "matter": ident["standard_names"].get("_source")},
        "kinds": {kid: {f: k[f] for f in ("label", "category", "family", "spec", "line") } | ({"carrier": True} if k.get("carrier") else {}) | ({"nature": k["nature"]} if k.get("nature") else {}) | ({"host": True} if k.get("host") else {}) | ({"mount": k["mount"]} if k.get("mount") else {}) for kid, k in kinds.items()},
        "alias": alias, "patterns": [{"regex": p["regex"], "fields": p["fields"]} for p in ident["type_patterns"]],
        "relation_words": ident["relation_words"], "view_words": ident.get("view_words", []), "hints": hints["hints"], "computer_integrations": hints["computer_integrations"],
        "icons": icons, "translation_keys": tkeys, "words": words, "zigbee": zig["models"],
    }
    OUT.write_text(json.dumps(dkb, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    n_words = sum(len(w) for w in words.values())
    print(f"DKB {DKB_VERSION}: {len(kinds)} kinds, {n_words} words in {len(words)} languages, {len(zig['models'])} Zigbee models "
          f"(of {zig.get('_definitions', '?')} definitions), {OUT.stat().st_size // 1024} KB -> {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
