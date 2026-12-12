// 0.15.4: shared by the Floorplan Editor and the cards (bundled into both by tools/build.mjs).
/** 0.15: the icon of a "What is it?" line, and the entity kinds whose own Home Assistant icon fits it (those keep
 *  HA's icon, which follows the state). Lines not listed ("Other …") keep HA's icon. */
const WHAT_ICON = {
  // 0.15.4 (SPEC-DEVICE-IDENTIFICATION §6): the kinds device identification finds
  "lights:light": ["mdi:lightbulb", ["light"]], "plugs_switches:plug": ["mdi:power-socket-eu", ["switch", "light"]],
  "climate:ac": ["mdi:air-conditioner", ["climate"]], "climate:fan": ["mdi:fan", ["fan"]],
  "appliances:air_purifier": ["mdi:air-purifier", ["fan"]], "appliances:dehumidifier": ["mdi:air-humidifier", ["humidifier"]],
  "contacts:door": ["mdi:door", ["binary_sensor", "cover"]], "contacts:window": ["mdi:window-closed-variant", ["binary_sensor", "cover"]],
  "covers:shutter": ["mdi:window-shutter", ["cover"]], "contacts:garage": ["mdi:garage", ["cover", "binary_sensor"]], "security:lock": ["mdi:lock", ["lock"]],
  "motion:motion": ["mdi:motion-sensor", ["binary_sensor"]], "sensors:temp": ["mdi:thermometer", ["sensor"]],
  "security:alarm": ["mdi:shield-home", ["alarm_control_panel"]], "safety:smoke": ["mdi:smoke-detector-variant", ["binary_sensor"]], "cameras:camera": ["mdi:cctv", ["camera"]],
  "appliances:washer": ["mdi:washing-machine", []], "appliances:dryer": ["mdi:tumble-dryer", []], "appliances:dishwasher": ["mdi:dishwasher", []],
  "appliances:oven": ["mdi:stove", []], "appliances:fridge": ["mdi:fridge-outline", []], "appliances:coffee": ["mdi:coffee-maker-outline", []],
  "appliances:printer": ["mdi:printer-3d", []], "appliances:vacuum": ["mdi:robot-vacuum", ["vacuum"]], "appliances:mower": ["mdi:robot-mower", ["lawn_mower"]],
  "media:tv": ["mdi:television", ["media_player"]], "media:speaker": ["mdi:speaker", ["media_player"]], "network:router": ["mdi:router-wireless", []],
  "energy:meter": ["mdi:meter-electric", ["sensor"]], "energy:solar": ["mdi:solar-power", ["sensor"]], "energy:battery": ["mdi:home-battery", ["sensor"]],
  "moving:phone": ["mdi:cellphone", []], "moving:car": ["mdi:car", []], "garden:valve": ["mdi:valve", ["valve", "switch"]], "garden:plant": ["mdi:flower", ["plant", "sensor"]],
  "buttons:panel": ["mdi:tablet-dashboard", []], "buttons:remote": ["mdi:remote", ["event", "sensor", "binary_sensor", "button", "remote"]], "lights:wall_switch": ["mdi:light-switch", []],
  "plugs_switches:strip": ["mdi:power-socket-eu", []], "plugs_switches:relay": ["mdi:electric-switch", ["light"]], "security:doorbell": ["mdi:doorbell-video", []],
  "helpers:service": ["mdi:puzzle-outline", []], "helpers:room": ["mdi:home-search-outline", []], "network:bt_proxy": ["mdi:bluetooth-connect", []],
  "network:hub": ["mdi:hub-outline", []],
  "buttons:controller": ["mdi:tune-vertical-variant", []], "network:client": ["mdi:lan-connect", ["device_tracker"]], "appliances:printer_part": ["mdi:printer-3d-nozzle", []],
};
/** 0.15.4: the icon a "What is it?" line gives a device led by entity eid; null = keep Home Assistant's (it fits). */
function dfWhatIcon(line, eid) {
  const wi = line && WHAT_ICON[line];
  return wi && !wi[1].includes(String(eid || "").split(".")[0]) ? wi[0] : null;
}

export { WHAT_ICON, dfWhatIcon };
