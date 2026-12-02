import DefaultTheme from "vitepress/theme";
import { h, nextTick, onMounted, watch } from "vue";
import { useData, useRoute } from "vitepress";
import "./custom.css";

declare const __DF_DRAFT__: boolean;

// Screenshots that also exist as a dark version (screens/<name>-dark.webp).
const DARK = new Set(["bond-ask", "bond-card", "card-comfort", "card-floors", "card-lights", "card-network", "card-night", "card-people", "card", "chips", "layers", "light-night-preview", "light-shape", "phantom-card", "place-selected"]);

function setupShots(isDark: boolean) {
  if (typeof document === "undefined") return;
  for (const img of Array.from(document.querySelectorAll<HTMLImageElement>(".vp-doc img.shot"))) {
    const light = img.dataset.light || img.getAttribute("src") || "";
    img.dataset.light = light;
    const m = light.match(/\/screens\/([a-z0-9-]+)\.webp$/);
    const dark = m && DARK.has(m[1]) ? light.replace(/\.webp$/, "-dark.webp") : "";
    const want = isDark && dark ? dark : light;
    if (img.getAttribute("src") !== want) img.setAttribute("src", want);
    if (!img.dataset.zoom) {
      img.dataset.zoom = "1";
      img.addEventListener("click", () => openZoom(img));
    }
  }
}

function openZoom(img: HTMLImageElement) {
  const box = document.createElement("div");
  box.className = "df-zoom";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", img.alt || "Screenshot");
  const big = document.createElement("img");
  big.src = img.currentSrc || img.src;
  big.alt = img.alt;
  box.appendChild(big);
  const close = () => { box.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
  box.addEventListener("click", close);
  document.addEventListener("keydown", onKey);
  document.body.appendChild(box);
}

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      "layout-top": () => (__DF_DRAFT__ ? h("div", { class: "df-draft" }, [h("b", "Draft guide"), " · for review only, not the published guide · ", h("a", { href: (import.meta.env.BASE_URL || "/") + "draft-screens" }, "Screens to provide")]) : null),
    });
  },
  setup() {
    const route = useRoute();
    const { isDark } = useData();
    const run = () => nextTick(() => setupShots(isDark.value));
    onMounted(() => { if (__DF_DRAFT__) document.documentElement.style.setProperty("--vp-layout-top-height", "26px"); run(); });
    watch(() => route.path, run);
    watch(isDark, run);
  },
};
