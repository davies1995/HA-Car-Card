import { LitElement, html, css } from "lit";
import { cssColor } from "./color.js";
import { dueSource } from "./readings.js";
import { lookUpMot, lookupAvailable, normaliseRegistration } from "./mot-lookup.js";
import { localize } from "./localize.js";
import { editorText } from "./editor-strings.js";
import {
  BONNET_DEF,
  BOOT_DEF,
  CHARGE_CABLE_DEF,
  CHARGE_FLAP_DEF,
  CHARGING_DEF,
  DOOR_DEFS,
  HEADLIGHT_DEF,
  LOCK_DEF,
  PARKING_BRAKE_DEF,
  SUNROOF_DEF,
  TYRE_DEFS,
  WINDOW_DEFS,
  powertrain,
  showsBattery,
  showsCharging,
  showsFuel,
} from "./vehicle-config.js";
import { VEHICLE_OPTIONS, getVehicle } from "./vehicles/index.js";

const OPEN_DOMAINS = ["binary_sensor", "sensor", "cover"];
const LISTS = ["extra_entities", "buttons"];
// Switches that are on unless turned off, so the config only stores them when false.
const DEFAULT_ON = ["show_last_updated", "charging_animation", "show_open_duration", "away_warning"];
const BUTTON_DOMAINS = [
  "button",
  "input_button",
  "switch",
  "input_boolean",
  "lock",
  "script",
  "scene",
  "climate",
  "cover",
  "fan",
  "light",
  "automation",
];

/** The entity id of a list entry, which may be a bare id or an object with an entity. */
function entryId(entry) {
  return typeof entry === "string" ? entry : typeof entry?.entity === "string" ? entry.entity : "";
}

/**
 * Builds the editor's form. `tr(key, values)` gives the editor's text in the user's language, and
 * `side(id)` the name of a door, window, or tyre position.
 */
function schemaFor({ type, transparent, plateStyle, vehicle, sources, tr, card }) {
  const field = (name, selector, { label, helper } = {}) => ({
    name,
    label: label ?? tr(name),
    helper: helper ?? tr(`${name}.helper`),
    selector,
  });
  const entity = (name, domain = OPEN_DOMAINS, options) => field(name, { entity: domain ? { domain } : {} }, options);
  const select = (name, group, values) =>
    field(name, { select: { mode: "dropdown", options: values.map((value) => ({ value, label: tr(`option.${group}.${value}`) })) } });
  const toggle = (name) => field(name, { boolean: {} });
  const action = (name) => field(name, { ui_action: {} });
  const number = (name, options) => field(name, { number: { mode: "box", ...options } });
  const section = (key, schema) => ({ type: "expandable", name: "", flatten: true, title: tr(`section.${key}`), section: key, schema });
  const side = (id) => card(`side.${id}`);

  const vehicleFields = [
    field("title", { text: {} }, { helper: "" }),
    field("car_registration", { text: {} }),
    select("plate_style", "plate", ["uk", "uk-front", "eu", "plain"]),
  ];
  if (type === "ev" && ["uk", "uk-front", undefined, ""].includes(plateStyle)) vehicleFields.push(toggle("plate_green_flash"));
  if (plateStyle === "eu") vehicleFields.push(field("plate_country", { text: {} }));
  vehicleFields.push(
    select("vehicle_type", "type", ["ice", "ev", "hybrid"]),
    field(
      "car_model",
      { select: { mode: "dropdown", options: VEHICLE_OPTIONS } },
      { helper: tr("car_model.helper") }
    ),
    field("line_color", { color_rgb: {} }),
    toggle("background_transparent")
  );
  if (!transparent) vehicleFields.push(field("background_color", { color_rgb: {} }));

  const groups = [
    toggle("preview_open"),
    section("vehicle", vehicleFields),
    section("layout", [select("layout", "layout", ["stacked", "auto", "no_plan"]), toggle("charging_animation"), toggle("show_open_duration")]),
    section("errors", [
      entity("error_entity", ["sensor", "binary_sensor", "text", "input_text", "event"]),
      entity("error_description_entity", ["sensor", "text", "input_text"]),
    ]),
    section(
      "doors",
      DOOR_DEFS.map((door) => entity(door.key, OPEN_DOMAINS, { label: card("door", { side: side(door.id) }), helper: tr("door_entity.helper") }))
    ),
    section(
      "windows",
      WINDOW_DEFS.map((item) => entity(item.key, OPEN_DOMAINS, { label: card("window", { side: side(item.id) }), helper: tr("window_entity.helper") }))
    ),
    section("openings", [
      entity(BOOT_DEF.key),
      entity(BONNET_DEF.key, OPEN_DOMAINS, vehicle.bonnet ? undefined : { helper: tr("no_zone.helper") }),
      entity(SUNROOF_DEF.key, OPEN_DOMAINS, vehicle.sunroof ? undefined : { helper: tr("no_zone.helper") }),
    ]),
    section("headlights", [entity(HEADLIGHT_DEF.key)]),
    section("tyres", [
      ...TYRE_DEFS.map((tyre) => entity(tyre.key, ["sensor"], { label: card("tyre", { side: side(tyre.id) }), helper: tr("tyre_entity.helper") })),
      select("tyre_unit", "pressure", ["reported", "bar", "psi", "kpa"]),
      number("tyre_pressure_min", { min: 0, max: 1000, step: 0.1 }),
    ]),
  ];
  if (showsCharging(type)) {
    groups.push(
      section("charging", [
        entity(CHARGE_CABLE_DEF.key),
        entity(CHARGING_DEF.key),
        entity(CHARGE_FLAP_DEF.key),
        entity("charge_power_entity", ["sensor"]),
        entity("charge_time_entity", ["sensor"]),
        entity("charge_limit_entity", ["sensor", "number", "input_number"]),
      ])
    );
  }
  groups.push(
    section("lock", [
      entity(LOCK_DEF.key, ["binary_sensor", "sensor", "lock"]),
      action("lock_tap_action"),
      action("lock_hold_action"),
      entity(PARKING_BRAKE_DEF.key, ["binary_sensor", "sensor", "switch", "select", "input_select", "input_boolean"]),
    ]),
    section("climate", [
      entity("climate_entity", ["climate", "switch", "input_boolean", "button", "input_button", "fan", "script"]),
      entity("cabin_temperature_entity", ["sensor"]),
      action("climate_tap_action"),
      action("climate_hold_action"),
    ]),
    section("buttons", [field("buttons", { entity: { multiple: true, domain: BUTTON_DOMAINS } })])
  );
  if (showsFuel(type)) groups.push(section("fuel", [entity("fuel_entity", ["sensor"])]));
  if (showsBattery(type)) groups.push(section("battery", [entity("battery_entity", ["sensor"])]));
  if (showsFuel(type) || showsBattery(type)) {
    groups.push(
      section("levels", [
        number("low_level", { min: 0, max: 100, step: 1, unit_of_measurement: "%" }),
        number("medium_level", { min: 0, max: 100, step: 1, unit_of_measurement: "%" }),
      ])
    );
  }
  const reminder = (prefix, source) => [
    select(`${prefix}_source`, "source", ["entity", "date"]),
    source === "date"
      ? field(`${prefix}_date`, { date: {} }, { helper: tr("date.helper") })
      : entity(`${prefix}_entity`, null),
  ];
  groups.push(
    section("distance", [
      entity("mileage_entity", ["sensor"]),
      select("mileage_unit", "unit", ["mi", "km"]),
      entity("range_entity", ["sensor"], { helper: tr(`range_entity.helper.${type}`) }),
      select("range_unit", "unit", ["mi", "km"]),
      select("display_unit", "unit", ["mi", "km"]),
    ]),
    section("extras", [field("extra_entities", { entity: { multiple: true } })]),
    section("location", [
      entity("location_entity", ["device_tracker", "person", "sensor"]),
      toggle("away_warning"),
    ]),
    section("reminders", [...reminder("service", sources.service), ...reminder("mot", sources.mot)]),
    section("updated", [
      toggle("show_last_updated"),
      entity("last_updated_entity", null),
      number("stale_hours", { min: 1, max: 720, step: 1, unit_of_measurement: "h" }),
    ])
  );
  return groups;
}

