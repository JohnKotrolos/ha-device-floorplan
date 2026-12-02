# Cleaning

Your robot vacuums (and mowers) on the plan: where they are, what they cleaned and what is due. The robot must be added in the Floorplan Editor first: see [Robot vacuums](/using/robots).

<div class="shot-needed"><b>📷 Screenshot needed</b>Cleaning with a robot on its path and rooms shaded by when they were last cleaned.</div>

## On the plan

- **The robot** at its live position, with its direction; its dock. The marker's colour is its state (cleaning, returning, paused, error, docked). With two or more robots on a floor each robot has its own colour (marker, path and buttons).
- **Path of the last run** (a layer).
- **Last cleaned** (a layer): rooms in **green** right after cleaning, fading out; **amber** when they are due again; **blue** while a robot is cleaning them, with *cleaning · 40%*. A legend under the plan explains the colours, with a strength slider (the card's default strength is under *Overlays → Cleaning* in the card editor).
- **Robot buttons** under the plan: Start / Pause / Continue / Dock (option: off), plus your own [overlay actions](/reference/card#overlay-actions).
- **Tap the robot**: battery, last cleaning, settings (suction, water, mode), consumables (low ones highlighted), dock and station problems, and the buttons.
- **Tap a room**: when it was cleaned and by which robot, how much of it (m² and %), how often in the last 7 days, how long it usually takes, when it is due, and **Clean now** (Home Assistant 2026.3+, with the room mapping).

## When does a room count as cleaned?

While the robot is in a room, the room shows its progress. When the run ends (the robot is back at its dock), a room counts as cleaned only if the robot did **at least 60%** of it; a quick pass on the way to another room keeps the room's last real cleaning.

- **How much was cleaned** comes from the robot's own "cleaned area" sensor, else from its path (length inside the room × the brush width).
- **How big the room is** for the robot: its own room size when the map reports one (Valetudo does), else what it usually cleans there (learned from earlier runs, slowly adjusting when furniture moves).

Everything is stored in Home Assistant, not in the browser.
