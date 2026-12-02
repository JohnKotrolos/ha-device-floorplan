# The editor

The editor has a header with your floors, the three steps, the plan, and a list on the right. It always fits the window: the plan grows or shrinks to use the space that is left, and the legend under it always stays visible.

![The editor while placing devices](/screens/place-auto.webp){.shot}

## Header

- **The plan's name**, with its level, and **⋮**: that floor's menu (Floor settings, Frame the plan, turn 90°, Robots, Duplicate, Export, Delete). See [Floors and plans](/using/floors). With several floors there is one per floor, sorted by level.
- **+ New plan** adds a floor or a view.
- **The save status** (*Saving…* / *Saved*). There is no Save button: everything is saved automatically.
- **✓ I'm ready** appears after the first device is placed. See [I'm ready](/using/ready).
- **Undo / Redo**.
- **⚙ Settings & tools**: **Build your property** (or **Manage property**, see [Property](/using/property)), **Device inclusion** (which devices are offered), **AI assistants**, a new **Floorplan Dashboard** or **Mobile dashboard**, and **Show introduction**.

## Steps

The steps **1 Measure · 2 Mark rooms · 3 Place devices** turn into a green ✓ when done. You can click them in any order. In the Place step **Auto-place** sits next to them, with the number of devices it would place. **?** shows or hides a short step-by-step guide (it is remembered). Every step opens with the whole plan visible.

## The plan

Controls sit on the plan itself, in the corners:

| Corner | Control |
|---|---|
| Top right | **Layers**: show or hide devices, bonds, phantoms, light shapes, rooms, room shapes, measurements and the legend; and how markers are coloured (**Colour by**) and named (**Names**). See [Editor layers](/using/layers). In the Place step also the **moon** (see it at night) and the **phantom** button. |
| Bottom right | **Zoom**: − / + in 25 % steps, **Fit** for 100 %. (The mouse wheel scrolls the page; it doesn't zoom.) |
| Bottom left | **Scale bar**, once the plan is measured. |

Drag an empty spot to pan when zoomed in. Markers keep their size when you zoom.

## Bonds, phantoms and split devices

Drop a device onto another and the Editor asks whether they are one thing (**bond**) or just on the same spot. The phantom button creates a **phantom**, a combined value from several devices. A device in two places is a **split device**. All three are explained in [Concepts](/together/); the small **ⓘ** next to them in the Device Inspector gives a short reminder.

## The list

The right column changes with the step: **Measurements** in step 1, **Rooms on this floor** in step 2, the **Device Explorer** in step 3. Click a device and the **[Device Inspector](/using/devices#the-device-inspector)** opens over it. On narrow screens it moves below the plan.

## Legend and display options

Under the plan: the **Legend** (Zigbee, Wi-Fi / Ethernet, Other / cloud, Approximate, Bonded, Same spot, Phantom); **⌄** folds it. **Colour by** (Connection, Status or None) and **Names** (on hover, always or off) are in the **Layers** menu.
