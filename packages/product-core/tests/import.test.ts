import drivvoEn from "./fixtures/drivvo-en.csv?raw";
import drivvoRu from "./fixtures/drivvo-ru.csv?raw";
import drivvoWeb from "./fixtures/drivvo-web.csv?raw";
import fuelioQuoted from "./fixtures/fuelio-quoted-mi.csv?raw";
import fuelioSemicolon from "./fixtures/fuelio-semicolon-old.csv?raw";
import genericFuelly from "./fixtures/generic-fuelly.csv?raw";
import { describe, expect, it } from "vitest";
import {
  createEmptyGarage,
  detectDelimiter,
  detectImportFormat,
  listDrivvoVehicles,
  mergeImport,
  parseDrivvoCsv,
  parseFuelioCsv,
  parseGenericCsv,
  readGenericCsv,
  suggestGenericMapping,
  tokenizeCsv,
} from "../src/index";
import { newId, vehicle } from "./helpers";

const FIXTURES: Record<string, string> = {
  "drivvo-en.csv": drivvoEn,
  "drivvo-ru.csv": drivvoRu,
  "drivvo-web.csv": drivvoWeb,
  "fuelio-quoted-mi.csv": fuelioQuoted,
  "fuelio-semicolon-old.csv": fuelioSemicolon,
  "generic-fuelly.csv": genericFuelly,
};
const fixture = (name: string) => FIXTURES[name]!;
const byOdo = <T extends { odometer?: number }>(rows: T[]) => [...rows].sort((a, b) => (a.odometer ?? 0) - (b.odometer ?? 0));

describe("csv tokenizer", () => {
  it("handles quotes, escaped quotes, multi-line fields, text after a closing quote and line numbers", () => {
    const rows = tokenizeCsv('a,"b ""q""",c\r\n"multi\nline",x\n"Filled" 2,,\n');
    expect(rows.map((r) => r.fields)).toEqual([
      ["a", 'b "q"', "c"],
      ["multi\nline", "x"],
      ["Filled 2", "", ""],
    ]);
    expect(rows.map((r) => r.line)).toEqual([1, 2, 4]);
  });

  it("detects semicolon files and strips a BOM", () => {
    expect(tokenizeCsv("﻿a;b;c\n1;2;3\n").map((r) => r.fields)).toEqual([["a", "b", "c"], ["1", "2", "3"]]);
  });
});

describe("format detection", () => {
  it("recognises Fuelio, Drivvo Android and falls back to generic", () => {
    expect(detectImportFormat(fixture("fuelio-quoted-mi.csv"))).toBe("fuelio");
    expect(detectImportFormat(fixture("fuelio-semicolon-old.csv"))).toBe("fuelio");
    expect(detectImportFormat(fixture("drivvo-en.csv"))).toBe("drivvo");
    expect(detectImportFormat(fixture("drivvo-ru.csv"))).toBe("drivvo");
    expect(detectImportFormat(fixture("generic-fuelly.csv"))).toBe("generic");
    expect(detectImportFormat('\n#Vehicle\n\n"Vehicle Name","Active"\n')).toBe("generic");
  });
});

