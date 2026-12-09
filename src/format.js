// Numbers, dates, and times in the user's own language and number format, from Home Assistant's
// profile settings. Every formatter falls back to British English if a locale is not supported.

const FALLBACK = "en-GB";

function make(Kind, locale, options) {
  try {
    return new Kind(locale, options);
  } catch (error) {
    return new Kind(FALLBACK, options);
  }
}

/** The locale settings from hass: language, number format, and 12 or 24 hour time. */
export function localeOf(hass) {
  const locale = hass?.locale ?? {};
  const language =
    locale.language || hass?.language || (typeof navigator !== "undefined" && navigator.language) || FALLBACK;
  let numberLocale = language;
  let grouping = true;
  switch (locale.number_format) {
    case "comma_decimal":
      numberLocale = "en-US";
      break;
    case "decimal_comma":
      numberLocale = "de-DE";
      break;
    case "space_comma":
      numberLocale = "fr-FR";
      break;
    case "none":
      grouping = false;
      break;
    case "system":
      numberLocale = undefined;
      break;
    default:
      break;
  }
  const hour12 = locale.time_format === "12" ? true : locale.time_format === "24" ? false : undefined;
  return { language, numberLocale, grouping, hour12 };
}

export const DEFAULT_LOCALE = { language: FALLBACK, numberLocale: FALLBACK, grouping: true, hour12: undefined };

export function formatNumber(value, locale = DEFAULT_LOCALE, maximumFractionDigits = 0) {
  return make(Intl.NumberFormat, locale.numberLocale, {
    maximumFractionDigits,
    useGrouping: locale.grouping,
  }).format(value);
}

/** Up to `digits` decimals, but no more than the value needs: 2.4 stays 2.4, 35 stays 35. */
export function formatMeasure(value, locale = DEFAULT_LOCALE, digits = 1) {
  return formatNumber(value, locale, digits);
}

export function formatTime(date, locale = DEFAULT_LOCALE) {
  return make(Intl.DateTimeFormat, locale.language, {
    hour: "numeric",
    minute: "2-digit",
    hour12: locale.hour12,
  }).format(date);
}

export function formatDate(date, locale = DEFAULT_LOCALE) {
  return make(Intl.DateTimeFormat, locale.language, { day: "numeric", month: "short", year: "numeric" }).format(date);
}

/** "5 minutes ago", "in 3 days", "now". */
export function formatRelative(date, now = new Date(), locale = DEFAULT_LOCALE) {
  const rtf = make(Intl.RelativeTimeFormat, locale.language, { numeric: "auto" });
  const seconds = (date.getTime() - now.getTime()) / 1000;
  const size = Math.abs(seconds);
  if (size < 60) return rtf.format(0, "second");
  if (size < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (size < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  if (size < 86400 * 60) return rtf.format(Math.round(seconds / 86400), "day");
  if (size < 86400 * 730) return rtf.format(Math.round(seconds / (86400 * 30.44)), "month");
  return rtf.format(Math.round(seconds / (86400 * 365.25)), "year");
}

/** Whole days from now until a date: negative once it has passed. */
export function daysUntil(date, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((end - start) / 86400000);
}

/** "1 hr 20 min", "45 min", in the user's language. */
export function formatDuration(minutes, locale = DEFAULT_LOCALE) {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  const unit = (value, name) =>
    make(Intl.NumberFormat, locale.language, { style: "unit", unit: name, unitDisplay: "short" }).format(value);
  if (!hours) return unit(rest, "minute");
  if (!rest) return unit(hours, "hour");
  return `${unit(hours, "hour")} ${unit(rest, "minute")}`;
}
