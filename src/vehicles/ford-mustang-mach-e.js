import { FORD_MUSTANG_MACH_E_PLAN } from "./ford-mustang-mach-e-plan.js";

// Drawn in art/ford-mustang-mach-e.svg from the 2020 Ford Mustang Mach-E (4713 x 1881 mm).
// The charge port is on the left front wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/ford-mustang-mach-e.json --write
export const FORD_MUSTANG_MACH_E = {
  id: "ford-mustang-mach-e",
  label: "Ford Mustang Mach-E",
  art: FORD_MUSTANG_MACH_E_PLAN,
  width: 400,
  height: 904,
  viewBox: "0 0 400 904",
  chargePort: { side: "left", top: "18%" },
  wheels: { front: "19%", rear: "78%" },
  doors: {
    "front-left": "28,333 28,511 53,511 53,333",
    "front-right": "371,333 371,511 346,511 346,333",
    "rear-left": "28,517 28,718 55,718 55,517",
    "rear-right": "371,517 371,718 344,718 344,517",
  },
  windows: {
    "front-left": "54,353 54,492 88,492 86,387 81,378 58,353",
    "front-right": "345,353 341,353 318,378 313,387 311,492 345,492",
    "rear-left": "89,528 56,528 56,695 60,695 91,631",
    "rear-right": "310,528 308,631 339,695 343,695 343,528",
  },
  headlights: [
    "110,40 104,40 88,45 70,53 60,60 49,72 43,83 38,101 38,111 42,111 55,97 59,86 72,71 81,65 96,59 110,44",
    "289,40 289,44 303,59 314,63 327,71 340,86 344,97 357,111 361,111 361,101 356,83 350,72 339,60 321,49 295,40",
  ],
  boot: "104,865 102,860 109,792 114,782 200,776 286,782 291,792 298,860 296,865 200,870",
  bonnet: "62,83 56,97 56,220 58,233 64,233 97,221 120,215 179,207 220,207 251,210 295,219 335,233 341,233 343,220 343,97 334,79 319,67 297,57 252,52 147,52 98,58 95,61 75,70",
};
