import type { FuelEntry, IsoDate, Vehicle } from "./model.js";
import { convertDistance, convertVolume, economyValue } from "./units.js";

export interface EconomySegment {
  /** The full fill-up that closes the segment. */
  endEntryId: string;
  startDateIso: IsoDate;
  endDateIso: IsoDate;
  distanceKm: number;
  liters: number;
}

function byOdometerThenDate(a: FuelEntry, b: FuelEntry): number {
  return a.odometer - b.odometer || a.dateIso.localeCompare(b.dateIso);
}

/**
 * Full-to-full method: a segment runs from one full fill-up to the next. Its fuel is every
 * fill after the opening full fill up to and including the closing one, partial fills included.
 * Segments with a missed fill-up or no forward distance are dropped.
 */
export function computeSegments(entries: FuelEntry[], vehicle: Vehicle): EconomySegment[] {
  const sorted = entries.filter((e) => e.vehicleId === vehicle.id).sort(byOdometerThenDate);
  const segments: EconomySegment[] = [];
  let open: FuelEntry | null = null;
  let volume = 0;
  let missed = false;

  for (const entry of sorted) {
    if (open === null) {
      if (entry.isFull) {
        open = entry;
      }
      continue;
    }
    volume += entry.volume;
    missed = missed || entry.missedBefore;
    if (!entry.isFull) {
      continue;
    }
    const distance = entry.odometer - open.odometer;
    if (!missed && distance > 0 && volume > 0) {
      segments.push({
        endEntryId: entry.id,
        startDateIso: open.dateIso,
        endDateIso: entry.dateIso,
        distanceKm: convertDistance(distance, vehicle.distanceUnit, "km"),
        liters: convertVolume(volume, vehicle.volumeUnit, "L"),
      });
    }
    open = entry;
    volume = 0;
    missed = false;
  }
  return segments;
}

export function averageEconomy(segments: EconomySegment[]): { distanceKm: number; liters: number } | null {
  if (segments.length === 0) return null;
  let distanceKm = 0;
  let liters = 0;
  for (const s of segments) {
    distanceKm += s.distanceKm;
    liters += s.liters;
  }
  return { distanceKm, liters };
}

export function segmentEconomy(segment: { distanceKm: number; liters: number }, vehicle: Vehicle): number {
  return economyValue(segment.distanceKm, segment.liters, vehicle.economyUnit);
}
