import { POLESTAR_2_PLAN } from "./polestar-2-plan.js";

// Drawn in art/polestar-2.svg from the 2020 Polestar 2 (4606 x 1859 mm).
// The charge port is on the left rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/polestar-2.json --write
export const POLESTAR_2 = {
  id: "polestar-2",
  label: "Polestar 2",
  art: POLESTAR_2_PLAN,
  width: 400,
  height: 894,
  viewBox: "0 0 400 894",
  chargePort: { side: "left", top: "82%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,313 28,352 25,355 28,385 28,501 53,501 53,313",
    "front-right": "371,313 371,352 374,355 371,388 371,501 346,501 346,313",
    "rear-left": "28,507 28,660 55,660 55,507",
    "rear-right": "371,507 371,660 344,660 344,507",
  },
  windows: {
    "front-left": "54,332 54,487 88,487 84,363 58,332",
    "front-right": "345,332 341,332 315,363 311,487 345,487",
    "rear-left": "89,514 56,514 56,642 61,641 88,611 92,604",
    "rear-right": "310,514 307,604 311,611 338,641 343,642 343,514",
  },
  headlights: [
    "100,37 83,38 62,44 61,48 48,61 44,61 38,78 37,94 41,94 46,88 56,81 63,67 70,61 81,58 100,41",
    "299,37 299,41 318,58 332,63 338,70 343,81 353,88 358,94 362,94 361,78 355,61 351,61 338,48 337,44 316,38",
  ],
  boot: "92,849 90,825 103,691 108,681 200,675 292,681 297,691 310,825 308,849 200,854",
  bonnet: "61,72 58,80 59,126 56,167 58,198 116,180 148,174 179,171 220,171 251,174 291,182 337,198 341,198 343,183 340,126 341,80 335,67 328,62 314,58 257,52 161,51 85,58 69,63",
};
