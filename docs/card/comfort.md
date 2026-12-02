# Comfort

How each room feels: temperature and humidity where the sensors are, and your ACs and thermostats.

![The Comfort overlay](/screens/card-comfort.webp){.shot}

- **Readings** as calm chips (*21.0 °C · 69.6 %*), one per sensor.
- **ACs and thermostats** as a climate chip (below).
- Rooms with a [shape](/using/rooms#room-shapes-optional) can be shaded by their temperature (a heatmap, under Layers).

## Card editor → Comfort

humidity, humidity-only devices, ACs and thermostats as climate chips, how bonds and phantoms combine sensors.

## Climate chips

ACs and thermostats get one chip: the mode as a word and colour (*Cooling* blue, *Heating* orange, *Dry* / *Fan* teal, *Off* grey and dimmed), the target (*Set 24°*) under it, then the room temperature large with the humidity under it. It uses what the unit reports: *Idle* when the mode is on but it isn't running; no humidity (or 0 %) → no humidity line; no target → no *Set* line. On a narrow card only the icon and the numbers stay.

Temperature and humidity readings use the same look as the right half of a climate chip: the temperature large, *💧 68%* small under it.
