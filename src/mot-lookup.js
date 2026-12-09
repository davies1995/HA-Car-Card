import { manualDate } from "./readings.js";

/**
 * Looks up a car's MOT expiry date from its registration, through a Home Assistant action that calls the
 * DVLA Vehicle Enquiry Service. The API key stays in Home Assistant, never in the browser or the
 * dashboard: the action is dvla.lookup from the DVLA Vehicle Enquiry Service integration, set up in the
 * Home Assistant UI, or a rest_command (see "Looking up the MOT date" in the README).
 */

/** The actions tried in turn, with the name of the registration field each one takes. */
export const MOT_LOOKUP_ACTIONS = [
  { action: "dvla.lookup", field: "reg_number" },
  { action: "rest_command.dvla_vehicle_enquiry", field: "registration" },
];

/** A registration as the DVLA wants it: capitals and digits only, so "ab12 cde" becomes "AB12CDE". */
export function normaliseRegistration(value) {
  return String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

/**
 * The action to call, as { domain, service, field }: the one named by mot_lookup_action, or else the first
 * of MOT_LOOKUP_ACTIONS that Home Assistant has. Null if there is none.
 */
export function lookupAction(config, services) {
  const has = (domain, service) => Boolean(services?.[domain]?.[service]);
  const parse = (text, field) => {
    const match = /^([a-z0-9_]+)\.([a-z0-9_]+)$/.exec(String(text ?? "").trim());
    return match ? { domain: match[1], service: match[2], field } : null;
  };
  if (config?.mot_lookup_action) {
    const chosen = parse(config.mot_lookup_action);
    if (!chosen || !has(chosen.domain, chosen.service)) return null;
    chosen.field = chosen.domain === "dvla" ? "reg_number" : "registration";
    return chosen;
  }
  for (const { action, field } of MOT_LOOKUP_ACTIONS) {
    const candidate = parse(action, field);
    if (has(candidate.domain, candidate.service)) return candidate;
  }
  return null;
}

/**
 * Reads the action's response, { status, content, headers }, into one of:
 *   { date: "YYYY-MM-DD", motStatus }   the MOT expiry date
 *   { error: "no_date", motStatus }      the DVLA knows the car but has no MOT date for it
 *   { error: "not_found" | "invalid" | "key" | "limit" | "failed", detail }
 */
export function readLookupResponse(response) {
  // dvla.lookup answers with the DVLA's own reply; a rest_command wraps it in { status, content }.
  if (response && typeof response === "object" && !("status" in response) && !("content" in response)) {
    response = { status: 200, content: response };
  }
  const status = Number(response?.status);
  let content = response?.content;
  if (typeof content === "string") {
    try {
      content = JSON.parse(content);
    } catch {
      // Left as text: it becomes the error detail below.
    }
  }
  const firstError = Array.isArray(content?.errors) ? content.errors[0] : null;
  const detail = String(firstError?.detail || firstError?.title || (typeof content === "string" ? content : "") || (status ? `HTTP ${status}` : "no response")).trim();

  if (status === 200 && content && typeof content === "object") {
    const motStatus = typeof content.motStatus === "string" ? content.motStatus : "";
    const date = manualDate(content.motExpiryDate);
    return date ? { date, motStatus } : { error: "no_date", motStatus };
  }
  if (status === 404) return { error: "not_found", detail };
  if (status === 400) return { error: "invalid", detail };
  if (status === 401 || status === 403) return { error: "key", detail };
  if (status === 429) return { error: "limit", detail };
  return { error: "failed", detail };
}

/** Calls the lookup action for a registration and reads its response. */
export async function lookUpMot(hass, config) {
  const registration = normaliseRegistration(config?.car_registration);
  if (!registration) return { error: "no_registration" };
  const action = lookupAction(config, hass?.services);
  if (!action) return { error: "no_action" };
  try {
    const result = await hass.callWS({
      type: "call_service",
      domain: action.domain,
      service: action.service,
      service_data: { [action.field]: registration },
      return_response: true,
    });
    return readLookupResponse(result?.response);
  } catch (err) {
    return readLookupError(String(err?.message || err?.code || err || "").trim() || "no response");
  }
}

/**
 * A failed action's message as a lookup result. dvla.lookup fails with the DVLA's error, such as
 * "Vehicle Not Found(404): ..." or "Forbidden", and some Home Assistant versions fail a rest_command on an
 * HTTP error with "... Status code 404".
 */
export function readLookupError(detail) {
  const status = Number(/\b(?:status(?: code)?:?\s*|\()(\d{3})\b/i.exec(detail)?.[1]);
  if ([400, 401, 403, 404, 429].includes(status)) return { ...readLookupResponse({ status, content: detail }), detail };
  if (/not found/i.test(detail)) return { error: "not_found", detail };
  if (/invalid (vrn|format|registration)/i.test(detail)) return { error: "invalid", detail };
  if (/forbidden|api key|unauthori[sz]ed/i.test(detail)) return { error: "key", detail };
  if (/too many/i.test(detail)) return { error: "limit", detail };
  return { error: "failed", detail };
}
