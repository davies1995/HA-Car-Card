export const DOOR_DEFS = [
  { key: "front_left_door_entity", id: "front-left", label: "Front left door", short: "Front left" },
  { key: "front_right_door_entity", id: "front-right", label: "Front right door", short: "Front right" },
  { key: "rear_left_door_entity", id: "rear-left", label: "Rear left door", short: "Rear left" },
  { key: "rear_right_door_entity", id: "rear-right", label: "Rear right door", short: "Rear right" },
];

export const WINDOW_DEFS = [
  { key: "front_left_window_entity", id: "front-left", label: "Front left window", short: "Front left" },
  { key: "front_right_window_entity", id: "front-right", label: "Front right window", short: "Front right" },
  { key: "rear_left_window_entity", id: "rear-left", label: "Rear left window", short: "Rear left" },
  { key: "rear_right_window_entity", id: "rear-right", label: "Rear right window", short: "Rear right" },
];

export const BOOT_DEF = { key: "boot_entity", id: "boot", label: "Boot", short: "Boot" };

export const HEADLIGHT_DEF = {
  key: "headlights_entity",
  id: "headlights",
  label: "Headlights",
  short: "Headlights",
};

export const BONNET_DEF = { key: "bonnet_entity", id: "bonnet", label: "Bonnet or frunk", short: "Bonnet" };

export const SUNROOF_DEF = { key: "sunroof_entity", id: "sunroof", label: "Sunroof", short: "Sunroof" };

export const CHARGE_FLAP_DEF = {
  key: "charge_flap_entity",
  id: "charge-flap",
  label: "Charge flap",
  short: "Charge flap",
};

export const TYRE_DEFS = [
  { key: "tyre_front_left_entity", id: "front-left", label: "Front left tyre" },
  { key: "tyre_front_right_entity", id: "front-right", label: "Front right tyre" },
  { key: "tyre_rear_left_entity", id: "rear-left", label: "Rear left tyre" },
  { key: "tyre_rear_right_entity", id: "rear-right", label: "Rear right tyre" },
];

export const PLATE_STYLES = [
  { value: "uk", label: "UK rear (yellow)" },
  { value: "uk-front", label: "UK front (white)" },
  { value: "eu", label: "EU (blue band)" },
  { value: "plain", label: "Plain (white)" },
];

/** The UK green flash for zero-emission vehicles: only on UK plates, and only for an EV. */
export function hasGreenFlash(config) {
  const style = config?.plate_style ?? "uk";
  return config?.plate_green_flash === true && powertrain(config?.vehicle_type) === "ev" && ["uk", "uk-front"].includes(style);
}

export const CHARGE_CABLE_DEF = {
  key: "charge_cable_entity",
  id: "charge-cable",
  label: "Charge cable",
  short: "Charge cable",
};

export const CHARGING_DEF = {
  key: "charging_entity",
  id: "charging",
  label: "Charging",
  short: "Charging",
};

export const LOCK_DEF = {
  key: "lock_entity",
  id: "lock",
  label: "Lock",
  short: "Lock",
};

export const PARKING_BRAKE_DEF = {
  key: "parking_brake_entity",
  id: "parking-brake",
  label: "Parking brake",
  short: "Parking brake",
};

export const UNIT_OPTIONS = [
  { value: "mi", label: "Miles" },
  { value: "km", label: "Kilometres" },
];

export const POWERTRAIN_OPTIONS = [
  { value: "ice", label: "ICE" },
  { value: "ev", label: "EV" },
  { value: "hybrid", label: "Hybrid" },
];

export function powertrain(value) {
  const type = String(value ?? "").trim().toLowerCase();
  if (type === "ice" || type === "hybrid" || type === "ev") return type;
  return "ev";
}

export function showsFuel(type) {
  return type === "ice" || type === "hybrid";
}

export function showsBattery(type) {
  return type === "ev" || type === "hybrid";
}

export function showsCharging(type) {
  return type === "ev" || type === "hybrid";
}

const OPEN_STATES = new Set([
  "on",
  "open",
  "opened",
  "down",
  "true",
  "yes",
  "opening",
  "closing",
  "ajar",
  "tilted",
  "vent",
  "partial",
]);

const CLOSED_STATES = new Set(["off", "closed", "up", "false", "no", "shut", "0"]);

