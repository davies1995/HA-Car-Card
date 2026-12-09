import { LitElement, html, css } from "lit";
import { cssColor } from "./color.js";
import { dueSource } from "./readings.js";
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
  PLATE_STYLES,
  POWERTRAIN_OPTIONS,
  SUNROOF_DEF,
  TYRE_DEFS,
  UNIT_OPTIONS,
  WINDOW_DEFS,
  powertrain,
  showsBattery,
  showsCharging,
  showsFuel,
} from "./vehicle-config.js";
import { VEHICLE_OPTIONS, getVehicle, vehicleNames } from "./vehicles/index.js";

const OPEN_DOMAINS = ["binary_sensor", "sensor", "cover"];

function entityField(name, label, helper, domain = OPEN_DOMAINS) {
  return {
    name,
    label,
    helper,
    selector: { entity: domain ? { domain } : {} },
  };
}

function unitField(name, label, helper) {
  return {
    name,
    label,
    helper,
    selector: { select: { mode: "dropdown", options: UNIT_OPTIONS } },
  };
}

function actionField(name, label, helper) {
  return { name, label, helper, selector: { ui_action: {} } };
}

function section(title, schema) {
  return {
    type: "expandable",
    name: "",
    flatten: true,
    title,
    schema,
  };
}

function vehicleSection(transparent, plateStyle, type) {
  const fields = [
    { name: "title", label: "Card title", selector: { text: {} } },
    {
      name: "car_registration",
      label: "Car registration",
      helper: "Shown on a number plate in the top right of the card.",
      selector: { text: {} },
    },
    {
      name: "plate_style",
      label: "Number plate style",
      helper: "A yellow UK rear plate unless you choose another.",
      selector: { select: { mode: "dropdown", options: PLATE_STYLES } },
    },
  ];
  if (type === "ev" && ["uk", "uk-front", undefined, ""].includes(plateStyle)) {
    fields.push({
      name: "plate_green_flash",
      label: "Green EV flash",
      helper: "The green band UK plates can carry on zero-emission vehicles, in place of the blue one.",
      selector: { boolean: {} },
    });
  }
  if (plateStyle === "eu") {
    fields.push({
      name: "plate_country",
      label: "Country code",
      helper: "Shown in the blue band, such as D, F, or NL. EU when empty.",
      selector: { text: {} },
    });
  }
  fields.push(
    {
      name: "vehicle_type",
      label: "Vehicle type",
      helper: "ICE shows the fuel tank and hides charging. EV shows the battery and charging. Hybrid shows both.",
      selector: { select: { mode: "dropdown", options: POWERTRAIN_OPTIONS } },
    },
    {
      name: "car_model",
      label: "Vehicle plan",
      helper: `Top-down view drawn on the card. Choose ${vehicleNames("or")}.`,
      selector: { select: { mode: "dropdown", options: VEHICLE_OPTIONS } },
    },
    {
      name: "line_color",
      label: "Line colour",
      helper:
        "Colour of the vehicle drawing's lines. Leave empty to follow your theme's text colour, or black or white to suit the background colour below.",
      selector: { color_rgb: {} },
    },
    {
      name: "background_transparent",
      label: "Transparent background",
      helper: "No fill behind the car, so the card background shows through. This overrides the background colour.",
      selector: { boolean: {} },
    }
  );
  if (!transparent) {
    fields.push({
      name: "background_color",
      label: "Background colour",
      helper: "Fill behind the car. Leave empty for none. A card that already has the white background keeps it until a colour is chosen here.",
      selector: { color_rgb: {} },
    });
  }
  return section("Vehicle", fields);
}

const SOURCE_OPTIONS = [
  { value: "entity", label: "From an entity" },
  { value: "date", label: "A date I enter" },
];

function reminderFields(prefix, label, source, entityHelper) {
  const fields = [
    {
      name: `${prefix}_source`,
      label: `${label}: date from`,
      selector: { select: { mode: "dropdown", options: SOURCE_OPTIONS } },
    },
  ];
  if (source === "date") {
    fields.push({
      name: `${prefix}_date`,
      label,
      helper: "Pick the date it is due. Amber within 30 days, red once it has passed.",
      selector: { date: {} },
    });
  } else {
    fields.push(entityField(`${prefix}_entity`, label, entityHelper, null));
  }
  return fields;
}

function rangeHelper(type) {
  if (type === "ice") return "Estimated range from how much fuel is left.";
  if (type === "hybrid") return "Estimated range from the fuel and the battery.";
  return "Estimated range from the battery.";
}

