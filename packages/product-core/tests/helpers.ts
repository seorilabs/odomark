import { createEmptyGarage, type FuelEntry, type GarageState, type ServiceEntry, type Vehicle } from "../src/index.js";

let counter = 0;
export const newId = () => `id-${++counter}`;

export function vehicle(overrides: Partial<Vehicle> = {}): Vehicle {
  return {
    id: "car",
    name: "Civic",
    fuelType: "gasoline",
    distanceUnit: "km",
    volumeUnit: "L",
    economyUnit: "L/100km",
    currency: "USD",
    archived: false,
    createdAtIso: "2026-01-01",
    ...overrides,
  };
}

export function fill(odometer: number, volume: number, overrides: Partial<FuelEntry> = {}): FuelEntry {
  return {
    id: `f-${odometer}`,
    vehicleId: "car",
    dateIso: "2026-01-01",
    odometer,
    volume,
    isFull: true,
    missedBefore: false,
    ...overrides,
  };
}

export function service(dateIso: string, odometer: number | undefined, types: string[], overrides: Partial<ServiceEntry> = {}): ServiceEntry {
  return {
    id: `s-${dateIso}-${odometer ?? "x"}`,
    vehicleId: "car",
    dateIso,
    ...(odometer === undefined ? {} : { odometer }),
    serviceTypeIds: types,
    ...overrides,
  };
}

export function garageWith(partial: Partial<GarageState>): GarageState {
  return { ...createEmptyGarage(), vehicles: [vehicle()], ...partial };
}
