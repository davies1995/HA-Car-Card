import { test } from "node:test";
import assert from "node:assert/strict";
import { lookUpMot, lookupAction, lookupAvailable, normaliseRegistration, readLookupResponse } from "../src/mot-lookup.js";

test("registrations are sent as capitals and digits only", () => {
  assert.equal(normaliseRegistration(" ab12 cde "), "AB12CDE");
  assert.equal(normaliseRegistration("AB-12-CDE"), "AB12CDE");
  assert.equal(normaliseRegistration(undefined), "");
});

test("the lookup action defaults to the README's rest command and can be renamed", () => {
  assert.deepEqual(lookupAction({}), ["rest_command", "dvla_vehicle_enquiry"]);
  assert.deepEqual(lookupAction({ mot_lookup_action: "rest_command.my_dvla" }), ["rest_command", "my_dvla"]);
  assert.equal(lookupAction({ mot_lookup_action: "not an action" }), null);
});

test("a DVLA answer gives the MOT expiry date", () => {
  const content = { registrationNumber: "AB12CDE", motStatus: "Valid", motExpiryDate: "2027-03-14" };
  assert.deepEqual(readLookupResponse({ status: 200, content }), { date: "2027-03-14", motStatus: "Valid" });
  // Content arrives as text when Home Assistant does not parse it.
  assert.deepEqual(readLookupResponse({ status: 200, content: JSON.stringify(content) }), { date: "2027-03-14", motStatus: "Valid" });
});

test("a car with no MOT date, such as a new car, says so", () => {
  assert.deepEqual(readLookupResponse({ status: 200, content: { motStatus: "No details held by DVLA" } }), {
    error: "no_date",
    motStatus: "No details held by DVLA",
  });
});

test("DVLA errors become messages the editor can show", () => {
  const errors = (status, detail) => ({ status, content: { errors: [{ status: String(status), title: "Title", detail }] } });
  assert.deepEqual(readLookupResponse(errors(404, "Vehicle not found")), { error: "not_found", detail: "Vehicle not found" });
  assert.deepEqual(readLookupResponse(errors(400, "Invalid format")), { error: "invalid", detail: "Invalid format" });
  assert.equal(readLookupResponse(errors(403, "Forbidden")).error, "key");
  assert.equal(readLookupResponse(errors(429, "Too many")).error, "limit");
  assert.deepEqual(readLookupResponse({ status: 503, content: "" }), { error: "failed", detail: "HTTP 503" });
  assert.deepEqual(readLookupResponse(undefined), { error: "failed", detail: "no response" });
});

test("the lookup calls the action with the registration and returns its answer", async () => {
  const calls = [];
  const hass = {
    services: { rest_command: { dvla_vehicle_enquiry: {} } },
    callWS: async (message) => {
      calls.push(message);
      return { response: { status: 200, content: { motStatus: "Valid", motExpiryDate: "2027-03-14" } } };
    },
  };
  assert.deepEqual(await lookUpMot(hass, { car_registration: "ab12 cde" }), { date: "2027-03-14", motStatus: "Valid" });
  assert.deepEqual(calls, [
    {
      type: "call_service",
      domain: "rest_command",
      service: "dvla_vehicle_enquiry",
      service_data: { registration: "AB12CDE" },
      return_response: true,
    },
  ]);
});

test("the lookup explains what is missing before calling anything", async () => {
  const hass = { services: {}, callWS: async () => assert.fail("should not call") };
  assert.deepEqual(await lookUpMot(hass, {}), { error: "no_registration" });
  assert.deepEqual(await lookUpMot(hass, { car_registration: "AB12CDE" }), { error: "no_action" });
  const failing = { services: { rest_command: { dvla_vehicle_enquiry: {} } }, callWS: async () => Promise.reject(new Error("Timeout")) };
  assert.deepEqual(await lookUpMot(failing, { car_registration: "AB12CDE" }), { error: "failed", detail: "Timeout" });
  const notFound = { ...failing, callWS: async () => Promise.reject(new Error("Error. Url: https://example. Status code 404")) };
  assert.equal((await lookUpMot(notFound, { car_registration: "AB12CDE" })).error, "not_found");
});

test("the lookup is only available once its action is in Home Assistant", () => {
  assert.equal(lookupAvailable({ services: {} }, {}), false);
  assert.equal(lookupAvailable({ services: { rest_command: { other: {} } } }, {}), false);
  assert.equal(lookupAvailable({ services: { rest_command: { dvla_vehicle_enquiry: {} } } }, {}), true);
  assert.equal(lookupAvailable({ services: { rest_command: { my_dvla: {} } } }, { mot_lookup_action: "rest_command.my_dvla" }), true);
  assert.equal(lookupAvailable(undefined, {}), false);
});
