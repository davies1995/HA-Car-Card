import { KIA_EV6_PLAN } from "./kia-ev6-plan.js";

// Drawn in art/kia-ev6.svg from the 2021 Kia EV6 (4680 x 1880 mm).
// The charge port is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/kia-ev6.json --write
export const KIA_EV6 = {
  id: "kia-ev6",
  label: "Kia EV6",
  art: KIA_EV6_PLAN,
  width: 400,
  height: 898,
  viewBox: "0 0 400 898",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "19%", rear: "77%" },
  doors: {
    "front-left": "28,314 28,320 25,323 28,353 28,503 53,503 53,314",
    "front-right": "371,314 371,320 374,323 371,356 371,503 346,503 346,314",
    "rear-left": "28,509 28,646 55,646 55,509",
    "rear-right": "371,509 371,646 344,646 344,509",
  },
  windows: {
    "front-left": "54,334 54,489 90,489 85,384 82,362 58,334",
    "front-right": "345,334 341,334 317,362 314,384 309,489 345,489",
    "rear-left": "56,517 56,632 98,632 92,517",
    "rear-right": "307,517 301,632 343,632 343,517",
  },
  headlights: [
    "112,38 100,39 79,45 56,58 48,67 42,78 39,88 39,95 43,95 48,87 72,66 81,61 97,56 112,42",
    "287,38 287,42 302,56 313,59 327,66 339,78 348,84 356,95 360,95 360,88 357,78 351,67 343,58 320,45 299,39",
  ],
  boot: "106,853 104,845 111,762 116,752 200,746 284,752 289,762 296,845 294,853 200,858",
  bonnet: "49,88 54,165 58,190 63,190 92,179 118,172 152,166 190,163 228,164 266,169 300,177 336,190 342,189 350,88 332,71 314,61 283,55 235,51 164,51 125,54 95,58 80,63 67,71",
};
