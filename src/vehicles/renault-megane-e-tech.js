import { RENAULT_MEGANE_E_TECH_PLAN } from "./renault-megane-e-tech-plan.js";

// Drawn in art/renault-megane-e-tech.svg from the 2022 Renault Megane E-Tech (4200 x 1768 mm).
// The charge port is on the right front wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/renault-megane-e-tech.json --write
export const RENAULT_MEGANE_E_TECH = {
  id: "renault-megane-e-tech",
  label: "Renault Megane E-Tech",
  art: RENAULT_MEGANE_E_TECH_PLAN,
  width: 400,
  height: 860,
  viewBox: "0 0 400 860",
  chargePort: { side: "right", top: "18%" },
  wheels: { front: "18%", rear: "78%" },
  doors: {
    "front-left": "28,317 28,323 25,326 28,356 28,490 53,490 53,317",
    "front-right": "371,317 371,323 374,326 371,359 371,490 346,490 346,317",
    "rear-left": "28,496 28,666 55,666 55,496",
    "rear-right": "371,496 371,666 344,666 344,496",
  },
  windows: {
    "front-left": "54,336 54,468 87,468 85,385 82,365 79,359 58,336",
    "front-right": "345,336 341,336 320,359 317,365 314,385 312,468 345,468",
    "rear-left": "88,510 56,510 56,644 60,644 90,582",
    "rear-right": "311,510 309,582 339,644 343,644 343,510",
  },
  headlights: [
    "98,36 72,39 54,46 46,54 41,63 38,80 42,80 65,58 81,53 98,40",
    "301,36 301,40 318,53 334,58 357,80 361,80 358,63 353,54 345,46 327,39",
  ],
  boot: "106,823 104,825 109,789 114,779 200,773 286,779 291,789 296,825 294,823 200,828",
  bonnet: "50,73 54,169 58,206 63,206 89,196 123,187 160,181 190,179 228,180 266,185 293,191 336,206 341,206 345,168 349,73 343,70 333,59 304,55 243,51 134,52 69,58 64,60 56,70",
};
