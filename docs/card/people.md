# People

Card editor → **People** → **Add person**:

- **Person**: the person entity (picture, home / away).
- **Room sensor 1**: any entity whose state is a room: Bermuda's *Area* sensor, ESPresense, a room-presence or template sensor, a phone's area sensor.
- **Room sensor 2**: used when sensor 1 is unknown or reports a room that isn't on this plan (e.g. sensor 1 = watch, sensor 2 = phone).
- **Position from Sextant** (shown when the [Sextant](https://github.com/davidcoulson/sextant) integration is installed): the person appears where Sextant places them, inside their room, and glides when they move. If Sextant has no recent position for them, they go back to the room pin. At least two rooms must be in both. Device Floorplan lines Sextant's map up with your plan by itself, from the rooms both know (same Home Assistant areas).

The state is matched to a room pin by the area's name, its id or one of its aliases. The person's picture (or initials) sits at that room's pin; several people in one room sit side by side.

| Situation | On the card |
|---|---|
| Home, room known | Avatar at the room pin |
| Room sensor reports low confidence (attribute `confidence` below 0.5 / 50 %) | Avatar faded, dashed |
| Home, no room known | In the **Home** row under the plan (Live) |
| Away | Not shown |

![People in their rooms](/screens/card-people.webp){.shot}

People show in **Live** (the People overlay is gone since 0.9.0). **Also show people in these overlays** adds them to other overlays too.
