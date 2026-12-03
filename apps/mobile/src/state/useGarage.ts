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
  /**
   * Apply a change and write it. Resolves false when the write fails; the screen then goes back to
   * the last saved state, so nothing is shown that would be gone after a restart.
   */
  update: (change: (state: GarageState) => GarageState) => Promise<boolean>;
}

export function useGarage(): GarageStore {
  const [status, setStatus] = useState<GarageStatus>("loading");
  const [state, setState] = useState<GarageState>(createEmptyGarage);
  const storageRef = useRef<KeyValueStoragePort | null>(null);
  const stateRef = useRef(state);
  const saved = useRef<{ state: GarageState; status: GarageStatus }>({ state, status: "loading" });
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());

  const hydrate = useCallback(async (storage: KeyValueStoragePort) => {
    if (storageRef.current) return;
    storageRef.current = storage;
    let raw: string | null;
    try {
      raw = await storage.getString(GARAGE_STORAGE_KEY);
    } catch (error: unknown) {
      // Never show an empty garage here: the next save would overwrite what is stored. The
      // recovery screen leaves the stored data alone until the person restores or starts over.
      console.warn("Odomark: reading saved data failed", error);
      saved.current = { state: stateRef.current, status: "corrupt" };
      setStatus("corrupt");
      return;
    }
    const loaded = deserializeGarage(raw);
    if (loaded.ok) {
      stateRef.current = loaded.state;
      saved.current = { state: loaded.state, status: "ready" };
      setState(loaded.state);
      setStatus("ready");
      return;
    }
    if (raw !== null) {
      try {
        // One copy, replaced on each open, so a damaged store does not grow every launch.
        await storage.setString(`${GARAGE_STORAGE_KEY}.corrupt`, raw);
      } catch (error: unknown) {
        console.warn("Odomark: keeping a copy of the damaged data failed", error);
      }
    }
    saved.current = { state: stateRef.current, status: "corrupt" };
    setStatus("corrupt");
  }, []);

  const replace = useCallback(async (next: GarageState): Promise<boolean> => {
    stateRef.current = next;
    setState(next);
    setStatus("ready");
    const storage = storageRef.current;
    const json = serializeGarage(next);
    // Writes run one after another so an older document never lands after a newer one.
    const write = writeQueue.current.then(() => {
      if (!storage) throw new Error("storage is not ready");
      return storage.setString(GARAGE_STORAGE_KEY, json);
    });
    writeQueue.current = write.catch(() => undefined);
    try {
      await write;
      saved.current = { state: next, status: "ready" };
      return true;
    } catch (error: unknown) {
      console.warn("Odomark: saving failed", error);
      if (stateRef.current === next) {
        stateRef.current = saved.current.state;
        setState(saved.current.state);
        setStatus(saved.current.status);
      }
      return false;
    }
  }, []);

  const update = useCallback(
    async (change: (state: GarageState) => GarageState): Promise<boolean> => {
      const next = change(stateRef.current);
      if (next === stateRef.current) return true;
      return replace(next);
    },
    [replace],
  );

  return useMemo(() => ({ status, state, hydrate, update }), [status, state, hydrate, update]);
}
