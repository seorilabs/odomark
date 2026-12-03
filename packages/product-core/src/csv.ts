export interface CsvRow {
  /** 1-based physical line where the row starts. */
  line: number;
  fields: string[];
}

export type CsvDelimiter = "," | ";" | "\t";

/** Pick the delimiter from the first line that is not a `#` section marker. */
export function detectDelimiter(text: string): CsvDelimiter {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^﻿/, "").trim();
    if (line === "" || /^"?#/.test(line)) continue;
    // Marks inside quoted text such as "Name, Full" are part of a field, not separators.
    const outside = line.replace(/"(?:[^"]|"")*"/g, "");
    const counts: [CsvDelimiter, number][] = [
      [",", (outside.match(/,/g) ?? []).length],
      [";", (outside.match(/;/g) ?? []).length],
      ["\t", (outside.match(/\t/g) ?? []).length],
    ];
    counts.sort((a, b) => b[1] - a[1]);
    const best = counts[0];
    return best && best[1] > 0 ? best[0] : ",";
  }
  return ",";
}

/**
 * Tolerant RFC 4180 tokenizer. Beyond the standard it keeps text that follows a closing quote
 * (Drivvo writes `"Filled tank completely" 2`), strips a BOM, accepts CRLF and drops blank lines.
 */
export function tokenizeCsv(text: string, delimiter: CsvDelimiter = detectDelimiter(text)): CsvRow[] {
  const src = text.replace(/^﻿/, "");
  const rows: CsvRow[] = [];
  let fields: string[] = [];
  let field = "";
  let inQuotes = false;
  let line = 1;
  let rowStart = 1;
  let rowHasContent = false;

  const endField = () => {
    fields.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    if (rowHasContent || fields.some((f) => f !== "")) {
      rows.push({ line: rowStart, fields });
    }
    fields = [];
    rowHasContent = false;
  };

  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") line += 1;
        if (ch !== "\r") field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      rowHasContent = true;
    } else if (ch === delimiter) {
      rowHasContent = true;
      endField();
    } else if (ch === "\n") {
      endRow();
      line += 1;
      rowStart = line;
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field !== "" || fields.length > 0) {
    endRow();
  }
  return rows;
}

export function escapeCsvField(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsvLine(values: (string | number | undefined | null)[]): string {
  return values.map((v) => (v === undefined || v === null ? "" : escapeCsvField(String(v)))).join(",");
}
