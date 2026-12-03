import { roundTo } from "./units";

export interface FuelAmounts {
  volume?: number;
  totalCost?: number;
  unitPrice?: number;
}

const has = (value: number | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/**
 * Any two of volume, total cost and unit price give the third. When all three are present,
 * volume and total win and the unit price is recomputed so the stored record is consistent.
 */
export function resolveFuelAmounts(input: FuelAmounts): FuelAmounts {
  const { volume, totalCost, unitPrice } = input;
  if (has(volume) && has(totalCost) && volume > 0) {
    return { volume, totalCost, unitPrice: roundTo(totalCost / volume, 3) };
  }
  if (has(totalCost) && has(unitPrice) && unitPrice > 0) {
    return { volume: roundTo(totalCost / unitPrice, 3), totalCost, unitPrice };
  }
  if (has(volume) && has(unitPrice)) {
    return { volume, totalCost: roundTo(volume * unitPrice, 2), unitPrice };
  }
  const out: FuelAmounts = {};
  if (has(volume)) out.volume = volume;
  if (has(totalCost)) out.totalCost = totalCost;
  if (has(unitPrice)) out.unitPrice = unitPrice;
  return out;
}

export type FieldError = "required" | "invalid" | "negative" | "not_positive" | "lower_than_previous" | "higher_than_next";

export interface FillUpDraft extends FuelAmounts {
  odometer?: number;
}

export function validateFillUp(
  draft: FillUpDraft,
  previousOdometer: number | null,
  nextOdometer: number | null = null,
): Partial<Record<"odometer" | "volume" | "totalCost" | "unitPrice", FieldError>> {
  const errors: Partial<Record<"odometer" | "volume" | "totalCost" | "unitPrice", FieldError>> = {};
  const odometer = draft.odometer;
  if (odometer === undefined) {
    errors.odometer = "required";
  } else if (!Number.isFinite(odometer)) {
    errors.odometer = "invalid";
  } else if (odometer < 0) {
    errors.odometer = "negative";
  } else if (previousOdometer !== null && odometer < previousOdometer) {
    errors.odometer = "lower_than_previous";
  } else if (nextOdometer !== null && odometer > nextOdometer) {
    errors.odometer = "higher_than_next";
  }

  const amounts = resolveFuelAmounts(draft);
  if (amounts.volume === undefined) {
    errors.volume = draft.volume !== undefined && !Number.isFinite(draft.volume) ? "invalid" : "required";
  } else if (amounts.volume <= 0) {
    errors.volume = "not_positive";
  }
  for (const key of ["totalCost", "unitPrice"] as const) {
    const value = draft[key];
    if (value !== undefined && !Number.isFinite(value)) {
      errors[key] = "invalid";
    } else if (value !== undefined && value < 0) {
      errors[key] = "negative";
    }
  }
  return errors;
}

/** Validates a non-negative optional amount or odometer typed by the user. */
export function validateOptionalNumber(value: number | undefined): FieldError | null {
  if (value === undefined) return null;
  if (!Number.isFinite(value)) return "invalid";
  if (value < 0) return "negative";
  return null;
}

/**
 * Whether a fuel price in this currency is written with thousands, as in ₩1,799 or Rp10.000. These
 * currencies have no minor unit in everyday use, so a mark before three digits is never a decimal.
 */
export function priceUsesGrouping(currency: string): boolean {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits === 0;
  } catch {
    return false;
  }
}

/**
 * Parse a user-typed number in the user's locale. The locale's grouping mark before exactly three
 * digits groups thousands (45.000 in German, 45,000 in English); otherwise either mark is read as
 * the decimal, so 45.5 still works in German. Turn `grouping` off for small values such as a price
 * per litre, where 1.799 always means a decimal, unless `priceUsesGrouping` says otherwise. Returns NaN for malformed input.
 */
export function parseUserNumber(text: string, decimalMark: "." | "," = ".", grouping = true): number | undefined {
  const trimmed = text.trim().replace(/[\s  ']/g, "");
  if (trimmed === "") return undefined;
  const negative = trimmed.startsWith("-");
  const body = negative ? trimmed.slice(1) : trimmed;
  if (!/^[\d.,]+$/.test(body) || !/\d/.test(body)) return Number.NaN;
  const count = (mark: string) => body.split(mark).length - 1;
  const grouped = (digits: string, mark: string) => new RegExp(`^[1-9]\\d{0,2}(\\${mark}\\d{3})*$`).test(digits);
  let whole = body;
  let fraction = "";
  const dots = count(".");
  const commas = count(",");
  if (dots > 0 && commas > 0) {
    // Both marks: the last one is the decimal mark and the other groups thousands.
    const decimal = body.lastIndexOf(".") > body.lastIndexOf(",") ? "." : ",";
    const group = decimal === "." ? "," : ".";
    if (count(decimal) > 1) return Number.NaN;
    [whole = "", fraction = ""] = body.split(decimal);
    if (!grouped(whole, group)) return Number.NaN;
    whole = whole.split(group).join("");
  } else if (dots + commas > 0) {
    const mark = dots > 0 ? "." : ",";
    const parts = body.split(mark);
    if (parts.length > 2) {
      // A repeated mark can only group thousands: 1.234.567.
      if (!grouping || !grouped(body, mark)) return Number.NaN;
      whole = parts.join("");
    } else if (grouping && mark !== decimalMark && grouped(body, mark)) {
      // The locale's grouping mark before exactly three digits: 45.000 in German, 45,000 in English.
      whole = parts.join("");
    } else {
      [whole = "", fraction = ""] = parts;
    }
  }
  const normalised = `${negative ? "-" : ""}${whole === "" ? "0" : whole}${fraction === "" ? "" : `.${fraction}`}`;
  if (!/^-?\d+(\.\d+)?$/.test(normalised)) return Number.NaN;
  return Number(normalised);
}
