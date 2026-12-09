import { SMART_FORFOUR_PLAN } from "./smart-forfour-plan.js";

export const SMART_FORFOUR = {
  id: "smart-forfour",
  label: "smart forfour",
  art: SMART_FORFOUR_PLAN,
  width: 400,
  height: 800,
  viewBox: "0 0 400 800",
  chargePort: { side: "right", top: "80%" },
  doors: {
    "front-left": "25,228 42,233 42,441 25,441",
    "front-right": "375,228 358,233 358,441 375,441",
    "rear-left": "25,445 42,445 42,634 25,640",
    "rear-right": "375,445 358,445 358,634 375,640",
  },
  windows: {
    "front-left": "50,236 62,242 74,262 77,350 80,436 54,436 50,330",
    "front-right": "350,236 338,242 326,262 323,350 320,436 346,436 350,330",
    "rear-left": "55,450 81,450 84,530 88,606 76,622 62,628 58,540",
    "rear-right": "345,450 319,450 316,530 312,606 324,622 338,628 342,540",
  },
  headlights: [
    "40,90 42,74 62,58 112,46 116,54 64,92 50,97",
    "360,90 358,74 338,58 288,46 284,54 336,92 350,97",
  ],
  boot: "84,656 200,662 316,656 330,722 340,750 200,762 60,750 70,722",
};