export class CarInfoCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { attribute: false },
      _lookup: { state: true },
    };
  }

  setConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("Invalid card configuration");
    }
    this._config = { ...config };
  }

  _computeLabel = (schema) => schema.label || schema.name;

  _computeHelper = (schema) => schema.helper;

  /**
   * The entity pickers for extra entities and buttons hold plain ids. Entries written in YAML with a
   * name, icon, or action keep those settings while their entity stays in the list, and buttons with an
   * action but no entity, which the picker cannot show, are kept as they are.
   */
  _mergeList(key, ids) {
    const old = Array.isArray(this._config[key]) ? this._config[key] : [];
    const byId = new Map(old.filter((entry) => entryId(entry)).map((entry) => [entryId(entry), entry]));
    const withoutEntity = old.filter((entry) => entry && typeof entry === "object" && !entryId(entry));
    return [...ids.map((id) => byId.get(id) ?? id), ...withoutEntity];
  }

  _valueChanged(ev) {
    ev.stopPropagation();
    if (!this._config || !this.hass || !ev.detail?.value) return;

    const value = ev.detail.value;
    this._commit({ ...this._config, ...value }, value);
  }

  /** Tidies a changed config, then hands it to Home Assistant if it differs from the current one. */
  _commit(newConfig, value = {}) {
    for (const key of LISTS) {
      if (Array.isArray(value[key])) newConfig[key] = this._mergeList(key, value[key]);
    }
    for (const [key, item] of Object.entries(newConfig)) {
      if (item === "" || item === null || item === undefined || (Array.isArray(item) && !item.length)) {
        delete newConfig[key];
      }
    }
    for (const key of DEFAULT_ON) {
      if (newConfig[key] === true) delete newConfig[key];
    }
    if (newConfig.preview_open === false) delete newConfig.preview_open;
    if (newConfig.tyre_unit === "reported") delete newConfig.tyre_unit;
    if (newConfig.layout === "stacked") delete newConfig.layout;
    // Only store where a reminder's date comes from when the filled-in fields would not say so.
    for (const prefix of ["service", "mot"]) {
      const key = `${prefix}_source`;
      const choice = newConfig[key];
      delete newConfig[key];
      if (choice && choice !== (dueSource(newConfig, prefix) ?? "entity")) newConfig[key] = choice;
    }

    if (JSON.stringify(newConfig) === JSON.stringify(this._config)) return;

    this._config = newConfig;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: newConfig },
        bubbles: true,
        composed: true,
      })
    );
  }

  render() {
    if (!this.hass || !this._config) {
      return html``;
    }
    const tr = (key, values) => editorText(this.hass.locale?.language || this.hass.language, key, values);

    const language = this.hass.locale?.language || this.hass.language;
    const data = {
      vehicle_type: "ev",
      layout: "stacked",
      tyre_unit: "reported",
      ...Object.fromEntries(DEFAULT_ON.map((key) => [key, true])),
      service_source: dueSource(this._config, "service") ?? "entity",
      mot_source: dueSource(this._config, "mot") ?? "entity",
      ...this._config,
    };
    for (const key of LISTS) {
      if (Array.isArray(data[key])) data[key] = data[key].map(entryId).filter(Boolean);
    }
    const transparent =
      data.background_transparent === true ||
      (typeof data.background_color === "string" && ["transparent", "none"].includes(data.background_color.trim().toLowerCase()));
    if (!transparent && !cssColor(data.background_color) && data.white_background) {
      data.background_color = [255, 255, 255];
    }
    const schema = schemaFor({
      type: powertrain(data.vehicle_type),
      transparent,
      plateStyle: data.plate_style,
      vehicle: getVehicle(data.car_model),
      sources: { service: data.service_source, mot: data.mot_source },
      tr,
      card: (key, values) => localize(language, key, values),
    });
    // The MOT lookup sits under the service and MOT section, so the form is split around it.
    const split = schema.findIndex((group) => group.section === "reminders") + 1;
    const form = (part) => html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${part}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
    return html`${form(schema.slice(0, split))}${this._renderLookup(tr)}${form(schema.slice(split))}`;
  }

  _renderLookup(tr) {
    // Only offered once the DVLA lookup is set up in Home Assistant's configuration.
    if (!lookupAvailable(this.hass, this._config)) return "";
    const registration = normaliseRegistration(this._config.car_registration);
    const lookup = this._lookup;
    const message = lookup?.message ?? (registration ? tr("mot_lookup.ready", { registration }) : tr("mot_lookup.no_registration"));
    return html`
      <div class="lookup">
        <button type="button" ?disabled=${!registration || lookup?.busy} @click=${() => this._lookUpMot(tr)}>
          <ha-icon icon="mdi:card-search-outline"></ha-icon>
          ${lookup?.busy ? tr("mot_lookup.busy") : tr("mot_lookup.button")}
        </button>
        <div class="lookup-message ${lookup?.tone ?? ""}" role="status">${message}</div>
      </div>
    `;
  }

  /** Looks up the MOT expiry date for the card's registration and sets it as the MOT date. */
  async _lookUpMot(tr) {
    const registration = normaliseRegistration(this._config.car_registration);
    this._lookup = { busy: true, message: tr("mot_lookup.busy") };
    const result = await lookUpMot(this.hass, this._config);
    if (result.date) {
      const language = this.hass.locale?.language || this.hass.language;
      const shown = new Date(`${result.date}T00:00:00`).toLocaleDateString(language || undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      this._commit({ ...this._config, mot_date: result.date, mot_source: "date" });
      this._lookup = { tone: "ok", message: tr("mot_lookup.found", { date: shown }) };
      return;
    }
    const values = { registration, status: result.motStatus || "?", detail: result.detail || "" };
    this._lookup = { tone: "error", message: tr(`mot_lookup.${result.error}`, values) };
  }

  static styles = css`
    :host {
      display: block;
    }

    ha-form {
      display: block;
      padding: 16px;
    }

    ha-form:first-of-type {
      padding-bottom: 0;
    }

    ha-form:last-of-type {
      padding-top: 0;
    }

    .lookup {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px 12px;
      padding: 8px 16px;
    }

    .lookup button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border: 1px solid var(--primary-color, #03a9f4);
      border-radius: 18px;
      background: none;
      color: var(--primary-color, #03a9f4);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
    }

    .lookup button:disabled {
      border-color: var(--disabled-text-color, #bdbdbd);
      color: var(--disabled-text-color, #bdbdbd);
      cursor: default;
    }

    .lookup ha-icon {
      --mdc-icon-size: 18px;
    }

    .lookup-message {
      flex: 1 1 200px;
      color: var(--secondary-text-color, #727272);
      font-size: 0.875em;
    }

    .lookup-message.ok {
      color: var(--success-color, #43a047);
    }

    .lookup-message.error {
      color: var(--error-color, #db4437);
    }
  `;
}

if (!customElements.get("car-info-card-editor")) {
  customElements.define("car-info-card-editor", CarInfoCardEditor);
}
