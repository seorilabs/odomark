import { tokenizeCsv } from "../csv";
import { defaultEconomyUnit, type DistanceUnit, type VolumeUnit } from "../model";
import { roundTo } from "../units";
import {
  completeFuelAmounts,
  emptyNotices,
  nonEmpty,
  parseBool,
  parseDecimal,
  parseImportDate,
  type DateOrder,
  type ImportPreview,
} from "./common";

/** Column-mapped fill-up import for any CSV with a header row. */
export interface GenericMapping {
  preset: "fuelly" | "lubelogger" | null;
  date: number | null;
  odometer?: number;
  volume?: number;
  totalCost?: number;
  unitPrice?: number;
  full?: number;
  /** The mapped column says "partial" rather than "full" (Fuelly `partial_fuelup`). */
  fullInverted?: boolean;
  missed?: number;
  note?: number;
  dateOrder: DateOrder;
  decimal: "." | ",";
}

export function readGenericCsv(text: string): { headers: string[]; rows: { line: number; fields: string[] }[] } {
  const [header, ...rows] = tokenizeCsv(text);
  return { headers: header?.fields.map((h) => h.trim()) ?? [], rows };
}

function find(headers: string[], ...patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const index = headers.findIndex((h) => pattern.test(h.toLowerCase()));
    if (index >= 0) return index;
  }
  return undefined;
}

function compact(mapping: GenericMapping): GenericMapping {
  return Object.fromEntries(Object.entries(mapping).filter(([, v]) => v !== undefined)) as unknown as GenericMapping;
}

/**
 * The order of day, month and year in a date column. ISO dates are year first. Otherwise a part
 * above 12 must be the day; when every date fits both ways, `ambiguous` (the person's region) wins.
 */
export function guessDateOrder(values: (string | undefined)[], ambiguous: DateOrder): DateOrder {
  let dayFirst = false;
  let monthFirst = false;
  let other = false;
  for (const raw of values) {
    const text = raw?.trim() ?? "";
    if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(text)) continue;
    const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(text);
    if (!m) continue;
    other = true;
    if (Number(m[1]) > 12) dayFirst = true;
    if (Number(m[2]) > 12) monthFirst = true;
  }
  if (!other) return "ymd";
  if (dayFirst !== monthFirst) return dayFirst ? "dmy" : "mdy";
  return ambiguous;
}

/**
 * Guess the column mapping from the headings. Give the data rows and the person's usual date order
 * so the date order is read from the file rather than assumed.
 */
export function suggestGenericMapping(headers: string[], rows?: { fields: string[] }[], ambiguousDateOrder: DateOrder = "dmy"): GenericMapping {
  const mapping = suggestColumns(headers);
  if (!rows || mapping.date === null) return mapping;
  const column = mapping.date;
  return { ...mapping, dateOrder: guessDateOrder(rows.slice(0, 200).map((r) => r.fields[column]), ambiguousDateOrder) };
}

function suggestColumns(headers: string[]): GenericMapping {
  const lower = headers.map((h) => h.toLowerCase().trim());
  const exact = (name: string) => {
    const i = lower.indexOf(name);
    return i >= 0 ? i : undefined;
  };
  if (exact("fuelup_date") !== undefined) {
    return compact({
      preset: "fuelly",
      date: exact("fuelup_date") ?? null,
      odometer: exact("odometer"),
      volume: exact("litres") ?? exact("liters") ?? exact("gallons"),
      full: exact("partial_fuelup"),
      fullInverted: exact("partial_fuelup") !== undefined ? true : undefined,
      unitPrice: exact("price"),
      missed: exact("missed_fuelup"),
      note: exact("notes"),
      dateOrder: "ymd",
      decimal: ".",
    });
  }
  if (exact("fuelconsumed") !== undefined && exact("isfilltofull") !== undefined) {
    return compact({
      preset: "lubelogger",
      date: exact("date") ?? null,
      odometer: exact("odometer"),
      volume: exact("fuelconsumed"),
      totalCost: exact("cost"),
      full: exact("isfilltofull"),
      missed: exact("missedfuelup"),
      note: exact("notes"),
      dateOrder: "ymd",
      decimal: ".",
    });
  }
  return compact({
    preset: null,
    date: find(headers, /date|datum|fecha|data|дата|日付|날짜/) ?? null,
    odometer: find(headers, /odo|mileage|kilomet|\bkm\b|miles|пробег|одометр/),
    volume: find(headers, /lit(re|er)s?|volume|gallon|quantity|qty|объем/, /fuel/),
    totalCost: find(headers, /total|amount|cost|стоимость/),
    unitPrice: find(headers, /price|цена/),
    full: find(headers, /full|полный/),
    missed: find(headers, /missed|skip/),
    note: find(headers, /note|comment|memo|примеч/),
    dateOrder: "ymd",
    decimal: ".",
  });
}

export function parseGenericCsv(text: string, mapping: GenericMapping): ImportPreview {
  const { headers, rows } = readGenericCsv(text);
  const volumeHeader = mapping.volume !== undefined ? (headers[mapping.volume] ?? "").toLowerCase() : "";
  const odoHeader = mapping.odometer !== undefined ? (headers[mapping.odometer] ?? "").toLowerCase() : "";
  const volumeUnit: VolumeUnit = /gal/.test(volumeHeader) ? "galUS" : "L";
  const distanceUnit: DistanceUnit = /\bmi\b|mile/.test(odoHeader) ? "mi" : "km";
  const preview: ImportPreview = {
    format: "generic",
    vehicle: { name: null, fuelType: "other", distanceUnit, volumeUnit, economyUnit: defaultEconomyUnit(distanceUnit, volumeUnit), unitsConfident: false },
    fuel: [],
    services: [],
    expenses: [],
    skipped: [],
    notices: emptyNotices(),
  };
  const at = (fields: string[], index: number | undefined) => (index === undefined ? undefined : fields[index]);
  const num = (fields: string[], index: number | undefined) => parseDecimal(at(fields, index), mapping.decimal);

  for (const row of rows) {
    const dateIso = mapping.date === null ? null : parseImportDate(at(row.fields, mapping.date), mapping.dateOrder);
    if (dateIso === null) {
      preview.skipped.push({ line: row.line, reason: "date_unreadable" });
      continue;
    }
    const odometer = num(row.fields, mapping.odometer);
    if (odometer === undefined || odometer <= 0) {
      preview.skipped.push({ line: row.line, reason: "odometer_missing" });
      continue;
    }
    const totalCost = num(row.fields, mapping.totalCost);
    const unitPrice = num(row.fields, mapping.unitPrice);
    let volume = num(row.fields, mapping.volume);
    if (volume === undefined && totalCost !== undefined && unitPrice !== undefined && unitPrice > 0) {
      volume = roundTo(totalCost / unitPrice, 3);
    }
    if (volume === undefined || volume <= 0) {
      preview.skipped.push({ line: row.line, reason: "volume_missing" });
      continue;
    }
    const fullValue = parseBool(at(row.fields, mapping.full));
    const isFull = fullValue === undefined ? true : mapping.fullInverted ? !fullValue : fullValue;
    const note = nonEmpty(at(row.fields, mapping.note));
    preview.fuel.push({
      dateIso,
      odometer,
      volume,
      ...completeFuelAmounts(volume, totalCost, unitPrice),
      isFull,
      missedBefore: parseBool(at(row.fields, mapping.missed)) ?? false,
      ...(note ? { note } : {}),
    });
  }
  return preview;
}
