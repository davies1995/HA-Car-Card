import { VW_ID3_PLAN } from "./vw-id3-plan.js";

// Drawn in art/vw-id3.svg from the 2023 ID.3 (4262 x 1809 mm).
export const VW_ID3 = {
  id: "vw-id3",
  label: "VW ID.3",
  art: VW_ID3_PLAN,
  width: 400,
  height: 860,
  viewBox: "0 0 400 860",
  // The charge flap is on the right rear wing, above the wheel.
  chargePort: { side: "right", top: "76%" },
  doors: {
    "front-left": "31,224 46,230 46,462 31,462",
    "front-right": "369,224 354,230 354,462 369,462",
    "rear-left": "31,470 46,470 46,662 31,666",
    "rear-right": "369,470 354,470 354,662 369,666",
  },
  windows: {
    "front-left": "54,236 64,248 72,268 78,360 84,456 60,456 55,340",
    "front-right": "346,236 336,248 328,268 322,360 316,456 340,456 345,340",
    "rear-left": "60,476 86,476 88,540 90,608 64,612 61,540",
    "rear-right": "340,476 314,476 312,540 310,608 336,612 339,540",
  },
  headlights: [
    "36,106 37,80 48,60 70,50 100,44 110,50 104,60 70,68 52,86 42,110",
    "364,106 363,80 352,60 330,50 300,44 290,50 296,60 330,68 348,86 358,110",
  ],
  boot: "79,690 86,680 200,672 314,680 321,690 330,772 334,812 200,822 66,812 70,772",
};
