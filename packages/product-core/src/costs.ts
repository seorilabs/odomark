import { monthKey } from "./dates.js";
import type { GarageState, IsoDate } from "./model.js";
import { odometerReadings } from "./odometer.js";
import { roundTo } from "./units.js";

export interface MonthlyCost {
  month: string;
  fuel: number;
  service: number;
  other: number;
}

export interface CostPeriod {
  fromIso?: IsoDate;
  toIso?: IsoDate;
}

function inPeriod(dateIso: IsoDate, period: CostPeriod): boolean {
  return (period.fromIso === undefined || dateIso >= period.fromIso) && (period.toIso === undefined || dateIso <= period.toIso);
}

export function monthlyCosts(state: GarageState, vehicleId: string, period: CostPeriod = {}): MonthlyCost[] {
  const months = new Map<string, MonthlyCost>();
  const bucket = (dateIso: IsoDate) => {
    const key = monthKey(dateIso);
    let row = months.get(key);
    if (!row) {
      row = { month: key, fuel: 0, service: 0, other: 0 };
      months.set(key, row);
    }
    return row;
  };
  for (const f of state.fuel) {
    if (f.vehicleId === vehicleId && inPeriod(f.dateIso, period) && f.totalCost !== undefined) bucket(f.dateIso).fuel += f.totalCost;
  }
  for (const s of state.services) {
    if (s.vehicleId === vehicleId && inPeriod(s.dateIso, period) && s.cost !== undefined) bucket(s.dateIso).service += s.cost;
  }
  for (const e of state.expenses) {
    if (e.vehicleId === vehicleId && inPeriod(e.dateIso, period)) bucket(e.dateIso).other += e.amount;
  }
  return [...months.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((row) => ({ month: row.month, fuel: roundTo(row.fuel, 2), service: roundTo(row.service, 2), other: roundTo(row.other, 2) }));
}

/** Total spend divided by distance driven in the period, both in the vehicle's own units. */
export function costPerDistance(
  state: GarageState,
  vehicleId: string,
  period: CostPeriod = {},
): { total: number; distance: number; perDistance: number } | null {
  const rows = monthlyCosts(state, vehicleId, period);
  const total = roundTo(rows.reduce((sum, r) => sum + r.fuel + r.service + r.other, 0), 2);
  const readings = odometerReadings(
    state.fuel.filter((f) => f.vehicleId === vehicleId && inPeriod(f.dateIso, period)),
    state.services.filter((s) => s.vehicleId === vehicleId && inPeriod(s.dateIso, period)),
  );
  if (readings.length < 2) return null;
  const odometers = readings.map((r) => r.odometer);
  const distance = Math.max(...odometers) - Math.min(...odometers);
  if (distance <= 0) return null;
  return { total, distance, perDistance: total / distance };
}
