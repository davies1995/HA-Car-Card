import { LitElement, html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { styles } from "./style.js";
import {
  BOOT_DEF,
  HEADLIGHT_DEF,
  DOOR_DEFS,
  WINDOW_DEFS,
  convertDistance,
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
} from "./vehicle-config.js";
import { DEFAULT_VEHICLE, getVehicle, vehicleNames } from "./vehicles/index.js";
import { renderPlan } from "./vehicles/plan.js";
import { cssColor, planBackground } from "./color.js";
import { recolorPlan } from "./recolor-plan.js";
import { padlockIcon, type2Icon } from "./icons.js";
import "./editor.js";

// Replaced with the version from package.json at build time (see rollup.config.mjs).
const VERSION = "__CARD_VERSION__";
const UNAVAILABLE = new Set(["unavailable", "unknown", "none", ""]);

console.info(
  `%c CAR-INFO-CARD %c ${VERSION} `,
  "color: #fff; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: #fff; font-weight: 700;"
);

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isUnavailable(stateObj) {
  return !stateObj || UNAVAILABLE.has(String(stateObj.state).trim().toLowerCase());
}

function numericState(stateObj) {
  if (isUnavailable(stateObj)) return null;
  const value = Number(stateObj.state);
  return Number.isFinite(value) ? value : null;
}

function displayValue(stateObj) {
  if (!stateObj) return "Not found";
  const state = String(stateObj.state).trim().toLowerCase();
  if (state === "unavailable") return "Unavailable";
  if (state === "unknown" || state === "none" || state === "") return "Unknown";
  return stateObj.state;
}

function batteryIcon(level) {
  if (!Number.isFinite(level)) return "mdi:battery-unknown";
  if (level <= 5) return "mdi:battery-outline";
  if (level >= 95) return "mdi:battery";
  const step = Math.max(10, Math.round(level / 10) * 10);
  return `mdi:battery-${step}`;
}

function levelTone(percent) {
  if (percent <= 15) return "low";
  if (percent <= 30) return "medium";
  return "high";
}

function plugPosition(vehicle) {
  const { side = "right", top = "50%" } = vehicle.chargePort ?? {};
  return side === "left" ? { left: "2px", right: "auto", top } : { top };
}

function sourceUnit(setting, stateObj, displayUnit) {
  return normalizeUnit(setting) || unitFromState(stateObj) || normalizeUnit(displayUnit) || "mi";
}

class CarInfoCard extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { attribute: false },
      _artHref: { state: true },
    };
  }

  static get styles() {
    return styles;
  }

  static async getConfigElement() {
    return document.createElement("car-info-card-editor");
  }

  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states ?? {});
    const find = (pattern) => ids.find((id) => pattern.test(id));
    const config = {
      title: "My Vehicle",
      car_model: DEFAULT_VEHICLE.id,
      vehicle_type: "ev",
      mileage_unit: "mi",
      range_unit: "mi",
      display_unit: "mi",
    };
    const battery = find(/^sensor\..*(battery|soc)/i);
    const fuel = find(/^sensor\..*(fuel|tank|petrol|diesel)/i);
    const mileage = find(/^sensor\..*(odometer|mileage|total_distance)/i);
    const range = find(/^sensor\..*range/i);
    const boot = find(/(boot|trunk|tailgate)/i);
    const headlights = find(/headlight|main_light|lights/i);
    const cable = find(/charge.*(cable|plug|connect)|plug.*(connect|status)/i);
    const charging = find(/charging/i);
    const lock = find(/(^|[^a-z])lock/i);
    if (battery) config.battery_entity = battery;
    if (fuel) config.fuel_entity = fuel;
    if (mileage) config.mileage_entity = mileage;
    if (range && range !== mileage) config.range_entity = range;
    if (boot) config.boot_entity = boot;
    if (headlights) config.headlights_entity = headlights;
    if (cable) config.charge_cable_entity = cable;
    if (charging && charging !== cable) config.charging_entity = charging;
    if (lock) config.lock_entity = lock;
    for (const definition of [...DOOR_DEFS, ...WINDOW_DEFS]) {
      const pattern = new RegExp(definition.id.replace("-", "[-_ ]"), "i");
      const kind = definition.key.includes("door") ? "door" : "window";
      const match = ids.find((id) => pattern.test(id) && new RegExp(kind, "i").test(id));
      if (match) config[definition.key] = match;
    }
    return config;
  }

  setConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("Card configuration must be an object");
    }
    this._config = {
      title: "My Vehicle",
      car_model: DEFAULT_VEHICLE.id,
      vehicle_type: "ev",
      mileage_unit: "mi",
      range_unit: "mi",
      display_unit: "mi",
      ...config,
    };
  }

  shouldUpdate(changedProps) {
    if (!this._config) return false;
    if (changedProps.size !== 1 || !changedProps.has("hass")) return true;
    // Home Assistant replaces hass whenever any entity in the house changes. Redraw only when one of
    // this card's own entities has a new state object.
    const oldHass = changedProps.get("hass");
    if (!oldHass || oldHass.themes !== this.hass?.themes) return true;
    return this._entityIds().some((id) => oldHass.states?.[id] !== this.hass?.states?.[id]);
  }

  _entityIds() {
    if (this._entityIdsFor !== this._config) {
      this._entityIdsFor = this._config;
      this._entityIdsCache = Object.entries(this._config)
        .filter(([key]) => key.endsWith("_entity"))
        .map(([, value]) => cleanText(value))
        .filter(Boolean)
        .flatMap((id) => [id, id.toLowerCase()]);
    }
    return this._entityIdsCache;
  }

  getCardSize() {
    return 7;
  }

  willUpdate() {
    const lineColor = cssColor(this._config?.line_color);
    const vehicle = getVehicle(this._config?.car_model);
    const key = vehicle.art && lineColor ? `${vehicle.id}:${lineColor}` : "";
    if (key === this._artKey) return;
    this._artKey = key;
    if (!key) {
      this._artReady = "";
      this._artHref = "";
      return;
    }
    recolorPlan(vehicle.art, lineColor).then((href) => {
      if (this._artKey !== key) return;
      this._artReady = key;
      this._artHref = href;
    });
  }

  _resolve(value) {
    const id = cleanText(value);
    if (!id) return { configured: false, entityId: "", stateObj: null };
    const states = this.hass?.states ?? {};
    const entityId = states[id] ? id : id.toLowerCase();
    return {
      configured: true,
      entityId,
      stateObj: states[entityId] ?? null,
    };
  }

  _panel(definition) {
    const resolved = this._resolve(this._config[definition.key]);
    return {
      ...definition,
      ...resolved,
      open: resolved.configured && isOpen(resolved.stateObj),
    };
  }

  _openMoreInfo(entityIdToOpen) {
    if (!entityIdToOpen || !this.hass?.states?.[entityIdToOpen]) return;
    const event = new Event("hass-more-info", {
      bubbles: true,
      composed: true,
    });
    event.detail = { entityId: entityIdToOpen };
    this.dispatchEvent(event);
  }

  _distance(entityKey, unitKey) {
    const resolved = this._resolve(this._config[entityKey]);
    const displayUnit = normalizeUnit(this._config.display_unit) || "mi";
    if (!resolved.configured) return { ...resolved, text: "", unit: unitLabel(displayUnit) };
    const numeric = numericState(resolved.stateObj);
    if (numeric == null) {
      return { ...resolved, text: displayValue(resolved.stateObj), unit: "" };
    }
    const fromUnit = sourceUnit(this._config[unitKey], resolved.stateObj, displayUnit);
    const converted = convertDistance(numeric, fromUnit, displayUnit);
    return { ...resolved, text: formatDistance(converted), unit: unitLabel(displayUnit) };
  }

  _renderDistance(label, reading) {
    if (!reading.configured) return nothing;
    const content = html`
      <span class="label">${label}</span>
      <div class="value-container">
        <span class="value">${reading.text}</span>
        ${reading.unit ? html`<span class="unit">${reading.unit}</span>` : nothing}
      </div>
    `;
    if (!reading.stateObj) return html`<div class="info-box">${content}</div>`;
    return html`
      <button class="info-box" type="button" @click=${() => this._openMoreInfo(reading.entityId)}>
        ${content}
      </button>
    `;
  }

  _renderLevel(label, reading, iconFor, aria) {
    if (!reading.configured) return nothing;
    const level = numericState(reading.stateObj);
    const percent = level == null ? null : Math.min(100, Math.max(0, level));
    const tone = percent == null ? "" : levelTone(percent);
    const icon = typeof iconFor === "function" ? iconFor(level) : iconFor;
    const content = html`
      <ha-icon class=${tone} .icon=${icon}></ha-icon>
      <div class="battery-copy">
        <span class="label">${label}</span>
        <div class="value-container">
          <span class="value">${percent == null ? displayValue(reading.stateObj) : formatDistance(percent)}</span>
          ${percent == null ? nothing : html`<span class="unit">%</span>`}
        </div>
        ${percent == null
          ? nothing
          : html`
              <div
                class="progress-bar"
                role="progressbar"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow=${percent}
                aria-label=${aria}
              >
                <div class="progress-fill ${tone}" style=${styleMap({ width: `${percent}%` })}></div>
              </div>
            `}
      </div>
    `;
    if (!reading.stateObj) return html`<div class="battery">${content}</div>`;
    return html`
      <button class="battery" type="button" @click=${() => this._openMoreInfo(reading.entityId)}>
        ${content}
      </button>
    `;
  }

  render() {
    if (!this.hass || !this._config) return html``;

    const title = cleanText(this._config.title) || "My Vehicle";
    const registration = cleanText(this._config.car_registration);
    const doors = Object.fromEntries(DOOR_DEFS.map((definition) => [definition.id, this._panel(definition)]));
    const windows = Object.fromEntries(WINDOW_DEFS.map((definition) => [definition.id, this._panel(definition)]));
    const boot = this._panel(BOOT_DEF);
    const headlights = this._panel(HEADLIGHT_DEF);
    const type = powertrain(this._config.vehicle_type);
    const chargeable = showsCharging(type);
    const cable = this._resolve(this._config.charge_cable_entity);
    const cableConnected = chargeable && cable.configured && isCableConnected(cable.stateObj);
    const charging = this._resolve(this._config.charging_entity);
    const chargingNow = chargeable && charging.configured ? isCharging(charging.stateObj) : null;
    const lock = this._resolve(this._config.lock_entity);
    const locked = lock.configured ? lockStatus(lock.stateObj) : "";
    const alerts = [
      ...Object.values(doors).filter((door) => door.open).map((door) => `${door.short} door open`),
      ...Object.values(windows).filter((windowModel) => windowModel.open).map((windowModel) => `${windowModel.short} window down`),
      ...(boot.open ? ["Boot open"] : []),
      ...(headlights.open ? ["Headlights on"] : []),
    ];
    const summaryParts = [...alerts];
    if (locked === "locked") summaryParts.push("Locked");
    if (locked === "unlocked") summaryParts.push("Unlocked");
    if (cableConnected) {
      summaryParts.push(
        chargingNow === false ? "Charge cable connected, not charging" : chargingNow ? "Charging" : "Charge cable connected"
      );
    }
    const summary = summaryParts.length ? summaryParts.join(", ") : "Everything reported is closed";
    const plugLabel =
      chargingNow === false ? "Charge cable connected, not charging" : chargingNow ? "Charge cable connected, charging" : "Charge cable connected";
    const plugEntity = charging.stateObj ? charging.entityId : cable.entityId;
    const vehicle = getVehicle(this._config.car_model);
    const backgroundColor = planBackground(this._config);
    const battery = this._resolve(this._config.battery_entity);
    const fuel = this._resolve(this._config.fuel_entity);
    const mileage = this._distance("mileage_entity", "mileage_unit");
    const range = this._distance("range_entity", "range_unit");
    const hasDistance = mileage.configured || range.configured;

    return html`
      <ha-card>
        <div class="card-header">
          <div class="header-title">
            <span>${title}</span>
          </div>
          ${lock.configured
            ? html`
                <button
                  class="lock-badge ${locked === "unlocked" ? "unlocked" : locked === "locked" ? "locked" : "unknown"}"
                  type="button"
                  aria-label=${locked === "unlocked" ? "Unlocked" : locked === "locked" ? "Locked" : "Lock unknown"}
                  @click=${() => this._openMoreInfo(lock.entityId)}
                >
                  ${padlockIcon(locked === "unlocked")}
                </button>
              `
            : nothing}
          ${registration
            ? html`
                <div class="plate" aria-label="Registration ${registration}">
                  <span class="plate-band" aria-hidden="true">UK</span>
                  <span class="plate-text">${registration}</span>
                </div>
              `
            : nothing}
        </div>
        <figure
          class="plan ${backgroundColor ? "has-bg" : ""}"
          style=${styleMap(backgroundColor ? { "--car-bg": backgroundColor } : {})}
        >
          <div class="plan-canvas ${vehicle.id}${cableConnected ? " has-plug" : ""}">
            ${renderPlan(vehicle, {
              doors,
              windows,
              boot,
              headlights,
              artHref: this._artReady === this._artKey ? this._artHref : "",
              summary,
              onSelect: (entityId) => this._openMoreInfo(entityId),
            })}
            ${cableConnected
              ? html`
                  <button
                    class="charge-plug ${chargingNow === false ? "not-charging" : "charging"}"
                    style=${styleMap(plugPosition(vehicle))}
                    type="button"
                    aria-label=${plugLabel}
                    @click=${() => this._openMoreInfo(plugEntity)}
                  >
                    ${type2Icon()}
                  </button>
                `
              : nothing}
          </div>
          <figcaption class=${alerts.length ? "plan-alert" : "plan-key"}>
            ${alerts.length ? alerts.join(", ") : "Front is at the top. Open windows turn red."}
          </figcaption>
        </figure>
        ${showsFuel(type) ? this._renderLevel("Fuel", fuel, "mdi:gas-station", "Fuel tank level") : nothing}
        ${showsBattery(type) ? this._renderLevel("Battery", battery, batteryIcon, "Battery state of charge") : nothing}
        ${hasDistance
          ? html`<div class="grid-container">${this._renderDistance("Mileage", mileage)}${this._renderDistance("Range", range)}</div>`
          : nothing}
      </ha-card>
    `;
  }
}

if (!customElements.get("car-info-card")) {
  customElements.define("car-info-card", CarInfoCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "car-info-card")) {
  window.customCards.push({
    type: "car-info-card",
    name: "Car Info Card",
    preview: true,
    description:
      `Top-down vehicle plan for ICE, EV, and hybrid vehicles, including a ${vehicleNames("and")}.`,
    documentationURL: "https://github.com/davies1995/HA-Car-Card",
  });
}
