import { tokenizeCsv, type CsvRow } from "../csv.js";
import { defaultEconomyUnit, type DistanceUnit, type FuelType, type VolumeUnit } from "../model.js";
import { matchServiceType } from "../service-types.js";
import { roundTo } from "../units.js";
import {
  completeFuelAmounts,
  emptyNotices,
  fuelTypeFromText,
  matchExpenseCategory,
  nonEmpty,
  parseBool,
  parseDecimal,
  parseImportDate,
  stripUnits,
  type ImportPreview,
  type ImportedService,
} from "./common.js";

/**
 * Drivvo CSV exports. Section markers stay in English whatever the app language, but column
 * headers are translated, so the leading columns are read by position and only trailing ones
 * (notes) by header keyword.
 *
 * - Android: one vehicle per file, `##Refuelling` / `##Expense` / `##Service`.
 * - Web: `#Vehicle` lists every vehicle, and each record row starts with a `Vehicle Name`
 *   column, so every position is shifted by one. Non-ASCII text is written as `%uXXXX`.
 */

type Kind = "refuel" | "expense" | "service" | "vehicle" | "ignored";

function markerKind(row: CsvRow): Kind | null {
  const first = row.fields[0]?.trim() ?? "";
  const match = /^#{1,2}\s*([^#].*)$/.exec(first);
  if (!match || row.fields.slice(1).some((f) => f.trim() !== "")) return null;
  const name = match[1]!.trim().toLowerCase();
  if (/^(refuell?ing|reabastecimento|reabastecimiento|abastecimento)/.test(name)) return "refuel";
  if (/^(expense|despesa|gasto)/.test(name)) return "expense";
  if (/^(service|servicio|serviço|servico)/.test(name)) return "service";
  if (/^vehicle/.test(name)) return "vehicle";
  return "ignored";
}

export function isDrivvoCsv(rows: CsvRow[]): boolean {
  return rows.some((row) => {
    const kind = markerKind(row);
    return kind === "refuel" || kind === "expense" || kind === "service";
  });
}

const NOTE_HEADERS = new Set(["notes", "note", "примечание", "notas", "notizen", "remarques", "uwagi", "note/remarks", "notlar", "catatan", "ghi chú"]);

interface Block {
  kind: Kind;
  header: string[];
  rows: CsvRow[];
}

function decodeEscapes(value: string): string {
  return value.includes("%u") ? value.replace(/%u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16))) : value;
}

function splitBlocks(rows: CsvRow[]): Block[] {
  const blocks: Block[] = [];
  let current: Block | null = null;
  for (const row of rows) {
    const kind = markerKind(row);
    if (kind !== null) {
      current = { kind, header: [], rows: [] };
      blocks.push(current);
      continue;
    }
    if (current === null) continue;
    const fields = row.fields.map(decodeEscapes);
    if (current.header.length === 0) {
      current.header = fields.map((f) => f.trim());
      continue;
    }
    current.rows.push({ line: row.line, fields });
  }
  return blocks;
}

function isWebLayout(blocks: Block[]): boolean {
  return blocks.some((b) => b.kind === "vehicle") || blocks.some((b) => /^vehicle name$/i.test(b.header[0] ?? ""));
}

/** Vehicle names in a web export, in file order. Android exports hold one unnamed vehicle. */
export function listDrivvoVehicles(text: string): string[] {
  const blocks = splitBlocks(tokenizeCsv(text));
  if (!isWebLayout(blocks)) return [];
  const names: string[] = [];
  for (const block of blocks) {
    if (block.kind === "ignored") continue;
    for (const row of block.rows) {
      const name = row.fields[0]?.trim();
      if (name && !names.includes(name)) names.push(name);
    }
  }
  return names;
}

export interface DrivvoOptions {
  /** Web exports only: which vehicle to read. Defaults to the first one listed. */
  vehicleName?: string;
}