describe("Fuelio", () => {
  const preview = parseFuelioCsv(fixture("fuelio-quoted-mi.csv"));

  it("reads vehicle units from the numeric codes", () => {
    expect(preview.vehicle).toEqual({
      name: "Test Roadster",
      make: "Acme",
      model: "Roadster",
      year: 2004,
      fuelType: "gasoline",
      distanceUnit: "mi",
      volumeUnit: "L",
      economyUnit: "mpgUK",
      unitsConfident: true,
    });
  });

  it("maps full, partial, unknown full flag and missed fill-ups", () => {
    expect(preview.fuel).toEqual([
      { dateIso: "2026-01-05", odometer: 10000, volume: 40, totalCost: 60, unitPrice: 1.5, isFull: true, missedBefore: false },
      { dateIso: "2026-01-20", odometer: 10300, volume: 12.5, totalCost: 19, unitPrice: 1.52, isFull: false, missedBefore: false, note: "half tank" },
      { dateIso: "2026-02-02", odometer: 10600, volume: 30, totalCost: 45.3, unitPrice: 1.51, isFull: true, missedBefore: false },
      { dateIso: "2026-02-20", odometer: 11100, volume: 33, totalCost: 50, unitPrice: 1.515, isFull: false, missedBefore: false },
      { dateIso: "2026-03-10", odometer: 11900, volume: 31, totalCost: 48, unitPrice: 1.548, isFull: true, missedBefore: true },
    ]);
    expect(preview.notices.unknownFullFlag).toBe(1);
    expect(preview.skipped).toEqual([{ line: 11, reason: "odometer_missing" }]);
  });

  it("maps costs by category id, skips templates and income", () => {
    expect(preview.services).toEqual([
      { dateIso: "2026-02-15", odometer: 10900, serviceTypeIds: ["engine_oil"], cost: 85.5, title: "Oil change", note: "5W-30" },
      { dateIso: "2026-03-01", odometer: 11500, serviceTypeIds: ["inspection"], cost: 54.85, title: "MOT" },
    ]);
    expect(preview.expenses).toEqual([{ dateIso: "2026-01-02", category: "insurance", amount: 420, note: "Car insurance" }]);
    expect(preview.notices).toMatchObject({ templatesSkipped: 1, incomeSkipped: 1 });
  });

  it("reads older semicolon files with fewer columns", () => {
    const old = parseFuelioCsv(fixture("fuelio-semicolon-old.csv"));
    expect(old.vehicle).toMatchObject({ name: "Old Van", distanceUnit: "km", volumeUnit: "galUS", economyUnit: "L/100km", fuelType: "other" });
    expect(old.fuel).toEqual([
      { dateIso: "2019-05-01", odometer: 20000, volume: 10, totalCost: 30, unitPrice: 3, isFull: true, missedBefore: false },
      { dateIso: "2019-05-20", odometer: 20500, volume: 11, totalCost: 33, unitPrice: 3, isFull: true, missedBefore: false },
    ]);
  });

  it("reads decimal commas written by European-locale semicolon exports", () => {
    const text = [
      "## Vehicle",
      "Name;DistUnit;FuelUnit",
      "Comma Car;0;0",
      "## Log",
      "Data;Odo (km);Fuel (litres);Full;Price (optional);Missed;VolumePrice",
      "2026-04-01 08:00;52000;10,500;1;18,90;0;1,800",
      "2026-04-15;52400,5;31,25;1;56,25;0;1,8",
    ].join("\n");
    expect(parseFuelioCsv(text).fuel).toEqual([
      { dateIso: "2026-04-01", odometer: 52000, volume: 10.5, totalCost: 18.9, unitPrice: 1.8, isFull: true, missedBefore: false },
      { dateIso: "2026-04-15", odometer: 52400.5, volume: 31.25, totalCost: 56.25, unitPrice: 1.8, isFull: true, missedBefore: false },
    ]);
  });

  it("asks the user to confirm units when the column labels contradict the unit codes", () => {
    const text = ["## Vehicle", "Name;DistUnit;FuelUnit", "Mixed;1;2", "## Log", "Data;Odo (km);Fuel (litres);Full;Price (optional);Missed", "2026-04-01;100;10;1;20;0"].join("\n");
    expect(parseFuelioCsv(text).vehicle).toMatchObject({ distanceUnit: "mi", volumeUnit: "galUK", unitsConfident: false });
  });
});

