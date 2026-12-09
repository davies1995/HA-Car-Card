import { nothing, svg } from "lit";
import { SMART_FORFOUR_PLAN } from "./smart-forfour-plan.js";
import { planArt } from "./plan-art.js";

const SIDES = {
  "front-left": {
    door: "26,256 44,258 46,462 26,462",
    window: "54,296 74,299 92,310 88,384 89,456 56,458 53,376",
  },
  "front-right": {
    door: "374,256 356,258 354,462 374,462",
    window: "346,296 326,299 308,310 312,384 311,456 344,458 347,376",
  },
  "rear-left": {
    door: "26,466 46,466 46,616 26,620",
    window: "56,470 89,470 91,540 96,606 78,602 60,590 56,530",
  },
  "rear-right": {
    door: "374,466 354,466 354,616 374,620",
    window: "344,470 311,470 309,540 304,606 322,602 340,590 344,530",
  },
};

const HEADLIGHTS = ["42,62 80,46 122,44 118,74 94,92 52,100 38,96 37,76", "358,62 320,46 278,44 282,74 306,92 348,100 362,96 363,76"];
const BOOT = "86,690 150,697 250,697 314,690 315,720 308,758 200,766 92,758 85,720";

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
