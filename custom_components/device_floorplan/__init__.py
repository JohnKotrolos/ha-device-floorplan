"""Device Floorplan: put your Home Assistant devices on your own floorplan images.

One position (percent of the image) per device per plan, a sidebar planner to
place them quickly, one sensor per plan with all positions, and a
`device_floorplan.get_positions` action.
"""

from __future__ import annotations

import logging
import time
from pathlib import Path

import voluptuous as vol
from homeassistant.components import frontend, panel_custom, persistent_notification
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import (
    EVENT_HOMEASSISTANT_STARTED,
    EVENT_HOMEASSISTANT_STOP,
    Platform,
)
from homeassistant.core import (
    HomeAssistant,
    ServiceCall,
    ServiceResponse,
    SupportsResponse,
    callback,
)
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from . import websocket as ws_api
from .const import (
    CARD_URL,
    DATA_DEFER_DEVICES,
    DATA_REGISTERED,
    DOMAIN,
    NAME,
    PANEL_COMPONENT,
    PANEL_URL_PATH,
    SIDEBAR_TITLE,
    START_NOTIFICATION_ID,
    STATIC_URL,
    VERSION,
)
from .devices import build_plan_payload
from .http import FloorplanImageView, FloorplanUploadView
from .new_devices import NewDeviceWatcher
from .robots import RobotWatcher
from .spatial import Home
from .store import FloorplanData

_LOGGER = logging.getLogger(__name__)

PLATFORMS = [Platform.SENSOR, Platform.IMAGE]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