describe("Drivvo Android", () => {
  it("reads refuelling, expense and grouped service rows from the English export", () => {
    const preview = parseDrivvoCsv(fixture("drivvo-en.csv"));
    expect(preview.vehicle).toMatchObject({ name: null, distanceUnit: "km", volumeUnit: "L", economyUnit: "L/100km", fuelType: "gasoline", unitsConfident: true });
    expect(byOdo(preview.fuel)).toEqual([
      { dateIso: "2026-03-02", odometer: 20000, volume: 40, totalCost: 58.12, unitPrice: 1.453, isFull: true, missedBefore: false },
      { dateIso: "2026-03-20", odometer: 20240, volume: 32, totalCost: 47.9, unitPrice: 1.497, isFull: true, missedBefore: false, note: "Weekly shop" },
      { dateIso: "2026-04-02", odometer: 20600, volume: 10, totalCost: 15.2, unitPrice: 1.52, isFull: false, missedBefore: false },
      { dateIso: "2026-04-15", odometer: 21000, volume: 30, totalCost: 45, unitPrice: 1.5, isFull: true, missedBefore: false },
    ]);
    expect(preview.notices.secondaryFuelIgnored).toBe(1);
    expect(preview.expenses).toEqual([
      { dateIso: "2026-01-10", category: "parking", amount: 15, note: "Old ticket" },
      { dateIso: "2026-03-25", category: "insurance", amount: 350 },
      { dateIso: "2026-03-25", category: "tax_registration", amount: 120.5 },
    ]);
    expect(byOdo(preview.services)).toEqual([
      { dateIso: "2026-01-15", odometer: 19000, serviceTypeIds: ["tire_rotation"], cost: 30, title: "Tire Rotation" },
      {
        dateIso: "2026-04-10",
        odometer: 20800,
        serviceTypeIds: ["engine_oil", "oil_filter", "other"],
        cost: 108,
        title: "Oil Change, Oil Filter, Labor Cost",
        note: "First line\nsecond line",
      },
    ]);
    expect(preview.skipped).toEqual([]);
  });

  it("reads translated headers and yes/no values by column position", () => {
    const preview = parseDrivvoCsv(fixture("drivvo-ru.csv"));
    expect(preview.vehicle).toMatchObject({ distanceUnit: "km", volumeUnit: "L", fuelType: "gasoline" });
    expect(byOdo(preview.fuel).map((f) => [f.odometer, f.volume, f.isFull])).toEqual([
      [4800, 10, false],
      [5000, 30.136, true],
      [5600, 37.52, true],
    ]);
  });
});

describe("Drivvo web", () => {
  const text = fixture("drivvo-web.csv");

  it("is recognised as Drivvo and lists the vehicles in the file", () => {
    expect(detectImportFormat(text)).toBe("drivvo");
    expect(listDrivvoVehicles(text)).toEqual(["Family Wagon", "Work Van"]);
  });

  it("reads one vehicle's rows with the leading vehicle column and decodes %u escapes", () => {
    const preview = parseDrivvoCsv(text, { vehicleName: "Family Wagon" });
    expect(preview.vehicle).toMatchObject({ name: "Family Wagon", make: "Acme", model: "Wagon", year: 2019, fuelType: "diesel", distanceUnit: "km", volumeUnit: "L" });
    expect(byOdo(preview.fuel)).toEqual([
      { dateIso: "2026-05-02", odometer: 30000, volume: 40, totalCost: 63.2, unitPrice: 1.58, isFull: true, missedBefore: false },
      { dateIso: "2026-05-20", odometer: 30500, volume: 30, totalCost: 48, unitPrice: 1.6, isFull: true, missedBefore: false, note: "Road trip" },
    ]);
    expect(preview.expenses).toEqual([{ dateIso: "2026-05-05", category: "parking", amount: 12 }]);
    expect(preview.services).toEqual([
      { dateIso: "2026-05-08", odometer: 30200, serviceTypeIds: ["engine_oil", "oil_filter"], cost: 85, title: "Oil Change, Oil Filter", shop: "Zavod \u0160tirje" },
    ]);
  });

  it("defaults to the first vehicle", () => {
    const preview = parseDrivvoCsv(text);
    expect(preview.vehicle.name).toBe("Family Wagon");
    expect(preview.fuel).toHaveLength(2);
  });
});

