import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCALE, daysUntil, formatDuration, formatNumber, formatRelative, localeOf } from "../src/format.js";
import { LANGUAGES, localize, stringsFor } from "../src/localize.js";

test("number formats follow the Home Assistant profile", () => {
  assert.equal(formatNumber(12345, localeOf({ locale: { language: "en", number_format: "comma_decimal" } })), "12,345");
  assert.equal(formatNumber(12345, localeOf({ locale: { language: "en", number_format: "decimal_comma" } })), "12.345");
  assert.equal(formatNumber(12345, localeOf({ locale: { language: "en", number_format: "none" } })), "12345");
  assert.equal(formatNumber(2.45, DEFAULT_LOCALE, 1), "2.5");
});

test("an unsupported locale falls back rather than throwing", () => {
  const broken = { language: "not a locale!", numberLocale: "not a locale!", grouping: true };
  assert.equal(formatNumber(1000, broken), "1,000");
  assert.ok(formatRelative(new Date(0), new Date(3600000), broken));
  assert.ok(formatDuration(90, broken));
});

test("relative times and durations", () => {
  const now = new Date("2026-12-09T12:00:00Z");
  assert.equal(formatRelative(new Date("2026-12-09T11:55:00Z"), now), "5 minutes ago");
  assert.equal(formatRelative(new Date("2026-12-09T11:59:40Z"), now), "now");
  assert.equal(formatRelative(new Date("2026-12-12T12:00:00Z"), now), "in 3 days");
  assert.match(formatDuration(80), /^1 hr 20 mins?$/);
  assert.match(formatDuration(45), /^45 mins?$/);
  assert.equal(daysUntil(new Date(2026, 11, 20), new Date(2026, 11, 9, 23)), 11);
});

test("every language has every English string", () => {
  const keys = Object.keys(LANGUAGES.en);
  for (const [code, strings] of Object.entries(LANGUAGES)) {
    assert.deepEqual(Object.keys(strings).filter((key) => !keys.includes(key)), [], `${code} has extra keys`);
    assert.deepEqual(keys.filter((key) => !(key in strings)), [], `${code} is missing keys`);
  }
});

test("localize picks the language, fills placeholders, and falls back to English", () => {
  assert.equal(stringsFor("de-DE"), LANGUAGES.de);
  assert.equal(stringsFor("pt-BR"), LANGUAGES.en);
  assert.equal(localize("xx", "boot"), LANGUAGES.en.boot);
  assert.equal(localize("en", "no_such_key"), "no_such_key");
  assert.equal(localize("en", "due_when", {}), LANGUAGES.en.due_when);
});
