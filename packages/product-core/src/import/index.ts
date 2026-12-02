import { tokenizeCsv } from "../csv.js";
import type { FuelEntry, GarageState, IsoDate, Vehicle } from "../model.js";
import { convertDistance, convertVolume } from "../units.js";
import type { ImportFormat, ImportPreview } from "./common.js";
import { isDrivvoCsv, parseDrivvoCsv } from "./drivvo.js";
import { isFuelioCsv, parseFuelioCsv } from "./fuelio.js";

export * from "./common.js";
export { listDrivvoVehicles, parseDrivvoCsv, type DrivvoOptions } from "./drivvo.js";
export { parseFuelioCsv } from "./fuelio.js";
export { parseGenericCsv, readGenericCsv, suggestGenericMapping, type GenericMapping } from "./generic.js";

export function detectImportFormat(text: string): ImportFormat {
  const rows = tokenizeCsv(text);
  if (isFuelioCsv(rows)) return "fuelio";
  if (isDrivvoCsv(rows)) return "drivvo";
  return "generic";
}

/** Parse a file whose format has a dedicated reader; generic files need a mapping first. */
export function parseKnownFormat(text: string): ImportPreview | null {
  const format = detectImportFormat(text);
  if (format === "fuelio") return parseFuelioCsv(text);
  if (format === "drivvo") return parseDrivvoCsv(text);
  return null;
}

export type ImportTarget = { kind: "new"; name: string; currency: string } | { kind: "existing"; vehicleId: string };

export interface MergeResult {
  state: GarageState;
  vehicleId: string;
  added: { fuel: number; services: number; expenses: number };
  duplicates: number;
}

const fuelKey = (e: Pick<FuelEntry, "dateIso" | "odometer" | "volume">) =>
  `${e.dateIso}|${Math.round(e.odometer)}|${Math.round(e.volume * 100)}`;
const serviceKey = (e: { dateIso: IsoDate; odometer?: number; serviceTypeIds: string[]; cost?: number }) =>
  `${e.dateIso}|${e.odometer === undefined ? "" : Math.round(e.odometer)}|${[...e.serviceTypeIds].sort().join(",")}|${e.cost ?? ""}`;
const expenseKey = (e: { dateIso: IsoDate; category: string; amount: number }) => `${e.dateIso}|${e.category}|${e.amount}`;

/**
 * Add a confirmed preview to the garage. Values are converted into the target vehicle's units,
 * and records that already exist (same date, odometer and amount) are skipped.
 */
export function mergeImport(
  state: GarageState,
  preview: ImportPreview,
  target: ImportTarget,
  newId: () => string,
  todayIso: IsoDate,
): MergeResult {
  let vehicles = state.vehicles;
  let vehicle: Vehicle | undefined;
  if (target.kind === "new") {
    const src = preview.vehicle;
    vehicle = {
      id: newId(),
      name: target.name,
      fuelType: src.fuelType,
      distanceUnit: src.distanceUnit,
      volumeUnit: src.volumeUnit,
      economyUnit: src.economyUnit,
      currency: target.currency,
      archived: false,
      createdAtIso: todayIso,
      ...(src.make ? { make: src.make } : {}),
      ...(src.model ? { model: src.model } : {}),
      ...(src.year ? { year: src.year } : {}),
    };
    vehicles = [...vehicles, vehicle];
  } else {
    vehicle = vehicles.find((v) => v.id === target.vehicleId);
    if (!vehicle) throw new Error(`Unknown vehicle ${target.vehicleId}`);
  }
  const car = vehicle;
  const dist = (value: number) => convertDistance(value, preview.vehicle.distanceUnit, car.distanceUnit);
  const vol = (value: number) => convertVolume(value, preview.vehicle.volumeUnit, car.volumeUnit);

  const fuelKeys = new Set(state.fuel.filter((e) => e.vehicleId === car.id).map(fuelKey));
  const serviceKeys = new Set(state.services.filter((e) => e.vehicleId === car.id).map(serviceKey));
  const expenseKeys = new Set(state.expenses.filter((e) => e.vehicleId === car.id).map(expenseKey));
  const fuel = [...state.fuel];
  const services = [...state.services];
  const expenses = [...state.expenses];
  const added = { fuel: 0, services: 0, expenses: 0 };
  let duplicates = 0;

  for (const item of preview.fuel) {
    const volume = vol(item.volume);
    const entry: FuelEntry = { ...item, id: "", vehicleId: car.id, odometer: dist(item.odometer), volume };
    if (item.unitPrice !== undefined) {
      entry.unitPrice = item.totalCost !== undefined && volume > 0 ? item.totalCost / volume : item.unitPrice / vol(1);
    }
    const key = fuelKey(entry);
    if (fuelKeys.has(key)) {
      duplicates += 1;
      continue;
    }
    fuelKeys.add(key);
    fuel.push({ ...entry, id: newId() });
    added.fuel += 1;
  }
  for (const item of preview.services) {
    const entry = { ...item, vehicleId: car.id, ...(item.odometer !== undefined ? { odometer: dist(item.odometer) } : {}) };
    const key = serviceKey(entry);
    if (serviceKeys.has(key)) {
      duplicates += 1;
      continue;
    }
    serviceKeys.add(key);
    services.push({ ...entry, id: newId() });
    added.services += 1;
  }
  for (const item of preview.expenses) {
    const key = expenseKey(item);
    if (expenseKeys.has(key)) {
      duplicates += 1;
      continue;
    }
    expenseKeys.add(key);
    expenses.push({ ...item, vehicleId: car.id, id: newId() });
    added.expenses += 1;
  }

  return {
    state: { ...state, vehicles, fuel, services, expenses, settings: { ...state.settings, selectedVehicleId: car.id } },
    vehicleId: car.id,
    added,
    duplicates,
  };
}
