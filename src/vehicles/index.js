import { BMW_3_SERIES } from "./bmw-3-series.js";
import { BMW_I4 } from "./bmw-i4.js";
import { BMW_IX } from "./bmw-ix.js";
import { FORD_MUSTANG_MACH_E } from "./ford-mustang-mach-e.js";
import { GENERIC_ESTATE } from "./generic-estate.js";
import { GENERIC_HATCHBACK } from "./generic-hatchback.js";
import { GENERIC_SALOON } from "./generic-saloon.js";
import { GENERIC_SUV } from "./generic-suv.js";
import { HYUNDAI_IONIQ_5 } from "./hyundai-ioniq-5.js";
import { KIA_EV6 } from "./kia-ev6.js";
import { MG4 } from "./mg4.js";
import { NISSAN_LEAF } from "./nissan-leaf.js";
import { POLESTAR_2 } from "./polestar-2.js";
import { RENAULT_MEGANE_E_TECH } from "./renault-megane-e-tech.js";
import { RENAULT_ZOE } from "./renault-zoe.js";
import { SKODA_ENYAQ } from "./skoda-enyaq.js";
import { SMART_FORFOUR } from "./smart-forfour.js";
import { TESLA_MODEL_3 } from "./tesla-model-3.js";
import { TESLA_MODEL_Y } from "./tesla-model-y.js";
import { VOLVO_EX30 } from "./volvo-ex30.js";
import { VOLVO_XC40 } from "./volvo-xc40.js";
import { VW_ID3 } from "./vw-id3.js";
import { VW_ID4 } from "./vw-id4.js";

/**
 * Every vehicle plan, in the order the editor lists them. The first is the default.
 * To add a vehicle, add a data module like ./vw-id3.js and list it here.
 */
export const VEHICLES = [
  VW_ID3,
  BMW_3_SERIES,
  BMW_I4,
  BMW_IX,
  FORD_MUSTANG_MACH_E,
  HYUNDAI_IONIQ_5,
  KIA_EV6,
  MG4,
  NISSAN_LEAF,
  POLESTAR_2,
  RENAULT_MEGANE_E_TECH,
  RENAULT_ZOE,
  SKODA_ENYAQ,
  SMART_FORFOUR,
  TESLA_MODEL_3,
  TESLA_MODEL_Y,
  VOLVO_EX30,
  VOLVO_XC40,
  VW_ID4,
  GENERIC_HATCHBACK,
  GENERIC_SALOON,
  GENERIC_ESTATE,
  GENERIC_SUV,
];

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
