import { GENERIC_ESTATE_PLAN } from "./generic-estate-plan.js";

// Drawn in art/generic-estate.svg: a generic estate, 4750 x 1820 mm. The charge port or fuel flap is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/generic-estate.json --write
export const GENERIC_ESTATE = {
  id: "generic-estate",
  label: "Generic estate",
  art: GENERIC_ESTATE_PLAN,
  width: 400,
  height: 939,
  viewBox: "0 0 400 939",
  chargePort: { side: "right", top: "80%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,346 28,370 24,373 28,403 28,526 53,526 53,346",
    "front-right": "371,346 371,370 375,373 371,403 371,526 346,526 346,346",
    "rear-left": "28,532 28,676 55,676 55,532",
    "rear-right": "371,532 371,676 344,676 344,532",
  },
  windows: {
    "front-left": "54,366 54,512 87,512 86,410 84,400 80,390 58,366",
    "front-right": "345,366 341,366 319,390 315,400 313,410 312,512 345,512",
    "rear-left": "56,540 56,661 88,661 87,540",
    "rear-right": "312,540 311,661 343,661 343,540",
  },
  headlights: [
    "95,37 86,37 66,41 53,48 48,53 41,66 38,77 37,91 41,91 54,78 58,67 65,59 79,54 95,41",
    "304,37 304,41 320,54 334,59 341,67 345,78 358,91 362,91 361,77 358,66 353,56 346,48 333,41 313,37",
  ],
  boot: "92,900 90,894 97,828 102,818 200,812 298,818 303,828 310,894 308,900 200,905",
  bonnet: "59,67 55,78 56,223 58,243 121,224 149,219 183,216 216,216 257,220 298,229 337,243 341,243 343,222 344,78 340,67 332,59 265,52 156,51 69,58",
};
