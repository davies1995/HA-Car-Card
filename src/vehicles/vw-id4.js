import { VW_ID4_PLAN } from "./vw-id4-plan.js";

// Drawn in art/vw-id4.svg from the 2021 VW ID.4 (4584 x 1852 mm).
// The charge port is on the right rear wing.
// Zones and charge port: python3 scripts/plans.py zones scripts/zones/vw-id4.json --write
export const VW_ID4 = {
  id: "vw-id4",
  label: "VW ID.4",
  art: VW_ID4_PLAN,
  width: 400,
  height: 894,
  viewBox: "0 0 400 894",
  chargePort: { side: "right", top: "76%" },
  wheels: { front: "20%", rear: "76%" },
  doors: {
    "front-left": "28,287 28,496 53,496 53,287",
    "front-right": "371,287 371,496 346,496 346,287",
    "rear-left": "28,502 28,626 55,626 55,502",
    "rear-right": "371,502 371,626 344,626 344,502",
  },
  windows: {
    "front-left": "54,307 54,486 85,486 83,369 78,331 58,307",
    "front-right": "345,307 341,307 322,329 320,336 316,368 314,486 345,486",
    "rear-left": "56,506 56,612 87,612 85,506",
    "rear-right": "314,506 312,612 343,612 343,506",
  },
  headlights: [
    "95,38 71,42 54,51 46,60 41,70 38,81 38,92 42,92 52,82 56,71 67,59 81,54 95,42",
    "304,38 304,42 318,54 332,59 343,71 347,82 357,92 361,92 361,81 358,70 353,60 345,51 328,42",
  ],
  boot: "92,854 90,852 97,799 102,789 200,783 298,789 303,799 310,852 308,854 200,859",
  sunroof: "118,421 118,630 281,630 281,421",
  bonnet: "55,76 53,90 55,111 55,158 58,181 121,162 149,157 181,154 218,154 257,158 298,167 337,181 341,181 342,179 346,82 340,68 333,61 327,58 242,51 135,52 72,58 66,61 59,68",
};
