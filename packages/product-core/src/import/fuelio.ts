import { tokenizeCsv, type CsvRow } from "../csv.js";
import { defaultEconomyUnit, type DistanceUnit, type EconomyUnit, type ExpenseCategory, type VolumeUnit } from "../model.js";
import { matchServiceType } from "../service-types.js";
import {
  completeFuelAmounts,
  emptyNotices,
  matchExpenseCategory,
  nonEmpty,
  parseDecimal,
  parseImportDate,
  stripUnits,
  type ImportPreview,
  type ImportedVehicle,
} from "./common.js";

/** Fuelio backup CSV: one file per vehicle, `## Section` markers, headers matched by name. */

interface Section {
  header: Map<string, number>;
  rawHeader: string[];
  rows: CsvRow[];
}

function sectionName(row: CsvRow): string | null {
  const first = row.fields[0]?.trim() ?? "";
  const match = /^##\s*(\w+)/.exec(first);
  return match ? match[1]!.toLowerCase() : null;
}

function splitSections(rows: CsvRow[]): Map<string, Section> {
  const sections = new Map<string, Section>();
  let current: Section | null = null;
  let expectHeader = false;
  for (const row of rows) {
    const name = sectionName(row);
    if (name !== null) {
      current = { header: new Map(), rawHeader: [], rows: [] };
      sections.set(name, current);
      expectHeader = true;
      continue;
    }
    if (current === null) continue;
    if (expectHeader) {
      current.rawHeader = row.fields;
      row.fields.forEach((h, i) => {
        const key = stripUnits(h);
        if (key !== "" && !current!.header.has(key)) current!.header.set(key, i);
      });
      expectHeader = false;
      continue;
    }
    current.rows.push(row);
  }
  return sections;
}

function cell(section: Section, row: CsvRow, key: string): string | undefined {
  const index = section.header.get(key);
  return index === undefined ? undefined : row.fields[index];
}

export function isFuelioCsv(rows: CsvRow[]): boolean {
  return rows.some((r) => {
    const name = sectionName(r);
    return name === "log" || name === "vehicle" || name === "costs";
  });
}

const DIST: Record<string, DistanceUnit> = { "0": "km", "1": "mi" };
const VOL: Record<string, VolumeUnit> = { "0": "L", "1": "galUS", "2": "galUK" };
const ECON: Record<string, EconomyUnit> = { "0": "L/100km", "1": "mpgUS", "2": "mpgUK", "3": "km/L" };
const FIXED_EXPENSES: Record<string, ExpenseCategory> = {
  "4": "tax_registration",
  "5": "parking",
  "6": "wash",
  "7": "toll",
  "8": "fine",
  "31": "insurance",
};
const SERVICE_CATEGORY_IDS = new Set(["1", "2", "9"]);

