export type DistanceUnit = "km" | "mi";
export type VolumeUnit = "L" | "galUS" | "galUK";
export type EconomyUnit = "L/100km" | "km/L" | "mpgUS" | "mpgUK";
export type FuelType = "gasoline" | "diesel" | "lpg" | "cng" | "hybrid" | "other";
export type ExpenseCategory = "insurance" | "tax_registration" | "parking" | "toll" | "wash" | "fine" | "other";

export const DISTANCE_UNITS: readonly DistanceUnit[] = ["km", "mi"];
export const VOLUME_UNITS: readonly VolumeUnit[] = ["L", "galUS", "galUK"];
export const ECONOMY_UNITS: readonly EconomyUnit[] = ["L/100km", "km/L", "mpgUS", "mpgUK"];
export const FUEL_TYPES: readonly FuelType[] = ["gasoline", "diesel", "lpg", "cng", "hybrid", "other"];
export const EXPENSE_CATEGORIES: readonly ExpenseCategory[] = [
  "insurance",
  "tax_registration",
  "parking",
  "toll",
  "wash",
  "fine",
  "other",
];

/** Dates are stored as local calendar dates, `YYYY-MM-DD`. */
export type IsoDate = string;

export interface Vehicle {
  id: string;
  name: string;
  make?: string;
  model?: string;
  year?: number;
  fuelType: FuelType;
  distanceUnit: DistanceUnit;
  volumeUnit: VolumeUnit;
  economyUnit: EconomyUnit;
  /** ISO 4217 code. No currency conversion is done anywhere in the app. */
  currency: string;
  archived: boolean;
  createdAtIso: IsoDate;
}

/** Odometer and volume are stored in the owning vehicle's units. */
export interface FuelEntry {
  id: string;
  vehicleId: string;
  dateIso: IsoDate;
  odometer: number;
  volume: number;
  totalCost?: number;
  unitPrice?: number;
  isFull: boolean;
  /** The fill-up before this one was not recorded, so this segment has no reliable economy. */
  missedBefore: boolean;
  note?: string;
}

export interface ServiceEntry {
  id: string;
  vehicleId: string;
  dateIso: IsoDate;
  odometer?: number;
  serviceTypeIds: string[];
  /** Free text shown for imported or custom work, e.g. "MOT". */
  title?: string;
  cost?: number;
  shop?: string;
  note?: string;
}

export interface ExpenseEntry {
  id: string;
  vehicleId: string;
  dateIso: IsoDate;
  category: ExpenseCategory;
  amount: number;
  note?: string;
}

export interface ReminderRule {
  id: string;
  vehicleId: string;
  serviceTypeId: string;
  everyDistance?: number;
  everyMonths?: number;
  enabled: boolean;
  notify: boolean;
}

export interface GarageSettings {
  selectedVehicleId: string | null;
  lastManualBackupIso: IsoDate | null;
}

export interface GarageState {
  schemaVersion: 1;
  vehicles: Vehicle[];
  fuel: FuelEntry[];
  services: ServiceEntry[];
  expenses: ExpenseEntry[];
  reminders: ReminderRule[];
  settings: GarageSettings;
}

export function createEmptyGarage(): GarageState {
  return {
    schemaVersion: 1,
    vehicles: [],
    fuel: [],
    services: [],
    expenses: [],
    reminders: [],
    settings: { selectedVehicleId: null, lastManualBackupIso: null },
  };
}

export function defaultEconomyUnit(distanceUnit: DistanceUnit, volumeUnit: VolumeUnit): EconomyUnit {
  if (distanceUnit === "km") {
    return "L/100km";
  }
  return volumeUnit === "galUK" ? "mpgUK" : "mpgUS";
}