function normalizedState(stateObj) {
  if (!stateObj) return "";
  return String(stateObj.state).trim().toLowerCase();
}

function isUnavailableState(state) {
  return ["unavailable", "unknown", "none", ""].includes(state);
}

export function isOpen(stateObj) {
  const state = normalizedState(stateObj);
  if (!state || isUnavailableState(state)) return false;
  if (OPEN_STATES.has(state)) return true;
  if (CLOSED_STATES.has(state)) return false;
  const numeric = Number(state);
  if (Number.isFinite(numeric)) return numeric > 0;
  return stateObj.attributes?.open === true;
}

const CABLE_CONNECTED = new Set(["connected", "plugged", "plugged_in", "plugged in", ...OPEN_STATES]);
const CABLE_DISCONNECTED = new Set(["disconnected", "unplugged", "not connected", "not_connected", ...CLOSED_STATES]);

export function isCableConnected(stateObj) {
  const state = normalizedState(stateObj);
  if (!state || isUnavailableState(state)) return false;
  if (CABLE_CONNECTED.has(state)) return true;
  if (CABLE_DISCONNECTED.has(state)) return false;
  const numeric = Number(state);
  if (Number.isFinite(numeric)) return numeric > 0;
  return false;
}

export function isCharging(stateObj) {
  const state = normalizedState(stateObj);
  if (!state || isUnavailableState(state)) return null;
  if (["charging", "charge", "on", "true", "yes"].includes(state)) return true;
  if (["not charging", "not_charging", "not-charging", "off", "false", "no"].includes(state)) return false;
  return null;
}

export function lockStatus(stateObj) {
  const state = normalizedState(stateObj);
  if (!state || isUnavailableState(state)) return "";
  const compact = state.replace(/[^a-z0-9]+/g, "");
  if (state === "unlocked" || compact.endsWith("unlocked") || compact.includes("unlock") || compact.includes("notlocked")) return "unlocked";
  if (compact.includes("lock")) return "locked";

  const domain = String(stateObj.entity_id ?? "").split(".")[0];
  const deviceClass = String(stateObj.attributes?.device_class ?? "").trim().toLowerCase();
  if (domain === "lock" || deviceClass === "lock") {
    if (["on", "true", "yes", "open", "opened"].includes(state)) return "unlocked";
    if (["off", "false", "no", "closed", "shut"].includes(state)) return "locked";
  }
  if (["on", "true", "yes", "1"].includes(state)) return "locked";
  if (["off", "false", "no", "0", "open", "opened"].includes(state)) return "unlocked";
  return "";
}

const BRAKE_ON = new Set(["on", "true", "yes", "1", "engaged", "applied", "set", "active", "parked", "park", "p", "hold"]);
const BRAKE_OFF = new Set([
  "off",
  "false",
  "no",
  "0",
  "released",
  "disengaged",
  "not engaged",
  "not_engaged",
  "inactive",
  "drive",
  "reverse",
  "neutral",
  "d",
  "r",
  "n",
  "b",
]);

/**
 * "on" when the parking brake is applied (or the gear selector is in P), "off" when released, or "" when
 * the entity cannot say. Matching ignores case.
 */
export function parkingBrakeStatus(stateObj) {
  const state = normalizedState(stateObj);
  if (!state || isUnavailableState(state)) return "";
  if (BRAKE_ON.has(state)) return "on";
  if (BRAKE_OFF.has(state)) return "off";
  return "";
}

const KM_PER_MILE = 1.609344;

export function normalizeUnit(unit) {
  const value = String(unit ?? "").trim().toLowerCase();
  if (["mi", "mile", "miles"].includes(value)) return "mi";
  if (["km", "kilometer", "kilometre", "kilometers", "kilometres"].includes(value)) return "km";
  return "";
}

export function unitFromState(stateObj) {
  return normalizeUnit(stateObj?.attributes?.unit_of_measurement);
}

export function convertDistance(value, fromUnit, toUnit) {
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (!Number.isFinite(value) || !from || !to || from === to) return value;
  if (from === "mi" && to === "km") return value * KM_PER_MILE;
  return value / KM_PER_MILE;
}

export function formatDistance(value, locale = "en-GB") {
  try {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(value));
  } catch (error) {
    return new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(Math.round(value));
  }
}

export function unitLabel(unit) {
  return normalizeUnit(unit) === "km" ? "km" : "mi";
}
