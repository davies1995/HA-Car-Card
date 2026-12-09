import { VW_ID3_PLAN } from "./vw-id3-plan.js";

export const VW_ID3 = {
  id: "vw-id3",
  label: "VW ID.3",
  art: VW_ID3_PLAN,
  width: 424,
  height: 912,
  viewBox: "14 0 424 912",
  // The ID.3 drawing has a solid black rear, so the boot highlight goes over it rather than under it.
  bootOverArt: true,
  chargePort: { side: "right", top: "68%" },
  doors: {
    "front-left": "52,388 70,390 70,502 52,500",
    "front-right": "382,388 398,390 398,502 382,500",
    "rear-left": "52,522 70,524 68,655 52,650",
    "rear-right": "382,522 398,524 398,655 382,650",
  },
  windows: {
    "front-left": "74,394 102,390 104,494 74,496",
    "front-right": "348,394 376,392 376,494 348,496",
    "rear-left": "78,532 104,530 102,648 94,698 84,738 72,708 74,600",
    "rear-right": "346,532 376,530 372,648 356,698 340,738 352,708 348,600",
  },
  headlights: [
    "64,58 125,44 140,82 96,105 58,96",
    "360,58 299,44 284,82 328,105 366,96",
  ],
  boot: "108,800 316,800 328,845 290,862 134,862 96,845",
};
