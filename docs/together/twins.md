# Twin devices

**One physical device that Home Assistant lists twice. Device Floorplan shows it once.**

Some hardware appears in Home Assistant as two devices. The most common case is an ESP32 board: its ESPHome device (Wi-Fi) and its Bluetooth side, which Home Assistant lists as a second device "connected via" the first one. On your wall it is one box, so on the plan it should be one marker.

<div class="legend">
  <div><b>Twin</b><span>One physical device, two entries in Home Assistant. Device Floorplan merges them: one marker.</span></div>
  <div><b>Bond</b><span>Several physical devices on one spot that you treat as one. See <a href="/together/bonds">Bonds</a>.</span></div>
</div>

## How Device Floorplan merges them

It happens automatically. You don't need to do anything:

- A device that is **connected via** another device in Home Assistant **and has no entities of its own** is the same physical thing as that device. It is merged into it.
- The merged twin gets **no row of its own** in the device list, no marker on the plan and no count in *To place*.
- The device it was merged into shows the chip **Includes its twin device** in its Device Inspector. Hover over or tap the chip to see the twin's name.

- The twin's connection is added to the merged marker: on the **Network** overlay, an ESP32 shows both Wi-Fi and Bluetooth.

Nothing changes in Home Assistant. Both devices stay as they are, and every entity stays a normal entity.

::: info Your router's view of the same device
Routers like FRITZ!Box, UniFi or ASUSWRT list every Wi-Fi device as a network client with its MAC address. Device Floorplan skips those clients automatically. It still reads them: when a client's MAC matches one of your placed devices, the Network overlay uses it to show which access point that device is connected to.
:::

## Same MAC address: twins with their own entities

Some twins have entities of their own (a battery, sensors): the same device seen through a second integration. When two devices have **the same MAC address** in Home Assistant, Device Floorplan merges them too: one marker, and each overlay takes what it needs from either side (the battery for Health, the sensors for Live). A twin is offline only when both sides are.

- The real device always leads: a router's or Bluetooth's entry for it (only a tracker, an internet switch or nothing at all) never takes over, and if that entry was the one on the plan, the real device takes over its marker.
- Only a twin with functions of its own gets a line in the Device Inspector ("Also via UPnP · twin"); a router's view of the device shows on the Wi-Fi chip ("Seen by FRITZ!Box").
- Wrong guess? Open the device → **Advanced → Separate them** (Undo right away). It stays separate; both devices then show **Treat as twins again**.
- Placed both already? The Device Inspector says **Twin of …** with **Keep one marker**, and a dotted grey line joins them while you select either.
- Found one that Device Floorplan doesn't recognise? Drag one onto the other and choose **Same device (twin)**.
- A router's own entry for the device (FRITZ!, UniFi…) is never merged: it stays skipped, and is only read for the access point.

## Twin, bond or split?

| It is… | Feature | On the plan |
|---|---|---|
| One device listed **twice** in Home Assistant | Twin (automatic) | One marker |
| **Several devices** that are one thing in your home | [Bond](/together/bonds) | One marker, green ×N |
| **One device** that acts in **more than one place** | [Device parts](/together/split) | The device plus its parts where they act, joined by slate dashed lines |

Hubs and bridges are never merged. Their devices have entities of their own, so each one keeps its own marker.

::: tip Not the same as twin bars
Two sensors on one door or window (for example the window and its shutter) can share a bar on the plan as **twin bars**. They are two real devices, each with its own marker. See [Doors, windows and shutters](/using/openings).
:::
