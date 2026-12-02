import { createBackupEnvelope, parseBackupEnvelope } from "@seorilabs/app-core";
import { createEmptyGarage, type GarageState } from "./model.js";

export const APP_SLUG = "odomark";
export const GARAGE_STORAGE_KEY = "garage.v1";

export type GarageLoadResult = { ok: true; state: GarageState } | { ok: false; error: "corrupt" | "unsupported_version" | "wrong_app" };

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

/** Shape check for stored or restored data. Each record list must exist; settings are repaired. */
function toGarageState(value: unknown): GarageLoadResult {
  if (typeof value !== "object" || value === null) return { ok: false, error: "corrupt" };
  const candidate = value as Partial<GarageState> & { schemaVersion?: unknown };
  if (candidate.schemaVersion !== 1) return { ok: false, error: "unsupported_version" };
  const { vehicles, fuel, services, expenses, reminders } = candidate;
  if (![vehicles, fuel, services, expenses, reminders].every(isArray)) return { ok: false, error: "corrupt" };
  const settings = candidate.settings ?? createEmptyGarage().settings;
  return {
    ok: true,
    state: {
      schemaVersion: 1,
      vehicles: vehicles!,
      fuel: fuel!,
      services: services!,
      expenses: expenses!,
      reminders: reminders!,
      settings: {
        selectedVehicleId: typeof settings.selectedVehicleId === "string" ? settings.selectedVehicleId : null,
        lastManualBackupIso: typeof settings.lastManualBackupIso === "string" ? settings.lastManualBackupIso : null,
      },
    },
  };
}

export function serializeGarage(state: GarageState): string {
  return JSON.stringify(state);
}

/** `null` means nothing stored yet: a fresh, empty garage. */
export function deserializeGarage(raw: string | null): GarageLoadResult {
  if (raw === null) return { ok: true, state: createEmptyGarage() };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "corrupt" };
  }
  return toGarageState(parsed);
}

export function serializeGarageBackup(state: GarageState, nowMs: number): string {
  return JSON.stringify(createBackupEnvelope(APP_SLUG, state, nowMs), null, 2);
}

export function parseGarageBackup(json: string): GarageLoadResult {
  let payload: unknown;
  try {
    payload = parseBackupEnvelope<GarageState>(json, APP_SLUG).payload;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { ok: false, error: /slug|app/i.test(message) ? "wrong_app" : "corrupt" };
  }
  return toGarageState(payload);
}