SERVICE_GET_POSITIONS = "get_positions"
SERVICE_SHOW_OVERLAY = "show_overlay"
EVENT_SHOW_OVERLAY = f"{DOMAIN}_show_overlay"


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    async def _get_positions(call: ServiceCall) -> ServiceResponse:
        data: FloorplanData | None = hass.data.get(DOMAIN)
        if data is None:
            raise ServiceValidationError(f"{NAME} is not set up")
        plan = data.find_plan(call.data["plan"])
        if plan is None:
            raise ServiceValidationError(f"Unknown plan: {call.data['plan']}")
        return build_plan_payload(hass, data, plan)

    hass.services.async_register(
        DOMAIN,
        SERVICE_GET_POSITIONS,
        _get_positions,
        schema=vol.Schema({vol.Required("plan"): cv.string}),
        supports_response=SupportsResponse.ONLY,
    )

    # 0.13.9.5: the floorplan as facts (rooms, connections, where things are), for automations; the AI tools
    # in llm.py answer from the same code.
    def _home() -> Home:
        data: FloorplanData | None = hass.data.get(DOMAIN)
        if data is None:
            raise ServiceValidationError(f"{NAME} is not set up")
        return Home(hass, data)

    spatial_services = {
        "get_layout": (
            lambda call: _home().layout(call.data.get("floor"), call.data.get("room")),
            {vol.Optional("floor"): cv.string, vol.Optional("room"): cv.string},
        ),
        "locate": (lambda call: _home().locate(call.data["target"]), {vol.Required("target"): cv.string}),
        "nearest": (
            lambda call: _home().nearest(call.data["target"], None, call.data.get("category"), call.data.get("limit", 5)),
            {
                vol.Required("target"): cv.string,
                vol.Optional("category"): cv.string,
                vol.Optional("limit", default=5): vol.All(vol.Coerce(int), vol.Range(min=1, max=20)),
            },
        ),
        "between": (
            lambda call: _home().between(call.data["from"], call.data["to"]),
            {vol.Required("from"): cv.string, vol.Required("to"): cv.string},
        ),
    }
    for service, (answer, schema) in spatial_services.items():

        async def _spatial(call: ServiceCall, answer=answer) -> ServiceResponse:
            return answer(call)

        hass.services.async_register(DOMAIN, service, _spatial, schema=vol.Schema(schema), supports_response=SupportsResponse.ONLY)

    async def _show_overlay(call: ServiceCall) -> None:
        # Cards with this card_id (on every screen) switch to the overlay (#47).
        hass.bus.async_fire(
            EVENT_SHOW_OVERLAY,
            {
                "card_id": call.data["card_id"],
                "overlay": call.data.get("overlay"),
                "floor": call.data.get("floor"),
            },
        )

    hass.services.async_register(
        DOMAIN,
        SERVICE_SHOW_OVERLAY,
        _show_overlay,
        schema=vol.Schema(
            vol.All(
                {
                    vol.Required("card_id"): cv.string,
                    vol.Optional("overlay"): cv.string,
                    vol.Optional("floor"): cv.string,
                },
                cv.has_at_least_one_key("overlay", "floor"),
            )
        ),
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    data = FloorplanData(hass)
    await data.async_load()
    from .devices import default_main_entity
    data.migrate_split(lambda dev: default_main_entity(hass, data, dev))  # 0.5.1, #91
    from .devices import migrate_replaced
    try:
        migrate_replaced(hass, data)  # 0.6.0, #106
    except Exception:
        _LOGGER.warning("Could not migrate replaced devices", exc_info=True)
    from .identify import load_dkb

    # 0.15.5: the Device Knowledge Base, read once off the event loop
    dkb = await hass.async_add_executor_job(load_dkb, str(Path(__file__).parent / "dkb.json"))
    _LOGGER.debug("Device Knowledge Base %s loaded", dkb)
    from .devices import pin_categories
    try:
        pin_categories(hass, data)  # 0.15.4: devices set up before keep their category until the user accepts
    except Exception:
        _LOGGER.warning("Could not keep the device categories", exc_info=True)
    await hass.async_add_executor_job(
        lambda: data.images_path.mkdir(parents=True, exist_ok=True)
    )
    hass.data[DOMAIN] = data

    # 0.14.9.42: HA's lifecycle, so history (Activity, "x ago") can leave out what a
    # restart restores. Only while HA starts (a reload of the integration isn't a restart).
    def _ms() -> int:
        return int(time.time() * 1000)

    if not hass.is_running:
        data.restart_begin(_ms())

        @callback
        def _started(_event) -> None:
            data.restart_started(_ms())

        hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, _started)

    @callback
    def _stopping(_event) -> None:
        data.restart_stop(_ms())

    hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _stopping)

    # Static paths, the upload view and websocket commands cannot be
    # unregistered, so register them once per HA run.
    if not hass.data.get(DATA_REGISTERED):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "frontend"), False)]
        )
        hass.http.register_view(FloorplanUploadView(hass))
        hass.http.register_view(FloorplanImageView(hass))
        # The dashboard card is loaded on every dashboard.
        frontend.add_extra_js_url(hass, f"{CARD_URL}?v={VERSION}")
        # Sidebar icon "dfp:floorplan-edit", loaded on every page so the sidebar has it at once.
        frontend.add_extra_js_url(hass, f"{STATIC_URL}/device-floorplan-icons.js?v={VERSION}")
        ws_api.async_register(hass)
        hass.data[DATA_REGISTERED] = True

    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL_PATH,
        webcomponent_name=PANEL_COMPONENT,
        sidebar_title=SIDEBAR_TITLE,
        sidebar_icon="dfp:floorplan-edit",
        module_url=f"{STATIC_URL}/device-floorplan-panel.js?v={VERSION}",
        require_admin=True,
        config={},
    )

    # Right after the config flow HA lists every device of the new entry in a
    # "Name and assign area" dialog. Plan devices don't belong in an area, so
    # attach them from the next start on (entities work the same meanwhile).
    fresh = bool(entry.data.get("fresh_setup"))
    if fresh:
        # Clear the flag before the update listener exists (it would reload).
        hass.config_entries.async_update_entry(entry, data={})
    if not data.plans:
        # Safety net for users who clicked through HA's dialogs: one link to the editor.
        # Dismissed when the first plan is created (store.create_plan).
        persistent_notification.async_create(
            hass,
            f"Open the **[Floorplan Editor](/{PANEL_URL_PATH})** in your sidebar to create your "
            "first plan: name it, add a floorplan image and put your devices on it.",
            f"{NAME} is ready",
            START_NOTIFICATION_ID,
        )
    NewDeviceWatcher(hass, entry, data).async_start()
    RobotWatcher(hass, entry, data).async_start()
    from .sextant import SextantWatcher

    SextantWatcher(hass, entry, data).async_start()  # 0.16.10: proxies follow Sextant when the floor is set so
    from .thermal import Thermal

    await Thermal(hass, entry, data).async_start()  # stuck readings and Thermal behaviour
    from .light_levels import LightLevels
    from .zigbee2mqtt import Zigbee2Mqtt

    data.levels = LightLevels(hass)
    await data.levels.async_load()

    data.z2m = Zigbee2Mqtt(hass)  # listens only once Network is opened in a home that has it
    entry.async_on_unload(data.z2m.stop)
    entry.async_on_unload(entry.add_update_listener(_options_updated))

    hass.data[DATA_DEFER_DEVICES] = fresh
    try:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    finally:
        hass.data[DATA_DEFER_DEVICES] = False
    return True


async def _options_updated(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    unloaded = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
    if unloaded:
        data = hass.data.get(DOMAIN)
        if data is not None and hasattr(data, "async_flush"):
            await data.async_flush()  # 0.11: a pending save is written before the reload reads it
        frontend.async_remove_panel(hass, PANEL_URL_PATH)
        hass.data.pop(DOMAIN, None)
    return unloaded
