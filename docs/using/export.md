# Export and import

Open the floor's **⋮ → Export floor** (or *Export…* in the I'm ready summary). With a [property](/using/property), the site plan can also export the complete property.

![Export](/screens/export.webp){.shot}

| Format | Contains | Good for |
|---|---|---|
| **CSV** | One row per device: name, device id, area, plan, connection, type, manufacturer, model, x/y in % of the image, x/y in metres (if measured), status | Spreadsheets, inventory, network planning |
| **JSON backup** | The whole plan: settings, image (embedded), measurements, room pins, hidden rooms, positions, split-device box spots, light shapes, bonds and phantoms | Backups, moving to a new Home Assistant |
| **PNG** | The plan with the devices drawn on it and a legend | Printing, handing over to an electrician or installer |
| **AI description** (Markdown) | This floor in plain words: rooms, how they connect (open, passage, door, wall), left and right at each opening, heights, thermal behaviour, light levels and each device's spot | Giving an AI agent (ChatGPT, Claude…) your home's layout; Home Assistant's own voice assistants get it live with **⚙ → AI assistants** |

::: warning Share carefully
These files show your home's layout and where your devices, sensors and cameras are.
:::

## AI assistants

**⚙ → AI assistants → Share floorplan with AI assistants** lets the assistants of Home Assistant (local or cloud, also through its MCP Server) ask Device Floorplan about your home:

| About | Try asking |
|---|---|
| Where devices and rooms are, what is near, the way between rooms | *Which temperature sensor is nearest to the window?* |
| [Thermal behaviour](/using/heating#thermal-behaviour), also for an earlier month | *Which room loses heat fastest? Is the living room warming up faster than last month?* |
| [Light levels](/reference/card#light-levels): with all lights on, with the lights on now, the darkest spot, and your light sensors | *Which rooms are dark? How many lumens would help in the hallway?* |

Only devices you expose to Assist are used. Light levels are worked out by the Floorplan card: after setting up or changing your lights, open each measured floor's dashboard once as an administrator.

## Import a backup

In **+ New plan**, choose **Import a plan from a file (.json)**. A new plan is created with the image, measurements, rooms, positions, bonds and phantoms.

**How devices are found**, in this order: the same device id, then the Zigbee IEEE address, then the MAC address, then exactly the same name. On the same Home Assistant everything matches by id. On another installation ids differ, so Zigbee and network devices match by address and the rest by name.

**When a device isn't found** it is simply not placed: the message after the import says *N devices matched, M not found here*. Those devices stay in the list as *to place*. Bonds and phantoms keep the devices that were found (a bond with fewer than two left is dropped).

::: tip After importing on another Home Assistant
Check the devices that matched **by name**: two devices with the same name (e.g. *Motion sensor*) can swap places. Rooms are matched by area id or name; room pins of rooms that don't exist are left out.
:::

If the original floor already has a plan, the import gets the next free level; change it in Floor settings.
