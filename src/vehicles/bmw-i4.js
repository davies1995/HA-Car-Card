import { BMW_I4_PLAN } from "./bmw-i4-plan.js";

// Drawn in art/bmw-i4.svg from the 2021 BMW i4 (4783 x 1852 mm).
// The charge port is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/bmw-i4.json --write
export const BMW_I4 = {
  id: "bmw-i4",
  label: "BMW i4",
  art: BMW_I4_PLAN,
  width: 400,
  height: 930,
  viewBox: "0 0 400 930",
  chargePort: { side: "right", top: "80%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,360 28,384 24,387 28,417 28,534 53,534 53,360",
    "front-right": "371,360 371,384 375,387 371,417 371,534 346,534 346,360",
    "rear-left": "28,540 28,739 55,739 55,540",
    "rear-right": "371,540 371,739 344,739 344,540",
  },
  windows: {
    "front-left": "54,380 54,524 91,524 88,416 85,410 58,380",
    "front-right": "345,380 341,380 314,410 311,416 308,524 345,524",
    "rear-left": "92,544 56,544 56,716 60,716 95,644",
    "rear-right": "307,544 304,644 339,716 343,716 343,544",
  },
  headlights: [
    "90,36 67,38 52,44 46,50 41,59 38,76 42,76 51,65 57,62 64,55 74,53 90,40",
    "309,36 309,40 325,53 335,55 342,62 348,65 357,76 361,76 358,59 353,50 347,44 332,38",
  ],
  boot: "96,889 94,864 105,715 110,705 200,699 290,705 295,715 306,864 304,889 200,894",
  sunroof: "126,464 126,525 273,525 273,464",
  bonnet: "47,70 52,187 58,258 126,238 183,231 232,232 268,237 301,245 337,258 341,258 347,187 352,70 348,66 341,63 337,58 245,51 154,51 62,58 58,63 51,66",
};