/** Units named in the log header, e.g. `Odo (mi)` and `Fuel (us gallons)`. */
function labelledUnits(header: string[]): { distance?: DistanceUnit; volume?: VolumeUnit } {
  const odo = header.find((h) => stripUnits(h) === "odo")?.toLowerCase() ?? "";
  const fuel = header.find((h) => stripUnits(h) === "fuel")?.toLowerCase() ?? "";
  const out: { distance?: DistanceUnit; volume?: VolumeUnit } = {};
  if (/\(mi/.test(odo)) out.distance = "mi";
  else if (/\(km/.test(odo)) out.distance = "km";
  if (/us gal/.test(fuel)) out.volume = "galUS";
  else if (/(imp|uk)[^)]*gal/.test(fuel)) out.volume = "galUK";
  else if (/\(l/.test(fuel)) out.volume = "L";
  return out;
}

function readVehicle(sections: Map<string, Section>): ImportedVehicle {
  const section = sections.get("vehicle");
  const row = section?.rows[0];
  const logHeader = sections.get("log")?.rawHeader ?? [];
  const value = (key: string) => (section && row ? cell(section, row, key)?.trim() : undefined);

  const distCode = value("distunit");
  const volCode = value("fuelunit");
  const codedDistance = distCode !== undefined ? DIST[distCode] : undefined;
  const codedVolume = volCode !== undefined ? VOL[volCode] : undefined;
  const labelled = labelledUnits(logHeader);
  const unitsConfident =
    codedDistance !== undefined &&
    codedVolume !== undefined &&
    (labelled.distance === undefined || labelled.distance === codedDistance) &&
    (labelled.volume === undefined || labelled.volume === codedVolume);
  const distanceUnit = codedDistance ?? labelled.distance ?? "km";
  const volumeUnit = codedVolume ?? labelled.volume ?? "L";
  const consumption = value("consumptionunit");
  const economyUnit = (consumption !== undefined ? ECON[consumption] : undefined) ?? defaultEconomyUnit(distanceUnit, volumeUnit);
  const tank = value("tank1type");
  const year = Number.parseInt(value("year") ?? "", 10);

  const vehicle: ImportedVehicle = {
    name: nonEmpty(value("name")) ?? null,
    fuelType: tank === "100" ? "gasoline" : tank === "200" ? "diesel" : "other",
    distanceUnit,
    volumeUnit,
    economyUnit,
    unitsConfident,
  };
  const make = nonEmpty(value("make"));
  const model = nonEmpty(value("model"));
  if (make) vehicle.make = make;
  if (model) vehicle.model = model;
  if (Number.isFinite(year) && year > 1885) vehicle.year = year;
  return vehicle;
}

export function parseFuelioCsv(text: string): ImportPreview {
  const sections = splitSections(tokenizeCsv(text));
  const preview: ImportPreview = {
    format: "fuelio",
    vehicle: readVehicle(sections),
    fuel: [],
    services: [],
    expenses: [],
    skipped: [],
    notices: emptyNotices(),
  };

  const log = sections.get("log");
  for (const row of log?.rows ?? []) {
    const dateIso = parseImportDate(cell(log!, row, "data"));
    if (dateIso === null) {
      preview.skipped.push({ line: row.line, reason: "date_unreadable" });
      continue;
    }
    const odometer = parseDecimal(cell(log!, row, "odo"));
    if (odometer === undefined || odometer <= 0) {
      preview.skipped.push({ line: row.line, reason: "odometer_missing" });
      continue;
    }
    const volume = parseDecimal(cell(log!, row, "fuel"));
    if (volume === undefined || volume <= 0) {
      preview.skipped.push({ line: row.line, reason: "volume_missing" });
      continue;
    }
    const full = cell(log!, row, "full")?.trim();
    if (full !== "0" && full !== "1") preview.notices.unknownFullFlag += 1;
    const amounts = completeFuelAmounts(volume, parseDecimal(cell(log!, row, "price")), parseDecimal(cell(log!, row, "volumeprice")));
    const note = nonEmpty(cell(log!, row, "notes"));
    preview.fuel.push({
      dateIso,
      odometer,
      volume,
      ...amounts,
      isFull: full === "1",
      missedBefore: cell(log!, row, "missed")?.trim() === "1",
      ...(note ? { note } : {}),
    });
  }

  const categories = new Map<string, string>();
  const categorySection = sections.get("costcategories");
  for (const row of categorySection?.rows ?? []) {
    const id = cell(categorySection!, row, "costtypeid")?.trim();
    const name = cell(categorySection!, row, "name")?.trim();
    if (id) categories.set(id, name ?? "");
  }

  const costs = sections.get("costs");
  for (const row of costs?.rows ?? []) {
    if (cell(costs!, row, "istemplate")?.trim() === "1") {
      preview.notices.templatesSkipped += 1;
      continue;
    }
    if (cell(costs!, row, "isincome")?.trim() === "1") {
      preview.notices.incomeSkipped += 1;
      continue;
    }
    const dateIso = parseImportDate(cell(costs!, row, "date"));
    if (dateIso === null) {
      preview.skipped.push({ line: row.line, reason: "date_unreadable" });
      continue;
    }
    const amount = parseDecimal(cell(costs!, row, "cost"));
    const typeId = cell(costs!, row, "costtypeid")?.trim() ?? "";
    const categoryName = categories.get(typeId) ?? "";
    const title = nonEmpty(cell(costs!, row, "costtitle"));
    const notes = nonEmpty(cell(costs!, row, "notes"));
    const odo = parseDecimal(cell(costs!, row, "odo"));
    const matchedService = matchServiceType(title ?? "") ?? matchServiceType(categoryName);
    const isService = SERVICE_CATEGORY_IDS.has(typeId) || (!(typeId in FIXED_EXPENSES) && matchedService !== null);

    if (isService) {
      preview.services.push({
        dateIso,
        ...(odo !== undefined && odo > 0 ? { odometer: odo } : {}),
        serviceTypeIds: [matchedService ?? "other"],
        ...(amount !== undefined && amount > 0 ? { cost: amount } : {}),
        ...(title ? { title } : categoryName ? { title: categoryName } : {}),
        ...(notes ? { note: notes } : {}),
      });
      continue;
    }
    if (amount === undefined) {
      preview.skipped.push({ line: row.line, reason: "amount_missing" });
      continue;
    }
    const category = FIXED_EXPENSES[typeId] ?? matchExpenseCategory(`${categoryName} ${title ?? ""}`);
    const note = [title, notes].filter(Boolean).join(" · ");
    preview.expenses.push({ dateIso, category, amount, ...(note ? { note } : {}) });
  }
  return preview;
}
