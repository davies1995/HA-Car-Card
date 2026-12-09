import { VOLVO_XC40_PLAN } from "./volvo-xc40-plan.js";

// Drawn in art/volvo-xc40.svg from the 2020 Volvo XC40 (4425 x 1863 mm).
// The charge port is on the left rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/volvo-xc40.json --write
export const VOLVO_XC40 = {
  id: "volvo-xc40",
  label: "Volvo XC40",
  art: VOLVO_XC40_PLAN,
  width: 400,
  height: 860,
  viewBox: "0 0 400 860",
  chargePort: { side: "left", top: "80%" },
  wheels: { front: "20%", rear: "77%" },
  doors: {
    "front-left": "28,317 28,347 25,350 28,380 28,494 53,494 53,317",
    "front-right": "371,317 371,347 374,350 371,383 371,494 346,494 346,317",
    "rear-left": "28,500 28,682 55,682 55,500",
    "rear-right": "371,500 371,682 344,682 344,500",
  },
  windows: {
    "front-left": "54,336 54,476 87,476 86,384 80,360 58,336",
    "front-right": "345,336 341,336 319,360 313,384 312,476 345,476",
    "rear-left": "87,510 56,510 56,660 60,660 87,606",
    "rear-right": "312,510 312,606 339,660 343,660 343,510",
  },
  headlights: [
    "84,36 75,36 56,40 55,44 49,51 40,58 37,80 43,79 54,71 59,59 67,55 73,48 84,40",
    "315,36 315,40 326,48 332,55 340,59 345,71 356,79 362,80 359,58 350,51 344,44 343,40 331,37",
  ],
  boot: "92,821 90,821 97,736 102,726 200,720 298,726 303,736 310,821 308,821 200,826",
  sunroof: "122,438 122,629 277,629 277,438",
  bonnet: "60,60 56,70 56,214 58,230 63,230 83,222 114,213 145,207 173,204 226,204 254,207 293,215 336,230 341,230 343,213 343,70 339,60 292,63 107,63",
};
