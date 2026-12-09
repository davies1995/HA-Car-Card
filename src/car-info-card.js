import { LitElement, html, nothing } from "lit";
import { styleMap } from "lit/directives/style-map.js";
import { styles } from "./style.js";
import {
  BONNET_DEF,
  PARKING_BRAKE_DEF,
  hasGreenFlash,
  parkingBrakeStatus,
  BOOT_DEF,
  CHARGE_FLAP_DEF,
  DOOR_DEFS,
  HEADLIGHT_DEF,
  SUNROOF_DEF,
  TYRE_DEFS,
  WINDOW_DEFS,
  convertDistance,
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
import { DEFAULT_VEHICLE, VEHICLES, getVehicle } from "./vehicles/index.js";
import { renderPlan } from "./vehicles/plan.js";
import { contrastColor, cssColor, planBackground } from "./color.js";
import { recolorPlan } from "./recolor-plan.js";
import { padlockIcon, parkingBrakeIcon, type2Icon } from "./icons.js";
import { localeOf, formatDate, formatDuration, formatMeasure, formatNumber, formatRelative, formatTime } from "./format.js";
import { localize } from "./localize.js";
import {
  chargeTime,
  dueSource,
  manualDate,
  climateReading,
  dueReading,
  entityName,
  isActive,
  isAway,
  listEntries,
  minutesSince,
  pressureDigits,
  errorReport,
  isMissing,
  lastReport,
  locationReading,
  numberOf,
  powerOf,
  tyreReading,
} from "./readings.js";
import { runAction } from "./actions.js";
import "./editor.js";

// Replaced with the version from package.json at build time (see rollup.config.mjs).
const VERSION = "__CARD_VERSION__";
const HOLD_MS = 500;
const DEFAULT_STALE_HOURS = 12;

console.info(
  `%c CAR-INFO-CARD %c ${VERSION} `,
  "color: #fff; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: #fff; font-weight: 700;"
);

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function batteryIcon(level, charging) {
  const base = charging ? "mdi:battery-charging" : "mdi:battery";
  if (!Number.isFinite(level)) return charging ? "mdi:battery-charging" : "mdi:battery-unknown";
  if (level <= 5) return `${base}-outline`;
  if (level >= 95) return charging ? `${base}-100` : base;
  const step = Math.max(10, Math.round(level / 10) * 10);
  return `${base}-${step}`;
}

function levelTone(percent, low = 15, medium = 30) {
  if (percent <= low) return "low";
  if (percent <= medium) return "medium";
  return "high";
}

function setting(value, fallback) {
  const number = Number(value);
  return value !== undefined && value !== null && value !== "" && Number.isFinite(number) ? number : fallback;
}

function sourceUnit(setting, stateObj, displayUnit) {
  return normalizeUnit(setting) || unitFromState(stateObj) || normalizeUnit(displayUnit) || "mi";
}

function percentOf(text) {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) ? value : null;
}

/** Turns any CSS colour, such as a theme variable's value, into #rrggbb. */
function resolveCssColor(value) {
  const direct = cssColor(value);
  if (direct || !value) return direct;
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return "";
  context.fillStyle = "#000000";
  context.fillStyle = value;
  return cssColor(context.fillStyle);
}

// Extra room the plate must have before it sits beside the title, in pixels.
const PLATE_FIT_MARGIN = 32;

let measureCanvas;

// The width a line of text needs, from its characters in its own font, never less than a cautious
// per-character allowance, so it does not depend on how the browser has laid it out right now.
function textNeeds(el) {
  if (!el) return 0;
  const text = el.textContent.trim();
  if (!text) return 0;
  const style = getComputedStyle(el);
  const size = parseFloat(style.fontSize) || 16;
  const spacing = parseFloat(style.letterSpacing) || 0;
  const upper = style.textTransform === "uppercase" ? text.toUpperCase() : text;
  let measured = 0;
  try {
    measureCanvas ??= document.createElement("canvas");
    const ctx = measureCanvas.getContext("2d");
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
    measured = ctx.measureText(upper).width;
  } catch (err) {
    measured = 0;
  }
  // Bold capitals and digits run to about 0.72 em; spaces count as full characters to stay cautious.
  const allowance = upper.length * size * 0.72;
  const padding = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  return Math.ceil(Math.max(measured, allowance) + spacing * upper.length + padding);
}

// The full width of the plate: the coloured band, the registration and the border.
function plateNeeds(plate) {
  const band = plate.querySelector(".plate-band");
  const style = getComputedStyle(plate);
  const borders = (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.borderRightWidth) || 0);
  return Math.ceil((band?.getBoundingClientRect().width ?? 0) + textNeeds(plate.querySelector(".plate-text")) + borders);
}

