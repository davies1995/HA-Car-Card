import { RENAULT_ZOE_PLAN } from "./renault-zoe-plan.js";

// Drawn in art/renault-zoe.svg from the 2020 Renault Zoe (4087 x 1787 mm).
// The charge port is behind the badge in the nose; shown at the right front corner.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/renault-zoe.json --write
export const RENAULT_ZOE = {
  id: "renault-zoe",
  label: "Renault Zoe",
  art: RENAULT_ZOE_PLAN,
  width: 400,
  height: 830,
  viewBox: "0 0 400 830",
  chargePort: { side: "right", top: "6%" },
  wheels: { front: "19%", rear: "78%" },
  doors: {
    "front-left": "28,244 28,304 26,307 28,334 28,469 53,469 53,244",
    "front-right": "371,244 371,304 373,307 371,337 371,469 346,469 346,244",
    "rear-left": "28,475 28,619 55,619 55,475",
    "rear-right": "371,475 371,619 344,619 344,475",
  },
  windows: {
    "front-left": "54,263 54,452 88,452 87,357 78,290 72,278 58,263",
    "front-right": "345,263 341,263 327,278 321,290 312,356 311,452 345,452",
    "rear-left": "89,485 56,485 56,602 60,602 90,567",
    "rear-right": "310,485 309,567 339,602 343,602 343,485",
  },
  headlights: [
    "120,39 113,39 87,47 70,55 59,63 51,72 44,84 40,95 38,113 42,113 50,105 60,99 67,86 78,75 88,69 105,63 120,43",
    "279,39 279,43 294,63 311,69 321,75 332,86 339,99 345,102 357,113 361,113 360,100 355,84 348,72 340,63 329,55 312,47 286,39",
  ],
  boot: "96,785 94,765 101,691 106,681 200,675 294,681 299,691 306,765 304,785 200,790",
  bonnet: "57,121 57,130 61,130 103,115 146,106 174,103 225,103 253,106 284,112 342,130 342,121 338,111 337,98 330,85 322,77 310,70 294,65 287,58 236,51 163,51 112,58 105,65 83,73 69,85 62,98 61,111",
};
