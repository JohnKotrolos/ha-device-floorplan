# Day & night

At night the plan darkens and the lights that are on glow where they are, in their own colour and brightness.

![The Lights overlay at night](/screens/card-night.webp){.shot}

Card editor → **Day & night**:

| Setting | Default | What it does |
|---|---|---|
| **Day & night** | Follow the sun | **Follow the sun**: daylight until sunset, then gradually darker until the sun is 6° below the horizon (and the other way round at dawn). **Fixed times**: night from *Night starts* to *Night ends*, with a 30-minute fade. **Follow Home Assistant's dark theme**. **Always night**. **Off**. |
| **Night starts / ends** | 20:00 / 07:00 | For *Fixed times*, and for *Follow the sun* while the Sun integration is missing. |
| **Use the night look in** | Plan, Live, Lights, People | Readability first: Comfort, Security, Network and Health stay in daylight unless you add them. Custom overlays can be added too. |
| **How dark the night gets** | 70 % | |
| **Style** | Moonlight | Deep blue, or *Dim* (darker, neutral). |
| **Dim quiet markers at night** | On | Markers that are off or idle get softer; active ones (a lamp on, motion, an open door) stay bright. |
| **Closed shutters darken their room by day** | On | Daylight spreads through rooms with a [shape](../using/rooms.md): a window always lets light in, a shutter by how far it's open (electric ones by position, manual ones by their contact), doors don't count. A room without windows or shutters takes the average of the rooms its shape touches or overlaps; a gap between shapes is a wall. Fully dark is about half dark, never black, and rooms blend softly into each other. See [openings](/using/openings). |
| **Warm dusk and dawn colours** | Off | With *Follow the sun*: a warm tint at dusk and a soft blue one at dawn while it changes. |

When **every room on the plan has a [shape](../using/rooms.md)**, only the inside of the home darkens at night: walls and everything outside keep their colour, so the card stays calm next to your other cards.

Doors, windows and shutters with a drawn [opening](/using/openings) show as bars in **Live** and **Security**: a light blue bar for an open door or window, a white outlined bar for an open shutter (electric ones filled as far as they are closed, fading out a moment after closing). Tap a bar for its details and controls.

Room names turn light at night and stay readable; markers and chips are never darkened by the night layer. The shape of each light pool comes from the Floorplan Editor ([light shapes](/using/light-shapes)); without one, a lamp is a bulb of about 1.5 m. In the **Lights** overlay the pools also show during the day, softer.

::: info No Sun integration?
Add it under **Settings → Devices & services → Add integration → Sun** for the gradual change. Until then the fixed times are used.
:::
