# The dashboard card

Your plan, live on a Home Assistant dashboard: tap the plan to control your home, switch overlays to see it another way.

The easiest way to add the card is **I'm ready → Add to dashboard** in the Floorplan Editor. You can also add it like any other card: search for **Device Floorplan** in the card picker.

![The card on a dashboard](/screens/card.webp){.shot}

::: tip What a tap does
**Lights, switches, plugs and fans** switch on / off. **Covers, locks, ACs and thermostats** open their controls (open / stop / close, position, mode, target). **Readings** open a popup with the last 24 hours. **Hold** (or right-click) always opens the details. Change it per kind or per device in the card editor.
:::

## On the dashboard: calm by design

The card shows your plan and its **overlay buttons**. That's all there is to do on the dashboard:

| Overlay | What it shows |
|---|---|
| **Plan** | The plan with your room names. |
| **[Live](/card/live)** | What is happening at home right now: lights on, motion, open doors, appliances and media running. |
| **[Lights](/card/lights)** | Only lights, with their light pools, All off / All on and your scenes. |
| **[Comfort](/card/comfort)** | Temperature and humidity per room, ACs and thermostats. |
| **[Security](/card/security)** | Doors, windows, motion, locks, alarms, smoke / leak / gas, cameras. |
| **[Network](/card/network)** | How each device connects, with links, signal and roles. |
| **[Health](/card/health)** | Battery levels and offline devices. |
| **[Energy](/using/energy)** | What your devices used today, room by room, with flow lines. |
| **[Cleaning](/card/cleaning)** | Your robots, their path and when each room was last cleaned. |
| *[Your own](/card/custom)* | Overlays you make in the card editor. |

And on every overlay: **[Home Replay](/card/replay)** (the last hours, played back), **[Day & night](/card/night)** (the night look) and **[People](/card/people)** in their rooms.

**One device, one marker per overlay.** Each overlay shows a device once, using one of its entities (the *leading* one: icon, colour, on/off, tap). Its other sensors are in its popup, or shown as small extra lines if you add them (see [Edit markers](/reference/card#edit-markers)). The look follows the kind of device everywhere: round markers for lights, switches, doors and motion; the climate chip for ACs and thermostats (compact in Live and your own overlays, full in Comfort); reading chips for temperature and humidity; battery chips.

Close markers spread out side by side so each stays readable; a thin line points to the real spot. Markers get smaller with the card: in a narrow column or the editor's preview they scale down instead of covering the plan.

### Tapping

| Tap on | Does (default) |
|---|---|
| A light, switch, plug or fan | Switches it on / off ([bonds](/together/bonds): all of them) |
| A cover (blind, shutter, garage door, gate) | Its controls: open / stop / close and the position. Bonded covers: each one plus *All* |
| A reading (temperature, humidity, battery) | A popup: each reading with its value and the last 24 hours |
| An AC, thermostat or lock | Home Assistant's controls |
| A phantom | Its devices with their values (and a graph for readings) |
| A device in Network | Its connection, role, signal, the path to the coordinator and the devices connected through it |
| A person | Home Assistant's details of the person |
| Anything else | Home Assistant's details (more-info) |

### What works with what

| | All integrations | Signal sensor enabled | ZHA + admin user | Zigbee2MQTT | Users without admin rights |
|---|:-:|:-:|:-:|:-:|:-:|
| States, values, taps, popups | ✓ | ✓ | ✓ | ✓ | ✓ |
| Connection icon in Network | ✓ | ✓ | ✓ | ✓ | ✓ |
| Signal in the popup (dBm, %, LQI) | | ✓ | ✓ | ✓ (linkquality sensor) | ✓ |
| Zigbee roles, LQI ring, links, path | | | ✓ | not yet | |
| *N new · Place them* hint | | | admins only | | |

## How the plan is built

Everything on the plan sits in one of five layers. Each layer has its own rules, so things never fight over the same spot.

| Layer (bottom → top) | What's in it | How it behaves |
|---|---|---|
| 1. **Plan** | The picture of your floor, the night look | Doesn't react to taps |
| 2. **Rooms** | Room shading (heatmap, energy, last cleaned), motion and presence glow, room names | Tap a room for its details |
| 3. **Markers** | Device icons, info chips (temperatures, energy…), camera dots | Spread out automatically so none overlap |
| 4. **Windows** | Camera pictures, appliance status ("Drying · 2 min", "Ready to unload") | Attached to their marker with a connecting line, placed after the markers; never pushed around by markers, they only avoid each other and the plan's edges |
| 5. **Popups and menus** | Info cards, device lists, the Layers menu | Above everything; tap outside or ✕ to close |

## Several floors

A card can show several plans: at the top of the card editor, floor tabs **1 · 2 · +** like Home Assistant's stack editors, each tab one plan from the Floorplan Editor. The card opens the first floor (or the one you last looked at on that screen).

On the card a round **floor button** sits right next to the **Layers** button, on its right (with one floor, Layers keeps that spot), with the floor's level from Home Assistant as a badge (0, 1, -1…). Tap it: it turns into a slim floor rail opening towards the plan (▲ · floors, highest on top · ▼); pick a floor and it folds back into the button. Swipe up / down on a touch screen also changes floors. The plan always keeps its full width.

Switch floors from other cards too: `floor:` in the action, or `?floor=first_floor` in a link (see below).

**With a [property](/using/property)** the floor rail shows the whole place: the site plan, the house's floors, other buildings and side views. **Floor when the card opens** (card editor) chooses where the card starts. On the site plan the house's devices sit in place on the house, and with **House picture over the site plan** (Look) the house's own picture shows on top, at the strength you choose; viewers switch it under Layers.

## Pinch to zoom & swipe

In the card editor, next to **Tap** and **Long press**:

- **Pinch to zoom**: two fingers zoom the plan (1× to 4×), Ctrl + wheel or a trackpad pinch on a computer. While zoomed, one finger moves the plan, a quick tap still opens a marker, and **Fit** (bottom right) glides back. Markers, people and labels keep their size; the plan and its light effects grow. **Off by default**, so wall panels stay as they are. In YAML: `zoom: true`.
- **Swipe to change floor**: up / down for the next floor, left / right between plans of one floor (touch screens, on by default, `floor_swipe: false` turns it off). While zoomed in, a swipe moves the plan instead.

## Bonds, phantoms and split devices

A [bond](/together/bonds) is always **one** marker, with the bond's name from the Floorplan Editor (no badge on the card: it is one device). Its value is combined: lights *2 of 3* in the popup, sensors one chip with the average, batteries the lowest. A [phantom](/together/phantoms) looks like any other reading or marker; its devices keep their own markers and its popup lists them. A [split device](/together/split) shows each placed entity where it acts; Network and Health show the device at its hardware spot.

For sensors you choose how a combined value shows: **Comfort → Bonds and phantoms with several sensors show** average, lowest or highest (default for all), or per bond / phantom in the device list (**Value on the plan**, including *one sensor*). The popup shows the combined value large and every sensor below it.
