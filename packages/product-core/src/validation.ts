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

/** Parse a user-typed number, accepting both "." and "," as the decimal separator. */
export function parseUserNumber(text: string): number | undefined {
  const trimmed = text.trim().replace(/\s/g, "");
  if (trimmed === "") return undefined;
  const lastComma = trimmed.lastIndexOf(",");
  const lastDot = trimmed.lastIndexOf(".");
  let normalised = trimmed;
  if (lastComma > lastDot) {
    normalised = trimmed.replace(/\./g, "").replace(",", ".");
  } else if (lastDot > lastComma && lastComma !== -1) {
    normalised = trimmed.replace(/,/g, "");
  }
  if (!/^-?\d*\.?\d+$|^-?\d+\.?$/.test(normalised)) {
    return Number.NaN;
  }
  return Number(normalised);
}
