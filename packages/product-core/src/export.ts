import { toCsvLine } from "./csv.js";
import type { GarageState, Vehicle } from "./model.js";

export interface ExportFile {
  name: string;
  mimeType: "text/csv";
  content: string;
}

function sorted<T extends { vehicleId: string; dateIso: string }>(list: T[], vehicleOrder: Map<string, number>): T[] {
  return [...list].sort((a, b) => (vehicleOrder.get(a.vehicleId) ?? 0) - (vehicleOrder.get(b.vehicleId) ?? 0) || a.dateIso.localeCompare(b.dateIso));
}

/** Plain CSV with English headers, ISO dates and "." decimals, readable by any spreadsheet. */
export function exportCsvFiles(state: GarageState, vehicleId?: string): ExportFile[] {
  const vehicles = state.vehicles.filter((v) => vehicleId === undefined || v.id === vehicleId);
  const byId = new Map<string, Vehicle>(vehicles.map((v) => [v.id, v]));
  const order = new Map(vehicles.map((v, i) => [v.id, i]));
  const keep = <T extends { vehicleId: string }>(list: T[]) => list.filter((e) => byId.has(e.vehicleId));

  const fuel = [
    toCsvLine(["vehicle", "date", "odometer", "distance_unit", "volume", "volume_unit", "total_cost", "unit_price", "currency", "full", "missed_before", "note"]),
    ...sorted(keep(state.fuel), order).map((e) => {
      const v = byId.get(e.vehicleId)!;
      return toCsvLine([v.name, e.dateIso, e.odometer, v.distanceUnit, e.volume, v.volumeUnit, e.totalCost, e.unitPrice, v.currency, e.isFull ? 1 : 0, e.missedBefore ? 1 : 0, e.note]);
    }),
  ];
  const services = [
    toCsvLine(["vehicle", "date", "odometer", "distance_unit", "work", "title", "cost", "currency", "shop", "note"]),
    ...sorted(keep(state.services), order).map((e) => {
      const v = byId.get(e.vehicleId)!;
      return toCsvLine([v.name, e.dateIso, e.odometer, v.distanceUnit, e.serviceTypeIds.join("; "), e.title, e.cost, v.currency, e.shop, e.note]);
    }),
  ];
  const expenses = [
    toCsvLine(["vehicle", "date", "category", "amount", "currency", "note"]),
    ...sorted(keep(state.expenses), order).map((e) => {
      const v = byId.get(e.vehicleId)!;
      return toCsvLine([v.name, e.dateIso, e.category, e.amount, v.currency, e.note]);
    }),
  ];
  return [
    { name: "odomark-fuel.csv", mimeType: "text/csv", content: `${fuel.join("\n")}\n` },
    { name: "odomark-services.csv", mimeType: "text/csv", content: `${services.join("\n")}\n` },
    { name: "odomark-expenses.csv", mimeType: "text/csv", content: `${expenses.join("\n")}\n` },
  ];
}
