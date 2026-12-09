import { GENERIC_HATCHBACK_PLAN } from "./generic-hatchback-plan.js";

// Drawn in art/generic-hatchback.svg: a generic five-door hatchback, 4250 x 1800 mm. The charge port or fuel flap is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/generic-hatchback.json --write
export const GENERIC_HATCHBACK = {
  id: "generic-hatchback",
  label: "Generic hatchback",
  art: GENERIC_HATCHBACK_PLAN,
  width: 400,
  height: 855,
  viewBox: "0 0 400 855",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "19%", rear: "77%" },
  doors: {
    "front-left": "28,283 28,313 26,316 28,343 28,479 53,479 53,283",
    "front-right": "371,283 371,313 373,316 371,346 371,479 346,479 346,283",
    "rear-left": "28,485 28,631 55,631 55,485",
    "rear-right": "371,485 371,631 344,631 344,485",
  },
  windows: {
    "front-left": "54,302 54,465 84,465 83,362 77,323 58,302",
    "front-right": "345,302 341,302 322,323 316,362 315,465 345,465",
    "rear-left": "56,492 56,617 87,617 85,492",
    "rear-right": "314,492 312,617 343,617 343,492",
  },
  headlights: [
    "102,37 73,42 54,52 42,69 38,83 37,98 41,98 56,84 59,74 69,63 85,57 102,41",
    "297,37 297,41 314,57 330,63 340,74 343,84 358,98 362,98 361,83 357,69 345,52 326,42",
  ],
  boot: "92,810 90,800 97,724 102,714 200,708 298,714 303,724 310,800 308,810 200,815",
  bonnet: "59,77 57,83 58,129 56,153 56,178 58,189 122,170 159,164 187,162 212,162 255,166 297,175 337,189 341,189 342,187 342,83 337,71 331,65 321,60 290,55 238,51 142,52 78,60 68,65",
};
