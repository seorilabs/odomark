import type { DistanceUnit, EconomyUnit, SupportedLocale, Vehicle, VolumeUnit } from "@seorilabs/product-core";

export type Translate = (key: string, params?: Record<string, string | number>) => string;

const LOCALE_TAGS: Record<SupportedLocale, string> = {
  en: "en-US",
  ko: "ko-KR",
  ja: "ja-JP",
  de: "de-DE",
  fr: "fr-FR",
  es: "es-ES",
  "pt-BR": "pt-BR",
  it: "it-IT",
  nl: "nl-NL",
  pl: "pl-PL",
  tr: "tr-TR",
  id: "id-ID",
  vi: "vi-VN",
  "zh-Hans": "zh-CN",
  "zh-Hant": "zh-TW",
};

export interface Formatter {
  locale: SupportedLocale;
  number: (value: number, maxFraction?: number) => string;
  /** Fuel economy with a fixed number of decimals, so 7.0 never shows as 7 next to 6.6. */
  economy: (value: number) => string;
  money: (value: number, currency: string) => string;
  date: (iso: string) => string;
  monthTitle: (yyyyMm: string) => string;
  monthShort: (yyyyMm: string) => string;
  /** Short month with a two-digit year, for charts that span more than one year. */
  monthShortYear: (yyyyMm: string) => string;
  /** Month and day without the year, for chart axes. */
  shortDate: (iso: string) => string;
  /** Month, day and year, for the axis labels where a chart crosses into another year. */
  shortDateYear: (iso: string) => string;
  /** Narrow weekday names starting with Sunday. */
  weekdays: string[];
  decimalMark: "." | ",";
}

export function createFormatter(locale: SupportedLocale): Formatter {
  const tag = LOCALE_TAGS[locale];
  const numberCache = new Map<number, Intl.NumberFormat>();
  const moneyCache = new Map<string, Intl.NumberFormat>();
  const dateFormat = new Intl.DateTimeFormat(tag, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
  const monthTitle = new Intl.DateTimeFormat(tag, { year: "numeric", month: "long", timeZone: "UTC" });
  const monthShort = new Intl.DateTimeFormat(tag, { month: "short", timeZone: "UTC" });
  // A full year: "Dec 25" would read like a day of the month.
  const monthShortYear = new Intl.DateTimeFormat(tag, { month: "short", year: "numeric", timeZone: "UTC" });
  const shortDate = new Intl.DateTimeFormat(tag, { month: "short", day: "numeric", timeZone: "UTC" });
  const shortDateYear = new Intl.DateTimeFormat(tag, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const weekdayFormat = new Intl.DateTimeFormat(tag, { weekday: "narrow", timeZone: "UTC" });
  // 2023-01-01 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => weekdayFormat.format(new Date(Date.UTC(2023, 0, 1 + i))));
  const decimalMark = new Intl.NumberFormat(tag).format(1.5).includes(",") ? "," : ".";
  const toDate = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  };
  return {
    locale,
    decimalMark,
    weekdays,
    number(value, maxFraction = 0) {
      let f = numberCache.get(maxFraction);
      if (!f) {
        f = new Intl.NumberFormat(tag, { maximumFractionDigits: maxFraction });
        numberCache.set(maxFraction, f);
      }
      return f.format(value);
    },
    economy(value) {
      const digits = value >= 100 ? 0 : 1;
      const key = -1 - digits;
      let f = numberCache.get(key);
      if (!f) {
        f = new Intl.NumberFormat(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits });
        numberCache.set(key, f);
      }
      return f.format(value);
    },
    money(value, currency) {
      let f = moneyCache.get(currency);
      if (!f) {
        try {
          f = new Intl.NumberFormat(tag, { style: "currency", currency });
        } catch {
          f = new Intl.NumberFormat(tag, { maximumFractionDigits: 2 });
        }
        moneyCache.set(currency, f);
      }
      return f.format(value);
    },
    date: (iso) => dateFormat.format(toDate(iso)),
    monthTitle: (yyyyMm) => monthTitle.format(toDate(`${yyyyMm}-01`)),
    monthShort: (yyyyMm) => monthShort.format(toDate(`${yyyyMm}-01`)),
    monthShortYear: (yyyyMm) => monthShortYear.format(toDate(`${yyyyMm}-01`)),
    shortDate: (iso) => shortDate.format(toDate(iso)),
    shortDateYear: (iso) => shortDateYear.format(toDate(iso)),
  };
}

export function distanceLabel(unit: DistanceUnit, t: Translate): string {
  return t(`unit.distance.${unit}`);
}

export function volumeLabel(unit: VolumeUnit, t: Translate): string {
  return t(`unit.volume.${unit}`);
}

export function economyLabel(unit: EconomyUnit, t: Translate): string {
  return t(`unit.economy.${unit.replace("/", "_")}`);
}

export function serviceTypeLabel(id: string, t: Translate): string {
  return t(`serviceType.${id}`);
}

export function vehicleSubtitle(vehicle: Vehicle): string {
  return [vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ");
}

/** Currencies offered first; any ISO 4217 code can also be typed. */
export const COMMON_CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "KRW", "BRL", "MXN", "PLN", "TRY", "IDR", "VND", "CNY", "TWD", "INR", "CHF", "SEK"];

const REGION_CURRENCY: Record<string, string> = {
  US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", KR: "KRW", BR: "BRL", MX: "MXN", PL: "PLN", TR: "TRY", ID: "IDR",
  VN: "VND", CN: "CNY", TW: "TWD", HK: "HKD", IN: "INR", CH: "CHF", SE: "SEK", NO: "NOK", DK: "DKK", CZ: "CZK", HU: "HUF", ZA: "ZAR",
  DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", PT: "EUR", IE: "EUR", FI: "EUR", GR: "EUR",
};

/** Sensible defaults for a new vehicle from the device region. */
export function regionDefaults(regionCode: string | null): { currency: string; distanceUnit: DistanceUnit; volumeUnit: VolumeUnit; economyUnit: EconomyUnit } {
  const region = (regionCode ?? "US").toUpperCase();
  const currency = REGION_CURRENCY[region] ?? "USD";
  if (region === "US") return { currency, distanceUnit: "mi", volumeUnit: "galUS", economyUnit: "mpgUS" };
  if (region === "GB") return { currency, distanceUnit: "mi", volumeUnit: "L", economyUnit: "mpgUK" };
  if (["JP", "KR", "IN", "ID", "VN", "TW", "BR", "MX"].includes(region)) return { currency, distanceUnit: "km", volumeUnit: "L", economyUnit: "km/L" };
  return { currency, distanceUnit: "km", volumeUnit: "L", economyUnit: "L/100km" };
}
