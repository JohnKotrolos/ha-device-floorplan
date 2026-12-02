# Your first plan

**At the end of this page** you'll have a plan with your devices on it, ready for a dashboard. About fifteen minutes.

Everything is saved automatically, so you can leave at any point and pick up where you left off.

::: tip Before you start
Devices with an **area** (room) in Home Assistant can be auto-placed next to their room; areas on **floors** let each floor plan offer only its own devices. Neither is needed to place devices by hand. See [Install → Before you start](/guide/install#requirements).
:::

## 1. Open the planner

Open **Floorplan Editor** in the sidebar. The first time, a short intro explains the four steps (**⚙ → Show introduction** shows it again). Press **Add your first plan**, or **Try a sample plan** if you just want to look around.

## 2. Create the plan

![Creating a plan](/screens/create-plan.webp){.shot}

- **Floorplan name**: usually the floor, e.g. *Ground floor*.
- **Associated HA floor**: pick the matching Home Assistant floor. Devices whose area is on that floor are offered for this plan. You can also choose a level number, or *Not a floor* for a free view such as the garden. **Level**: 0 = ground floor, 1 = first floor, −1 = basement.
- **Floorplan image**: drop a picture, **Use an image from Home Assistant**, or pick one of the sample plans. See [Choosing an image](/images/choosing).
- **Plan perspective** (once there is an image): *Top-down plan* (measurements and distances) or *Angled view* (a 3D-style picture; no measuring).

Press **Create plan**. **Frame the plan** follows: drag the dashed lines to give the plan some space around it on the dashboard cards (room for labels and buttons), or just **Save frame**. You can add more floors later.

## 3. Choose which devices go on the plan

![Device inclusion](/screens/choose-devices.webp){.shot}

**Device inclusion** decides which devices the Editor offers. The usual **device categories** are preselected (each with its count), and so are your **connection types**. **Automatic exclusions** leave out what doesn't belong on a plan (virtual and software devices, phones and laptops, devices without an area, unavailable or hidden ones; each is a switch). **Integrations** and **Your device selection** fine-tune it, device by device.

Nothing is deleted or changed in Home Assistant: a device left out is just not offered, and you can include it later (**⚙ → Device inclusion**). Press **Apply selection**.

## 4. Follow the three steps

The steps bar at the top takes you through the plan; **?** next to it shows or hides a short step-by-step guide:

1. **[Measure](/using/measure)** (optional): give the plan a real scale.
2. **[Mark rooms](/using/rooms)**: give each room a pin (and a shape).
3. **[Place devices](/using/devices)**: **Auto-place**, then drag devices to their spot. The **Device Explorer** on the right shows what's still to place, room by room.

## 5. Put it on a dashboard

As soon as the first device is on the plan, **✓ I'm ready** appears at the top. Press it to see what was created and to [add the plan to a dashboard](/using/ready).