export function parseDrivvoCsv(text: string, options: DrivvoOptions = {}): ImportPreview {
  const blocks = splitBlocks(tokenizeCsv(text));
  const web = isWebLayout(blocks);
  const o = web ? 1 : 0;
  const vehicleName = web ? (options.vehicleName ?? listDrivvoVehicles(text)[0] ?? null) : null;
  const mine = (row: CsvRow) => !web || row.fields[0]?.trim() === vehicleName;

  const refuelHeader = blocks.find((b) => b.kind === "refuel")?.header ?? blocks.find((b) => b.kind !== "vehicle" && b.header.length > 0)?.header ?? [];
  const odoHeader = (refuelHeader[o] ?? "").toLowerCase();
  const priceHeader = (refuelHeader[o + 3] ?? "").toLowerCase();
  const distanceUnit: DistanceUnit = /\((mi|миль)/.test(odoHeader) ? "mi" : "km";
  const volumeFromHeader: VolumeUnit | null = /\/\s*(l|л|lt|litro)\b/.test(priceHeader) ? "L" : /gal/.test(priceHeader) ? "galUS" : null;
  const volumeUnit: VolumeUnit = volumeFromHeader ?? "L";

  const preview: ImportPreview = {
    format: "drivvo",
    vehicle: {
      name: vehicleName,
      fuelType: "other",
      distanceUnit,
      volumeUnit,
      economyUnit: defaultEconomyUnit(distanceUnit, volumeUnit),
      unitsConfident: /\(/.test(odoHeader) && volumeFromHeader === "L",
    },
    fuel: [],
    services: [],
    expenses: [],
    skipped: [],
    notices: emptyNotices(),
  };
  let fuelType: FuelType | null = null;

  for (const block of blocks) {
    const notes = block.header.findIndex((h) => NOTE_HEADERS.has(stripUnits(h)));
    const noteOf = (row: CsvRow) => (notes >= 0 ? nonEmpty(row.fields[notes]) : undefined);
    const rows = block.rows.filter(mine);

    if (block.kind === "vehicle") {
      const row = rows[0];
      if (!row) continue;
      const make = nonEmpty(row.fields[3]);
      const model = nonEmpty(row.fields[4]);
      const year = Number.parseInt(row.fields[6] ?? "", 10);
      if (make) preview.vehicle.make = make;
      if (model) preview.vehicle.model = model;
      if (Number.isFinite(year) && year > 1885) preview.vehicle.year = year;
    } else if (block.kind === "refuel") {
      for (const row of rows) {
        const f = row.fields;
        const dateIso = parseImportDate(f[o + 1]);
        if (dateIso === null) {
          preview.skipped.push({ line: row.line, reason: "date_unreadable" });
          continue;
        }
        const odometer = parseDecimal(f[o]);
        if (odometer === undefined || odometer <= 0) {
          preview.skipped.push({ line: row.line, reason: "odometer_missing" });
          continue;
        }
        const volume = parseDecimal(f[o + 5]);
        if (volume === undefined || volume <= 0) {
          preview.skipped.push({ line: row.line, reason: "volume_missing" });
          continue;
        }
        fuelType = fuelType ?? fuelTypeFromText(f[o + 2]);
        const full = parseBool(f[o + 6]);
        if (full === undefined) preview.notices.unknownFullFlag += 1;
        const secondVolume = parseDecimal(f[o + 10]) ?? 0;
        const thirdVolume = /^third|^terc|^третье/i.test(block.header[o + 12] ?? "") ? (parseDecimal(f[o + 15]) ?? 0) : 0;
        if (secondVolume > 0 || thirdVolume > 0) preview.notices.secondaryFuelIgnored += 1;
        const note = noteOf(row);
        preview.fuel.push({
          dateIso,
          odometer,
          volume,
          ...completeFuelAmounts(volume, parseDecimal(f[o + 4]), parseDecimal(f[o + 3])),
          isFull: full ?? true,
          missedBefore: false,
          ...(note ? { note } : {}),
        });
      }
    } else if (block.kind === "expense") {
      for (const row of rows) {
        const f = row.fields;
        const dateIso = parseImportDate(f[o + 1]);
        if (dateIso === null) {
          preview.skipped.push({ line: row.line, reason: "date_unreadable" });
          continue;
        }
        const amount = parseDecimal(f[o + 2]);
        if (amount === undefined) {
          preview.skipped.push({ line: row.line, reason: "amount_missing" });
          continue;
        }
        const type = nonEmpty(f[o + 3]);
        const category = matchExpenseCategory(type);
        const note = [category === "other" ? type : undefined, noteOf(row)].filter(Boolean).join(" · ");
        preview.expenses.push({ dateIso, category, amount, ...(note ? { note } : {}) });
      }
    } else if (block.kind === "service") {
      const groups = new Map<string, { entry: ImportedService; titles: string[]; notes: string[]; cost: number }>();
      for (const row of rows) {
        const f = row.fields;
        const dateIso = parseImportDate(f[o + 1]);
        if (dateIso === null) {
          preview.skipped.push({ line: row.line, reason: "date_unreadable" });
          continue;
        }
        const odometer = parseDecimal(f[o]);
        const key = `${f[o + 1]?.trim()}|${odometer ?? ""}`;
        let group = groups.get(key);
        if (!group) {
          const shop = web ? nonEmpty(f[o + 4]) : undefined;
          group = {
            entry: {
              dateIso,
              ...(odometer !== undefined && odometer > 0 ? { odometer } : {}),
              serviceTypeIds: [],
              ...(shop ? { shop } : {}),
            },
            titles: [],
            notes: [],
            cost: 0,
          };
          groups.set(key, group);
        }
        const type = nonEmpty(f[o + 3]);
        const typeId = matchServiceType(type ?? "") ?? "other";
        if (!group.entry.serviceTypeIds.includes(typeId)) group.entry.serviceTypeIds.push(typeId);
        if (type && !group.titles.includes(type)) group.titles.push(type);
        const note = noteOf(row);
        if (note) group.notes.push(note);
        group.cost += parseDecimal(f[o + 2]) ?? 0;
      }
      for (const group of groups.values()) {
        const entry: ImportedService = { ...group.entry };
        if (group.cost > 0) entry.cost = roundTo(group.cost, 2);
        if (group.titles.length > 0) entry.title = group.titles.join(", ");
        if (group.notes.length > 0) entry.note = group.notes.join("\n");
        preview.services.push(entry);
      }
    }
  }
  preview.vehicle.fuelType = fuelType ?? "other";
  return preview;
}