class CarInfoCard extends LitElement {
  static get properties() {
    return {
      hass: { attribute: false },
      _config: { attribute: false },
      _artHref: { state: true },
      _stackPlate: { state: true },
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
      car_model: DEFAULT_VEHICLE.id,
      vehicle_type: "ev",
      mileage_unit: "mi",
      range_unit: "mi",
      display_unit: "mi",
      ...config,
    };
  }

  connectedCallback() {
    super.connectedCallback();
    // Keeps "Updated 5 minutes ago" and due dates current.
    this._clock = window.setInterval(() => this.requestUpdate(), 60000);
    // Home Assistant detaches cards when you change view; watch the header again on return.
    if (this.hasUpdated) this.updateComplete.then(() => this._watchHeader());
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    window.clearInterval(this._clock);
    window.clearTimeout(this._holdTimer);
    this._headerObserver?.disconnect();
    this._observed = null;
  }

  shouldUpdate(changedProps) {
    if (!this._config) return false;
    if (changedProps.size !== 1 || !changedProps.has("hass")) return true;
    // Home Assistant replaces hass whenever any entity in the house changes. Redraw only when one of
    // this card's own entities has a new state object, or the theme or language changes.
    const oldHass = changedProps.get("hass");
    if (!oldHass || oldHass.themes !== this.hass?.themes || oldHass.locale !== this.hass?.locale) return true;
    return this._entityIds().some((id) => oldHass.states?.[id] !== this.hass?.states?.[id]);
  }

  _entityIds() {
    if (this._entityIdsFor !== this._config) {
      this._entityIdsFor = this._config;
      const listed = [...listEntries(this._config.extra_entities), ...listEntries(this._config.buttons)].map((entry) =>
        cleanText(entry.entity)
      );
      this._entityIdsCache = Object.entries(this._config)
        .filter(([key]) => key.endsWith("_entity"))
        .map(([, value]) => cleanText(value))
        .concat(listed)
        .filter(Boolean)
        .flatMap((id) => [id, id.toLowerCase()]);
    }
    return this._entityIdsCache;
  }

  getCardSize() {
    const config = this._config ?? {};
    let size = 7;
    if (config.error_entity) size += 1;
    if (config.layout === "no_plan") size -= 4;
    if (listEntries(config.buttons).length) size += 1;
    size += Math.ceil(listEntries(config.extra_entities).length / 2);
    if (
      config.climate_entity ||
      config.location_entity ||
      dueSource(config, "service") ||
      dueSource(config, "mot")
    ) {
      size += 1;
    }
    return size;
  }

  getGridOptions() {
    // Full width by default in a sections dashboard, at least half. The height follows the content.
    return { columns: 12, min_columns: 6 };
  }

  /** The line colour: the chosen colour, else one that reads on the chosen background, else the theme's text colour. */
  _lineColor() {
    const chosen = cssColor(this._config?.line_color);
    if (chosen) return chosen;
    const background = planBackground(this._config);
    if (background) return contrastColor(background);
    if (!this.isConnected) return "";
    const theme = getComputedStyle(this).getPropertyValue("--primary-text-color").trim();
    return resolveCssColor(theme) || "";
  }

