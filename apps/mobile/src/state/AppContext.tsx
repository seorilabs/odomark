import { createContext, useContext } from "react";
import type { GarageState, SupportedLocale, Vehicle } from "@seorilabs/product-core";
import type { PlatformBootstrap } from "../platform/runtime";
import type { NotificationPermission } from "../platform/notifications";
import type { Formatter, Translate } from "./format";
import type { GarageStore } from "./useGarage";

export type SheetRequest =
  | { kind: "vehicle"; vehicleId?: string }
  | { kind: "fuel"; entryId?: string }
  | { kind: "service"; entryId?: string; serviceTypeId?: string }
  | { kind: "expense"; entryId?: string }
  | { kind: "reminder"; ruleId?: string; serviceTypeId?: string }
  | { kind: "import" }
  | { kind: "add" };

export type TabKey = "garage" | "history" | "stats" | "settings";

export interface AppApi {
  t: Translate;
  fmt: Formatter;
  locale: SupportedLocale;
  today: string;
  garage: GarageStore;
  state: GarageState;
  /** The selected vehicle, or null before the first one is added. */
  vehicle: Vehicle | null;
  platform: PlatformBootstrap;
  /**
   * Apply and write a change. Resolves false only when the write failed and the person chose not
   * to try again; the screen then shows the last saved state.
   */
  save: (change: (state: GarageState) => GarageState) => Promise<boolean>;
  openSheet: (request: SheetRequest) => void;
  closeSheet: () => void;
  /** Close the sheet, confirm with a toast, then let the ad guard decide on an interstitial. */
  afterSave: (message: string) => void;
  setTab: (tab: TabKey) => void;
  ensureNotificationPermission: () => Promise<NotificationPermission>;
}

export const AppContext = createContext<AppApi | null>(null);

export function useApp(): AppApi {
  const api = useContext(AppContext);
  if (!api) throw new Error("useApp outside AppContext");
  return api;
}
