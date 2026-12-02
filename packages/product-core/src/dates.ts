import type { IsoDate } from "./model.js";

const MS_PER_DAY = 86_400_000;

function toUtcMs(iso: IsoDate): number {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

function fromUtcMs(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return fromUtcMs(toUtcMs(value)) === value;
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  return fromUtcMs(toUtcMs(iso) + Math.round(days) * MS_PER_DAY);
}

/** Calendar month arithmetic that clamps to the last day of shorter months. */
export function addMonths(iso: IsoDate, months: number): IsoDate {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const totalMonths = (y ?? 1970) * 12 + ((m ?? 1) - 1) + months;
  const year = Math.floor(totalMonths / 12);
  const month = totalMonths - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return fromUtcMs(Date.UTC(year, month, Math.min(d ?? 1, lastDay)));
}

export function monthKey(iso: IsoDate): string {
  return iso.slice(0, 7);
}

/** Local calendar date of a timestamp, for callers that own the clock. */
export function localIsoDate(date: Date): IsoDate {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
