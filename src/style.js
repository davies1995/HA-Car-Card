import { css } from "lit";

export const styles = css`
  :host {
    display: block;
  }

  ha-card {
    padding: 16px;
    position: relative;
    overflow: hidden;
    height: 100%;
    box-sizing: border-box;
  }

  .card-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    min-height: 40px;
    column-gap: 12px;
    font-size: 1.2rem;
    font-weight: 500;
    margin-bottom: 16px;
    color: var(--primary-text-color);
  }

  .lock-badge {
    grid-column: 2;
    justify-self: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
  }

  .header-status {
    grid-column: 2;
    justify-self: center;
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .brake-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--primary-text-color, #212121);
    cursor: pointer;
  }

  .brake-badge.off {
    opacity: 0.3;
  }

  .brake-badge.unknown {
    color: var(--disabled-text-color, var(--secondary-text-color, #9e9e9e));
  }

  .brake-badge:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .lock-badge.unlocked,
  .lock-badge.unlocked .glyph,
  .lock-badge.unlocked .glyph path {
    color: var(--car-info-unlocked-color, #e53935);
    fill: var(--car-info-unlocked-color, #e53935);
  }

  .lock-badge.locked,
  .lock-badge.locked .glyph,
  .lock-badge.locked .glyph path {
    color: var(--car-info-locked-color, #43a047);
    fill: var(--car-info-locked-color, #43a047);
  }

  .lock-badge.unknown {
    color: var(--secondary-text-color);
  }

  .lock-badge:focus-visible,
  .charge-plug:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .glyph {
    width: 28px;
    height: 28px;
    display: block;
    fill: currentColor;
  }

  .header-title {
    grid-column: 1;
    justify-self: start;
    display: flex;
    align-items: center;
    min-width: 0;
    max-width: 100%;
  }

  .header-title span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .plate {
    grid-column: 3;
    justify-self: end;
    align-self: center;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    height: 36px;
    max-width: 100%;
    border: 2px solid #111;
    border-radius: 5px;
    overflow: hidden;
    background: var(--car-info-plate-color, #f5c400);
  }

  .plate-uk-front,
  .plate-eu,
  .plate-plain {
    background: #fff;
  }

  .plate-eu .plate-band {
    width: auto;
    min-width: 16px;
    padding: 0 3px;
  }

  .plate-band {
    display: flex;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    width: 16px;
    background: #003399;
    color: #fff;
    font-size: 8px;
    font-weight: 700;
    line-height: 1;
  }

  .plate-green .plate-band {
    background: #00a651;
  }

  .plate-text {
    min-width: 0;
    padding: 0 8px;
    color: #111;
    font-family: Arial, Helvetica, sans-serif;
    font-weight: 700;
    font-size: 16px;
    letter-spacing: 0.08em;
    line-height: 1;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .header-title ha-icon {
    color: var(--primary-color);
    --mdc-icon-size: 24px;
  }

  .charge-indicator {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
    font-size: 0.85rem;
    font-weight: 500;
  }

  .charge-indicator.charging {
    color: var(--success-color, var(--green-color, #4caf50));
  }

  .charge-indicator.not-charging {
    color: var(--disabled-text-color, var(--secondary-text-color));
  }

  .grid-container {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 12px;
  }

  .info-box {
    box-sizing: border-box;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    border-radius: 8px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    color: inherit;
    font: inherit;
    text-align: left;
  }

  button.info-box {
    appearance: none;
    border: none;
    margin: 0;
    width: 100%;
    cursor: pointer;
  }

  button.info-box:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .info-box ha-icon {
    color: var(--primary-color);
    margin-bottom: 4px;
    --mdc-icon-size: 22px;
  }

  .info-box ha-icon.low {
    color: var(--error-color, var(--state-sensor-battery-low-color, #f44336));
  }

  .info-box ha-icon.medium {
    color: var(--warning-color, var(--state-sensor-battery-medium-color, #ff9800));
  }

  .info-box ha-icon.charging {
    color: var(--success-color, var(--green-color, #4caf50));
  }

  .label {
    font-size: 0.8rem;
    color: var(--secondary-text-color);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .value-container {
    display: flex;
    align-items: baseline;
    gap: 4px;
    min-width: 0;
  }

  .value {
    font-size: 1.2rem;
    font-weight: bold;
    color: var(--primary-text-color);
    overflow-wrap: anywhere;
  }

  .value.location {
    font-size: 1rem;
  }

  .unit {
    font-size: 0.85rem;
    color: var(--secondary-text-color);
  }

  .progress-bar {
    position: relative;
    width: 100%;
    height: 6px;
    background-color: var(--divider-color, #e0e0e0);
    border-radius: 3px;
    margin-top: 6px;
  }

  .limit-marker {
    position: absolute;
    top: -3px;
    bottom: -3px;
    width: 2px;
    margin-left: -1px;
    border-radius: 1px;
    background: var(--primary-text-color, #212121);
    opacity: 0.7;
  }

  .level-details {
    margin-top: 6px;
    font-size: 0.85rem;
    color: var(--secondary-text-color);
  }

  .progress-fill {
    height: 100%;
    background-color: var(--primary-color, #03a9f4);
    border-radius: 3px;
    transition: width 0.3s ease-in-out;
  }

  .progress-fill.low {
    background-color: var(--error-color, var(--state-sensor-battery-low-color, #f44336));
  }

  .progress-fill.medium {
    background-color: var(--warning-color, var(--state-sensor-battery-medium-color, #ff9800));
  }

  .progress-fill.high {
    background-color: var(--primary-color, #03a9f4);
  }

  .progress-fill.charging {
    background-color: var(--car-info-charging-color, var(--success-color, var(--state-sensor-battery-high-color, #4caf50)));
  }

  .plan {
    margin: 0 0 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .plan.has-bg .plan-canvas {
    background: var(--car-bg);
    border-radius: 16px;
  }

  .plan-canvas {
    position: relative;
    display: flex;
    justify-content: center;
    width: fit-content;
    max-width: 100%;
    margin-inline: auto;
  }

  .plan-canvas.has-plug {
    padding-inline: 34px;
  }

  .plan-canvas.has-tyres {
    padding-inline: 52px;
  }

  .tyre {
    position: absolute;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 44px;
    padding: 2px 4px;
    border: none;
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: var(--primary-text-color);
    font: inherit;
    line-height: 1.1;
    transform: translateY(-50%);
    cursor: pointer;
  }

  .tyre-value {
    font-size: 0.95rem;
    font-weight: 600;
  }

  .tyre-unit {
    font-size: 0.7rem;
    color: var(--secondary-text-color);
  }

  .tyre.low {
    background: var(--car-info-alert-color, var(--error-color, #e53935));
    color: #fff;
  }

  .tyre.low .tyre-unit {
    color: inherit;
  }

  .tyre.missing {
    color: var(--disabled-text-color, var(--secondary-text-color));
  }

  .tyre:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .charge-plug {
    position: absolute;
    right: 2px;
    z-index: 1;
    display: inline-flex;
    padding: 0;
    border: none;
    border-radius: 999px;
    background: transparent;
    transform: translateY(-50%);
    cursor: pointer;
  }

  .charge-plug.charging {
    color: var(--car-info-charging-color, var(--success-color, #43a047));
  }

  .charge-plug.not-charging {
    color: var(--error-color, #e53935);
  }

  .charge-plug.flap-open {
    color: var(--warning-color, #fb8c00);
    opacity: 0.8;
  }

  .plan-canvas > svg {
    width: 250px;
    max-width: 100%;
    height: auto;
    display: block;
  }

  .charge-plug .glyph,
  .lock-badge .glyph {
    width: 28px;
    height: 28px;
  }

  .plan-art {
    pointer-events: none;
  }

  .plan-zone {
    fill: transparent;
    stroke: none;
  }

  .plan-zone.door-zone.is-open {
    fill: var(--car-info-door-color, var(--error-color, #e53935));
    fill-opacity: 0.62;
  }

  .plan-zone.window-zone.is-open {
    fill: var(--car-info-window-color, var(--error-color, #e53935));
    fill-opacity: 0.62;
  }

  .plan-zone.boot-zone.is-open,
  .plan-zone.bonnet-zone.is-open {
    fill: var(--car-info-boot-color, var(--warning-color, #fb8c00));
    fill-opacity: 0.5;
  }

  .plan-zone.light-zone.is-open {
    fill: var(--car-info-light-color, #fff3b0);
    fill-opacity: 0.92;
  }

  .plan-zone.is-unavailable {
    fill: var(--disabled-text-color, #9e9e9e);
    fill-opacity: 0.35;
  }

  .plan-zone.interactive {
    cursor: pointer;
  }

  .plan-alert,
  .plan-key {
    margin: 0;
    font-size: 0.85rem;
    text-align: center;
    color: var(--secondary-text-color);
  }

  .plan-alert {
    color: var(--car-info-alert-color, var(--error-color, #e53935));
    font-weight: 600;
  }

  .battery {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin-bottom: 12px;
    padding: 12px;
    border: none;
    border-radius: 8px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: inherit;
    font: inherit;
    text-align: left;
  }

  button.battery {
    cursor: pointer;
  }

  .battery ha-icon {
    --mdc-icon-size: 32px;
    color: var(--primary-color);
  }

  .battery ha-icon.low {
    color: var(--error-color, #f44336);
  }

  .battery ha-icon.medium {
    color: var(--warning-color, #ff9800);
  }

  .battery-copy {
    flex: 1;
    min-width: 0;
  }

  .empty {
    color: var(--secondary-text-color);
    font-size: 0.95rem;
    line-height: 1.4;
  }

  .fault {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 100%;
    margin: 0 0 16px;
    padding: 12px;
    border: 1px solid var(--warning-color, #fb8c00);
    border-radius: 12px;
    background: rgba(251, 140, 0, 0.12);
    color: var(--primary-text-color);
    font: inherit;
    text-align: center;
    cursor: pointer;
  }

  .fault-icon {
    width: 36px;
    height: 36px;
    flex: none;
    color: var(--warning-color, #fb8c00);
  }

  .fault-mark {
    fill: var(--card-background-color, #fff);
  }

  .fault-code {
    font-size: 1.1rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    overflow-wrap: anywhere;
  }

  .fault-text {
    font-size: 0.9rem;
    color: var(--secondary-text-color);
    overflow-wrap: anywhere;
  }

  .fault:focus-visible,
  .chip:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin: 0 0 12px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    padding: 6px 12px;
    border: none;
    border-radius: 18px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.9rem;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .chip span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chip ha-icon {
    --mdc-icon-size: 18px;
    flex: 0 0 auto;
  }

  .chip.active ha-icon {
    color: var(--primary-color);
  }

  .chip.soon {
    background: rgba(251, 140, 0, 0.16);
  }

  .chip.soon ha-icon {
    color: var(--warning-color, #fb8c00);
  }

  .chip.overdue {
    background: rgba(229, 57, 53, 0.16);
  }

  .chip.overdue ha-icon {
    color: var(--error-color, #e53935);
  }

  .chip.muted {
    color: var(--disabled-text-color, var(--secondary-text-color));
    cursor: default;
  }

  .lock-badge {
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .updated {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    margin-top: 12px;
    font-size: 0.8rem;
    color: var(--secondary-text-color);
  }

  .updated ha-icon {
    --mdc-icon-size: 16px;
  }

  .updated.stale {
    color: var(--warning-color, #fb8c00);
  }

  @media (prefers-reduced-motion: reduce) {
    .progress-fill {
      transition: none;
    }
  }

  /* Lets the layout respond to the card's own width, not the window's. */
  ha-card {
    display: block;
    container-type: inline-size;
  }

  /* Narrow cards: the plate drops under the title so it is not cut off. With the padlock and parking
     brake both beside it, the row runs out of room sooner. */
  @container (max-width: 330px) {
    .card-header {
      grid-template-columns: minmax(0, 1fr) auto;
      row-gap: 8px;
    }

    .card-header .header-status {
      grid-column: 2;
      justify-self: end;
    }

    .card-header .plate {
      grid-column: 1 / -1;
      grid-row: 2;
      justify-self: start;
    }
  }

  @container (max-width: 375px) {
    .card-header.busy {
      grid-template-columns: minmax(0, 1fr) auto;
      row-gap: 8px;
    }

    .card-header.busy .header-status {
      grid-column: 2;
      justify-self: end;
    }

    .card-header.busy .plate {
      grid-column: 1 / -1;
      grid-row: 2;
      justify-self: start;
    }
  }

  .body.layout-auto,
  .body.layout-side {
    display: block;
  }

  /* Side by side: the plan on the left, the details on the right, once the card is wide enough. */
  @container (min-width: 600px) {
    .body.layout-auto {
      display: grid;
      grid-template-columns: minmax(240px, 0.9fr) minmax(0, 1.1fr);
      gap: 16px;
      align-items: start;
    }

    .body.layout-auto .plan {
      margin-bottom: 0;
    }
  }

  .body-alert {
    margin: 0 0 12px;
  }

  .preview-banner {
    margin: 0 0 12px;
    padding: 6px 10px;
    border-radius: 8px;
    background: rgba(3, 169, 244, 0.12);
    color: var(--primary-text-color);
    font-size: 0.8rem;
    text-align: center;
  }

  .plan-alert .away {
    display: block;
    margin-bottom: 2px;
  }

  .lock-badge.away-alert {
    box-shadow: 0 0 0 2px var(--car-info-unlocked-color, #e53935);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin: 0 0 12px;
  }

  .action {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    width: 72px;
    padding: 8px 4px;
    border: none;
    border-radius: 12px;
    background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    color: var(--primary-text-color);
    font: inherit;
    font-size: 0.75rem;
    line-height: 1.2;
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }

  .action ha-icon,
  .action ha-state-icon {
    --mdc-icon-size: 24px;
    color: var(--secondary-text-color);
  }

  .action.active ha-icon,
  .action.active ha-state-icon {
    color: var(--state-active-color, var(--primary-color, #03a9f4));
  }

  .action.unavailable {
    opacity: 0.5;
  }

  .action span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .action:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }

  .extras {
    margin-top: 12px;
  }

  .info-box .label-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .info-box .label-row ha-icon,
  .info-box .label-row ha-state-icon {
    --mdc-icon-size: 18px;
    margin: 0;
    color: var(--secondary-text-color);
  }

  .info-box .label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* While charging: stripes move along the battery bar, and the connector pulses. */
  .progress-fill.charging.animate {
    background-image: linear-gradient(
      -45deg,
      rgba(255, 255, 255, 0.28) 25%,
      transparent 25%,
      transparent 50%,
      rgba(255, 255, 255, 0.28) 50%,
      rgba(255, 255, 255, 0.28) 75%,
      transparent 75%,
      transparent
    );
    background-size: 16px 16px;
    animation: car-info-stripes 1s linear infinite;
  }

  .charge-plug.charging.animate {
    animation: car-info-pulse 2s ease-in-out infinite;
  }

  @keyframes car-info-stripes {
    from {
      background-position: 0 0;
    }
    to {
      background-position: 16px 0;
    }
  }

  @keyframes car-info-pulse {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.45;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .progress-fill.charging.animate,
    .charge-plug.charging.animate {
      animation: none;
    }
  }
`;
