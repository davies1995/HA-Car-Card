import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chargeTime,
  climateReading,
  dueReading,
  dueSource,
  convertPressure,
  entityName,
  isActive,
  isAway,
  listEntries,
  minutesSince,
  pressureDigits,
  manualDate,
  errorReport,
  lastReport,
  locationReading,
  numberOf,
  powerOf,
  tyreReading,
} from "../src/readings.js";

const entity = (entity_id, state, attributes = {}, extra = {}) => ({ entity_id, state, attributes, ...extra });

test("missing and unavailable entities read as nothing", () => {
  for (const reader of [errorReport, chargeTime, powerOf, tyreReading, locationReading, dueReading, numberOf]) {
    assert.equal(reader(undefined), null);
    assert.equal(reader(entity("sensor.x", "unavailable")), null);
    assert.equal(reader(entity("sensor.x", "unknown")), null);
  }
  assert.equal(climateReading(undefined), null);
  assert.equal(lastReport(undefined, []), null);
});

test("error codes: no fault shows nothing", () => {
  for (const state of ["ok", "OK", "none", "0", "off", "No error", "cleared"]) {
    assert.equal(errorReport(entity("sensor.fault", state)), null, state);
  }
});

test("error codes: a sensor's state is the code, with a description if there is one", () => {
  assert.deepEqual(errorReport(entity("sensor.fault", "P0420")), { code: "P0420", description: "" });
  assert.deepEqual(errorReport(entity("sensor.fault", "P0420", { description: "Catalyst efficiency low" })), {
    code: "P0420",
    description: "Catalyst efficiency low",
  });
  assert.deepEqual(
    errorReport(entity("sensor.fault", "P0420", { message: "ignored" }), entity("sensor.text", "From the description entity")),
    { code: "P0420", description: "From the description entity" }
  );
  // An unavailable description entity falls back to the attributes.
  assert.equal(
    errorReport(entity("sensor.fault", "P0420", { message: "Attribute" }), entity("sensor.text", "unavailable")).description,
    "Attribute"
  );
});

test("error codes: a binary sensor that is on reports a fault, with its code attribute if any", () => {
  assert.deepEqual(errorReport(entity("binary_sensor.fault", "on")), { code: "", description: "" });
  assert.deepEqual(errorReport(entity("binary_sensor.fault", "on", { dtc: "U0100", message: "Lost comms" })), {
    code: "U0100",
    description: "Lost comms",
  });
});

test("charge time reads durations, clocks, and timestamps", () => {
  assert.deepEqual(chargeTime(entity("sensor.t", "80", { unit_of_measurement: "min" })), { minutes: 80 });
  assert.deepEqual(chargeTime(entity("sensor.t", "1.5", { unit_of_measurement: "h" })), { minutes: 90 });
  assert.deepEqual(chargeTime(entity("sensor.t", "90", { unit_of_measurement: "s" })), { minutes: 1.5 });
  assert.deepEqual(chargeTime(entity("sensor.t", "01:20")), { minutes: 80 });
  assert.deepEqual(chargeTime(entity("sensor.t", "45")), { minutes: 45 });
  assert.ok(chargeTime(entity("sensor.t", "2026-12-09T18:30:00Z")).until instanceof Date);
  assert.deepEqual(chargeTime(entity("sensor.t", "soon")), { text: "soon" });
});

test("charge power keeps its unit", () => {
  assert.deepEqual(powerOf(entity("sensor.p", "7.2", { unit_of_measurement: "kW" })), { value: 7.2, unit: "kW" });
  assert.deepEqual(powerOf(entity("sensor.p", "11")), { value: 11, unit: "kW" });
  assert.equal(powerOf(entity("sensor.p", "n/a")), null);
});

test("tyres are low only below a set minimum", () => {
  const tyre = entity("sensor.tyre", "2.1", { unit_of_measurement: "bar" });
  assert.deepEqual(tyreReading(tyre), { value: 2.1, unit: "bar", low: false });
  assert.equal(tyreReading(tyre, 2.2).low, true);
  assert.equal(tyreReading(tyre, 2.0).low, false);
  assert.equal(tyreReading(tyre, "").low, false);
});

test("climate: running state and cabin temperature", () => {
  assert.deepEqual(climateReading(entity("climate.car", "off", { current_temperature: 8 })), {
    running: false,
    temperature: 8,
    unit: "°",
  });
  assert.equal(climateReading(entity("climate.car", "heat")).running, true);
  assert.equal(climateReading(entity("switch.preheat", "on")).running, true);
  assert.equal(climateReading(entity("button.preheat", "2026-12-01T00:00:00Z")).running, null);
  assert.deepEqual(
    climateReading(entity("switch.preheat", "off"), entity("sensor.cabin", "19.5", { unit_of_measurement: "°C" })),
    { running: false, temperature: 19.5, unit: "°C" }
  );
});

test("location: home, away, or a zone", () => {
  assert.deepEqual(locationReading(entity("device_tracker.car", "home")), { home: true });
  assert.deepEqual(locationReading(entity("device_tracker.car", "not_home")), { home: false });
  assert.deepEqual(locationReading(entity("device_tracker.car", "Work")), { zone: "Work" });
});

