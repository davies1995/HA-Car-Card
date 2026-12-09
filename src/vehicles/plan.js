import { nothing, svg } from "lit";

const SIDES = ["front-left", "front-right", "rear-left", "rear-right"];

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
      class="plan-zone ${kind} ${open ? "is-open" : ""} ${interactive ? "interactive" : ""}"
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

/**
 * Draws a vehicle's top-down plan: clickable door, window, boot and headlight zones under the line
 * drawing, so the lines stay visible over the highlights. With `bootOverArt`, the boot zone goes on top. `vehicle` is one of the data entries in ./index.js.
 */
export function renderPlan(vehicle, { doors, windows, boot, headlights, summary, onSelect, artHref }) {
  const bootZone = zone(boot, "boot-zone", vehicle.boot, "open", onSelect);
  return svg`
    <svg
      class="plan-svg"
      viewBox=${vehicle.viewBox}
      role="img"
      aria-label="Top view of a ${vehicle.label}, front at the top. ${summary}"
    >
      ${SIDES.map((side) => zone(doors[side], "door-zone", vehicle.doors[side], "open", onSelect))}
      ${SIDES.map((side) => zone(windows[side], "window-zone", vehicle.windows[side], "down", onSelect))}
      ${vehicle.bootOverArt ? nothing : bootZone}
      ${vehicle.headlights.map((points) => zone(headlights, "light-zone", points, "on", onSelect))}
      <image
        class="plan-art"
        href=${artHref || vehicle.art}
        x="0"
        y="0"
        width=${vehicle.width}
        height=${vehicle.height}
      ></image>
      ${vehicle.bootOverArt ? bootZone : nothing}
    </svg>
  `;
}
