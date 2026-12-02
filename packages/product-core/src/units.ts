import type { DistanceUnit, EconomyUnit, VolumeUnit } from "./model.js";

export const KM_PER_MILE = 1.609344;
export const LITERS_PER_US_GALLON = 3.785411784;
export const LITERS_PER_UK_GALLON = 4.54609;

const KM_PER_UNIT: Record<DistanceUnit, number> = { km: 1, mi: KM_PER_MILE };
const LITERS_PER_UNIT: Record<VolumeUnit, number> = { L: 1, galUS: LITERS_PER_US_GALLON, galUK: LITERS_PER_UK_GALLON };

export function convertDistance(value: number, from: DistanceUnit, to: DistanceUnit): number {
  return from === to ? value : (value * KM_PER_UNIT[from]) / KM_PER_UNIT[to];
}

export function convertVolume(value: number, from: VolumeUnit, to: VolumeUnit): number {
  return from === to ? value : (value * LITERS_PER_UNIT[from]) / LITERS_PER_UNIT[to];
}

/** Express fuel economy for `distanceKm` driven on `liters` in the requested unit. */
export function economyValue(distanceKm: number, liters: number, unit: EconomyUnit): number {
  switch (unit) {
    case "L/100km":
      return (liters / distanceKm) * 100;
    case "km/L":
      return distanceKm / liters;
    case "mpgUS":
      return distanceKm / KM_PER_MILE / (liters / LITERS_PER_US_GALLON);
    case "mpgUK":
      return distanceKm / KM_PER_MILE / (liters / LITERS_PER_UK_GALLON);
  }
}

/** True when a larger number means better economy (everything except L/100km). */
export function higherIsBetter(unit: EconomyUnit): boolean {
  return unit !== "L/100km";
}

export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
