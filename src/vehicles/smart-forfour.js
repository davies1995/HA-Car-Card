import { nothing, svg } from "lit";
import { SMART_FORFOUR_PLAN } from "./smart-forfour-plan.js";
import { planArt } from "./plan-art.js";

const SIDES = {
  "front-left": {
    door: "25,228 42,233 42,441 25,441",
    window: "50,236 62,242 74,262 77,350 80,436 54,436 50,330",
  },
  "front-right": {
    door: "375,228 358,233 358,441 375,441",
    window: "350,236 338,242 326,262 323,350 320,436 346,436 350,330",
  },
  "rear-left": {
    door: "25,445 42,445 42,634 25,640",
    window: "55,450 81,450 84,530 88,606 76,622 62,628 58,540",
  },
  "rear-right": {
    door: "375,445 358,445 358,634 375,640",
    window: "345,450 319,450 316,530 312,606 324,622 338,628 342,540",
  },
};

const HEADLIGHTS = ["40,90 42,74 62,58 112,46 116,54 64,92 50,97", "360,90 358,74 338,58 288,46 284,54 336,92 350,97"];
const BOOT = "84,656 200,662 316,656 330,722 340,750 200,762 60,750 70,722";

function onKey(event, action) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  action();
}

function zone(model, kind, points, openWord, onSelect) {
  const interactive = model?.configured && Boolean(model.stateObj);
  const open = Boolean(model?.open);
  const status = !model?.configured ? "not configured" : !model.stateObj ? "not found" : open ? openWord : "closed";
  const label = `${model?.label || kind}, ${status}`;
  const select = () => {
    if (interactive) onSelect(model.entityId);
  };
  return svg`
    <polygon
      class="smart-zone ${kind} ${open ? "is-open" : ""} ${interactive ? "interactive" : ""}"
      points=${points}
      role=${interactive ? "button" : "img"}
      tabindex=${interactive ? "0" : nothing}
      aria-label=${label}
      @click=${select}
      @keydown=${(event) => onKey(event, select)}
    >
      <title>${label}</title>
    </polygon>
  `;
}

export function renderSmartForfour({ doors, windows, boot, headlights, summary, onSelect, artHref }) {
  return svg`
    <svg class="smart-forfour" viewBox="0 0 400 800" role="img" aria-label="Top view of a smart forfour, front at the top. ${summary}">
      ${zone(doors["front-left"], "door-zone", SIDES["front-left"].door, "open", onSelect)}
      ${zone(doors["front-right"], "door-zone", SIDES["front-right"].door, "open", onSelect)}
      ${zone(doors["rear-left"], "door-zone", SIDES["rear-left"].door, "open", onSelect)}
      ${zone(doors["rear-right"], "door-zone", SIDES["rear-right"].door, "open", onSelect)}
      ${zone(windows["front-left"], "window-zone", SIDES["front-left"].window, "down", onSelect)}
      ${zone(windows["front-right"], "window-zone", SIDES["front-right"].window, "down", onSelect)}
      ${zone(windows["rear-left"], "window-zone", SIDES["rear-left"].window, "down", onSelect)}
      ${zone(windows["rear-right"], "window-zone", SIDES["rear-right"].window, "down", onSelect)}
      ${HEADLIGHTS.map((points) => zone(headlights, "light-zone", points, "on", onSelect))}
      ${planArt({ href: artHref || SMART_FORFOUR_PLAN, width: 400, height: 800 })}
      ${zone(boot, "boot-zone", BOOT, "open", onSelect)}
    </svg>
  `;
}
