import { BMW_IX_PLAN } from "./bmw-ix-plan.js";

// Drawn in art/bmw-ix.svg from the 2021 BMW iX (4953 x 1967 mm).
// The charge port is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/bmw-ix.json --write
export const BMW_IX = {
  id: "bmw-ix",
  label: "BMW iX",
  art: BMW_IX_PLAN,
  width: 400,
  height: 908,
  viewBox: "0 0 400 908",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "20%", rear: "77%" },
  doors: {
    "front-left": "28,351 28,357 26,360 28,387 28,522 53,522 53,351",
    "front-right": "371,351 371,357 373,360 371,390 371,522 346,522 346,351",
    "rear-left": "28,528 28,679 55,679 55,528",
    "rear-right": "371,528 371,679 344,679 344,528",
  },
  windows: {
    "front-left": "54,371 54,503 89,503 86,403 58,371",
    "front-right": "345,371 341,371 313,403 310,503 345,503",
    "rear-left": "56,539 56,665 92,665 90,541 89,539",
    "rear-right": "310,539 307,665 343,665 343,539",
  },
  headlights: [
    "97,37 68,42 51,52 41,68 38,78 38,87 42,87 51,78 54,69 64,58 82,51 97,41",
    "302,37 302,41 317,51 335,58 345,69 348,78 357,87 361,87 361,78 358,68 348,52 331,42",
  ],
  boot: "104,869 102,864 109,800 114,790 200,784 286,790 291,800 298,864 296,869 200,874",
  bonnet: "57,66 52,78 55,191 58,218 116,200 148,194 181,191 218,191 263,196 291,202 337,218 341,218 344,190 347,78 342,66 335,59 267,52 155,51 66,58",
};
