import { nothing, svg } from "lit";

const SIDES = ["front-left", "front-right", "rear-left", "rear-right"];

function onKey(event, action) {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  action();
}

function zone(model, kind, points, openWord, onSelect, t) {
  const interactive = model?.configured && Boolean(model.stateObj);
  const open = Boolean(model?.open);
  const unavailable = Boolean(model?.unavailable);
  const status = !model?.configured
    ? t("status.not_configured")
    : !model.stateObj
      ? t("status.not_found")
      : unavailable
        ? t("status.unavailable")
        : open
          ? t(`status.${openWord}`)
          : t("status.closed");
  const label = `${model?.label || kind}, ${status}`;
  const select = () => {
    if (interactive) onSelect(model.entityId);
  };
  return svg`
    <polygon
      class="plan-zone ${kind} ${open ? "is-open" : ""} ${unavailable ? "is-unavailable" : ""} ${interactive ? "interactive" : ""}"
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
 * Draws a vehicle's top-down plan: clickable zones under the line drawing, so the lines stay visible
 * over the highlights. `vehicle` is one of the data entries in ./index.js. Bonnet and sunroof zones are
 * drawn only for vehicles that have them. `t` translates the zones' status words.
 */
export function renderPlan(vehicle, { doors, windows, boot, bonnet, sunroof, headlights, summary, onSelect, artHref, t }) {
  return svg`
    <svg class="plan-svg" viewBox=${vehicle.viewBox} role="img" aria-label=${summary}>
      ${vehicle.bonnet ? zone(bonnet, "bonnet-zone", vehicle.bonnet, "open", onSelect, t) : nothing}
      ${vehicle.sunroof ? zone(sunroof, "window-zone", vehicle.sunroof, "open", onSelect, t) : nothing}
      ${SIDES.map((side) => zone(doors[side], "door-zone", vehicle.doors[side], "open", onSelect, t))}
      ${SIDES.map((side) => zone(windows[side], "window-zone", vehicle.windows[side], "down", onSelect, t))}
      ${zone(boot, "boot-zone", vehicle.boot, "open", onSelect, t)}
      ${vehicle.headlights.map((points) => zone(headlights, "light-zone", points, "on", onSelect, t))}
      <image
        class="plan-art"
        href=${artHref || vehicle.art}
        x="0"
        y="0"
        width=${vehicle.width}
        height=${vehicle.height}
      ></image>
    </svg>
  `;
}
