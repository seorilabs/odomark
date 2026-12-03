import type {
  DistanceUnit,
  EconomyUnit,
  ExpenseEntry,
  FuelEntry,
  FuelType,
  GarageState,
  IsoDate,
  ReminderRule,
  ServiceEntry,
  Vehicle,
  VolumeUnit,
} from "./model";

export interface VehicleDraft {
  name: string;
  make?: string;
  model?: string;
  year?: number;
  fuelType: FuelType;
  distanceUnit: DistanceUnit;
  volumeUnit: VolumeUnit;
  economyUnit: EconomyUnit;
  currency: string;
}

export function addVehicle(state: GarageState, draft: VehicleDraft, newId: () => string, todayIso: IsoDate): GarageState {
  const vehicle: Vehicle = { ...draft, id: newId(), archived: false, createdAtIso: todayIso };
  return { ...state, vehicles: [...state.vehicles, vehicle], settings: { ...state.settings, selectedVehicleId: vehicle.id } };
}

export function updateVehicle(state: GarageState, vehicle: Vehicle): GarageState {
  return { ...state, vehicles: state.vehicles.map((v) => (v.id === vehicle.id ? vehicle : v)) };
}

/** Remove a vehicle and everything recorded for it. */
export function deleteVehicle(state: GarageState, vehicleId: string): GarageState {
  const vehicles = state.vehicles.filter((v) => v.id !== vehicleId);
  const selected =
    state.settings.selectedVehicleId === vehicleId ? (vehicles.find((v) => !v.archived) ?? vehicles[0])?.id ?? null : state.settings.selectedVehicleId;
  return {
    ...state,
    vehicles,
    fuel: state.fuel.filter((e) => e.vehicleId !== vehicleId),
    services: state.services.filter((e) => e.vehicleId !== vehicleId),
    expenses: state.expenses.filter((e) => e.vehicleId !== vehicleId),
    reminders: state.reminders.filter((e) => e.vehicleId !== vehicleId),
    settings: { ...state.settings, selectedVehicleId: selected },
  };
}

export function selectVehicle(state: GarageState, vehicleId: string): GarageState {
  return { ...state, settings: { ...state.settings, selectedVehicleId: vehicleId } };
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((e) => e.id === item.id) ? list.map((e) => (e.id === item.id ? item : e)) : [...list, item];
}

export const upsertFuel = (state: GarageState, entry: FuelEntry): GarageState => ({ ...state, fuel: upsert(state.fuel, entry) });
export const upsertService = (state: GarageState, entry: ServiceEntry): GarageState => ({ ...state, services: upsert(state.services, entry) });
export const upsertExpense = (state: GarageState, entry: ExpenseEntry): GarageState => ({ ...state, expenses: upsert(state.expenses, entry) });
export const upsertReminder = (state: GarageState, rule: ReminderRule): GarageState => ({ ...state, reminders: upsert(state.reminders, rule) });

export type EntryKind = "fuel" | "service" | "expense";

export function deleteEntry(state: GarageState, kind: EntryKind | "reminder", id: string): GarageState {
  switch (kind) {
    case "fuel":
      return { ...state, fuel: state.fuel.filter((e) => e.id !== id) };
    case "service":
      return { ...state, services: state.services.filter((e) => e.id !== id) };
    case "expense":
      return { ...state, expenses: state.expenses.filter((e) => e.id !== id) };
    case "reminder":
      return { ...state, reminders: state.reminders.filter((e) => e.id !== id) };
  }
}

export type TimelineItem =
  | { kind: "fuel"; entry: FuelEntry }
  | { kind: "service"; entry: ServiceEntry }
  | { kind: "expense"; entry: ExpenseEntry };

/** One vehicle's records, newest first. Same-day records are ordered by odometer, highest first. */
export function timeline(state: GarageState, vehicleId: string, kind?: EntryKind): TimelineItem[] {
  const items: TimelineItem[] = [];
  if (!kind || kind === "fuel") for (const entry of state.fuel) if (entry.vehicleId === vehicleId) items.push({ kind: "fuel", entry });
  if (!kind || kind === "service") for (const entry of state.services) if (entry.vehicleId === vehicleId) items.push({ kind: "service", entry });
  if (!kind || kind === "expense") for (const entry of state.expenses) if (entry.vehicleId === vehicleId) items.push({ kind: "expense", entry });
  const odo = (item: TimelineItem) => (item.kind === "expense" ? -1 : (item.entry.odometer ?? -1));
  return items.sort((a, b) => b.entry.dateIso.localeCompare(a.entry.dateIso) || odo(b) - odo(a));
}

/** Highest odometer recorded on or before `dateIso`, excluding `exceptId`, for input validation. */
/** Lowest reading logged on a later date, so a back-dated entry can't jump ahead of it. */
export function nextOdometer(state: GarageState, vehicleId: string, dateIso: IsoDate, exceptId?: string): number | null {
  let best: number | null = null;
  for (const e of [...state.fuel, ...state.services]) {
    if (e.vehicleId !== vehicleId || e.id === exceptId || e.dateIso <= dateIso || e.odometer === undefined) continue;
    best = best === null ? e.odometer : Math.min(best, e.odometer);
  }
  return best;
}

export function previousOdometer(state: GarageState, vehicleId: string, dateIso: IsoDate, exceptId?: string): number | null {
  let best: number | null = null;
  for (const e of state.fuel) {
    if (e.vehicleId !== vehicleId || e.id === exceptId || e.dateIso > dateIso) continue;
    best = best === null ? e.odometer : Math.max(best, e.odometer);
  }
  for (const e of state.services) {
    if (e.vehicleId !== vehicleId || e.id === exceptId || e.dateIso > dateIso || e.odometer === undefined) continue;
    best = best === null ? e.odometer : Math.max(best, e.odometer);
  }
  return best;
}
