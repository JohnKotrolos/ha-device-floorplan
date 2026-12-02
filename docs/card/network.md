# Network

How every device connects, where it really is: Zigbee, Wi-Fi / LAN, Matter, Bluetooth, Z-Wave, with links, signal and roles.

![The Network overlay](/screens/card-network.webp){.shot}

## On the plan

- **Icon** = connection: Zigbee, Wi-Fi / LAN, Matter, Bluetooth, Z-Wave. No values on the plan; the signal is in the device's popup.
- **Colour and shape** = role: coordinator (amber diamond), router / repeater (blue square), hub or bridge (blue square), end device (green), other devices (grey), unavailable (red).
- **Ring** = Zigbee link quality: 0–99 red, 100–149 orange, 150–199 yellow-green, 200–255 green. It comes straight from ZHA; you don't need to enable any LQI sensor.
- **Lines**: Zigbee links between placed devices (ZHA), coloured by LQI, and dashed lines from devices to their hub or bridge.
- **Links to another floor**: a device here whose router, coordinator, access point or hub is on another floor shows that device **faded at its spot** from its own floor, with a normal line. Hover it for its name and floor. For Zigbee this is shown for devices without a router next to them on this floor, with their strongest link. It works best when your floor plans line up (same outline and scale).
- **Wi-Fi / LAN from your router**: with a router integration that tracks network devices and reports the access point (FRITZ!Box: *Configure* → device tracking on), each Wi-Fi / LAN device gets a line to the router or repeater it's connected to: **solid = cable, dotted = Wi-Fi**, one colour per access point. The router and repeaters are found by name among the devices on your plan and show as diamonds (*Router / access point*). The legend counts the devices per access point (*FRITZ!Box: 30 Wi-Fi, 6 cable*), the popup shows the access point, cable or Wi-Fi, the Wi-Fi network and the IP. The ring is the device's own signal sensor (good / fair / weak), when it has one.
- **Legend** under the plan: tap a role to hide or show it, tap an **LQI range** to hide or show its Zigbee links, **Refresh** reloads the Zigbee data (the time of the last update is next to it; it also refreshes by itself every few minutes while Network is open).
- **Layers**: show **several connections at once** (Zigbee + Matter, for example) or *Default*, lines and legend on or off. Only what applies to the connections shown is offered: with just Wi-Fi / LAN there's no Zigbee links, LQI or Refresh. What a viewer picks is remembered on that screen.
- **Popup**: connection, role, LQI / RSSI, the **path** to the coordinator, and **Connected devices**: for a router, the Zigbee devices that connect through it; for a hub or bridge, the devices behind it. Tap one to highlight it on the plan.

## Card editor → Network

connections shown by default, the Layers button, Zigbee links and their minimum LQI, hub links, Wi-Fi / LAN links, legend, connection names next to icons, only weak signals.