describe("generic CSV", () => {
  it("suggests the Fuelly preset and imports with an inverted partial flag", () => {
    const text = fixture("generic-fuelly.csv");
    const { headers } = readGenericCsv(text);
    const mapping = suggestGenericMapping(headers);
    expect(mapping).toEqual({
      preset: "fuelly",
      date: 0,
      odometer: 1,
      volume: 2,
      full: 3,
      fullInverted: true,
      unitPrice: 4,
      missed: 5,
      note: 6,
      dateOrder: "ymd",
      decimal: ".",
    });
    const preview = parseGenericCsv(text, mapping);
    expect(preview.vehicle).toMatchObject({ volumeUnit: "L", unitsConfident: false });
    expect(preview.fuel).toEqual([
      { dateIso: "2026-05-01", odometer: 30000, volume: 40, totalCost: 60, unitPrice: 1.5, isFull: true, missedBefore: false },
      { dateIso: "2026-05-15", odometer: 30500, volume: 20, totalCost: 32, unitPrice: 1.6, isFull: false, missedBefore: false, note: "top up" },
      { dateIso: "2026-05-30", odometer: 31000, volume: 25, totalCost: 38.75, unitPrice: 1.55, isFull: true, missedBefore: false },
    ]);
    expect(preview.skipped).toEqual([
      { line: 5, reason: "date_unreadable" },
      { line: 6, reason: "odometer_missing" },
    ]);
  });

  it("parses day-first dates and comma decimals when asked", () => {
    const preview = parseGenericCsv("Date;Km;Litres;Total\n31/12/2025;1000;40,5;60,75\n", {
      preset: null,
      date: 0,
      odometer: 1,
      volume: 2,
      totalCost: 3,
      dateOrder: "dmy",
      decimal: ",",
    });
    expect(preview.fuel).toEqual([
      { dateIso: "2025-12-31", odometer: 1000, volume: 40.5, totalCost: 60.75, unitPrice: 1.5, isFull: true, missedBefore: false },
    ]);
  });
});

describe("merge", () => {
  it("creates a vehicle from the preview, then skips duplicates on a second import", () => {
    const preview = parseFuelioCsv(fixture("fuelio-quoted-mi.csv"));
    const first = mergeImport(createEmptyGarage(), preview, { kind: "new", name: "Roadster", currency: "GBP" }, newId, "2026-12-02");
    expect(first.added).toEqual({ fuel: 5, services: 2, expenses: 1 });
    expect(first.duplicates).toBe(0);
    const car = first.state.vehicles[0]!;
    expect(car).toMatchObject({ name: "Roadster", distanceUnit: "mi", volumeUnit: "L", economyUnit: "mpgUK", currency: "GBP", make: "Acme", year: 2004 });
    expect(first.state.settings.selectedVehicleId).toBe(car.id);
    // Prices are worked out from total and volume, then kept to three decimals for export.
    for (const f of first.state.fuel) {
      if (f.unitPrice !== undefined) expect(Math.round(f.unitPrice * 1000) / 1000).toBe(f.unitPrice);
    }

    const again = mergeImport(first.state, preview, { kind: "existing", vehicleId: car.id }, newId, "2026-12-02");
    expect(again.added).toEqual({ fuel: 0, services: 0, expenses: 0 });
    expect(again.duplicates).toBe(8);
  });

  it("converts imported units into an existing vehicle's units", () => {
    const preview = parseDrivvoCsv(fixture("drivvo-en.csv"));
    const state = { ...createEmptyGarage(), vehicles: [vehicle({ id: "us", distanceUnit: "mi", volumeUnit: "galUS", economyUnit: "mpgUS" })] };
    const merged = mergeImport(state, preview, { kind: "existing", vehicleId: "us" }, newId, "2026-12-02");
    const first = byOdo(merged.state.fuel)[0]!;
    expect(first.vehicleId).toBe("us");
    expect(first.odometer).toBeCloseTo(20000 / 1.609344, 3);
    expect(first.volume).toBeCloseTo(40 / 3.785411784, 4);
    expect(first.unitPrice).toBeCloseTo(58.12 / (40 / 3.785411784), 3);
  });
});

