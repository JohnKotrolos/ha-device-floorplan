# Card options

Everything you can set on the dashboard card: in the card editor, from other cards, inside your own layout, and in YAML. What each overlay shows is under [Use it](/card/).

## In the card editor: everything adjustable

Open the dashboard's edit mode and edit the card. It has two parts:

- **Frame** (card settings): *Space around the plan*: the plan's default from the Floorplan Editor, or **custom for this card** (same on all sides, or per side; + adds space, − trims).
- **Space for the buttons** (Overlay buttons): **Reserve space** (the plan fits beside them) or **Float over the plan**; the plan then uses the whole card.
- **Per floor**, in a frame with the floor tabs: for the floor you picked, **Markers** (the **Edit markers** button) and **Rooms on this floor** (custom Room names, Rooms hidden on the card). Nothing else depends on the floor.
- **Card settings (the whole house, all floors)**: the floor the card opens with and swiping · title and card ID · **Overlay buttons on the card** · **Overlays** (each built-in overlay, Light scenes, Custom overlays) · **Rooms** (how names look, where they show) · **People** · **Day & night** · **Look and tap behaviour**. Overlays are the same on every floor.

- **Overlay buttons on the card**: which ones and in which order (drag), the one shown when the card opens, **where the buttons are** (below, above, left or right of the plan, or hidden), the **bar background** (theme, dark, transparent), the **buttons** (Pill, Tiles, Circles), the **size** (S / M / L) and **labels** (icons and labels, or icons only). **Overlay names** renames them. See [Button bar](#button-bar).
- **Each overlay's own settings** (Live, Lights, Comfort, Security, Network, Health): see its page under [Overlays](/card/).
- **Tap behaviour** per kind: switch on/off, details, readings popup or nothing.
- **Look**: marker size (at full width; smaller cards scale down), **markers** with icon and text or icon only, reading chips (dark glass, light, follow the theme), device names, title.

### Edit markers

The **Card Editor window** shows the card with all its settings beside it. Open it from Home Assistant: **Edit dashboard** → **Edit** on the card → **Open the Card Editor**. Press **Done**, then **Save** in the card editor: Home Assistant saves the dashboard (the card itself never writes your dashboard).

**Pick an overlay** with the buttons under the plan; the chips at the top of a marker's settings switch it too.

**Click a marker on the preview** (or in the list) and its settings open on the right. A tap or long press on the preview shows what it would do on the dashboard ("Would open: details"), without switching anything. The ✕ on the selected marker hides it in this overlay.

The marker's settings show every value in use; what you didn't change says **automatic** and what it uses. *These settings are for ‹overlay› only*, except the last part:

- **Show here**: on or off in this overlay. In Live and your own overlays you can add any device that has something to show (*you add it*); in the other overlays a device shows by itself when it fits.
- **Follows**: which of the device's entities the marker follows (icon, colour, on / off, value). Offered only where there's a real choice; settings and diagnostic entities never lead. In **Health** it's the battery: automatically the device's own (the one Home Assistant lists under *Diagnostic*); pick another one, such as a UPS's or a car's charge level, here.
- **Counts as on** (bonds, where on / off changes the marker): *if any part is on*, or *how many are on* (shows 2/5).
- **Shown as**: what the plan draws: icon, chip, picture, touch area, glow, a camera's dot. **Icon**: change it where an icon is drawn.
- **When it shows** (Health) and **When it is off** (Live): hidden, or faint so it can be tapped on again.
- **Picture** (devices with a picture): *Shows as On when [entity] is [value]* and *Highlight when [entity] is [value]*.
- **Also shows**: readings drawn under the marker, e.g. a 3D printer: *Printing* · *1 h 20 min left* · *AMS 38 %*. *Automatic* lists only lines that are really drawn. **+ Add a reading**; *Show settings entities too* for the rest. One line can be a **badge** on the marker's corner.
- **Tap** and **Long press**: *Automatic* says in words what it does here (switches it, opens its details, readings with history, info card); or pick an action, a page or a popup.
- **For all overlays**: the **Name on the card**, and *Use its temperature in Comfort* for a device whose temperature Comfort doesn't use by itself.

**The list** below the settings: search, then the markers on this overlay, the ones hidden here (**↩ Show**) and, in Live and your own overlays, devices you can add. **People**: click a person for their person, room sensors and the overlays that show people.

**Style one marker with card-mod**: see *Style one marker* above; every marker carries its name as `data-name`.

### Readings popup

Thermometers, sensors and AC chips open a readings popup (tap or long press, as set). It shows the current values large, with the last 24 hours below:

- **Temperature and humidity share one chart**: temperature on the left axis, humidity on the right. Touch or hover the chart for both values at that time.
- **It charts what the marker shows**: its own values, plus every temperature and humidity you add under *Also shows* (one line each; a second line of the same kind is dashed and named in the legend). Other readings (battery, CO₂, …) get their own small graph below.
- **A phantom of thermometers** shows its own value first (worked out the phantom's way: average, lowest, highest or one sensor), then one row per thermometer with a mini chart. Tap a row for that thermometer's chart; **‹** goes back. A tap on such a phantom opens the readings, a long press its info card.
- **Details ›** opens Home Assistant's own dialog for each sensor.
- The colours follow your theme. Change the lines with card-mod: `--dfc-rt` (temperature) and `--dfc-rh` (humidity).

### Light scenes

Under **Light scenes**, **Add scene**: a name, an icon, the lights, and a brightness (0 = off). Or set the lights the way you want them and press **Save the lights' current state**: on / off, brightness and colour of each light are kept. You can also run a Home Assistant scene or script instead. The scene buttons appear in the Lights overlay; the active one is highlighted. Scenes are stored in the card only. Scenes for one floor are in the floor menu at the top (**Buttons on this floor**), scenes for every floor under *Card settings*.

### Overlay actions

Your own buttons under the plan, shown in one overlay: a name, an icon, what a tap and a hold do (any Home Assistant action, a page, a popup on this browser with browser_mod) and a status on the button (a dot, a colour, a count or a value). Buttons for one floor are in the floor menu at the top (**Buttons on this floor**); buttons for every floor under *Card settings → Overlay Bar*. In **Cleaning** the robot's own Start / Pause / Dock come first (option: off). See [Robot vacuums](/using/robots).

### Rooms

Room names placed in the Floorplan Editor (step *Rooms*) show on the **Plan** overlay. Choose the overlays they appear in, the style (text, text on a chip, chip with the room's icon) and the size; rename single rooms under **Custom room names**, or hide them for the card.

## Switch the overlay from other cards

Use this when the card is part of your own dashboard, for example a wallpanel with a top row of chips: tapping a chip shows the matching overlay. The simplest way is the [chip card](/reference/chip), which also glows for the overlay that's showing. Set the overlay buttons to **Hidden** if you only want to switch from outside.

Overlay names: `live`, `lights`, `comfort`, `security`, `network`, `health`, your custom overlays' IDs (e.g. `custom1`), or `reset` (back to the card's default overlay).

### 1. The action (every screen)

Give the card a **Card ID** in the editor, e.g. `hall`. Then any button, chip, script or automation can call:

```yaml
action: device_floorplan.show_overlay
data:
  card_id: hall
  overlay: comfort
  floor: first_floor        # optional: also switch the floor (plan id, name or level)
```

Every screen showing that card switches: the wallpanel and your phone together.

A **Tile** card in your top row:

```yaml
type: tile
entity: sensor.indoor_temperature
tap_action:
  action: perform-action
  perform_action: device_floorplan.show_overlay
  data:
    card_id: hall
    overlay: comfort
```

An **automation** that shows Security on the wallpanel when the alarm is armed:

```yaml
triggers:
  - trigger: state
    entity_id: alarm_control_panel.home
    to: armed_away
actions:
  - action: device_floorplan.show_overlay
    data: { card_id: hall, overlay: security }
```

### 2. A link (this screen only)

Navigate to the dashboard with `?overlay=` (and / or `?floor=`) in the address. Only the screen you tap on switches. It applies every time you tap, and the card removes the parameters from the address afterwards:

```yaml
tap_action:
  action: navigate
  navigation_path: /wallpanel/home?overlay=network&floor=G
```

With several floorplan cards on one view, add `&card=hall` so only that card switches.

## Inside your own dashboard layout

Want the floorplan inside a bigger design, such as a wallpanel with its own menu rail next to the plan? Put it in one of Home Assistant's own **stacks** (horizontal stack, vertical stack, grid) and shape the layout with [card-mod](https://github.com/thomasloven/lovelace-card-mod) on the stack.

::: tip Why a stack and not a Button-Card field?
Home Assistant opens a card's visual editor only for cards it can reach: on the dashboard itself or inside its stacks and grid. A card placed in a *custom field* of another custom card (Button-Card, for example) only offers the outer card's YAML, and the ✎ **Edit markers** pen can't reach it either. In a stack: **Edit** the stack → **Show visual editor** → pick the floorplan's tab, and the full card editor, including Edit markers, is there.
:::

An example: a panel with a menu rail (1 part) and the plan (8 parts), one gradient background for both, and the floorplan blending into it. The rail buttons switch the plan's overlays with the [`device_floorplan.show_overlay`](#_1-the-action-every-screen) action, so the card's own overlay buttons are hidden.

```yaml
type: horizontal-stack
grid_options:
  columns: full
  rows: auto
card_mod:
  style: |
    :host {
      display: block;
      box-sizing: border-box;
      min-width: 0;
      background: linear-gradient(160deg, rgba(42,52,72,0.95) 0%, rgba(22,24,30,0.98) 70%);
      border: 1px solid rgba(90,169,255,0.18);
      border-radius: 14px;
      padding: 8px;
      overflow: hidden;
    }
    #root {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) minmax(0, 8fr);   /* rail : plan */
      column-gap: 8px;
      align-items: center;
    }
    #root > * {
      min-width: 0 !important;
      width: 100%;
      margin: 0 !important;
    }
cards:
  # Left: the menu rail
  - type: vertical-stack
    cards:
      - type: button
        name: Home
        icon: mdi:home
        tap_action:
          action: perform-action
          perform_action: device_floorplan.show_overlay
          data: { card_id: panel, overlay: live }
      - type: button
        name: Lights
        icon: mdi:lightbulb-group-outline
        tap_action:
          action: perform-action
          perform_action: device_floorplan.show_overlay
          data: { card_id: panel, overlay: lights }
      - type: button
        name: Comfort
        icon: mdi:thermometer
        tap_action:
          action: perform-action
          perform_action: device_floorplan.show_overlay
          data: { card_id: panel, overlay: comfort }
      - type: button
        name: Security
        icon: mdi:shield-home-outline
        tap_action:
          action: perform-action
          perform_action: device_floorplan.show_overlay
          data: { card_id: panel, overlay: security }
  # Right: the floorplan, without its own frame
  - type: custom:device-floorplan-card
    plan: ground_floor
    card_id: panel
    buttons: { position: hidden }
    card_mod:
      style: |
        :host { display: block; min-width: 0; }
        ha-card {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
```

- Change **`plan`** to your plan's id and keep the same **`card_id`** in the card and in the buttons.
- Any card works in the rail: [chip cards](/reference/chip) (they also glow for the overlay that's showing), Tile, Button-Card, Mushroom… Only the floorplan itself needs to sit directly in the stack.
- Prefer the card's own overlay buttons? Leave out `buttons: { position: hidden }` and the rail.
- Card-mod styles on the floorplan card stay in place when you switch overlays. Put the layout (grid, background) on the **stack**, as above: the stack doesn't redraw, so the layout holds.

### Style one marker

Every marker and chip on the plan carries its name (the name on the card) as `data-name`, and the card carries the overlay that's showing as `ov-<overlay>`. With card-mod you can style one device in one overlay, without touching the others:

```yaml
type: custom:device-floorplan-card
plan: ground_floor
card_mod:
  style: |
    /* The kitchen thermometer, only in Live: teal and a little see-through */
    ha-card.ov-live [data-name="Thermometer LCD Kitchen"] {
      --dfc-c: #26a69a !important; /* the card sets its colour on the marker itself */
      opacity: .8;
    }
```

- Rename a device on the card (marker settings → For all overlays → Name) and use that name here.
- `ov-live`, `ov-lights`, `ov-comfort`, `ov-security`, `ov-health`, … and your own overlays by their id. Leave it out to style the device everywhere.

## Button bar

The overlay buttons sit in **one bar, exactly as long as the plan with its frame** (as wide as the plan above or below it, as tall as the plan on its left or right) and right next to it. What doesn't fit scrolls inside the bar: a small chevron at the end shows there is more (and one at the start once you scrolled); tap it to scroll. A faint line separates the card's overlays, your own overlays and shortcuts.

- **Side Rail** (left or right, under *Where the Overlay Bar is*): instead of a bar next to the plan, a strip over the **full height of the card at its edge**, with plain icon buttons, in **Contrast** by default (dark on a light theme, light on a dark theme; or dark, or theme colour). Space and button style don't apply to it, so the editor hides them.
- **Overlay Bar background**: contrast (dark on a light theme, light on a dark theme), theme colour, dark, or transparent (the buttons alone).
- **Buttons**: Pill, Tiles or Circles; **size** S / M / L; labels or icons only.

Under **Overlay Bar → Overlay Bar: hold, status and shortcuts**, each button has its own row:

- **Overlay buttons**: tap switches the overlay as always. **Hold** can run any Home Assistant action, *Reload this page* or *Back to where you were*.
- **Shortcuts** (**Add shortcut**): your own buttons with a name and icon. **Tap** and **hold**: the details of the status entity, any Home Assistant action (open a dashboard page, a link, run an action…), a **popup on this browser only** (needs [browser_mod](https://github.com/thomasloven/hass-browser_mod); pick any card for the popup), *Reload this page* or *Back to where you were*.
- **Status** (from entities you pick) never changes a button's size; it sits on the icon:
  - **Icon colour** or **Dot**, with up to three rules, the first that matches wins, e.g. a printer: `running, prepare` → green, `failed, pause` → red.
  - **Badge**: how many entities are active, or a short value (at most 4 characters, e.g. *62%*).
  - *When* takes states (`on, open, printing`) or a number test (`>50`); empty means on / open / armed / unlocked.
- **Automatic status** (off by default, one switch for the card): Lights shows how many of the lights the Lights overlay shows are on; Security a dot when a door or window is open, the alarm armed or a lock unlocked (not shutters); Health an amber dot when a battery is low or a device offline; Network a dot when a device is offline. Each button can turn it off or use its own status instead.

In a card with a fixed height (wall panel, sections grid) the plan sits at the **top**, the space left goes below; *Frame → Plan position* can centre it instead.

```yaml
plan_position: top        # top | centre
buttons:
  position: left           # bottom | top | left | right | rail_left | rail_right | hidden
  bar: contrast           # contrast | theme | dark | clear
  shape: pill             # pill | tiles | circles
  size: m                 # s | m | l
  auto_status: false
  actions:
    live: { hold_action: { action: reload } }
    health:
      hold_action: { action: navigate, navigation_path: /home-health }
      status: { mode: custom, entity: [sensor.home_health], show: dot, rules: [{ when: critical, color: "#E5534B" }, { when: warning, color: "#f0b45c" }] }
  shortcuts:
    - name: 3D Printer
      icon: mdi:printer-3d-nozzle
      status: { mode: custom, entity: [sensor.printer_status], show: color, rules: [{ when: "running, prepare", color: "#2e9e5b" }, { when: "failed, pause", color: "#E5534B" }] }
      tap_action:
        action: fire-dom-event
        browser_mod: { service: browser_mod.popup, data: { title: 3D Printer, content: { type: entities, entities: [sensor.printer_progress] } } }
```

## YAML

Everything the editor sets is plain YAML; only what differs from the defaults is stored.

```yaml
type: custom:device-floorplan-card
plans: [ground_floor, first_floor]  # or plan: ground_floor (one floor)
title: Home
overlays: [live, lights, comfort, security, custom1]
default_overlay: live
overlay_names: { live: Home }
buttons: { position: left, style: icons, bar: dark, shape: tiles, size: s }   # see Button bar
live: { show: [lights, motion, openings, climate] }
lights:
  brightness: true
  all_on: true
  scenes:
    - name: Movie night
      icon: mdi:movie-open-outline
      lights: [light.sofa, light.tv_strip]
      brightness: 20
comfort: { humidity: true, combine: average }   # average | min | max
network: { connections: [zigbee, matter], min_lqi: 80, legend: true }
health: { low: 25, only_problems: true }
rooms: { show_in: [plan, comfort], style: pill, size: m, names: { kitchen: Kitchen & dining } }
people:
  - { entity: person.anna, room: sensor.anna_watch_area, room2: sensor.anna_phone_area }
people_in: [live]
night: { mode: sun, start: "20:00", end: "07:00", overlays: [live, lights], strength: 70, style: moon, dim_quiet: true, shutters: true }
custom_overlays:
  - { id: custom1, name: Downstairs, icon: mdi:stairs-down, kinds: [lights, covers] }
tap: { cover: more-info, reading: readings }
look: { size: 38, chips: auto, markers: icon, names: hover }
devices:
  <device_id>: { icon: mdi:ceiling-light, name: Dining, tap: toggle, hide_in: [security], add_to: [custom1] }
  <printer_id>:                                  # per overlay: lead, extra lines, icon, tap
    per: { live: { lead: sensor.p2s_print_status, extras: [sensor.p2s_remaining_time, sensor.ams_humidity] } }
  bond:<bond_id>: { value: max }              # bonds and phantoms (ph:<id>): average | min | max | one (+ one: sensor.x)
card_id: hall
```

Older configurations (`plan`, `show_states`, `names`, `default_view`, `look.dock`, `look.values`) keep working.

Admins see a small **N new · Place them** button when new devices are waiting. Hide it with `hide_admin_hint: true`, or the card editor's *Hide the “N new · Place them” button*.
