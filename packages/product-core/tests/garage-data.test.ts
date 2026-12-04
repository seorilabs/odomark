import { describe, expect, it } from "vitest";
import {
  addVehicle,
  buildServiceReportHtml,
  createEmptyGarage,
  deleteEntry,
  deleteVehicle,
  deserializeGarage,
  exportCsvFiles,
  listSeparator,
  nextOdometer,
  parseGarageBackup,
  previousOdometer,
  serializeGarage,
  serializeGarageBackup,
  SERVICE_TYPE_IDS,
  timeline,
  upsertExpense,
  upsertFuel,
  upsertReminder,
  upsertService,
} from "../src/index";
import { fill, garageWith, newId, service, vehicle } from "./helpers";

describe("garage operations", () => {
  it("adds the first vehicle and selects it", () => {
    const state = addVehicle(
      createEmptyGarage(),
      { name: "Civic", distanceUnit: "km", volumeUnit: "L", economyUnit: "L/100km", currency: "EUR", fuelType: "gasoline" },
      newId,
      "2026-12-02",
    );
    expect(state.vehicles).toHaveLength(1);
    expect(state.settings.selectedVehicleId).toBe(state.vehicles[0]!.id);
  });

  it("finds the readings just before and just after a date, skipping the entry being edited", () => {
    const state = garageWith({
      fuel: [
        fill(1000, 40, { dateIso: "2026-01-01" }),
        fill(1400, 40, { dateIso: "2026-02-01" }),
        fill(1900, 40, { dateIso: "2026-03-01" }),
      ],
      services: [service("2026-02-15", 1650, ["engine_oil"])],
    });
    expect(previousOdometer(state, "car", "2026-02-10")).toBe(1400);
    expect(nextOdometer(state, "car", "2026-02-10")).toBe(1650);
    expect(nextOdometer(state, "car", "2026-02-01", "f-1400")).toBe(1650);
    expect(nextOdometer(state, "car", "2026-03-01")).toBeNull();
  });

  it("upserts and deletes entries and cascades vehicle deletion", () => {
    let state = garageWith({ vehicles: [vehicle(), vehicle({ id: "van", name: "Van" })] });
    state = upsertFuel(state, fill(1000, 40));
    state = upsertFuel(state, fill(1000, 41));
    expect(state.fuel).toEqual([fill(1000, 41)]);
    state = upsertService(state, service("2026-02-01", 1200, ["engine_oil"]));
    state = upsertExpense(state, { id: "e", vehicleId: "van", dateIso: "2026-02-02", category: "wash", amount: 10 });
    state = upsertReminder(state, { id: "r", vehicleId: "car", serviceTypeId: "engine_oil", everyDistance: 8000, enabled: true, notify: true });
    state = deleteEntry(state, "fuel", "f-1000");
    expect(state.fuel).toEqual([]);
    state = { ...state, settings: { ...state.settings, selectedVehicleId: "car" } };
    state = deleteVehicle(state, "car");
    expect(state.vehicles.map((v) => v.id)).toEqual(["van"]);
    expect(state.services).toEqual([]);
    expect(state.reminders).toEqual([]);
    expect(state.expenses).toHaveLength(1);
    expect(state.settings.selectedVehicleId).toBe("van");
  });

  it("lists one vehicle's history newest first with a type filter", () => {
    const state = garageWith({
      fuel: [fill(1000, 40, { dateIso: "2026-01-01" }), fill(1500, 40, { dateIso: "2026-02-01" })],
      services: [service("2026-01-15", 1200, ["engine_oil"])],
      expenses: [{ id: "e", vehicleId: "car", dateIso: "2026-02-05", category: "toll", amount: 3 }],
    });
    expect(timeline(state, "car").map((i) => `${i.kind}:${i.entry.dateIso}`)).toEqual([
      "expense:2026-02-05",
      "fuel:2026-02-01",
      "service:2026-01-15",
      "fuel:2026-01-01",
    ]);
    expect(timeline(state, "car", "service")).toHaveLength(1);
  });

  it("keeps service type ids stable", () => {
    expect(SERVICE_TYPE_IDS).toContain("engine_oil");
    expect(SERVICE_TYPE_IDS[SERVICE_TYPE_IDS.length - 1]).toBe("other");
  });
});