describe("expense CSV reimports", () => {
  const today = "2026-12-02";
  const newCar = { kind: "new", name: "Roadster", currency: "USD" } as const;
  const parkingCsv = (notes: string[]) => [
    "##Expense",
    "Odometer (km),Date,Cost,Type,Notes",
    ...notes.map((note) => `20000,2026-12-02,5,Parking,${note}`),
  ].join("\n");

  it("keeps two same-day, same-price payments at different garages", () => {
    const preview = parseDrivvoCsv(parkingCsv(["Station garage", "Market garage"]));
    expect(preview.expenses.map((expense) => expense.note)).toEqual(["Station garage", "Market garage"]);
    const first = mergeImport(createEmptyGarage(), preview, newCar, newId, today);
    const existingCar = { kind: "existing", vehicleId: first.vehicleId } as const;
    expect(first.added.expenses).toBe(2);
    expect(first.duplicates).toBe(0);
    expect(first.state.expenses.map((expense) => expense.note)).toEqual(["Station garage", "Market garage"]);

    const again = mergeImport(first.state, preview, existingCar, newId, today);
    expect(again.added.expenses).toBe(0);
    expect(again.duplicates).toBe(2);
    expect(again.state.expenses).toEqual(first.state.expenses);

    const partial = { ...first.state, expenses: first.state.expenses.slice(1) };
    const filled = mergeImport(partial, preview, existingCar, newId, today);
    expect(filled.added.expenses).toBe(1);
    expect(filled.duplicates).toBe(1);
    expect(filled.state.expenses.map((expense) => expense.note)).toEqual(["Market garage", "Station garage"]);
  });

  it("preserves repeat payments without notes and matches existing quantities per vehicle", () => {
    const preview = parseDrivvoCsv(parkingCsv(["", ""]));
    const first = mergeImport(createEmptyGarage(), preview, newCar, newId, today);
    expect(first.added.expenses).toBe(2);

    const other = mergeImport(first.state, preview, { ...newCar, name: "Van" }, newId, today);
    expect(other.added.expenses).toBe(2);
    const oneMissing = { ...other.state, expenses: other.state.expenses.slice(1) };
    const target = { kind: "existing", vehicleId: first.vehicleId } as const;
    const filled = mergeImport(oneMissing, preview, target, newId, today);
    expect(filled.added.expenses).toBe(1);
    expect(filled.duplicates).toBe(1);
    expect(mergeImport(filled.state, preview, target, newId, today).added.expenses).toBe(0);
  });
});

describe("reading dates and delimiters in an unknown CSV", () => {
  const csv = (dates: string[]) => ["Date,Km,Litres", ...dates.map((d, i) => `${d},${1000 + i * 400},40`)].join("\n");
  const suggest = (text: string, ambiguous: "dmy" | "mdy") => {
    const { headers, rows } = readGenericCsv(text);
    return suggestGenericMapping(headers, rows, ambiguous);
  };

  it("takes the date order from the file when a part is above 12", () => {
    expect(suggest(csv(["13/04/2026", "03/05/2026"]), "mdy").dateOrder).toBe("dmy");
    expect(suggest(csv(["04/13/2026", "05/03/2026"]), "dmy").dateOrder).toBe("mdy");
    expect(suggest(csv(["2026-04-03", "2026-05-03"]), "mdy").dateOrder).toBe("ymd");
  });

  it("uses the region's order when every date fits both ways", () => {
    const text = csv(["03/04/2026", "05/06/2026"]);
    const us = suggest(text, "mdy");
    expect(us.dateOrder).toBe("mdy");
    expect(parseGenericCsv(text, us).fuel[0]!.dateIso).toBe("2026-03-04");
    expect(suggest(text, "dmy").dateOrder).toBe("dmy");
  });

  it("keeps the header-only suggestion working without rows", () => {
    expect(suggestGenericMapping(["Date", "Km", "Litres"]).dateOrder).toBe("ymd");
  });

  it("ignores delimiters inside quoted headings", () => {
    expect(detectDelimiter('"Name, Full";Mileage\nA;1000')).toBe(";");
    expect(detectDelimiter('"a;b;c",d\n1,2')).toBe(",");
    expect(detectDelimiter("a\tb\tc")).toBe("\t");
  });
});
