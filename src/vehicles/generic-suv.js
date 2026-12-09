import { GENERIC_SUV_PLAN } from "./generic-suv-plan.js";

// Drawn in art/generic-suv.svg: a generic SUV, 4600 x 1880 mm. The charge port or fuel flap is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/generic-suv.json --write
export const GENERIC_SUV = {
  id: "generic-suv",
  label: "Generic SUV",
  art: GENERIC_SUV_PLAN,
  width: 400,
  height: 884,
  viewBox: "0 0 400 884",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,301 28,495 53,495 53,301",
    "front-right": "371,301 371,495 346,495 346,301",
    "rear-left": "28,501 28,636 55,636 55,501",
    "rear-right": "371,501 371,636 344,636 344,501",
  },
  windows: {
    "front-left": "54,320 54,481 83,481 82,369 77,341 59,321",
    "front-right": "345,320 341,320 322,341 319,356 316,401 316,481 345,481",
    "rear-left": "56,508 56,622 84,622 83,508",
    "rear-right": "316,508 315,622 343,622 343,508",
  },
  headlights: [
    "88,36 60,39 49,45 44,51 39,62 37,82 41,82 55,71 58,62 64,56 70,55 80,45 88,40",
    "311,36 311,40 319,45 329,55 335,56 341,62 344,71 358,82 362,82 360,62 355,51 350,45 339,39",
  ],
  boot: "88,845 86,840 93,778 98,768 200,762 302,768 307,778 314,840 312,845 200,850",
  bonnet: "60,61 56,71 56,189 58,204 116,186 148,180 179,177 220,177 251,180 291,188 337,204 341,204 343,189 343,71 337,59 268,52 154,51 91,55 64,58",
};
