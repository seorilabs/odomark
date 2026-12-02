import type { DistanceUnit, EconomyUnit, ExpenseCategory, FuelEntry, FuelType, ServiceEntry, VolumeUnit, ExpenseEntry } from "../model.js";
import { roundTo } from "../units.js";

export type ImportFormat = "fuelio" | "drivvo" | "generic";

export type ImportedFuel = Omit<FuelEntry, "id" | "vehicleId">;
export type ImportedService = Omit<ServiceEntry, "id" | "vehicleId">;
export type ImportedExpense = Omit<ExpenseEntry, "id" | "vehicleId">;

export type SkipReason = "date_unreadable" | "odometer_missing" | "volume_missing" | "amount_missing";

export interface ImportedVehicle {
  name: string | null;
  make?: string;
  model?: string;
  year?: number;
  fuelType: FuelType;
  distanceUnit: DistanceUnit;
  volumeUnit: VolumeUnit;
  economyUnit: EconomyUnit;
  /** False when units were guessed and the user should confirm them in the preview. */
  unitsConfident: boolean;
}

export interface ImportNotices {
  incomeSkipped: number;
  templatesSkipped: number;
  /** Fuelio `Full=2`: meaning not verified, imported as a partial fill. */
  unknownFullFlag: number;
  /** Drivvo second or third fuel columns on bi-fuel cars; only the first fuel is imported. */
  secondaryFuelIgnored: number;
}

export interface ImportPreview {
  format: ImportFormat;
  vehicle: ImportedVehicle;
  fuel: ImportedFuel[];
  services: ImportedService[];
  expenses: ImportedExpense[];
  skipped: { line: number; reason: SkipReason }[];
  notices: ImportNotices;
}

export function emptyNotices(): ImportNotices {
  return { incomeSkipped: 0, templatesSkipped: 0, unknownFullFlag: 0, secondaryFuelIgnored: 0 };
}

/**
 * Parse a number with the given decimal mark. Empty and unparseable text give undefined.
 * `auto` suits app exports, which never group thousands: a lone comma is the decimal mark,
 * and when both marks appear the later one is.
 */
export function parseDecimal(raw: string | undefined, decimal: "." | "," | "auto" = "auto"): number | undefined {
  if (raw === undefined) return undefined;
  let text = raw.trim().replace(/[\s ]/g, "");
  if (text === "") return undefined;
  if (decimal === "auto") {
    decimal = text.includes(",") && text.lastIndexOf(",") > text.lastIndexOf(".") ? "," : ".";
  }
  if (decimal === ",") {
    text = text.replace(/\./g, "").replace(",", ".");
  } else {
    text = text.replace(/,/g, "");
  }
  text = text.replace(/^[^\d\-.]+/, "").replace(/[^\d.]+$/, "");
  if (!/^-?\d*\.?\d+$/.test(text)) return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

export type DateOrder = "ymd" | "dmy" | "mdy";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function validDate(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Read the calendar date part of common export formats. Time of day is dropped. */
export function parseImportDate(raw: string | undefined, order: DateOrder = "ymd"): string | null {
  if (raw === undefined) return null;
  const text = raw.trim();
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(text);
  if (iso) return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const other = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/.exec(text);
  if (other) {
    const a = Number(other[1]);
    const b = Number(other[2]);
    let y = Number(other[3]);
    if (y < 100) y += 2000;
    return order === "mdy" ? validDate(y, a, b) : validDate(y, b, a);
  }
  return null;
}

const TRUE_WORDS = new Set(["1", "true", "yes", "y", "x", "si", "sí", "sim", "tak", "ja", "oui", "да", "evet", "ya", "có", "是", "はい", "예"]);
const FALSE_WORDS = new Set(["0", "false", "no", "n", "nie", "nein", "non", "não", "nao", "нет", "hayır", "tidak", "không", "否", "いいえ", "아니요"]);

export function parseBool(raw: string | undefined): boolean | undefined {
  if (raw === undefined) return undefined;
  const text = raw.trim().toLowerCase();
  if (TRUE_WORDS.has(text)) return true;
  if (FALSE_WORDS.has(text)) return false;
  return undefined;
}

export function stripUnits(header: string): string {
  return header.replace(/\s*\(.*?\)\s*/g, "").trim().toLowerCase();
}

export function fuelTypeFromText(text: string | undefined): FuelType | null {
  if (!text) return null;
  const t = text.toLowerCase();
  if (/diesel|дизел|gasóleo|gasolio/.test(t)) return "diesel";
  if (/lpg|gpl|glp|autogas|газ\b|пропан/.test(t)) return "lpg";
  if (/cng|gnv|метан/.test(t)) return "cng";
  if (/gasoline|petrol|benzin|бензин|gasolina|essence|benzyna|unleaded|super/.test(t)) return "gasoline";
  return null;
}

const EXPENSE_KEYWORDS: [ExpenseCategory, RegExp][] = [
  ["insurance", /insur|страх|seguro|versicher|assuran|ubezpiecz/i],
  ["tax_registration", /regist|tax|licen|налог|регистр|impuesto|steuer/i],
  ["parking", /park|стоянк|aparc|estacion/i],
  ["toll", /toll|peaje|maut|péage|платн/i],
  ["wash", /wash|мойк|lavad|wäsche|lavage/i],
  ["fine", /fine|ticket|штраф|multa|bußgeld|amende/i],
];

export function matchExpenseCategory(text: string | undefined): ExpenseCategory {
  if (!text) return "other";
  for (const [category, pattern] of EXPENSE_KEYWORDS) {
    if (pattern.test(text)) return category;
  }
  return "other";
}

/** Fill in whichever of total cost and unit price is missing, rounding derived values. */
export function completeFuelAmounts(volume: number, totalCost: number | undefined, unitPrice: number | undefined): { totalCost?: number; unitPrice?: number } {
  const out: { totalCost?: number; unitPrice?: number } = {};
  if (totalCost !== undefined && totalCost > 0) out.totalCost = totalCost;
  if (unitPrice !== undefined && unitPrice > 0) out.unitPrice = unitPrice;
  if (out.totalCost === undefined && out.unitPrice !== undefined) out.totalCost = roundTo(volume * out.unitPrice, 2);
  if (out.unitPrice === undefined && out.totalCost !== undefined && volume > 0) out.unitPrice = roundTo(out.totalCost / volume, 3);
  return out;
}

export function nonEmpty(text: string | undefined): string | undefined {
  const t = text?.trim();
  return t ? t : undefined;
}
