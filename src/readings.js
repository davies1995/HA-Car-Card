// Reads the optional entities: error codes, charging details, tyres, climate, location, service dates,
// and when the car last reported. Each reader returns null when it has nothing to show, so the card can
// leave that part out rather than fail.

const MISSING = new Set(["unavailable", "unknown", "none", ""]);

export function stateText(stateObj) {
  return stateObj ? String(stateObj.state ?? "").trim() : "";
}

export function isMissing(stateObj) {
  return !stateObj || MISSING.has(stateText(stateObj).toLowerCase());
}

export function numberOf(stateObj) {
  if (isMissing(stateObj)) return null;
  const value = Number(stateText(stateObj));
  return Number.isFinite(value) ? value : null;
}

export function domainOf(stateObj) {
  return String(stateObj?.entity_id ?? "").split(".")[0];
}

function unitOf(stateObj) {
  return String(stateObj?.attributes?.unit_of_measurement ?? "").trim();
}

/** A date from a timestamp state, or null. Plain numbers are not dates. */
export function dateOf(stateObj) {
  if (isMissing(stateObj)) return null;
  const text = stateText(stateObj);
  if (!/^\d{4}-\d{2}-\d{2}/.test(text)) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T00:00:00` : text);
  return Number.isNaN(date.getTime()) ? null : date;
}

// --- Error codes ------------------------------------------------------------------------------------

const NO_FAULT = new Set([
  "ok",
  "none",
  "off",
  "false",
  "no",
  "0",
  "[]",
  "no error",
  "no_error",
  "no errors",
  "no fault",
  "no faults",
  "no_fault",
  "clear",
  "cleared",
  "normal",
  "healthy",
]);

const DESCRIPTION_ATTRIBUTES = ["description", "error_description", "message", "text", "detail", "details"];
const CODE_ATTRIBUTES = ["code", "error_code", "fault_code", "dtc"];

/**
 * The fault an error entity reports, or null when it reports none. A sensor's state is the code; a
 * binary sensor that is on reports a fault, with its code in an attribute if it has one. The
 * description comes from the description entity, or from the error entity's attributes.
 */
export function errorReport(stateObj, descriptionObj) {
  if (isMissing(stateObj)) return null;
  const text = stateText(stateObj);
  const lower = text.toLowerCase();
  if (NO_FAULT.has(lower)) return null;
  const attributes = stateObj.attributes ?? {};
  let code = text;
  if (["on", "true", "yes", "problem", "fault", "error"].includes(lower)) {
    const attribute = CODE_ATTRIBUTES.find((name) => attributes[name] != null && String(attributes[name]).trim());
    code = attribute ? String(attributes[attribute]).trim() : "";
  }
  let description = "";
  if (!isMissing(descriptionObj)) {
    description = stateText(descriptionObj);
  } else {
    const attribute = DESCRIPTION_ATTRIBUTES.find((name) => typeof attributes[name] === "string" && attributes[name].trim());
    description = attribute ? attributes[attribute].trim() : "";
  }
  if (description && description === code) description = "";
  return { code, description };
}

// --- Charging ---------------------------------------------------------------------------------------

const MINUTES_PER = {};
for (const [minutes, names] of [
  [1 / 60, ["s", "sec", "secs", "second", "seconds"]],
  [1, ["m", "min", "mins", "minute", "minutes"]],
  [60, ["h", "hr", "hrs", "hour", "hours"]],
  [1440, ["d", "day", "days"]],
]) {
  for (const name of names) MINUTES_PER[name] = minutes;
}

function minutesPer(unit) {
  return MINUTES_PER[String(unit).trim().toLowerCase()];
}

/**
 * When charging finishes: { until: Date } from a timestamp, { minutes } from a duration such as
 * "80" min, "1.5" h, or "01:20:00", or { text } for anything else. Null when there is nothing.
 */
export function chargeTime(stateObj) {
  if (isMissing(stateObj)) return null;
  const date = dateOf(stateObj);
  if (date) return { until: date };
  const text = stateText(stateObj);
  const clock = text.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (clock) return { minutes: Number(clock[1]) * 60 + Number(clock[2]) + Number(clock[3] ?? 0) / 60 };
  const value = Number(text);
  if (Number.isFinite(value)) return { minutes: value * (minutesPer(unitOf(stateObj)) ?? 1) };
  return { text };
}

/** Charge power with its unit, such as { value: 7.2, unit: "kW" }, or null. */
export function powerOf(stateObj) {
  const value = numberOf(stateObj);
  if (value == null) return null;
  return { value, unit: unitOf(stateObj) || "kW" };
}

// --- Tyres ------------------------------------------------------------------------------------------

const KPA_PER = { kpa: 1, bar: 100, psi: 6.894757 };

/** "bar", "psi", or "kpa" for a pressure unit, or "" for anything else. */
export function pressureUnit(unit) {
  const text = String(unit ?? "").trim().toLowerCase().replace(/\s+/g, "");
  if (text === "bar") return "bar";
  if (text === "psi" || text === "lbf/in²" || text === "lb/in2") return "psi";
  if (text === "kpa") return "kpa";
  return "";
}

const PRESSURE_LABELS = { bar: "bar", psi: "psi", kpa: "kPa" };

/** Converts a pressure between bar, psi, and kPa. Anything else comes back unchanged. */
export function convertPressure(value, from, to) {
  const a = KPA_PER[pressureUnit(from)];
  const b = KPA_PER[pressureUnit(to)];
  return a && b ? (value * a) / b : value;
}

/**
 * A tyre pressure, low when below the minimum. With a display unit, the pressure is converted into it
 * and the minimum is read in that unit too. Null when the entity has no number.
 */
export function tyreReading(stateObj, minimum, displayUnit) {
  const raw = numberOf(stateObj);
  if (raw == null) return null;
  const from = unitOf(stateObj);
  const to = pressureUnit(displayUnit);
  const converts = Boolean(to && pressureUnit(from));
  const value = converts ? convertPressure(raw, from, to) : raw;
  const unit = converts ? PRESSURE_LABELS[to] : from;
  const min = Number(minimum);
  return {
    value,
    unit,
    low: minimum !== undefined && minimum !== null && minimum !== "" && Number.isFinite(min) && value < min,
  };
}

/** How many decimals suit a pressure: bar needs two, psi and kPa none or one. */
export function pressureDigits(unit) {
  return pressureUnit(unit) === "bar" ? 2 : pressureUnit(unit) === "psi" ? 1 : 0;
}

// --- Climate ----------------------------------------------------------------------------------------

/** Whether climate is running (true, false, or null for a button), and the cabin temperature. */
export function climateReading(stateObj, temperatureObj) {
  if (!stateObj) return null;
  const domain = domainOf(stateObj);
  const state = stateText(stateObj).toLowerCase();
  let running = null;
  if (!isMissing(stateObj) && !["button", "input_button", "script", "scene"].includes(domain)) {
    running = domain === "climate" ? state !== "off" : ["on", "true", "heat", "cool", "heat_cool", "auto", "dry", "fan_only"].includes(state);
  }
  let temperature = null;
  let unit = "";
  if (temperatureObj && numberOf(temperatureObj) != null) {
    temperature = numberOf(temperatureObj);
    unit = unitOf(temperatureObj);
  } else if (Number.isFinite(Number(stateObj.attributes?.current_temperature)) && stateObj.attributes?.current_temperature !== null) {
    temperature = Number(stateObj.attributes.current_temperature);
  }
  return { running, temperature, unit: unit || "°" };
}

// --- Location ---------------------------------------------------------------------------------------

/** { home: true } at home, { home: false } away, or { zone } for a named zone. Null when unknown. */
export function locationReading(stateObj) {
  if (isMissing(stateObj)) return null;
  const state = stateText(stateObj);
  const lower = state.toLowerCase();
  if (lower === "home") return { home: true };
  if (lower === "not_home" || lower === "away") return { home: false };
  return { zone: state };
}

// --- Service and MOT --------------------------------------------------------------------------------

const DISTANCE_UNITS = new Set(["km", "mi", "miles", "kilometres", "kilometers"]);

/**
 * How soon a service or MOT is due: { days } from a date or a number of days, { distance, unit } from a
 * distance, or { due } from a binary sensor. Each has a level: "ok", "soon", or "overdue".
 */
export function dueReading(stateObj, now = new Date(), soonDays = 30, soonDistance = 1000) {
  if (isMissing(stateObj)) return null;
  const date = dateOf(stateObj);
  const level = (amount, soon) => (amount < 0 ? "overdue" : amount <= soon ? "soon" : "ok");
  if (date) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const days = Math.round((end - start) / 86400000);
    return { date, days, level: level(days, soonDays) };
  }
  const state = stateText(stateObj).toLowerCase();
  if (domainOf(stateObj) === "binary_sensor" || ["on", "off"].includes(state)) {
    return { due: state === "on", level: state === "on" ? "soon" : "ok" };
  }
  const value = numberOf(stateObj);
  if (value == null) return { text: stateText(stateObj), level: "ok" };
  const unit = unitOf(stateObj);
  if (DISTANCE_UNITS.has(unit.toLowerCase())) return { distance: value, unit, level: level(value, soonDistance) };
  const perDay = minutesPer(unit || "d");
  const days = perDay ? (value * perDay) / 1440 : value;
  return { days: Math.round(days), level: level(days, soonDays) };
}

/**
 * Where a reminder's date comes from: "entity", "date" (a date entered in the card), or null when
 * neither is set. An explicit choice wins; otherwise whichever one is filled in, the entity first.
 */
export function dueSource(config, prefix) {
  const choice = config?.[`${prefix}_source`];
  if (choice === "entity" || choice === "date") return choice;
  if (String(config?.[`${prefix}_entity`] ?? "").trim()) return "entity";
  if (manualDate(config?.[`${prefix}_date`])) return "date";
  return null;
}

/** A date entered in the card as YYYY-MM-DD (the date picker's format), or "" if it is not one. */
export function manualDate(value) {
  // Unquoted dates in YAML arrive as Date objects at midnight UTC.
  const text =
    value instanceof Date && !Number.isNaN(value.getTime())
      ? value.toISOString().slice(0, 10)
      : String(value ?? "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "";
  const date = new Date(`${text}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "" : text;
}

