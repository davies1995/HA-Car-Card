import { HYUNDAI_IONIQ_5_PLAN } from "./hyundai-ioniq-5-plan.js";

// Drawn in art/hyundai-ioniq-5.svg from the 2021 Hyundai Ioniq 5 (4635 x 1890 mm).
// The charge port is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/hyundai-ioniq-5.json --write
export const HYUNDAI_IONIQ_5 = {
  id: "hyundai-ioniq-5",
  label: "Hyundai Ioniq 5",
  art: HYUNDAI_IONIQ_5_PLAN,
  width: 400,
  height: 886,
  viewBox: "0 0 400 886",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "18%", rear: "79%" },
  doors: {
    "front-left": "28,318 28,324 25,327 28,357 28,500 53,500 53,318",
    "front-right": "371,318 371,324 374,327 371,360 371,500 346,500 346,318",
    "rear-left": "28,506 28,637 55,637 55,506",
    "rear-right": "371,506 371,637 344,637 344,506",
  },
  windows: {
    "front-left": "54,338 54,482 81,482 81,395 79,363 66,346 58,338",
    "front-right": "345,338 341,338 324,356 320,363 318,395 318,482 345,482",
    "rear-left": "56,518 56,623 82,623 81,518",
    "rear-right": "318,518 317,623 343,623 343,518",
  },
  headlights: [
    "100,33 56,35 44,38 38,49 37,85 55,84 79,66 80,58 89,58 100,50",
    "299,33 299,50 310,58 319,58 320,66 344,84 362,85 361,49 355,38 343,35",
  ],
  boot: "86,841 84,833 91,751 96,741 200,735 304,741 309,751 316,833 314,841 200,846",
  bonnet: "54,86 55,166 58,196 121,177 149,172 183,169 216,169 257,173 298,182 337,196 341,196 344,166 345,86 298,50 101,50",
};
