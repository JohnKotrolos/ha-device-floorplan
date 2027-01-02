"""The notifications' texts in the language of the Home Assistant system (Settings → System → General).

notify_texts.json is made by tools/build.mjs from src/i18n (keys "ntf."); a text that has no translation is in English.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant

_TEXTS: dict[str, dict[str, Any]] = {}


def load_texts() -> None:
    """Read the texts once (blocking: call it in the executor)."""
    try:
        _TEXTS.update(json.loads((Path(__file__).parent / "notify_texts.json").read_text(encoding="utf-8")))
    except (OSError, ValueError):
        pass


def _plural(lang: str, n: int) -> str:
    if lang == "uk":
        if n % 10 == 1 and n % 100 != 11:
            return "one"
        return "few" if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14 else "many"
    return "other" if lang == "zh" or n != 1 else "one"


def text(hass: HomeAssistant, key: str, **values: Any) -> str:
    """One text of the system's language, its {places} filled; n picks the plural."""
    code = (hass.config.language or "en").lower()
    lang = code.split("-")[0]
    if lang not in _TEXTS or code.startswith(("zh-hant", "zh-tw", "zh-hk", "zh-mo")):
        lang = "en"
    found = _TEXTS.get(lang, {}).get(key)
    if found is None:
        lang, found = "en", _TEXTS.get("en", {}).get(key, key)
    if isinstance(found, dict):
        found = found.get(_plural(lang, int(values.get("n", 0)))) or found["other"]
    for name, value in values.items():
        found = found.replace(f"{{{name}}}", str(value))
    return found
