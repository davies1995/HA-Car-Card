import { test } from "node:test";
import assert from "node:assert/strict";
import { lookUpMot, lookupAction, normaliseRegistration, readLookupError, readLookupResponse } from "../src/mot-lookup.js";

const DVLA = { dvla: { lookup: {} } };
const REST = { rest_command: { dvla_vehicle_enquiry: {} } };

test("registrations are sent as capitals and digits only", () => {
  assert.equal(normaliseRegistration(" ab12 cde "), "AB12CDE");
  assert.equal(normaliseRegistration("AB-12-CDE"), "AB12CDE");
  assert.equal(normaliseRegistration(undefined), "");
});

test("the DVLA integration's action is used first, then the README's rest command", () => {
  assert.deepEqual(lookupAction({}, { ...DVLA, ...REST }), { domain: "dvla", service: "lookup", field: "reg_number" });
  assert.deepEqual(lookupAction({}, REST), { domain: "rest_command", service: "dvla_vehicle_enquiry", field: "registration" });
  assert.equal(lookupAction({}, {}), null);
  const renamed = { rest_command: { my_dvla: {} } };
  assert.deepEqual(lookupAction({ mot_lookup_action: "rest_command.my_dvla" }, renamed), { domain: "rest_command", service: "my_dvla", field: "registration" });
  assert.equal(lookupAction({ mot_lookup_action: "rest_command.missing" }, renamed), null);
  assert.equal(lookupAction({ mot_lookup_action: "not an action" }, renamed), null);
});

test("a DVLA answer gives the MOT expiry date, wrapped by a rest command or not", () => {
  const content = { registrationNumber: "AB12CDE", motStatus: "Valid", motExpiryDate: "2027-03-14" };
  const found = { date: "2027-03-14", motStatus: "Valid" };
  assert.deepEqual(readLookupResponse({ status: 200, content }), found);
  assert.deepEqual(readLookupResponse({ status: 200, content: JSON.stringify(content) }), found);
  assert.deepEqual(readLookupResponse(content), found);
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

test("failed actions are read from their message", () => {
  assert.equal(readLookupError("Vehicle Not Found(404): Record for vehicle not found").error, "not_found");
  assert.equal(readLookupError("Invalid vrn number(105): Invalid format for field - vehicle registration number").error, "invalid");
  assert.equal(readLookupError("Forbidden").error, "key");
  assert.equal(readLookupError("Error. Url: https://example. Status code 429").error, "limit");
  assert.deepEqual(readLookupError("Timeout"), { error: "failed", detail: "Timeout" });
});

test("the lookup calls the action with the registration in that action's field", async () => {
  const calls = [];
  const hass = (services, response) => ({ services, callWS: async (message) => (calls.push(message), { response }) });
  const answer = { motStatus: "Valid", motExpiryDate: "2027-03-14" };
  assert.deepEqual(await lookUpMot(hass(DVLA, answer), { car_registration: "ab12 cde" }), { date: "2027-03-14", motStatus: "Valid" });
  assert.deepEqual(await lookUpMot(hass(REST, { status: 200, content: answer }), { car_registration: "AB12CDE" }), {
    date: "2027-03-14",
    motStatus: "Valid",
  });
  assert.deepEqual(calls, [
    { type: "call_service", domain: "dvla", service: "lookup", service_data: { reg_number: "AB12CDE" }, return_response: true },
    { type: "call_service", domain: "rest_command", service: "dvla_vehicle_enquiry", service_data: { registration: "AB12CDE" }, return_response: true },
  ]);
});

test("the lookup explains what is missing before calling anything", async () => {
  const hass = { services: {}, callWS: async () => assert.fail("should not call") };
  assert.deepEqual(await lookUpMot(hass, {}), { error: "no_registration" });
  assert.deepEqual(await lookUpMot(hass, { car_registration: "AB12CDE" }), { error: "no_action" });
  const failing = { services: DVLA, callWS: async () => Promise.reject(new Error("Vehicle Not Found(404): not found")) };
  assert.equal((await lookUpMot(failing, { car_registration: "AB12CDE" })).error, "not_found");
});
