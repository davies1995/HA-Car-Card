import { TESLA_MODEL_Y_PLAN } from "./tesla-model-y-plan.js";

// Drawn in art/tesla-model-y.svg from the 2020 Tesla Model Y (4751 x 1921 mm).
// The charge port is on the left rear, in the tail light.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/tesla-model-y.json --write
export const TESLA_MODEL_Y = {
  id: "tesla-model-y",
  label: "Tesla Model Y",
  art: TESLA_MODEL_Y_PLAN,
  width: 400,
  height: 893,
  viewBox: "0 0 400 893",
  chargePort: { side: "left", top: "84%" },
  wheels: { front: "20%", rear: "77%" },
  doors: {
    "front-left": "28,262 28,517 53,517 53,262",
    "front-right": "371,262 371,517 346,517 346,262",
    "rear-left": "28,523 28,684 55,684 55,523",
    "rear-right": "371,523 371,684 344,684 344,523",
  },
  windows: {
    "front-left": "54,282 54,503 89,503 87,384 85,367 73,301 65,289 58,282",
    "front-right": "345,282 341,282 326,301 312,383 310,503 345,503",
    "rear-left": "56,530 56,670 94,670 90,530",
    "rear-right": "309,530 305,670 343,670 343,530",
  },
  headlights: [
    "105,40 98,40 84,44 66,52 51,65 44,76 39,90 38,104 42,104 50,92 55,78 69,63 94,52 105,44",
    "294,40 294,44 305,52 330,63 344,78 349,92 357,104 361,104 360,90 355,76 348,65 333,52 315,44 301,40",
  ],
  boot: "90,848 88,823 99,723 104,713 200,707 296,713 301,723 312,823 310,848 200,853",
  bonnet: "53,85 51,97 53,113 55,179 58,197 63,197 93,186 119,179 174,171 225,171 253,174 296,183 336,197 342,196 348,91 340,74 331,65 323,60 293,55 239,51 160,51 116,54 76,60 68,65 59,74",
};