describe("storage and backup", () => {
  const state = garageWith({ fuel: [fill(1000, 40)], services: [service("2026-01-15", 1200, ["engine_oil"], { cost: 50 })] });

  it("round-trips the stored document and rejects corrupt data", () => {
    expect(deserializeGarage(serializeGarage(state))).toEqual({ ok: true, state });
    expect(deserializeGarage(null)).toEqual({ ok: true, state: createEmptyGarage() });
    expect(deserializeGarage("{not json")).toEqual({ ok: false, error: "corrupt" });
    expect(deserializeGarage('{"schemaVersion":99}')).toEqual({ ok: false, error: "unsupported_version" });
  });

  it("round-trips a JSON backup and rejects another app's backup", () => {
    const json = serializeGarageBackup(state, 1_765_000_000_000);
    expect(parseGarageBackup(json)).toEqual({ ok: true, state });
    const foreign = json.replace('"appSlug": "odomark"', '"appSlug": "spoollog"');
    expect(parseGarageBackup(foreign)).toMatchObject({ ok: false });
    expect(parseGarageBackup("nope")).toMatchObject({ ok: false });
  });

  it("restores data saved by v1.0.1, which still carried a last-backup date, without that date", () => {
    const legacySettings = { ...state.settings, lastManualBackupIso: "2026-11-21" };
    const envelope = JSON.parse(serializeGarageBackup(state, 1_765_000_000_000)) as { payload: { settings: unknown } };
    envelope.payload.settings = legacySettings;
    expect(parseGarageBackup(JSON.stringify(envelope))).toEqual({ ok: true, state });
    expect(serializeGarageBackup(state, 1_765_000_000_000)).not.toContain("lastManualBackupIso");
    const stored = JSON.stringify({ ...JSON.parse(serializeGarage(state)), settings: legacySettings });
    expect(deserializeGarage(stored)).toEqual({ ok: true, state });
  });

  it("rejects records that are not the right shape instead of loading them", () => {
    const json = serializeGarageBackup(state, 1_765_000_000_000);
    const edit = (change: (payload: Record<string, unknown[]>) => void) => {
      const envelope = JSON.parse(json) as { payload: Record<string, unknown[]> };
      change(envelope.payload);
      return JSON.stringify(envelope);
    };
    expect(parseGarageBackup(edit((p) => (p.vehicles![0] = null)))).toEqual({ ok: false, error: "corrupt" });
    expect(parseGarageBackup(edit((p) => ((p.fuel![0] as Record<string, unknown>).odometer = "1000")))).toEqual({ ok: false, error: "corrupt" });
    expect(parseGarageBackup(edit((p) => ((p.services![0] as Record<string, unknown>).serviceTypeIds = "engine_oil")))).toEqual({ ok: false, error: "corrupt" });
    expect(parseGarageBackup(edit((p) => ((p.vehicles![0] as Record<string, unknown>).distanceUnit = "furlong")))).toEqual({ ok: false, error: "corrupt" });
    expect(parseGarageBackup(edit((p) => p.expenses!.push({ id: "x", vehicleId: "v1", dateIso: "2026-01-01", category: "insurance", amount: Number.NaN })))).toEqual({
      ok: false,
      error: "corrupt",
    });
    expect(deserializeGarage(JSON.stringify({ ...state, reminders: [{ id: "r", vehicleId: "v1" }] }))).toEqual({ ok: false, error: "corrupt" });
  });

  it("says a backup from a newer app version is newer, not foreign", () => {
    const json = serializeGarageBackup(state, 1_765_000_000_000).replace('"schemaVersion": 1,', '"schemaVersion": 99,');
    expect(parseGarageBackup(json)).toEqual({ ok: false, error: "unsupported_version" });
  });

  it("calls a JSON file that is not a backup damaged, not newer", () => {
    expect(parseGarageBackup('{"hello":"world"}')).toEqual({ ok: false, error: "corrupt" });
    expect(parseGarageBackup('{"schemaVersion":0,"appSlug":"odomark","payload":{}}')).toEqual({ ok: false, error: "corrupt" });
    expect(deserializeGarage('{"hello":"world"}')).toEqual({ ok: false, error: "corrupt" });
  });

  it("exports three CSV files with quoted text", () => {
    const withNote = garageWith({ fuel: [fill(1000, 40, { note: 'said "hi", left', totalCost: 60 })] });
    const files = exportCsvFiles(withNote);
    expect(files.map((f) => f.name)).toEqual(["odomark-fuel.csv", "odomark-services.csv", "odomark-expenses.csv"]);
    const lines = files[0]!.content.split("\n");
    expect(lines[0]).toBe("vehicle,date,odometer,distance_unit,volume,volume_unit,total_cost,unit_price,currency,full,missed_before,note");
    expect(lines[1]).toBe('Civic,2026-01-01,1000,km,40,L,60,,USD,1,0,"said ""hi"", left"');
  });

  it("builds an escaped service history document", () => {
    const html = buildServiceReportHtml(
      garageWith({ services: [service("2026-01-15", 1200, ["engine_oil"], { cost: 50, shop: "<Bob's>" })] }),
      "car",
      {
        title: "Service history",
        generatedOn: "Generated 2026-12-02",
        columns: { date: "Date", odometer: "Odometer", work: "Work", shop: "Shop", cost: "Cost" },
        total: "Total",
        serviceTypeLabel: (id) => (id === "engine_oil" ? "Engine oil" : id),
        formatMoney: (n) => `$${n.toFixed(2)}`,
        formatNumber: (n) => String(n),
      },
    );
    expect(html).toContain("<h1>Service history</h1>");
    expect(html).toContain("Engine oil");
    expect(html).toContain("&lt;Bob&#39;s&gt;");
    expect(html).toContain("$50.00");
  });

  it("joins work items with the locale's list mark", () => {
    expect(listSeparator("ja")).toBe("、");
    expect(listSeparator("zh-Hans")).toBe("、");
    expect(listSeparator("zh-Hant")).toBe("、");
    expect(listSeparator("en")).toBe(", ");
    expect(listSeparator("de")).toBe(", ");
    const html = buildServiceReportHtml(garageWith({ services: [service("2026-01-15", 1200, ["engine_oil", "oil_filter"])] }), "car", {
      title: "整備履歴",
      generatedOn: "",
      columns: { date: "", odometer: "", work: "", shop: "", cost: "" },
      total: "",
      serviceTypeLabel: (id) => (id === "engine_oil" ? "エンジンオイル" : "オイルフィルター"),
      formatMoney: String,
      formatNumber: String,
      listSeparator: listSeparator("ja"),
    });
    expect(html).toContain("エンジンオイル、オイルフィルター");
  });
});