function schemaFor(type, transparent, plateStyle, vehicle, sources) {
  const openings = [
    entityField(BOOT_DEF.key, BOOT_DEF.label, "On or open highlights the boot."),
    entityField(
      BONNET_DEF.key,
      BONNET_DEF.label,
      vehicle.bonnet ? "On or open highlights the bonnet." : "This vehicle plan has no bonnet zone, so this only appears in the alerts."
    ),
    entityField(
      SUNROOF_DEF.key,
      SUNROOF_DEF.label,
      vehicle.sunroof ? "On, open, or a position above 0 turns the sunroof red." : "This vehicle plan has no sunroof zone, so this only appears in the alerts."
    ),
  ];
  const groups = [
    vehicleSection(transparent, plateStyle, type),
    section(
      "Warnings and error codes",
      [
        entityField(
          "error_entity",
          "Error code",
          "A sensor reporting a fault code, or a binary sensor that is on when there is a fault. A warning triangle shows at the top of the card, with the code and its description. Nothing shows while it reports none, ok, or 0.",
          ["sensor", "binary_sensor", "text", "input_text", "event"]
        ),
        entityField(
          "error_description_entity",
          "Error description",
          "Optional. Shown under the code. Without it, the error entity's description or message attribute is used.",
          ["sensor", "text", "input_text"]
        ),
      ]
    ),
    section(
      "Doors",
      DOOR_DEFS.map((door) =>
        entityField(
          door.key,
          door.label,
          "On or open highlights this door. Left and right are the vehicle's own sides, with the front of the plan at the top."
        )
      )
    ),
    section(
      "Windows",
      WINDOW_DEFS.map((windowDef) =>
        entityField(windowDef.key, windowDef.label, "On, open, down, or a position above 0 turns this window red, with the door open or shut.")
      )
    ),
    section("Boot, bonnet, and sunroof", openings),
    section("Headlights", [entityField(HEADLIGHT_DEF.key, HEADLIGHT_DEF.label, "On turns both headlights pale yellow.")]),
    section("Tyres", [
      ...TYRE_DEFS.map((tyre) =>
        entityField(tyre.key, tyre.label, "Tyre pressure, shown beside this wheel on the plan.", ["sensor"])
      ),
      {
        name: "tyre_pressure_min",
        label: "Low pressure warning",
        helper: "A tyre below this pressure, in the unit its entity reports, turns red. Leave empty for no warning.",
        selector: { number: { min: 0, max: 1000, step: 0.1, mode: "box" } },
      },
    ]),
  ];
  if (showsCharging(type)) {
    groups.push(
      section("Charging", [
        entityField(
          CHARGE_CABLE_DEF.key,
          "Charge cable",
          "When this reports connected, on, or plugged in, a Type 2 connector appears beside the charge port."
        ),
        entityField(
          CHARGING_DEF.key,
          "Charging",
          'Use a sensor that reports "charging" or "not charging". The connector is green while charging and red when it is not.'
        ),
        entityField(CHARGE_FLAP_DEF.key, "Charge flap", "When open with no cable connected, an amber connector marks the open flap."),
        entityField("charge_power_entity", "Charge power", "Shown under the battery while charging.", ["sensor"]),
        entityField(
          "charge_time_entity",
          "Time to full",
          "Time remaining (in minutes, hours, or h:mm) or the time charging finishes. Shown under the battery while charging.",
          ["sensor"]
        ),
        entityField(
          "charge_limit_entity",
          "Charge limit",
          "Target state of charge. Marked on the battery bar.",
          ["sensor", "number", "input_number"]
        ),
      ])
    );
  }
  groups.push(
    section("Lock and parking brake", [
      {
        name: LOCK_DEF.key,
        label: "Lock",
        helper:
          "Not case sensitive. Locked and unlocked are recognised in any case. A binary sensor that is on counts as locked, unless it is a lock entity, where on means unlocked. The padlock is red and open when unlocked, and green and closed when locked.",
        selector: { entity: { domain: ["binary_sensor", "sensor", "lock"] } },
      },
      actionField("lock_tap_action", "Padlock tap action", "What tapping the padlock does. Opens the entity's details by default."),
      actionField(
        "lock_hold_action",
        "Padlock hold action",
        "What holding the padlock does. Toggle locks or unlocks a lock entity. Turn on confirmation to be asked first."
      ),
      {
        name: PARKING_BRAKE_DEF.key,
        label: "Parking brake",
        helper:
          "A binary sensor that is on while the brake is applied, or a sensor reporting engaged, applied, released, or the gear (P for park). A parking brake symbol shows beside the padlock, faded when released.",
        selector: { entity: { domain: ["binary_sensor", "sensor", "switch", "select", "input_select", "input_boolean"] } },
      },
    ]),
    section("Climate", [
      entityField(
        "climate_entity",
        "Climate",
        "A climate entity, switch, or button for heating or cooling the car. Shown as a button under the plan.",
        ["climate", "switch", "input_boolean", "button", "input_button", "fan", "script"]
      ),
      entityField("cabin_temperature_entity", "Cabin temperature", "Optional. Otherwise the climate entity's current temperature.", ["sensor"]),
      actionField("climate_tap_action", "Climate tap action", "What tapping the climate button does. Toggles it by default."),
      actionField("climate_hold_action", "Climate hold action", "What holding the climate button does. Opens its details by default."),
    ])
  );
  if (showsFuel(type)) {
    groups.push(
      section("Fuel", [
        {
          name: "fuel_entity",
          label: "Fuel level",
          helper: "How full the tank is, as a percentage.",
          selector: { entity: { domain: ["sensor"] } },
        },
      ])
    );
  }
  if (showsBattery(type)) {
    groups.push(
      section("Battery", [
        {
          name: "battery_entity",
          label: "State of charge",
          helper: "Battery percentage. The icon changes with the level, and shows charging while it charges.",
          selector: { entity: { domain: ["sensor"] } },
        },
      ])
    );
  }
  groups.push(
    section("Mileage and range", [
      {
        name: "mileage_entity",
        label: "Mileage",
        helper: "Odometer entity.",
        selector: { entity: { domain: ["sensor"] } },
      },
      unitField("mileage_unit", "Mileage entity unit", "Unit the mileage entity reports."),
      {
        name: "range_entity",
        label: "Range",
        helper: rangeHelper(type),
        selector: { entity: { domain: ["sensor"] } },
      },
      unitField("range_unit", "Range entity unit", "Unit the range entity reports."),
      unitField("display_unit", "Display unit", "Mileage and range are converted into this unit."),
    ]),
    section("Location and reminders", [
      entityField("location_entity", "Location", "A device tracker or person. Shows Home, the zone's name, or Away.", [
        "device_tracker",
        "person",
        "sensor",
      ]),
      ...reminderFields(
        "service",
        "Service due",
        sources.service,
        "A date, a number of days, or a distance until the next service. Amber within 30 days or 1,000, red when overdue."
      ),
      ...reminderFields("mot", "MOT due", sources.mot, "The MOT expiry date or days remaining. Amber within 30 days, red when overdue."),
    ]),
    section("Last update", [
      {
        name: "show_last_updated",
        label: "Show when the car last reported",
        helper: "Shown at the bottom of the card, in amber once the data is older than the limit below.",
        selector: { boolean: {} },
      },
      entityField(
        "last_updated_entity",
        "Last update entity",
        "Optional. A timestamp of the car's last report, or an entity that changes whenever it reports. Otherwise the most recent change among the card's entities.",
        null
      ),
      {
        name: "stale_hours",
        label: "Old after (hours)",
        helper: "How long before the last update is shown in amber. 12 hours when empty.",
        selector: { number: { min: 1, max: 720, step: 1, mode: "box", unit_of_measurement: "h" } },
      },
    ])
  );
  return groups;
}

