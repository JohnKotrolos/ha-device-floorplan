# Privacy and stored data

A floorplan with device positions is a map of your home: where the cameras, door sensors and alarm are. Device Floorplan treats it that way.

## Everything stays in Home Assistant

No cloud service is used. The only external request is for integration logos in the device list (from Home Assistant's brands server, the same one Home Assistant itself uses); without internet, type icons are shown instead.

## Images need a login

Plan images are served at `/api/device_floorplan/image/…` **only to logged-in users**. The planner and the card use short-lived signed URLs. The `image.` entity uses Home Assistant's own protected image proxy.

Images you link from `config/www` are public at `/local/…`, like everything in that folder. Their backup copy is stored privately.

## Where data is stored

| What | Where |
|---|---|
| Plans, positions, room pins, measurements, hidden rooms, skipped devices | `.storage/device_floorplan` |
| Thermal behaviour: how much each room warmed or cooled (no temperatures). Shown for the last 30 days, kept for two years so periods can be compared | `.storage/device_floorplan.thermal` |
| Light levels for AI assistants: an estimate per room and light | `.storage/device_floorplan.light_levels` |
| The last Zigbee2MQTT map (after Refresh) | `.storage/device_floorplan.zigbee2mqtt` |
| Uploaded images, sample-plan copies, backups of linked images | `config/device_floorplan/` |
| Display preferences (layers, names, guide, zoom) | Your browser |

Everything except your browser's preferences is included in Home Assistant backups.

## AI assistants

Nothing goes to an AI assistant unless you switch on **⚙ → AI assistants → Share floorplan with AI assistants**. Then it can ask for your layout, thermal behaviour and light levels, for the devices you expose to Assist. A cloud assistant sends what it asks for to its provider; a local one doesn't.

## Exports

CSV, JSON and PNG exports show your layout and device locations. Share them carefully.

## Removing everything

Delete each plan (⋮ → Delete…), then remove the integration in **Settings → Devices & services**. To remove all traces, also delete `config/device_floorplan/` and the files in `.storage` whose names start with `device_floorplan`.