  willUpdate() {
    const lineColor = this._lineColor();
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

  firstUpdated() {
    // The theme's colours can only be read once the card is on the page.
    if (!cssColor(this._config?.line_color)) this.requestUpdate();
  }

  updated() {
    this._watchHeader();
  }

  // The plate sits beside the title until it no longer fits in full, then drops under it. Worked out
  // from the characters, not a fixed breakpoint, because the room it needs depends on the
  // registration, the plate style, the title and whether the padlock and parking brake share the row.
  _watchHeader() {
    const header = this.renderRoot?.querySelector(".card-header");
    if (!header) return;
    if (typeof ResizeObserver !== "undefined" && this._observed?.header !== header) {
      this._headerObserver ??= new ResizeObserver(() => this._fitPlate());
      this._headerObserver.disconnect();
      this._headerObserver.observe(header);
      this._observed = { header };
      // Widths change once web fonts arrive.
      document.fonts?.ready?.then(() => this._fitPlate());
    }
    this._fitPlate();
  }

  _fitPlate() {
    const header = this.renderRoot?.querySelector(".card-header");
    const plate = header?.querySelector(".plate");
    const width = header?.clientWidth ?? 0;
    if (!plate || !width) {
      if (!plate && this._stackPlate) this._stackPlate = false;
      return;
    }
    const plateWidth = plateNeeds(plate);
    const status = header.querySelector(".header-status");
    // At least a full 40 px button for each icon, plus the 4 px between them.
    const icons = status ? status.children.length : 0;
    const statusWidth = Math.max(status?.getBoundingClientRect().width ?? 0, icons * 40 + Math.max(0, icons - 1) * 4);
    const gap = parseFloat(getComputedStyle(header).columnGap) || 12;
    const titleWidth = textNeeds(header.querySelector(".header-title span"));
    // The title and the plate each get half of what is left beside the icons, so the wider of the
    // two decides. The margin allows for fonts and rounding that differ between browsers.
    const side = Math.max(plateWidth, titleWidth);
    let fits = side * 2 + statusWidth + gap * 2 + PLATE_FIT_MARGIN <= width;
    // A backstop: if the browser has had to cut the registration short anyway, remember that width
    // and keep the plate underneath until the card is wider than it.
    const text = plate.querySelector(".plate-text");
    if (!this._stackPlate && text && text.scrollWidth > text.clientWidth + 1) this._clippedAt = width;
    if (width <= (this._clippedAt ?? 0) + PLATE_FIT_MARGIN) fits = false;
    const stack = !fits;
    if (stack !== Boolean(this._stackPlate)) this._stackPlate = stack;
  }

  // --- Reading entities -----------------------------------------------------------------------------

  _resolve(value) {
    const id = cleanText(value);
    if (!id) return { configured: false, entityId: "", stateObj: null };
    const states = this.hass?.states ?? {};
    const entityId = states[id] ? id : id.toLowerCase();
    return { configured: true, entityId, stateObj: states[entityId] ?? null };
  }

  _panel(definition, label) {
    const resolved = this._resolve(this._config[definition.key]);
    return {
      ...definition,
      ...resolved,
      label,
      open: this._preview || (resolved.configured && isOpen(resolved.stateObj)),
      unavailable: !this._preview && resolved.configured && isMissing(resolved.stateObj),
    };
  }

  _t(key, values) {
    return localize(this._locale?.language, key, values);
  }

  _displayValue(stateObj) {
    if (!stateObj) return this._t("not_found");
    const state = String(stateObj.state).trim().toLowerCase();
    if (state === "unavailable") return this._t("unavailable");
    if (state === "unknown" || state === "none" || state === "") return this._t("unknown");
    return stateObj.state;
  }

  // --- Actions --------------------------------------------------------------------------------------

  _openMoreInfo(entityIdToOpen) {
    if (!entityIdToOpen || !this.hass?.states?.[entityIdToOpen]) return;
    runAction(this, this.hass, { action: "more-info" }, entityIdToOpen);
  }

  _run(action, entityId) {
    runAction(this, this.hass, action, entityId, this._t("confirm"));
  }

  _pressStart(event, holdAction, entityId) {
    if (event.button) return;
    window.clearTimeout(this._holdTimer);
    this._held = false;
    if (!holdAction || holdAction.action === "none") return;
    this._holdTimer = window.setTimeout(() => {
      this._held = true;
      this._run(holdAction, entityId);
    }, HOLD_MS);
  }

  _pressEnd() {
    window.clearTimeout(this._holdTimer);
  }

  _pressClick(tapAction, entityId) {
    if (this._held) {
      this._held = false;
      return;
    }
    this._run(tapAction, entityId);
  }

  /** A button with configurable tap and hold actions. */
  _actionButton(className, label, entityId, tapAction, holdAction, content) {
    return html`
      <button
        class=${className}
        type="button"
        aria-label=${label}
        title=${label}
        @pointerdown=${(event) => this._pressStart(event, holdAction, entityId)}
        @pointerup=${() => this._pressEnd()}
        @pointercancel=${() => this._pressEnd()}
        @pointerleave=${() => this._pressEnd()}
        @contextmenu=${(event) => holdAction && holdAction.action !== "none" && event.preventDefault()}
        @click=${() => this._pressClick(tapAction, entityId)}
      >
        ${content}
      </button>
    `;
  }

  // --- Parts ----------------------------------------------------------------------------------------

  _distance(entityKey, unitKey) {
    const resolved = this._resolve(this._config[entityKey]);
    const displayUnit = normalizeUnit(this._config.display_unit) || "mi";
    if (!resolved.configured) return { ...resolved, text: "", unit: unitLabel(displayUnit) };
    const numeric = numberOf(resolved.stateObj);
    if (numeric == null) {
      return { ...resolved, text: this._displayValue(resolved.stateObj), unit: "" };
    }
    const fromUnit = sourceUnit(this._config[unitKey], resolved.stateObj, displayUnit);
    const converted = convertDistance(numeric, fromUnit, displayUnit);
    return { ...resolved, text: formatNumber(converted, this._locale), unit: unitLabel(displayUnit) };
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

  _renderLevel({ label, reading, icon, aria, limit, details, charging }) {
    if (!reading.configured) return nothing;
    const level = numberOf(reading.stateObj);
    const percent = level == null ? null : Math.min(100, Math.max(0, level));
    const low = setting(this._config.low_level, 15);
    const tone = percent == null ? "" : levelTone(percent, low, Math.max(low, setting(this._config.medium_level, 30)));
    const animate = this._config.charging_animation !== false ? "animate" : "";
    const fill = charging ? `charging ${animate}` : tone;
    const content = html`
      <ha-icon class=${tone} .icon=${icon}></ha-icon>
      <div class="battery-copy">
        <span class="label">${label}</span>
        <div class="value-container">
          <span class="value">${percent == null ? this._displayValue(reading.stateObj) : formatNumber(percent, this._locale)}</span>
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
                <div class="progress-fill ${fill}" style=${styleMap({ width: `${percent}%` })}></div>
                ${limit != null
                  ? html`<div class="limit-marker" style=${styleMap({ left: `${Math.min(100, Math.max(0, limit))}%` })}></div>`
                  : nothing}
              </div>
            `}
        ${details?.length ? html`<div class="level-details">${details.join(" · ")}</div>` : nothing}
      </div>
    `;
    if (!reading.stateObj) return html`<div class="battery">${content}</div>`;
    return html`
      <button class="battery" type="button" @click=${() => this._openMoreInfo(reading.entityId)}>
        ${content}
      </button>
    `;
  }

  /** Power, time to full, and the charge limit, as far as the configured entities report them. */
  _chargeDetails(chargingNow) {
    const details = [];
    const power = powerOf(this._resolve(this._config.charge_power_entity).stateObj);
    if (power && (chargingNow || power.value > 0)) {
      details.push(`${formatMeasure(power.value, this._locale, 1)} ${power.unit}`);
    }
    const time = chargingNow === false ? null : chargeTime(this._resolve(this._config.charge_time_entity).stateObj);
    if (time?.until) details.push(this._t("full_at", { time: formatTime(time.until, this._locale) }));
    else if (time?.minutes != null && time.minutes > 0) {
      details.push(this._t("time_left", { time: formatDuration(time.minutes, this._locale) }));
    } else if (time?.text) details.push(time.text);
    const limit = numberOf(this._resolve(this._config.charge_limit_entity).stateObj);
    if (limit != null) details.push(this._t("limit", { value: formatNumber(limit, this._locale) }));
    return { details, limit };
  }

  _renderFault() {
    const resolved = this._resolve(this._config.error_entity);
    if (!resolved.configured) return nothing;
    const description = this._resolve(this._config.error_description_entity);
    const report = errorReport(resolved.stateObj, description.stateObj);
    if (!report) return nothing;
    return html`
      <button class="fault" type="button" role="alert" @click=${() => this._openMoreInfo(resolved.entityId)}>
        <svg class="fault-icon" viewBox="0 0 24 24" role="img" aria-label=${this._t("warning")}>
          <path d="M12 2.5 1 21.5h22L12 2.5z" fill="currentColor"></path>
          <path d="M11 9.5h2v6h-2zm0 7.5h2v2h-2z" class="fault-mark"></path>
        </svg>
        <span class="fault-code">${report.code || this._t("fault")}</span>
        ${report.description ? html`<span class="fault-text">${report.description}</span>` : nothing}
      </button>
    `;
  }

  _renderPlate(registration) {
    const style = ["uk", "uk-front", "eu", "plain"].includes(this._config.plate_style) ? this._config.plate_style : "uk";
    const band = style === "eu" ? cleanText(this._config.plate_country) || "EU" : style === "plain" ? "" : "UK";
    const green = hasGreenFlash(this._config);
    return html`
      <div class="plate plate-${style} ${green ? "plate-green" : ""}" aria-label=${this._t("registration", { registration })}>
        ${band ? html`<span class="plate-band" aria-hidden="true">${band}</span>` : nothing}
        <span class="plate-text">${registration}</span>
      </div>
    `;
  }

  _renderTyres(vehicle) {
    const tyres = TYRE_DEFS.map((definition) => ({ ...definition, ...this._resolve(this._config[definition.key]) })).filter(
      (tyre) => tyre.configured
    );
    if (!tyres.length || !vehicle.wheels) return { content: nothing, low: [] };
    const low = [];
    const content = tyres.map((tyre) => {
      const [axle, side] = tyre.id.split("-");
      const reading = tyreReading(tyre.stateObj, this._config.tyre_pressure_min, this._config.tyre_unit);
      if (reading?.low) low.push(tyre.id);
      const text = reading ? formatMeasure(reading.value, this._locale, pressureDigits(reading.unit)) : "–";
      const label = `${this._t("tyre", { side: this._t(`side.${tyre.id}`) })}: ${reading ? `${text} ${reading.unit}` : this._displayValue(tyre.stateObj)}`;
      const position = { top: vehicle.wheels[axle] ?? (axle === "front" ? "20%" : "80%"), [side]: "0" };
      return html`
        <button
          class="tyre ${side} ${reading?.low ? "low" : ""} ${reading ? "" : "missing"}"
          type="button"
          style=${styleMap(position)}
          aria-label=${label}
          title=${label}
          @click=${() => this._openMoreInfo(tyre.entityId)}
        >
          <span class="tyre-value">${text}</span>
          ${reading?.unit ? html`<span class="tyre-unit">${reading.unit}</span>` : nothing}
        </button>
      `;
    });
    return { content, low };
  }

  /** Where the charge connector goes: beside the port, moved clear of a tyre label on the same side. */
  _plugPosition(vehicle, tyresShown) {
    const { side = "right", top = "50%" } = vehicle.chargePort ?? {};
    let position = percentOf(top) ?? 50;
    if (tyresShown && vehicle.wheels) {
      for (const axle of ["front", "rear"]) {
        const wheel = percentOf(vehicle.wheels[axle]);
        if (wheel != null && Math.abs(position - wheel) < 10) {
          position = wheel + (position >= wheel ? 10 : -10);
        }
      }
    }
    const placed = { top: `${Math.min(97, Math.max(3, position))}%` };
    return side === "left" ? { ...placed, left: "2px", right: "auto" } : placed;
  }

  _renderChips() {
    const chips = [];
    const climate = this._resolve(this._config.climate_entity);
    if (climate.configured) {
      const reading = climateReading(climate.stateObj, this._resolve(this._config.cabin_temperature_entity).stateObj);
      const parts = [this._t("climate")];
      if (reading?.running != null) parts.push(this._t(reading.running ? "on" : "off"));
      if (reading?.temperature != null) parts.push(`${formatMeasure(reading.temperature, this._locale, 1)}${reading.unit.startsWith("°") ? "" : " "}${reading.unit}`);
      if (!climate.stateObj || isMissing(climate.stateObj)) parts.push(this._displayValue(climate.stateObj));
      const tap = this._config.climate_tap_action ?? { action: "toggle" };
      const hold = this._config.climate_hold_action ?? { action: "more-info" };
      const label = parts.join(" · ");
      chips.push(
        climate.stateObj
          ? this._actionButton(
              `chip ${reading?.running ? "active" : ""}`,
              label,
              climate.entityId,
              tap,
              hold,
              html`<ha-icon icon=${reading?.running ? "mdi:fan" : "mdi:fan-off"}></ha-icon><span>${label}</span>`
            )
          : html`<div class="chip muted"><ha-icon icon="mdi:fan-off"></ha-icon><span>${label}</span></div>`
      );
    }

    const location = this._resolve(this._config.location_entity);
    if (location.configured) {
      const reading = locationReading(location.stateObj);
      const text = !reading
        ? this._displayValue(location.stateObj)
        : reading.home
          ? this._t("home")
          : reading.home === false
            ? this._t("away")
            : reading.zone;
      chips.push(this._infoChip(location, reading?.home ? "mdi:home" : "mdi:map-marker", text, ""));
    }

    for (const [prefix, name, icon] of [
      ["service", this._t("service"), "mdi:wrench"],
      ["mot", this._t("mot"), "mdi:clipboard-check-outline"],
    ]) {
      const source = dueSource(this._config, prefix);
      if (source === "date") {
        const date = manualDate(this._config[`${prefix}_date`]);
        if (!date) continue;
        const reading = dueReading({ entity_id: "input_datetime.manual", state: date }, new Date());
        if (!reading) continue;
        const text = this._dueText(name, reading, null);
        chips.push(html`<div class="chip ${reading.level}" title=${text}><ha-icon icon=${icon}></ha-icon><span>${text}</span></div>`);
        continue;
      }
      if (source !== "entity") continue;
      const resolved = this._resolve(this._config[`${prefix}_entity`]);
      if (!resolved.configured) continue;
      const reading = dueReading(resolved.stateObj, new Date());
      chips.push(this._infoChip(resolved, icon, this._dueText(name, reading, resolved.stateObj), reading?.level ?? ""));
    }
    return chips.length ? html`<div class="chips">${chips}</div>` : nothing;
  }

  _infoChip(resolved, icon, text, level) {
    const content = html`<ha-icon icon=${icon}></ha-icon><span>${text}</span>`;
    if (!resolved.stateObj) return html`<div class="chip muted">${content}</div>`;
    return html`
      <button class="chip ${level}" type="button" title=${text} @click=${() => this._openMoreInfo(resolved.entityId)}>
        ${content}
      </button>
    `;
  }

  _dueText(name, reading, stateObj) {
    if (!reading) return `${name}: ${this._displayValue(stateObj)}`;
    if (reading.level === "overdue") return this._t("overdue", { name });
    if (reading.due != null) return reading.due ? this._t("due_now", { name }) : `${name}: ${this._t("off")}`;
    if (reading.distance != null) {
      return this._t("distance_left", { name, distance: `${formatNumber(reading.distance, this._locale)} ${reading.unit}` });
    }
    if (reading.date) {
      return reading.days <= 60
        ? this._t("due_when", { name, when: formatRelative(reading.date, new Date(), this._locale) })
        : this._t("due_on", { name, date: formatDate(reading.date, this._locale) });
    }
    if (reading.days != null) {
      const when = new Date(Date.now() + reading.days * 86400000);
      return this._t("due_when", { name, when: formatRelative(when, new Date(), this._locale) });
    }
    return `${name}: ${reading.text}`;
  }

  _renderUpdated() {
    if (this._config.show_last_updated === false) return nothing;
    const explicit = this._resolve(this._config.last_updated_entity);
    const states = this._entityIds()
      .map((id) => this.hass.states[id])
      .filter(Boolean);
    const when = lastReport(explicit.stateObj, states);
    if (!when) return nothing;
    const now = new Date();
    const hours = Number(this._config.stale_hours);
    const limit = Number.isFinite(hours) && hours > 0 ? hours : DEFAULT_STALE_HOURS;
    const stale = now - when > limit * 3600000;
    const time = formatRelative(when, now, this._locale);
    const text = this._t(stale ? "stale" : "updated", { time });
    return html`
      <div class="updated ${stale ? "stale" : ""}" title=${when.toLocaleString(this._locale.language)}>
        <ha-icon icon=${stale ? "mdi:clock-alert-outline" : "mdi:clock-outline"}></ha-icon>
        <span>${text}</span>
      </div>
    `;
  }

  /** A small icon for a list entry: its own icon, else the entity's icon from Home Assistant. */
  _entryIcon(entry, stateObj, fallback) {
    const icon = cleanText(entry.icon);
    if (icon) return html`<ha-icon .icon=${icon}></ha-icon>`;
    if (stateObj) return html`<ha-state-icon .hass=${this.hass} .stateObj=${stateObj}></ha-state-icon>`;
    return fallback ? html`<ha-icon .icon=${fallback}></ha-icon>` : nothing;
  }

  _renderButtons() {
    const entries = listEntries(this._config.buttons);
    if (!entries.length) return nothing;
    const buttons = entries.map((entry) => {
      const resolved = this._resolve(entry.entity);
      const name = entityName(entry, resolved.stateObj) || this._t("action");
      const icon = this._entryIcon(entry, resolved.stateObj, "mdi:gesture-tap");
      if (resolved.configured && !resolved.stateObj) {
        const label = `${name}: ${this._t("not_found")}`;
        return html`<div class="action unavailable" title=${label} aria-label=${label}>${icon}<span>${name}</span></div>`;
      }
      const tap = entry.tap_action ?? (resolved.configured ? { action: "toggle" } : { action: "none" });
      const hold = entry.hold_action ?? (resolved.configured ? { action: "more-info" } : undefined);
      // A button that has never been pressed reports "unknown", so only "unavailable" dims one.
      const missing = resolved.configured && String(resolved.stateObj.state).toLowerCase() === "unavailable";
      return this._actionButton(
        `action ${isActive(resolved.stateObj) ? "active" : ""} ${missing ? "unavailable" : ""}`,
        name,
        resolved.entityId,
        tap,
        hold,
        html`${icon}<span>${name}</span>`
      );
    });
    return html`<div class="buttons">${buttons}</div>`;
  }

  _renderExtra(entry) {
    const resolved = this._resolve(entry.entity);
    if (!resolved.configured) return nothing;
    const { stateObj } = resolved;
    const name = entityName(entry, stateObj);
    const number = numberOf(stateObj);
    const unit = entry.unit ?? stateObj?.attributes?.unit_of_measurement ?? "";
    const digits = Number.isInteger(entry.decimals) ? entry.decimals : 2;
    let value;
    if (number != null) value = formatNumber(number, this._locale, digits);
    else if (stateObj && !isMissing(stateObj) && typeof this.hass.formatEntityState === "function") {
      value = this.hass.formatEntityState(stateObj);
    } else value = this._displayValue(stateObj);
    const content = html`
      <span class="label-row">${this._entryIcon(entry, stateObj, "")}<span class="label">${name}</span></span>
      <div class="value-container">
        <span class="value">${value}</span>
        ${number != null && unit ? html`<span class="unit">${unit}</span>` : nothing}
      </div>
    `;
    if (!stateObj) return html`<div class="info-box">${content}</div>`;
    return this._actionButton(
      "info-box",
      `${name}: ${value}${number != null && unit ? ` ${unit}` : ""}`,
      resolved.entityId,
      entry.tap_action ?? { action: "more-info" },
      entry.hold_action,
      content
    );
  }

  /** "Boot open (25 min)": how long something has been open, once it is a minute or more. */
  _withDuration(text, panel) {
    if (this._preview || this._config.show_open_duration === false) return text;
    const minutes = minutesSince(panel.stateObj);
    if (minutes == null || minutes < 1) return text;
    return `${text} (${formatDuration(minutes, this._locale)})`;
  }

  render() {
    if (!this.hass || !this._config) return html``;
    this._locale = localeOf(this.hass);
    this._preview = this._config.preview_open === true;
    const t = (key, values) => this._t(key, values);

    const title = cleanText(this._config.title) || t("title_default");
    const registration = cleanText(this._config.car_registration);
    const sideName = (id) => t(`side.${id}`);
    const doors = Object.fromEntries(DOOR_DEFS.map((d) => [d.id, this._panel(d, t("door", { side: sideName(d.id) }))]));
    const windows = Object.fromEntries(WINDOW_DEFS.map((d) => [d.id, this._panel(d, t("window", { side: sideName(d.id) }))]));
    const boot = this._panel(BOOT_DEF, t("boot"));
    const bonnet = this._panel(BONNET_DEF, t("bonnet"));
    const sunroof = this._panel(SUNROOF_DEF, t("sunroof"));
    const headlights = this._panel(HEADLIGHT_DEF, t("headlights"));
    const type = powertrain(this._config.vehicle_type);
    const chargeable = showsCharging(type);
    const cable = this._resolve(this._config.charge_cable_entity);
    const cableConnected = chargeable && cable.configured && isCableConnected(cable.stateObj);
    const charging = this._resolve(this._config.charging_entity);
    const chargingNow = chargeable && charging.configured ? isCharging(charging.stateObj) : null;
    const flap = this._panel(CHARGE_FLAP_DEF, t("charge_flap_open"));
    const flapOpen = chargeable && flap.open && !cableConnected;
    const lock = this._resolve(this._config.lock_entity);
    const locked = lock.configured ? lockStatus(lock.stateObj) : "";
    const vehicle = getVehicle(this._config.car_model);
    const tyres = this._renderTyres(vehicle);

    const openPanels = [
      ...Object.values(doors).map((door) => [door, t("door_open", { side: sideName(door.id) })]),
      ...Object.values(windows).map((w) => [w, t("window_down", { side: sideName(w.id) })]),
      [boot, t("boot_open")],
      [bonnet, t("bonnet_open")],
      [sunroof, t("sunroof_open")],
    ].filter(([panel]) => panel.open && panel.configured);
    const location = this._resolve(this._config.location_entity);
    const away = this._config.away_warning !== false && !this._preview && isAway(location.stateObj) === true;
    const awayAlerts = [];
    if (away && locked === "unlocked") awayAlerts.push(t("away_unlocked"));
    if (away && openPanels.length) awayAlerts.push(t("away_open"));
    const alerts = this._preview
      ? []
      : [
          ...openPanels.map(([panel, text]) => this._withDuration(text, panel)),
          ...(headlights.open ? [t("headlights_on")] : []),
          ...(flapOpen ? [this._withDuration(t("charge_flap_open"), flap)] : []),
          ...tyres.low.map((id) => t("tyre_low", { side: sideName(id) })),
        ];
    const summaryParts = [...awayAlerts, ...alerts];
    if (locked === "locked") summaryParts.push(t("locked"));
    if (locked === "unlocked") summaryParts.push(t("unlocked"));
    const plugLabel =
      chargingNow === false ? t("cable_not_charging") : chargingNow ? t("cable_charging") : t("cable_connected");
    if (cableConnected) summaryParts.push(chargingNow ? t("charging") : plugLabel);
    const summary = summaryParts.length ? summaryParts.join(", ") : t("all_closed");
    const plugEntity = charging.stateObj ? charging.entityId : cable.entityId;
    const backgroundColor = planBackground(this._config);
    const battery = this._resolve(this._config.battery_entity);
    const fuel = this._resolve(this._config.fuel_entity);
    const mileage = this._distance("mileage_entity", "mileage_unit");
    const range = this._distance("range_entity", "range_unit");
    const hasDistance = mileage.configured || range.configured;
    const tyresShown = tyres.content !== nothing;
    const charge = chargeable ? this._chargeDetails(chargingNow) : { details: [], limit: null };
    const lockLabel = locked === "unlocked" ? t("unlocked") : locked === "locked" ? t("locked") : t("lock_unknown");
    const brake = this._resolve(this._config[PARKING_BRAKE_DEF.key]);
    const braked = brake.configured ? parkingBrakeStatus(brake.stateObj) : "";
    const layout = ["auto", "no_plan"].includes(this._config.layout) ? this._config.layout : "stacked";
    const extras = listEntries(this._config.extra_entities);
    const alertText =
      alerts.length || awayAlerts.length
        ? html`${awayAlerts.map((text) => html`<span class="away">${text}</span>`)}${alerts.join(", ")}`
        : t("plan_key");
    const brakeLabel = braked === "on" ? t("parking_brake_on") : braked === "off" ? t("parking_brake_off") : t("parking_brake_unknown");

    return html`
      <ha-card>
        <div class="card-header ${this._stackPlate ? "stacked" : ""}">
          <div class="header-title">
            <span>${title}</span>
          </div>
          ${lock.configured || brake.configured
            ? html`<div class="header-status">
                ${lock.configured
                  ? this._actionButton(
                      `lock-badge ${locked || "unknown"} ${away && locked === "unlocked" ? "away-alert" : ""}`,
                      lockLabel,
                      lock.entityId,
                      this._config.lock_tap_action ?? { action: "more-info" },
                      this._config.lock_hold_action,
                      padlockIcon(locked === "unlocked")
                    )
                  : nothing}
                ${brake.configured
                  ? html`<button
                      class="brake-badge ${braked || "unknown"}"
                      type="button"
                      title=${brakeLabel}
                      aria-label=${brakeLabel}
                      @click=${() => this._openMoreInfo(brake.entityId)}
                    >
                      ${parkingBrakeIcon()}
                    </button>`
                  : nothing}
              </div>`
            : nothing}
          ${registration ? this._renderPlate(registration) : nothing}
        </div>
        ${this._renderFault()}
        ${this._preview ? html`<div class="preview-banner">${t("preview_banner")}</div>` : nothing}
        <div class="body layout-${layout}">
          ${layout === "no_plan"
            ? alerts.length || awayAlerts.length
              ? html`<div class="plan-alert body-alert">${alertText}</div>`
              : nothing
            : html`
              <figure class="plan ${backgroundColor ? "has-bg" : ""}" style=${styleMap(backgroundColor ? { "--car-bg": backgroundColor } : {})}>
                <div class="plan-canvas ${vehicle.id} ${cableConnected || flapOpen ? "has-plug" : ""} ${tyresShown ? "has-tyres" : ""}">
                  ${renderPlan(vehicle, {
                    doors,
                    windows,
                    boot,
                    bonnet,
                    sunroof,
                    headlights,
                    artHref: this._artReady === this._artKey ? this._artHref : "",
                    summary: t("top_view", { vehicle: vehicle.label, summary }),
                    onSelect: (entityId) => this._openMoreInfo(entityId),
                    t,
                  })}
                  ${tyres.content}
                  ${cableConnected
                    ? html`
                        <button
                          class="charge-plug ${chargingNow === false ? "not-charging" : `charging ${this._config.charging_animation !== false ? "animate" : ""}`}"
                          style=${styleMap(this._plugPosition(vehicle, tyresShown))}
                          type="button"
                          aria-label=${plugLabel}
                          title=${plugLabel}
                          @click=${() => this._openMoreInfo(plugEntity)}
                        >
                          ${type2Icon()}
                        </button>
                      `
                    : flapOpen
                      ? html`
                          <button
                            class="charge-plug flap-open"
                            style=${styleMap(this._plugPosition(vehicle, tyresShown))}
                            type="button"
                            aria-label=${t("charge_flap_open")}
                            title=${t("charge_flap_open")}
                            @click=${() => this._openMoreInfo(flap.entityId)}
                          >
                            ${type2Icon()}
                          </button>
                        `
                      : nothing}
                </div>
                <figcaption class=${alerts.length || awayAlerts.length ? "plan-alert" : "plan-key"}>
                  ${alertText}
                </figcaption>
              </figure>
              `}
          <div class="details">
            ${this._renderChips()}
            ${this._renderButtons()}
            ${showsFuel(type)
              ? this._renderLevel({ label: t("fuel"), reading: fuel, icon: "mdi:gas-station", aria: t("fuel_level") })
              : nothing}
            ${showsBattery(type)
              ? this._renderLevel({
                  label: t("battery"),
                  reading: battery,
                  icon: batteryIcon(numberOf(battery.stateObj), chargingNow === true),
                  aria: t("battery_level"),
                  limit: charge.limit,
                  details: charge.details,
                  charging: chargingNow === true,
                })
              : nothing}
            ${hasDistance || extras.length
              ? html`<div class="grid-container">
                  ${this._renderDistance(t("mileage"), mileage)}${this._renderDistance(t("range"), range)}
                  ${extras.map((entry) => this._renderExtra(entry))}
                </div>`
              : nothing}
          </div>
        </div>
        ${this._renderUpdated()}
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
    description: `Top-down vehicle plan for ICE, EV, and hybrid vehicles, with ${VEHICLES.length} car plans and generic shapes.`,
    documentationURL: "https://github.com/davies1995/HA-Car-Card",
  });
}