export class CarInfoCardEditor extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { attribute: false },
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

  _valueChanged(ev) {
    ev.stopPropagation();
    if (!this._config || !this.hass || !ev.detail?.value) return;

    const newConfig = { ...this._config, ...ev.detail.value };
    for (const [key, value] of Object.entries(newConfig)) {
      if (value === "" || value === null || value === undefined) {
        delete newConfig[key];
      }
    }
    // Showing the last update is the default, so only store it when turned off.
    if (newConfig.show_last_updated === true) delete newConfig.show_last_updated;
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

    const data = {
      vehicle_type: "ev",
      show_last_updated: true,
      service_source: dueSource(this._config, "service") ?? "entity",
      mot_source: dueSource(this._config, "mot") ?? "entity",
      ...this._config,
    };
    const transparent =
      data.background_transparent === true ||
      (typeof data.background_color === "string" && ["transparent", "none"].includes(data.background_color.trim().toLowerCase()));
    if (!transparent && !cssColor(data.background_color) && data.white_background) {
      data.background_color = [255, 255, 255];
    }
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${schemaFor(powertrain(data.vehicle_type), transparent, data.plate_style, getVehicle(data.car_model), {
          service: data.service_source,
          mot: data.mot_source,
        })}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  static styles = css`
    :host {
      display: block;
    }

    ha-form {
      display: block;
      padding: 16px;
    }
  `;
}

if (!customElements.get("car-info-card-editor")) {
  customElements.define("car-info-card-editor", CarInfoCardEditor);
}
