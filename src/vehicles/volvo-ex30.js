import { VOLVO_EX30_PLAN } from "./volvo-ex30-plan.js";

// Drawn in art/volvo-ex30.svg from the 2023 Volvo EX30 (4233 x 1837 mm).
// The charge port is on the left rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/volvo-ex30.json --write
export const VOLVO_EX30 = {
  id: "volvo-ex30",
  label: "Volvo EX30",
  art: VOLVO_EX30_PLAN,
  width: 400,
  height: 836,
  viewBox: "0 0 400 836",
  chargePort: { side: "left", top: "78%" },
  wheels: { front: "19%", rear: "77%" },
  doors: {
    "front-left": "28,301 28,472 53,472 53,301",
    "front-right": "371,301 371,472 346,472 346,301",
    "rear-left": "28,478 28,624 55,624 55,478",
    "rear-right": "371,478 371,624 344,624 344,478",
  },
  windows: {
    "front-left": "54,319 54,455 87,455 87,387 82,350 80,343 58,319",
    "front-right": "345,319 341,319 319,343 317,350 312,386 312,455 345,455",
    "rear-left": "56,488 56,610 89,610 88,488",
    "rear-right": "311,488 310,610 343,610 343,488",
  },
  headlights: [
    "95,36 77,38 60,43 59,46 46,59 43,59 39,69 37,86 41,86 53,76 56,68 65,58 77,54 94,41",
    "304,36 305,41 322,54 334,58 343,68 345,75 358,86 362,86 360,69 356,59 353,59 340,46 339,43 327,39",
  ],
  boot: "104,798 102,801 109,755 114,745 200,739 286,745 291,755 298,801 296,798 200,803",
  bonnet: "57,69 56,181 58,192 64,192 84,184 120,174 177,166 222,166 258,170 295,178 335,192 341,192 342,190 343,72 340,65 333,59 304,55 243,51 156,51 69,58 64,60",
};
