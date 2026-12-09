import { test } from "node:test";
import assert from "node:assert/strict";
import {
  convertDistance,
  hasGreenFlash,
  parkingBrakeStatus,
  formatDistance,
  isCableConnected,
  isCharging,
  isOpen,
  lockStatus,
  normalizeUnit,
  powertrain,
  showsBattery,
  showsCharging,
  showsFuel,
  unitFromState,
  unitLabel,
} from "../src/vehicle-config.js";

const state = (value, extra = {}) => ({ state: value, attributes: {}, ...extra });

test("isOpen treats open words and positive numbers as open", () => {
  for (const value of ["on", "open", "Open", " down ", "ajar", "opening", "closing", "1", "42.5"]) {
    assert.equal(isOpen(state(value)), true, value);
  }
});

test("isOpen treats closed words, zero, and missing states as closed", () => {
  for (const value of ["off", "closed", "up", "0", "unavailable", "unknown", "", "none"]) {
    assert.equal(isOpen(state(value)), false, value);
  }
  assert.equal(isOpen(null), false);
  assert.equal(isOpen(state("weird")), false);
  assert.equal(isOpen(state("weird", { attributes: { open: true } })), true);
});

test("isCableConnected recognises plug words", () => {
  for (const value of ["connected", "plugged_in", "Plugged In", "on"]) assert.equal(isCableConnected(state(value)), true, value);
  for (const value of ["disconnected", "not_connected", "off", "unavailable", "something"]) {
    assert.equal(isCableConnected(state(value)), false, value);
  }
});

test("isCharging returns true, false, or null when it cannot tell", () => {
  assert.equal(isCharging(state("Charging")), true);
  assert.equal(isCharging(state("not charging")), false);
  assert.equal(isCharging(state("off")), false);
  assert.equal(isCharging(state("complete")), null);
  assert.equal(isCharging(state("unavailable")), null);
});

test("lockStatus matches locked and unlocked in any case", () => {
  assert.equal(lockStatus(state("Locked")), "locked");
  assert.equal(lockStatus(state("UNLOCKED")), "unlocked");
  assert.equal(lockStatus(state("not_locked")), "unlocked");
  assert.equal(lockStatus(state("unavailable")), "");
});

test("lockStatus reads on and off by entity type", () => {
  assert.equal(lockStatus(state("on", { entity_id: "binary_sensor.car_lock" })), "locked");
  assert.equal(lockStatus(state("off", { entity_id: "binary_sensor.car_lock" })), "unlocked");
  // Home Assistant's lock device class: on means unlocked.
  assert.equal(lockStatus(state("on", { entity_id: "binary_sensor.door", attributes: { device_class: "lock" } })), "unlocked");
  assert.equal(lockStatus(state("off", { entity_id: "binary_sensor.door", attributes: { device_class: "lock" } })), "locked");
  assert.equal(lockStatus(state("open", { entity_id: "lock.car" })), "unlocked");
});

test("powertrain picks the sections to show", () => {
  assert.equal(powertrain("ICE"), "ice");
  assert.equal(powertrain("hybrid"), "hybrid");
  assert.equal(powertrain(undefined), "ev");
  assert.equal(powertrain("diesel"), "ev");
  assert.deepEqual([showsFuel("ice"), showsBattery("ice"), showsCharging("ice")], [true, false, false]);
  assert.deepEqual([showsFuel("ev"), showsBattery("ev"), showsCharging("ev")], [false, true, true]);
  assert.deepEqual([showsFuel("hybrid"), showsBattery("hybrid"), showsCharging("hybrid")], [true, true, true]);
});

test("distance units normalise and convert", () => {
  assert.equal(normalizeUnit("Miles"), "mi");
  assert.equal(normalizeUnit("kilometres"), "km");
  assert.equal(normalizeUnit("ft"), "");
  assert.equal(unitFromState(state("1", { attributes: { unit_of_measurement: "km" } })), "km");
  assert.equal(convertDistance(100, "mi", "km"), 160.9344);
  assert.ok(Math.abs(convertDistance(160.9344, "km", "mi") - 100) < 1e-9);
  assert.equal(convertDistance(5, "mi", "mi"), 5);
  assert.equal(convertDistance(5, "mi", "ft"), 5);
  assert.equal(formatDistance(12345.6), "12,346");
  assert.equal(unitLabel("km"), "km");
  assert.equal(unitLabel("anything"), "mi");
});

test("parkingBrakeStatus reads brake sensors and gear selectors", () => {
  const state = (value, entity_id = "binary_sensor.brake") => ({ entity_id, state: value, attributes: {} });
  for (const value of ["on", "Engaged", "APPLIED", "P", "park", "parked"]) assert.equal(parkingBrakeStatus(state(value)), "on", value);
  for (const value of ["off", "Released", "D", "R", "N", "drive"]) assert.equal(parkingBrakeStatus(state(value)), "off", value);
  for (const value of ["unavailable", "unknown", "something"]) assert.equal(parkingBrakeStatus(state(value)), "", value);
  assert.equal(parkingBrakeStatus(undefined), "");
});

test("the green EV flash is only for an EV on a UK plate", () => {
  assert.equal(hasGreenFlash({ plate_green_flash: true }), true);
  assert.equal(hasGreenFlash({ plate_green_flash: true, vehicle_type: "ev", plate_style: "uk-front" }), true);
  assert.equal(hasGreenFlash({ plate_green_flash: true, vehicle_type: "hybrid" }), false);
  assert.equal(hasGreenFlash({ plate_green_flash: true, vehicle_type: "ice" }), false);
  assert.equal(hasGreenFlash({ plate_green_flash: true, plate_style: "eu" }), false);
  assert.equal(hasGreenFlash({ vehicle_type: "ev" }), false);
});
