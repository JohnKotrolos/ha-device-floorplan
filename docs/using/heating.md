# Heating, cooling and temperature

Show your radiators and underfloor heating on the plan, tell Device Floorplan the outside temperature, and see how each room keeps its warmth.

## Radiators and underfloor heating

Open a heating device (a thermostat, a radiator valve, a boiler controller) in the **Device Inspector**. Its heating section has:

| Setting | What it does |
|---|---|
| **Heating activity from** | **Automatic**: uses the heating activity the device reports; if it reports none, heating is assumed while it is in heating mode (a fainter glow). **Reported activity only**: only when the device says it is heating. **Separate entity**: another entity decides, such as a boiler relay. |
| **Radiators** | Add one by clicking its two ends on the plan. It snaps to the nearest wall; drag it, or its ends, to adjust. On its own page: length, **Glow reach**, **Switch side**, **Show radiator outline** (for plans that don't show their radiators) and an optional sensor on the radiator or its pipe. |
| **Underfloor heating** | **None**, **Whole floor** or **Some rooms**. Outdoor rooms are left out. The rooms need their [shapes](/using/rooms#room-shapes-optional) first. |
| **Floors served** | The floors this device heats. On each of them the device appears in the Device Explorer, so you can add that floor's radiators and heated rooms. |

A **switch or relay** that turns your heating on and off can be a heater too: in the Device Inspector, **Advanced → Acts as → Heater**.

On the dashboard, radiators glow into the room and underfloor heating shows warm pipes across the floor while the heating runs, in **Live** and **Comfort**. **Layers → Heating & cooling** shows or hides air conditioning, radiators and underfloor heating. A heating device without radiators or heated rooms keeps its soft warm glow.

## Outside temperature

Choose the thermometer or weather service that tells Device Floorplan the outside temperature. It is used in Thermal behaviour and on the Mobile card, always with its name.

- **With a [property](/using/property):** Manage property → **Outside temperature**. One choice for all its plans.
- **Without a property:** Floor settings → **Outside temperature**.
- **On a thermometer placed outside your rooms:** press **Use it** in the Device Inspector.

Without a choice, your weather service is used. If the thermometer goes offline, the weather service is shown until it is back.

## Thermal behaviour

**Comfort → Layers → Thermal behaviour** colours each room by how much its temperature changes:

| View | What the number means |
|---|---|
| **Cools down** | How much the room cools in 2 hours without heating |
| **Warms up** | How much it warms in 1 hour with heating |
| **Cools with AC** | How much it cools in 1 hour with AC |
| **Warms up without AC** | How much it warms up in 2 hours without AC |

A stronger colour is a bigger change, on the same scale for every room and floor. For the views without heating or AC, choose the outside temperature (such as *5–10°C outside*), so rooms are compared in the same weather. **—** means there are not enough measurements yet.

**Tap a room** for its profile: one day of its temperature next to the outside temperature, when the heating or cooling ran, when doors and windows were open, and its results of the last 30 days with how often each was measured. When something stands out, one line says so, such as heating that ran while a door was open. On the Mobile card, the room's page has a **Thermal behaviour** row that opens the same profile.

Good to know:

- It learns from **your own Home Assistant history**. It fills itself from the history Home Assistant still has (up to 30 days) and then keeps learning by itself, whether the layer is shown or not. It keeps the results, not your temperatures. The screens show the last 30 days; older results stay for two years, so an [AI assistant](/using/export#ai-assistants) can compare months.
- A room is judged only by the heating that reaches it. Rooms open to each other are judged together.
- It uses the doors and windows you set up in [Doors & windows](/using/openings).
- It shows what was measured. It doesn't grade your insulation.

## Stuck sensors

A thermometer can stop updating while Home Assistant still shows its last value. When a temperature, humidity or air quality reading hasn't changed for a day (5 days for a sensor that reports in whole or half steps), the **Health** overlay shows it as **Stuck**. Comfort and Thermal behaviour leave it out. Often, pairing the device again helps.
