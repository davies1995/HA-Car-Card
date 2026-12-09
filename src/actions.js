// Tap and hold actions, configured like Home Assistant's own cards:
//   { action: "more-info" | "toggle" | "perform-action" | "navigate" | "url" | "none", confirmation }

function fire(node, type, detail) {
  const event = new Event(type, { bubbles: true, composed: true });
  event.detail = detail;
  node.dispatchEvent(event);
}

function confirmed(action, text) {
  const confirmation = action?.confirmation;
  if (!confirmation) return true;
  return window.confirm(typeof confirmation === "object" && confirmation.text ? confirmation.text : text);
}

/** Turn an entity on or off in the way its domain needs: a lock locks or unlocks. */
function toggle(hass, entityId) {
  const stateObj = hass.states[entityId];
  const domain = entityId.split(".")[0];
  const state = String(stateObj?.state ?? "").toLowerCase();
  const target = { entity_id: entityId };
  if (domain === "lock") return hass.callService("lock", state === "locked" ? "unlock" : "lock", {}, target);
  if (domain === "climate") return hass.callService("climate", state === "off" ? "turn_on" : "turn_off", {}, target);
  if (domain === "button" || domain === "input_button") return hass.callService(domain, "press", {}, target);
  if (domain === "scene" || domain === "script") return hass.callService(domain, "turn_on", {}, target);
  return hass.callService("homeassistant", "toggle", {}, target);
}

/**
 * Run an action from `node`. `entityId` is the entity the control shows, used by more-info and toggle.
 * `confirmText` is asked when the action sets `confirmation: true`.
 */
export function runAction(node, hass, action, entityId, confirmText = "Are you sure?") {
  const kind = action?.action ?? "more-info";
  if (kind === "none" || !hass) return;
  if (!confirmed(action, confirmText)) return;
  const entity = action?.entity ?? entityId;
  switch (kind) {
    case "more-info":
      if (entity) fire(node, "hass-more-info", { entityId: entity });
      break;
    case "toggle":
      if (entity) toggle(hass, entity);
      break;
    case "perform-action":
    case "call-service": {
      const name = action.perform_action ?? action.service ?? "";
      const [domain, service] = name.split(".");
      if (domain && service) {
        hass.callService(domain, service, action.data ?? action.service_data ?? {}, action.target);
      }
      break;
    }
    case "navigate":
      if (action.navigation_path) {
        window.history.pushState(null, "", action.navigation_path);
        fire(window, "location-changed", { replace: false });
      }
      break;
    case "url":
      if (action.url_path) window.open(action.url_path, "_blank", "noopener");
      break;
    default:
      if (entity) fire(node, "hass-more-info", { entityId: entity });
  }
}
