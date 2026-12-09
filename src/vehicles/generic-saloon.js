import { GENERIC_SALOON_PLAN } from "./generic-saloon-plan.js";

// Drawn in art/generic-saloon.svg: a generic four-door saloon, 4700 x 1820 mm. The charge port or fuel flap is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/generic-saloon.json --write
export const GENERIC_SALOON = {
  id: "generic-saloon",
  label: "Generic saloon",
  art: GENERIC_SALOON_PLAN,
  width: 400,
  height: 930,
  viewBox: "0 0 400 930",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "20%", rear: "77%" },
  doors: {
    "front-left": "28,342 28,366 25,369 28,399 28,521 53,521 53,342",
    "front-right": "371,342 371,366 374,369 371,402 371,521 346,521 346,342",
    "rear-left": "28,527 28,652 55,652 55,527",
    "rear-right": "371,527 371,652 344,652 344,527",
  },
  windows: {
    "front-left": "54,363 54,506 89,506 87,416 84,396 81,388 58,363",
    "front-right": "345,363 341,363 318,388 315,396 312,416 310,506 345,506",
    "rear-left": "56,535 56,637 88,637 92,629 90,535",
    "rear-right": "309,535 307,629 311,637 343,637 343,535",
  },
  headlights: [
    "95,37 86,37 66,41 53,48 48,53 41,66 38,77 37,91 41,91 54,78 58,67 65,59 79,54 95,41",
    "304,37 304,41 320,54 334,59 341,67 345,78 358,91 362,91 361,77 358,66 353,56 346,48 333,41 313,37",
  ],
  boot: "88,889 86,754 90,739 200,743 310,739 314,754 312,889 200,894",
  bonnet: "59,67 55,78 56,221 58,240 64,240 93,229 119,222 174,214 225,214 253,217 296,226 335,240 341,240 343,220 344,78 340,67 332,59 265,52 156,51 69,58",
};
