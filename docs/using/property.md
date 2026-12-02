# Property: the whole site on one plan

**At the end of this page** your floorplans are one property: the site plan, the house and its floors lined up, and every card moving through all of it.

A **property** joins your floorplans into one place: a **site plan** (the plot, with the garden, driveway or pool), the **house** on it with its floors, other **buildings** (a garage, a guest house) and side **views**. The Floorplan card and the mobile card then move through all of it, and the site plan shows the house and its devices in place.

You don't need a property for a flat or a house without a site plan. Your floors still line up with each other (see [Floors line up without a property](#floors-line-up-without-a-property)).

## Build it

<div class="shot-needed"><b>📷 Screenshot needed</b>The Property Builder's first screen with the three options (the one from the release notes is fine).</div>

In the Floorplan Editor, press **⚙** (top right) → **Build your property** to open the **Property Builder**. It asks which plans you have and takes you through the steps:

| You have | What happens |
|---|---|
| **1 · One detailed plan of the whole property** (the plot with the inside of the house drawn on it) | You drag a box around the house. It is cut out as its **own floorplan**, with its rooms and devices; the original becomes the site plan. |
| **2 · A site plan and separate house floorplans** | You pick the site plan, pick the house's **main floor** (usually the ground floor) and line the house up on the site plan. |
| **3 · House floorplans only** | The builder makes a site plan for you, from a picture (an aerial photo, a map screenshot, a drawing of the plot) or a plain background with a 5 m grid. Then you place the house on it. |

Every step can be changed later under **⚙ → Manage property**. Your room shapes and device positions stay exactly where they are on their own floorplans.

## Line it up once

<div class="shot-needed"><b>📷 Screenshot needed</b>Lining the house up on the site plan (the house outline with its handles on the site picture).</div>

- **The house on the site plan:** place it roughly, turn it, set its size, then drag it the last bit. Measured plans get their size set for you.
- **Every floor on the main floor:** each floor's **Align** lines it up on the main floor once. A floor always follows its reference, so moving the house moves all its floors.
- **Adjust scale:** shows the house and the site at their measured sizes. When the measurements don't agree, it asks **which measurements to keep** (usually the floorplan's, if it was measured more carefully).

## Buildings & floors

<div class="shot-needed"><b>📷 Screenshot needed</b>The Buildings & floors card in ⚙ → Manage property.</div>

The Property page lists your house's floors, other buildings and **Views** (side views without a floor level). From there you set the **main floor**, add a building or a floor, **replace** a floorplan, or take one out of the property.

**One home for every room:** a room that appears on two plans (on the detailed site plan and on the house floorplan, say) belongs to one of them. Its devices go with it. The builder asks where each shared room belongs.

## On the cards

<div class="shot-needed"><b>📷 Screenshot needed</b>The Floorplan card on the site plan with the house on it, the floor rail open.</div>

- **Floorplan card:** the floor rail shows the site plan, the house's floors, other buildings and the views. **Floor when the card opens** (card editor) chooses where it starts. With Option 2 and 3 the site plan can also show the **house picture** on top, at the strength you choose (card editor → Look, viewers switch it under Layers).
- **Mobile card:** portrait moves through the building in order (top floor → ground floor → site plan → views) with ‹ › or a swipe; the **Navigator** (the place button in the bottom bar) lists them all. Landscape shows the house **stacked on its site plan in 3D**, one label per floor.

## Remove property

**⚙ → Manage property → Remove property…** takes the property away and undoes what it made: a house cut out with Option 1 stays as its own floorplan, and the floor that was your main floor before goes back to being the reference. Your plans, rooms and devices stay. Home Assistant is never changed.

## Floors line up without a property

On any floor, **Set as main floor** makes it the reference; the other floors line up on it with **Align**. This is all a flat or a house without a site plan needs.

::: tip Outdoor areas
With Option 1 the site plan keeps no Home Assistant floor. If you like, give the outdoor areas their own floor in Home Assistant (for example **Outside**) and link the site plan to it in its Floor settings. See [Floors and plans](/using/floors#tip-outdoor-areas-on-their-own-floor).
:::
