# Robot vacuums

Device Floorplan shows your robot vacuum on the plan while it cleans, draws its path, and remembers when each room was cleaned. The **Cleaning** overlay shows all of it.

## What you need

- A robot vacuum in Home Assistant (any `vacuum` entity).
- For the live position and path: a **map integration** that reports where the robot is, for example Xiaomi Cloud Map Extractor, Dreame Vacuum, Roborock Custom Map or AnyVac. **Valetudo** robots work out of the box over MQTT: Device Floorplan finds Valetudo's map camera and makes a map sensor for it (`sensor.<camera>_floorplan`) on the robot's device.
- Rooms with a shape on your plan (step 2 · Mark rooms).

A robot without a map works too: place it on the plan like any device. The card shows it there (that spot is its dock), and rooms you start from the card count as cleaned when it docks.

## Line the robot's map up with your plan

In the Floorplan Editor, open the plan's ⋮ menu → **Robot vacuum…**, then **+ Add a robot…**.

1. **Map of …**: the map entity of the robot. The one on the robot's own device is suggested first.
2. **Auto-align from rooms**: matches the robot's rooms with your Rooms by name, or by Home Assistant's room mapping (**Map vacuum segments to areas** in the robot's settings, Home Assistant 2026.3+). The robot's room numbers are shown next to their names.
3. Fine-tune by hand: drag the map, drag the sides of its frame to stretch or squeeze it, drag a corner to resize it, turn it or mirror it. **⤢ Fit to plan** brings a map that is far too big or small back inside your plan. The **Map picture** slider shows the robot's own map underneath.
4. **How often to clean**: one pace for all rooms (default every 7 days) and, where it differs, per room, or *Never due*.
5. **Save**.

The robot's own map is never changed: this only tells the card where to put the robot on your plan. A robot that cleans several floors is aligned on each plan; the card shows it on the floor whose map it is using.

## On the card

What the robot shows on the dashboard: see [Cleaning](/card/cleaning).

## Automations

The plan's sensor has a `due` attribute: the rooms that are due. See [Actions, events and blueprint](/reference/automations#clean-what-is-due).
