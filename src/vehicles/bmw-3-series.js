import { BMW_3_SERIES_PLAN } from "./bmw-3-series-plan.js";

export const BMW_3_SERIES = {
  id: "bmw-3-series",
  label: "BMW 3 Series",
  art: BMW_3_SERIES_PLAN,
  width: 352,
  height: 800,
  viewBox: "-1 0 352 800",
  chargePort: { side: "left", top: "28%" },
  doors: {
    "front-left": "40,348 56,346 56,500 40,502",
    "front-right": "295,348 311,346 311,500 295,502",
    "rear-left": "40,512 56,510 54,575 40,578",
    "rear-right": "295,512 311,510 311,575 297,578",
  },
  windows: {
    "front-left": "58,355 78,352 80,495 58,498",
    "front-right": "273,355 293,352 293,495 271,498",
    "rear-left": "58,516 78,512 76,572 58,576",
    "rear-right": "273,516 293,512 293,572 275,576",
  },
  headlights: [
    "60,55 84,32 110,30 112,55 88,64 62,62",
    "291,55 267,32 241,30 239,55 263,64 289,62",
  ],
  boot: "100,696 252,696 266,736 214,748 138,748 86,736",
};
