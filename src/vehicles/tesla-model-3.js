import { TESLA_MODEL_3_PLAN } from "./tesla-model-3-plan.js";

export const TESLA_MODEL_3 = {
  id: "tesla-model-3",
  label: "Tesla Model 3",
  art: TESLA_MODEL_3_PLAN,
  width: 401,
  height: 800,
  viewBox: "2 0 401 800",
  chargePort: { side: "left", top: "91%" },
  doors: {
    "front-left": "48,368 66,366 66,472 48,474",
    "front-right": "338,368 356,366 356,472 338,474",
    "rear-left": "48,495 66,493 60,650 52,655",
    "rear-right": "338,495 356,493 344,650 338,655",
  },
  windows: {
    "front-left": "68,372 92,368 94,468 70,472",
    "front-right": "312,372 336,368 334,468 310,472",
    "rear-left": "70,500 96,496 98,645 72,652",
    "rear-right": "308,500 334,496 332,645 306,652",
  },
  headlights: [
    "66,80 82,46 108,38 116,58 92,82 72,88",
    "338,80 322,46 296,38 288,58 312,82 332,88",
  ],
  boot: "132,728 272,728 286,752 236,764 168,764 118,752",
};
