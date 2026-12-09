import { SKODA_ENYAQ_PLAN } from "./skoda-enyaq-plan.js";

// Drawn in art/skoda-enyaq.svg from the 2021 Skoda Enyaq (4649 x 1879 mm).
// The charge port is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/skoda-enyaq.json --write
export const SKODA_ENYAQ = {
  id: "skoda-enyaq",
  label: "Skoda Enyaq",
  art: SKODA_ENYAQ_PLAN,
  width: 400,
  height: 893,
  viewBox: "0 0 400 893",
  chargePort: { side: "right", top: "78%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,296 28,500 53,500 53,296",
    "front-right": "371,296 371,500 346,500 346,296",
    "rear-left": "28,506 28,626 55,626 55,506",
    "rear-right": "371,506 371,626 344,626 344,506",
  },
  windows: {
    "front-left": "54,315 54,486 82,486 81,378 77,341 69,327 58,315",
    "front-right": "345,315 341,315 329,328 322,341 318,378 317,486 345,486",
    "rear-left": "56,514 56,612 84,612 83,514",
    "rear-right": "316,514 315,612 343,612 343,514",
  },
  headlights: [
    "96,36 70,39 54,45 45,54 40,64 40,71 44,71 54,61 78,55 96,40",
    "303,36 303,40 321,55 345,61 355,71 359,71 359,64 354,54 345,45 329,39",
  ],
  boot: "90,852 88,845 95,799 100,789 200,783 300,789 305,799 312,845 310,852 200,857",
  sunroof: "116,412 116,579 283,579 283,412",
  bonnet: "45,71 45,86 50,133 58,181 116,163 148,157 179,154 220,154 251,157 291,165 337,181 341,181 354,86 354,71 344,62 334,61 328,58 264,52 157,51 71,58 65,61 55,62",
};