test("service and MOT: dates, days, distances, and binary sensors", () => {
  const now = new Date(2026, 11, 9, 12);
  assert.equal(dueReading(entity("sensor.mot", "2027-06-01"), now).level, "ok");
  assert.deepEqual(
    (({ days, level }) => ({ days, level }))(dueReading(entity("sensor.mot", "2026-12-20"), now)),
    { days: 11, level: "soon" }
  );
  assert.equal(dueReading(entity("sensor.mot", "2026-12-01"), now).level, "overdue");
  assert.deepEqual(dueReading(entity("sensor.service", "45", { unit_of_measurement: "d" }), now), { days: 45, level: "ok" });
  assert.deepEqual(dueReading(entity("sensor.service", "-3"), now), { days: -3, level: "overdue" });
  assert.deepEqual(dueReading(entity("sensor.service", "800", { unit_of_measurement: "km" }), now), {
    distance: 800,
    unit: "km",
    level: "soon",
  });
  assert.deepEqual(dueReading(entity("binary_sensor.service", "on"), now), { due: true, level: "soon" });
  assert.deepEqual(dueReading(entity("binary_sensor.service", "off"), now), { due: false, level: "ok" });
});

test("last report: an explicit timestamp, else the latest change", () => {
  const stamp = lastReport(entity("sensor.last", "2026-12-09T08:00:00Z"));
  assert.equal(stamp.toISOString(), "2026-12-09T08:00:00.000Z");
  const changed = lastReport(entity("sensor.last", "42", {}, { last_updated: "2026-12-09T07:00:00Z" }));
  assert.equal(changed.toISOString(), "2026-12-09T07:00:00.000Z");
  const latest = lastReport(undefined, [
    entity("sensor.a", "1", {}, { last_updated: "2026-12-08T07:00:00Z" }),
    entity("sensor.b", "unavailable", {}, { last_updated: "2026-12-09T09:00:00Z" }),
    entity("sensor.c", "2", {}, { last_updated: "2026-12-09T06:00:00Z" }),
    undefined,
  ]);
  assert.equal(latest.toISOString(), "2026-12-09T06:00:00.000Z");
});

test("reminders: a date entered in the card, or an entity", () => {
  assert.equal(manualDate("2027-03-01"), "2027-03-01");
  assert.equal(manualDate(new Date(Date.UTC(2027, 2, 1))), "2027-03-01");
  assert.equal(manualDate("next March"), "");
  assert.equal(manualDate(undefined), "");
  assert.equal(dueSource({}, "mot"), null);
  assert.equal(dueSource({ mot_date: "2027-03-01" }, "mot"), "date");
  assert.equal(dueSource({ mot_entity: "sensor.mot" }, "mot"), "entity");
  assert.equal(dueSource({ mot_entity: "sensor.mot", mot_date: "2027-03-01" }, "mot"), "entity");
  assert.equal(dueSource({ mot_entity: "sensor.mot", mot_date: "2027-03-01", mot_source: "date" }, "mot"), "date");
  assert.equal(dueSource({ service_source: "date" }, "service"), "date");
});

test("tyre pressures convert between bar, psi, and kPa", () => {
  assert.ok(Math.abs(convertPressure(2.4, "bar", "psi") - 34.81) < 0.01);
  assert.equal(convertPressure(240, "kPa", "bar"), 2.4);
  assert.equal(convertPressure(35, "psi", "furlongs"), 35);
  const tyre = entity("sensor.tyre", "2.4", { unit_of_measurement: "bar" });
  const psi = tyreReading(tyre, 32, "psi");
  assert.equal(psi.unit, "psi");
  assert.equal(psi.low, false);
  assert.equal(tyreReading(tyre, 36, "psi").low, true);
  assert.equal(tyreReading(tyre, 2.5, "reported").low, true);
  assert.equal(tyreReading(entity("sensor.tyre", "35"), 0, "bar").unit, "", "no unit, no conversion");
  assert.equal(pressureDigits("bar"), 2);
  assert.equal(pressureDigits("kPa"), 0);
});

test("list entries accept ids or objects, and names come from the entity", () => {
  assert.deepEqual(listEntries(["sensor.a", { entity: "sensor.b", name: "B" }, { tap_action: { action: "navigate" } }, null, 5, {}]), [
    { entity: "sensor.a" },
    { entity: "sensor.b", name: "B" },
    { tap_action: { action: "navigate" } },
  ]);
  assert.deepEqual(listEntries(undefined), []);
  assert.equal(entityName({ entity: "sensor.a", name: " Mine " }), "Mine");
  assert.equal(entityName({ entity: "sensor.a" }, entity("sensor.a", "1", { friendly_name: "Outside" })), "Outside");
  assert.equal(entityName({ entity: "sensor.a" }, undefined), "sensor.a");
  assert.equal(isActive(entity("switch.a", "on")), true);
  assert.equal(isActive(entity("button.a", "unknown")), false);
});

test("away from home and how long something has been open", () => {
  assert.equal(isAway(entity("device_tracker.car", "home")), false);
  assert.equal(isAway(entity("device_tracker.car", "not_home")), true);
  assert.equal(isAway(entity("device_tracker.car", "Work")), true);
  assert.equal(isAway(entity("device_tracker.car", "unavailable")), null);
  const now = new Date("2026-12-09T12:00:00Z");
  assert.equal(minutesSince(entity("binary_sensor.boot", "on", {}, { last_changed: "2026-12-09T11:35:00Z" }), now), 25);
  assert.equal(minutesSince(entity("binary_sensor.boot", "on"), now), null);
});
