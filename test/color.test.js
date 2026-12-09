import { test } from "node:test";
import assert from "node:assert/strict";
import { cssColor, planBackground } from "../src/color.js";

test("cssColor accepts RGB arrays, hex, and rgb()", () => {
  assert.equal(cssColor([20, 40, 80]), "#142850");
  assert.equal(cssColor([300, -5, 12.6]), "#ff000d");
  assert.equal(cssColor("#ABC"), "#aabbcc");
  assert.equal(cssColor("#112233ff"), "#112233");
  assert.equal(cssColor("rgb(1, 2, 3)"), "#010203");
});

test("cssColor returns empty for anything it cannot read", () => {
  for (const value of [null, undefined, "", [1, 2], ["a", 2, 3], "red", "#12"]) {
    assert.equal(cssColor(value), "", String(value));
  }
});

test("planBackground honours transparency and the older white switch", () => {
  assert.equal(planBackground({ background_color: [255, 255, 255] }), "#ffffff");
  assert.equal(planBackground({ background_color: "transparent" }), "");
  assert.equal(planBackground({ background_color: [0, 0, 0], background_transparent: true }), "");
  assert.equal(planBackground({ white_background: true }), "#ffffff");
  assert.equal(planBackground({ background_color: "#000", white_background: true }), "#000000");
  assert.equal(planBackground({}), "");
  assert.equal(planBackground(null), "");
});