// --- Extra entities and buttons -------------------------------------------------------------------

/**
 * A list entry as { entity, name, icon, ... }: entries may be written as a bare entity id, or as an
 * object with an entity and options. Entries with neither an entity nor an action are dropped.
 */
export function listEntries(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((entry) => (typeof entry === "string" ? { entity: entry } : entry && typeof entry === "object" ? { ...entry } : null))
    .filter((entry) => entry && (String(entry.entity ?? "").trim() || entry.tap_action));
}

/** The name to show for an entity: the configured name, else its friendly name, else its id. */
export function entityName(entry, stateObj) {
  const name = String(entry?.name ?? "").trim();
  if (name) return name;
  const friendly = String(stateObj?.attributes?.friendly_name ?? "").trim();
  if (friendly) return friendly;
  return String(entry?.entity ?? "").trim();
}

/** Whether a switch-like entity is on, so its button can be lit. */
export function isActive(stateObj) {
  if (isMissing(stateObj)) return false;
  const state = stateText(stateObj).toLowerCase();
  return ["on", "open", "opening", "unlocked", "heat", "cool", "heat_cool", "auto", "playing", "home"].includes(state);
}

// --- Away from home ---------------------------------------------------------------------------------

/** Whether the car is somewhere other than home, from the location entity. Null when unknown. */
export function isAway(stateObj) {
  const reading = locationReading(stateObj);
  if (!reading) return null;
  return !reading.home;
}

/** Minutes since an entity last changed, or null without a usable time. */
export function minutesSince(stateObj, now = new Date()) {
  const changed = new Date(stateObj?.last_changed ?? stateObj?.last_updated ?? NaN);
  if (Number.isNaN(changed.getTime())) return null;
  return Math.max(0, (now - changed) / 60000);
}

// --- Last update ------------------------------------------------------------------------------------

/**
 * When the car last reported: the timestamp of the last update entity, or else when it last changed.
 * Without one, the latest update among the card's entities. Null when none is known.
 */
export function lastReport(explicitObj, stateObjs = []) {
  if (explicitObj) {
    const stamp = dateOf(explicitObj);
    if (stamp) return stamp;
    const changed = new Date(explicitObj.last_updated ?? explicitObj.last_changed ?? NaN);
    return Number.isNaN(changed.getTime()) ? null : changed;
  }
  let latest = null;
  for (const stateObj of stateObjs) {
    if (isMissing(stateObj)) continue;
    const when = new Date(stateObj.last_updated ?? stateObj.last_changed ?? NaN);
    if (!Number.isNaN(when.getTime()) && (!latest || when > latest)) latest = when;
  }
  return latest;
}
