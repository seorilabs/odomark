import { addDays, daysBetween } from "./dates.js";
import type { FuelEntry, IsoDate, ServiceEntry } from "./model.js";

export interface OdometerEstimate {
  latest: { odometer: number; dateIso: IsoDate } | null;
  /** Average distance per day over the latest 90 days of readings, in the vehicle unit. */
  ratePerDay: number | null;
  /** Latest reading projected to `todayIso` with the daily rate. */
  current: number | null;
}

const WINDOW_DAYS = 90;

export function odometerReadings(fuel: FuelEntry[], services: ServiceEntry[]): { odometer: number; dateIso: IsoDate }[] {
  const readings: { odometer: number; dateIso: IsoDate }[] = [];
  for (const f of fuel) readings.push({ odometer: f.odometer, dateIso: f.dateIso });
  for (const s of services) {
    if (typeof s.odometer === "number" && s.odometer > 0) readings.push({ odometer: s.odometer, dateIso: s.dateIso });
  }
  return readings.sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.odometer - b.odometer);
}

/** Callers pass one vehicle's entries. */
export function estimateOdometer(fuel: FuelEntry[], services: ServiceEntry[], todayIso: IsoDate): OdometerEstimate {
  const readings = odometerReadings(fuel, services);
  const latest = readings.reduce<{ odometer: number; dateIso: IsoDate } | null>(
    (best, r) => (best === null || r.dateIso > best.dateIso || (r.dateIso === best.dateIso && r.odometer > best.odometer) ? r : best),
    null,
  );
  if (latest === null) {
    return { latest: null, ratePerDay: null, current: null };
  }
  const windowStart = addDays(latest.dateIso, -WINDOW_DAYS);
  let earliest = readings.find((r) => r.dateIso >= windowStart && r.dateIso < latest.dateIso) ?? null;
  if (earliest === null) {
    const before = readings.filter((r) => r.dateIso < latest.dateIso);
    earliest = before[before.length - 1] ?? null;
  }
  let ratePerDay: number | null = null;
  if (earliest !== null) {
    const days = daysBetween(earliest.dateIso, latest.dateIso);
    const distance = latest.odometer - earliest.odometer;
    if (days >= 1 && distance > 0) {
      ratePerDay = distance / days;
    }
  }
  const elapsed = Math.max(0, daysBetween(latest.dateIso, todayIso));
  const current = ratePerDay === null ? latest.odometer : latest.odometer + ratePerDay * elapsed;
  return { latest: { odometer: latest.odometer, dateIso: latest.dateIso }, ratePerDay, current };
}
