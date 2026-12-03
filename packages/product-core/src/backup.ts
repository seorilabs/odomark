import { createBackupEnvelope, parseBackupEnvelope } from "@seorilabs/app-core";
import {
  createEmptyGarage,
  DISTANCE_UNITS,
  ECONOMY_UNITS,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  VOLUME_UNITS,
  type ExpenseEntry,
  type FuelEntry,
  type GarageState,
  type ReminderRule,
  type ServiceEntry,
  type Vehicle,
} from "./model";

export const APP_SLUG = "odomark";
export const GARAGE_STORAGE_KEY = "garage.v1";

export type GarageLoadResult = { ok: true; state: GarageState } | { ok: false; error: "corrupt" | "unsupported_version" | "wrong_app" };

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

type Fields = Record<string, unknown>;
const isObject = (v: unknown): v is Fields => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string";
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const optional = (v: unknown, check: (x: unknown) => boolean) => v === undefined || check(v);
const oneOf = (list: readonly string[]) => (v: unknown) => isText(v) && list.includes(v);
const isRecordBase = (v: Fields) => isText(v.id) && isText(v.vehicleId) && isText(v.dateIso);

const isVehicle = (v: unknown): v is Vehicle =>
  isObject(v) &&
  isText(v.id) &&
  isText(v.name) &&
  isText(v.currency) &&
  oneOf(FUEL_TYPES)(v.fuelType) &&
  oneOf(DISTANCE_UNITS)(v.distanceUnit) &&
  oneOf(VOLUME_UNITS)(v.volumeUnit) &&
  oneOf(ECONOMY_UNITS)(v.economyUnit) &&
  optional(v.year, isNumber);

const isFuel = (v: unknown): v is FuelEntry =>
  isObject(v) &&
  isRecordBase(v) &&
  isNumber(v.odometer) &&
  isNumber(v.volume) &&
  typeof v.isFull === "boolean" &&
  optional(v.missedBefore, (x) => typeof x === "boolean") &&
  optional(v.totalCost, isNumber) &&
  optional(v.unitPrice, isNumber);

const isService = (v: unknown): v is ServiceEntry =>
  isObject(v) && isRecordBase(v) && isArray(v.serviceTypeIds) && v.serviceTypeIds.every(isText) && optional(v.odometer, isNumber) && optional(v.cost, isNumber);

const isExpense = (v: unknown): v is ExpenseEntry => isObject(v) && isRecordBase(v) && oneOf(EXPENSE_CATEGORIES)(v.category) && isNumber(v.amount);

const isReminder = (v: unknown): v is ReminderRule =>
  isObject(v) &&
  isText(v.id) &&
  isText(v.vehicleId) &&
  isText(v.serviceTypeId) &&
  typeof v.enabled === "boolean" &&
  typeof v.notify === "boolean" &&
  optional(v.everyDistance, isNumber) &&
  optional(v.everyMonths, isNumber);

/** Shape check for stored or restored data. Each record list must exist; settings are repaired. */
function toGarageState(value: unknown): GarageLoadResult {
  if (typeof value !== "object" || value === null) return { ok: false, error: "corrupt" };
  const candidate = value as Partial<GarageState> & { schemaVersion?: unknown };
  if (candidate.schemaVersion !== 1) return { ok: false, error: isNewerVersion(candidate.schemaVersion) ? "unsupported_version" : "corrupt" };
  const { vehicles, fuel, services, expenses, reminders } = candidate;
  if (!isArray(vehicles) || !isArray(fuel) || !isArray(services) || !isArray(expenses) || !isArray(reminders)) return { ok: false, error: "corrupt" };
  // A record of the wrong shape would break every screen that lists it, so the whole document is refused.
  if (!vehicles.every(isVehicle) || !fuel.every(isFuel) || !services.every(isService) || !expenses.every(isExpense) || !reminders.every(isReminder)) {
    return { ok: false, error: "corrupt" };
  }
  const settings = isObject(candidate.settings) ? candidate.settings : createEmptyGarage().settings;
  return {
    ok: true,
    state: {
      schemaVersion: 1,
      vehicles,
      fuel,
      services,
      expenses,
      reminders,
      settings: {
        selectedVehicleId: typeof settings.selectedVehicleId === "string" ? settings.selectedVehicleId : null,
        lastManualBackupIso: typeof settings.lastManualBackupIso === "string" ? settings.lastManualBackupIso : null,
      },
    },
  };
}

export function serializeGarage(state: GarageState): string {
  return JSON.stringify(state);
}

/** `null` means nothing stored yet: a fresh, empty garage. */
export function deserializeGarage(raw: string | null): GarageLoadResult {
  if (raw === null) return { ok: true, state: createEmptyGarage() };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "corrupt" };
  }
  return toGarageState(parsed);
}

function isNewerVersion(version: unknown): boolean {
  return typeof version === "number" && Number.isInteger(version) && version > 1;
}

export function serializeGarageBackup(state: GarageState, nowMs: number): string {
  return JSON.stringify(createBackupEnvelope(APP_SLUG, state, nowMs), null, 2);
}

export function parseGarageBackup(json: string): GarageLoadResult {
  let payload: unknown;
  try {
    payload = parseBackupEnvelope<GarageState>(json, APP_SLUG).payload;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    // app-core reports "Unsupported backup schemaVersion: <value>". Only a higher number means newer.
    const version = /schemaVersion: (.*)$/.exec(message)?.[1];
    if (version !== undefined) return { ok: false, error: isNewerVersion(Number(version)) ? "unsupported_version" : "corrupt" };
    return { ok: false, error: /slug|another app/i.test(message) ? "wrong_app" : "corrupt" };
  }
  return toGarageState(payload);
}
