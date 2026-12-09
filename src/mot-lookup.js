import { manualDate } from "./readings.js";

/**
 * Looks up a car's MOT expiry date from its registration, through a Home Assistant action that calls the
 * DVLA Vehicle Enquiry Service. The API key stays in Home Assistant: the action is a rest_command the
 * user sets up once (see "Looking up the MOT date" in the README), and the editor only calls it.
 */

export const DEFAULT_MOT_LOOKUP_ACTION = "rest_command.dvla_vehicle_enquiry";

/** A registration as the DVLA wants it: capitals and digits only, so "ab12 cde" becomes "AB12CDE". */
export function normaliseRegistration(value) {
  return String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

/** The action to call, as [domain, service], or null if the setting is not "domain.service". */
export function lookupAction(config) {
  const text = String(config?.mot_lookup_action ?? DEFAULT_MOT_LOOKUP_ACTION).trim();
  const match = /^([a-z0-9_]+)\.([a-z0-9_]+)$/.exec(text);
  return match ? [match[1], match[2]] : null;
}

/** Whether Home Assistant has the lookup action, so the editor shows the lookup button only once it is set up. */
export function lookupAvailable(hass, config) {
  const action = lookupAction(config);
  return Boolean(action && hass?.services?.[action[0]]?.[action[1]]);
}

/**
 * Reads the action's response, { status, content, headers }, into one of:
 *   { date: "YYYY-MM-DD", motStatus }   the MOT expiry date
 *   { error: "no_date", motStatus }      the DVLA knows the car but has no MOT date for it
 *   { error: "not_found" | "invalid" | "key" | "limit" | "failed", detail }
 */
export function readLookupResponse(response) {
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
  if (!lookupAvailable(hass, config)) return { error: "no_action" };
  const action = lookupAction(config);
  try {
    const result = await hass.callWS({
      type: "call_service",
      domain: action[0],
      service: action[1],
      service_data: { registration },
      return_response: true,
    });
    return readLookupResponse(result?.response);
  } catch (err) {
    const detail = String(err?.message || err?.code || err || "").trim() || "no response";
    // Some Home Assistant versions fail the action on an HTTP error instead of returning it.
    const status = /\bstatus(?: code)?:?\s*(\d{3})\b/i.exec(detail)?.[1];
    const read = status ? readLookupResponse({ status: Number(status), content: detail }) : null;
    return read && read.error !== "failed" ? read : { error: "failed", detail };
  }
}
