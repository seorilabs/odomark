import { useCallback, useMemo, useRef, useState } from "react";
import {
  createEmptyGarage,
  deserializeGarage,
  GARAGE_STORAGE_KEY,
  localIsoDate,
  serializeGarage,
  type GarageState,
  type KeyValueStoragePort,
} from "@seorilabs/product-core";

export type GarageStatus = "loading" | "ready" | "corrupt";

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function todayIso(): string {
  return localIsoDate(new Date());
}

export interface GarageStore {
  status: GarageStatus;
  state: GarageState;
  /** Load from storage. A damaged document is copied aside and never overwritten silently. */
  hydrate: (storage: KeyValueStoragePort) => Promise<void>;
  update: (change: (state: GarageState) => GarageState) => void;
  replace: (state: GarageState) => void;
  startFresh: () => void;
}

export function useGarage(): GarageStore {
  const [status, setStatus] = useState<GarageStatus>("loading");
  const [state, setState] = useState<GarageState>(createEmptyGarage);
  const storageRef = useRef<KeyValueStoragePort | null>(null);
  const stateRef = useRef(state);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  const persist = useCallback((next: GarageState) => {
    const storage = storageRef.current;
    if (!storage) return;
    const json = serializeGarage(next);
    writeQueue.current = writeQueue.current.then(() => storage.setString(GARAGE_STORAGE_KEY, json)).catch((error: unknown) => {
      console.warn("Odomark: saving failed", error);
    });
  }, []);

  const hydrate = useCallback(async (storage: KeyValueStoragePort) => {
    storageRef.current = storage;
    const raw = await storage.getString(GARAGE_STORAGE_KEY);
    const loaded = deserializeGarage(raw);
    if (loaded.ok) {
      stateRef.current = loaded.state;
      setState(loaded.state);
      setStatus("ready");
      return;
    }
    if (raw !== null) await storage.setString(`${GARAGE_STORAGE_KEY}.corrupt.${Date.now()}`, raw);
    setStatus("corrupt");
  }, []);

  const replace = useCallback(
    (next: GarageState) => {
      stateRef.current = next;
      setState(next);
      setStatus("ready");
      persist(next);
    },
    [persist],
  );

  const update = useCallback(
    (change: (state: GarageState) => GarageState) => {
      const next = change(stateRef.current);
      if (next === stateRef.current) return;
      replace(next);
    },
    [replace],
  );

  const startFresh = useCallback(() => replace(createEmptyGarage()), [replace]);

  return useMemo(() => ({ status, state, hydrate, update, replace, startFresh }), [status, state, hydrate, update, replace, startFresh]);
}
