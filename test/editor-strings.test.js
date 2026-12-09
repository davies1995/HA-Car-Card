import { test } from "node:test";
import assert from "node:assert/strict";
import { EDITOR_LANGUAGES, editorText } from "../src/editor-strings.js";

test("every editor language only uses keys English has", () => {
  const keys = new Set(Object.keys(EDITOR_LANGUAGES.en));
  for (const [code, strings] of Object.entries(EDITOR_LANGUAGES)) {
    assert.deepEqual(Object.keys(strings).filter((key) => !keys.has(key)), [], `${code} has keys English lacks`);
  }
});

test("translations cover every label and help text, except shared unit names", () => {
  const shared = new Set(["option.pressure.bar", "option.pressure.psi", "option.pressure.kpa", "layout"]);
  for (const [code, strings] of Object.entries(EDITOR_LANGUAGES)) {
    if (code === "en") continue;
    const missing = Object.keys(EDITOR_LANGUAGES.en).filter((key) => !(key in strings) && !shared.has(key));
    assert.deepEqual(missing, [], `${code} is missing translations`);
  }
});

test("editor text fills placeholders and falls back to English", () => {
  assert.equal(editorText("de-DE", "section.tyres"), "Reifen");
  assert.equal(editorText("pt", "section.tyres"), "Tyres");
  assert.equal(editorText("en", "car_model.helper", { vehicles: "A or B" }), "Top-down view drawn on the card. Choose A or B.");
  assert.equal(editorText("en", "no_such.helper"), "");
  assert.equal(editorText("en", "option.pressure.psi"), "psi");
});
