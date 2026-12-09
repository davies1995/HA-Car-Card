import { BMW_3_SERIES } from "./bmw-3-series.js";
import { SMART_FORFOUR } from "./smart-forfour.js";
import { TESLA_MODEL_3 } from "./tesla-model-3.js";
import { VW_ID3 } from "./vw-id3.js";

/**
 * Every vehicle plan, in the order the editor lists them. The first is the default.
 * To add a vehicle, add a data module like ./vw-id3.js and list it here.
 */
export const VEHICLES = [VW_ID3, TESLA_MODEL_3, BMW_3_SERIES, SMART_FORFOUR];

export const DEFAULT_VEHICLE = VEHICLES[0];

export const VEHICLE_OPTIONS = VEHICLES.map(({ id, label }) => ({ value: id, label }));

const BY_ID = new Map(VEHICLES.map((vehicle) => [vehicle.id, vehicle]));

export function getVehicle(id) {
  return BY_ID.get(id) || DEFAULT_VEHICLE;
}

/** "A, B, C, and D", for help text. */
export function vehicleNames(conjunction = "or") {
  const labels = VEHICLES.map((vehicle) => vehicle.label);
  if (labels.length < 2) return labels.join("");
  return `${labels.slice(0, -1).join(", ")}, ${conjunction} ${labels.at(-1)}`;
}
