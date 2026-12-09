import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_VEHICLE, VEHICLES, VEHICLE_OPTIONS, getVehicle, vehicleNames } from "../src/vehicles/index.js";

const SIDES = ["front-left", "front-right", "rear-left", "rear-right"];

function assertPolygon(points, vehicle, where) {
  const pairs = points.trim().split(/\s+/).map((pair) => pair.split(",").map(Number));
  assert.ok(pairs.length >= 3, `${vehicle.id} ${where}: a polygon needs at least three points`);
  for (const [x, y] of pairs) {
    assert.ok(Number.isFinite(x) && Number.isFinite(y), `${vehicle.id} ${where}: bad point in "${points}"`);
    assert.ok(x >= 0 && x <= vehicle.width && y >= 0 && y <= vehicle.height, `${vehicle.id} ${where}: ${x},${y} is off the drawing`);
  }
}

test("vehicle ids are unique and the default is the VW ID.3", () => {
  assert.equal(new Set(VEHICLES.map((vehicle) => vehicle.id)).size, VEHICLES.length);
  assert.equal(DEFAULT_VEHICLE.id, "vw-id3");
  assert.equal(getVehicle("nope"), DEFAULT_VEHICLE);
  assert.equal(getVehicle(undefined), DEFAULT_VEHICLE);
});

test("the editor options list every vehicle", () => {
  assert.deepEqual(
    VEHICLE_OPTIONS.map((option) => option.value),
    VEHICLES.map((vehicle) => vehicle.id)
  );
  const labels = VEHICLES.map((vehicle) => vehicle.label);
  assert.equal(vehicleNames("and"), `${labels.slice(0, -1).join(", ")}, and ${labels.at(-1)}`);
  assert.ok(vehicleNames("or").endsWith(` or ${labels.at(-1)}`));
});

for (const vehicle of VEHICLES) {
  test(`${vehicle.label} has a complete plan`, () => {
    assert.equal(getVehicle(vehicle.id), vehicle);
    assert.ok(vehicle.label);
    assert.match(vehicle.art, /^data:image\/png;base64,/);
    assert.ok(vehicle.width > 0 && vehicle.height > 0);
    assert.equal(vehicle.viewBox.trim().split(/\s+/).map(Number).filter(Number.isFinite).length, 4);
    assert.ok(["left", "right"].includes(vehicle.chargePort.side));
    assert.match(vehicle.chargePort.top, /^\d+(\.\d+)?%$/);
    for (const side of SIDES) {
      assertPolygon(vehicle.doors[side], vehicle, `${side} door`);
      assertPolygon(vehicle.windows[side], vehicle, `${side} window`);
    }
    assert.equal(vehicle.headlights.length, 2);
    vehicle.headlights.forEach((points, index) => assertPolygon(points, vehicle, `headlight ${index + 1}`));
    assertPolygon(vehicle.boot, vehicle, "boot");
    assert.match(vehicle.wheels.front, /^\d+(\.\d+)?%$/);
    assert.match(vehicle.wheels.rear, /^\d+(\.\d+)?%$/);
    assert.ok(parseFloat(vehicle.wheels.front) < parseFloat(vehicle.wheels.rear), "front wheels sit above the rear");
    if (vehicle.bonnet) assertPolygon(vehicle.bonnet, vehicle, "bonnet");
    if (vehicle.sunroof) assertPolygon(vehicle.sunroof, vehicle, "sunroof");
  });
}
