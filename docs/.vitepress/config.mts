import { defineConfig } from "vitepress";

// DOCS_BASE is set only for the hidden review copy (/draft/).
const BASE = process.env.DOCS_BASE || "/ha-device-floorplan/";
const DRAFT = BASE !== "/ha-device-floorplan/";

// GitHub Pages: https://<user>.github.io/ha-device-floorplan/
// Change `base` if the repository gets another name.
export default defineConfig({
  title: "Device Floorplan",
  description: "Put your Home Assistant devices on your own floorplan, then see them live on your dashboard.",
  base: BASE,
  lang: "en-GB",
  cleanUrls: true,
  lastUpdated: true,
  head: [["link", { rel: "icon", href: BASE + "icon.png" }], ...(DRAFT ? [["meta", { name: "robots", content: "noindex, nofollow" }] as [string, Record<string, string>]] : [])],
  vite: { define: { __DF_DRAFT__: JSON.stringify(DRAFT) } },
  themeConfig: {
    logo: "/icon.png",
    nav: [
      { text: "Get started", link: "/guide/what-is" },
      { text: "Build your plan", link: "/using/editor" },
      { text: "Use it", link: "/card/" },
      { text: "Reference", link: "/reference/card" },
      { text: "Live demo", link: "/demo/" },
    ],
    sidebar: [
      {
        text: "Get started",
        items: [
          { text: "What is Device Floorplan?", link: "/guide/what-is" },
          { text: "Install", link: "/guide/install" },
          { text: "Your first plan", link: "/guide/first-plan" },
          { text: "Bonds, phantoms & split devices", link: "/together/", collapsed: true, items: [
            { text: "Bonds", link: "/together/bonds" },
            { text: "Phantom devices", link: "/together/phantoms" },
            { text: "Split devices", link: "/together/split" },
          ] },
        ],
      },
      {
        text: "Build your plan",
        items: [
          { text: "The editor", link: "/using/editor" },
          { text: "1 · Measure", link: "/using/measure" },
          { text: "2 · Mark rooms", link: "/using/rooms" },
          { text: "3 · Place devices", link: "/using/devices" },
          { text: "Light shapes", link: "/using/light-shapes" },
          { text: "Doors, windows and shutters", link: "/using/openings" },
          { text: "How devices behave", link: "/using/device-rules" },
          { text: "Editor layers", link: "/using/layers" },
          { text: "Floors and plans", link: "/using/floors" },
          { text: "Property: the whole site", link: "/using/property" },
          { text: "Robot vacuums", link: "/using/robots" },
          { text: "New and removed devices", link: "/using/new-devices" },
          { text: "Floorplan images", link: "/images/choosing", collapsed: true, items: [
            { text: "Turn your sketch into a floorplan", link: "/images/sketch" },
            { text: "Sample plans", link: "/images/samples" },
          ] },
          { text: "I'm ready: put it on a dashboard", link: "/using/ready" },
        ],
      },
      {
        text: "Use it",
        items: [
          { text: "The dashboard card", link: "/card/" },
          { text: "Live", link: "/card/live" },
          { text: "Lights", link: "/card/lights" },
          { text: "Comfort", link: "/card/comfort" },
          { text: "Security", link: "/card/security" },
          { text: "Network", link: "/card/network" },
          { text: "Health", link: "/card/health" },
          { text: "Energy", link: "/using/energy" },
          { text: "Cleaning", link: "/card/cleaning" },
          { text: "Your own overlays", link: "/card/custom" },
          { text: "Home Replay", link: "/card/replay" },
          { text: "Day & night", link: "/card/night" },
          { text: "People", link: "/card/people" },
          { text: "Mobile card", link: "/reference/mobile" },
          { text: "Chip card", link: "/reference/chip" },
        ],
      },
      {
        text: "Connect and extend",
        items: [
          { text: "Card options", link: "/reference/card" },
          { text: "Actions, events and blueprint", link: "/reference/automations" },
          { text: "Entities and attributes", link: "/reference/entities" },
          { text: "Export and import", link: "/using/export" },
          { text: "Keyboard shortcuts", link: "/reference/keyboard" },
          { text: "Privacy and stored data", link: "/reference/privacy" },
        ],
      },
      {
        text: "Help",
        items: [
          { text: "FAQ and troubleshooting", link: "/help/faq" },
          { text: "Changelog", link: "/help/changelog" },
          { text: "Roadmap", link: "/help/roadmap" },
        ],
      },
    ],
    search: { provider: "local" },
    outline: { level: [2, 3], label: "On this page" },
    socialLinks: [{ icon: "github", link: "https://github.com/JohnKotrolos/ha-device-floorplan" }],
    editLink: { pattern: "https://github.com/JohnKotrolos/ha-device-floorplan/edit/main/docs/:path", text: "Suggest a change to this page" },
    footer: { message: "Device Floorplan for Home Assistant", copyright: "Not affiliated with the Home Assistant project." },
  },
});
