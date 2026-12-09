import { NISSAN_LEAF_PLAN } from "./nissan-leaf-plan.js";

// Drawn in art/nissan-leaf.svg from the 2018 Nissan Leaf (4490 x 1791 mm).
// The charge port is in the nose; shown at the right front corner.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/nissan-leaf.json --write
export const NISSAN_LEAF = {
  id: "nissan-leaf",
  label: "Nissan Leaf",
  art: NISSAN_LEAF_PLAN,
  width: 400,
  height: 904,
  viewBox: "0 0 400 904",
  chargePort: { side: "right", top: "7%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,325 28,524 53,524 53,325",
    "front-right": "371,325 371,524 346,524 346,325",
    "rear-left": "28,530 28,651 55,651 55,530",
    "rear-right": "371,530 371,651 344,651 344,530",
  },
  windows: {
    "front-left": "54,344 54,509 85,509 82,373 77,365 59,345",
    "front-right": "345,344 340,345 321,366 317,373 314,509 345,509",
    "rear-left": "56,537 56,636 88,636 86,537",
    "rear-right": "313,537 311,636 343,636 343,537",
  },
  headlights: [
    "108,39 102,39 76,47 63,54 51,65 44,76 39,90 37,112 41,112 56,95 59,85 64,77 77,66 92,60 108,43",
    "291,39 291,43 307,60 322,66 335,77 340,85 343,95 358,112 362,112 360,90 355,76 348,65 336,54 323,47 305,41",
  ],
  boot: "94,859 92,855 99,779 104,769 200,763 296,769 301,779 308,855 306,859 200,864",
  bonnet: "60,86 57,95 58,144 56,188 58,200 126,180 183,173 216,173 256,177 294,185 337,200 341,200 342,198 342,95 337,82 329,72 306,61 304,58 235,51 164,51 114,55 95,58 93,61 74,69 66,76",
};
