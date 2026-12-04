import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  AdFrequencyGuard,
  createInitialAdFrequencyState,
  type AdConsentState,
  type AdShowResult,
  type KeyValueStoragePort,
} from "@seorilabs/product-core";

/**
 * RN Web review runtime only (never shipped). Storage is localStorage, ads are a labelled slot,
 * and every ad decision is recorded on `window.__odomarkAds` so browser tests can assert the
 * frequency guard. `?rewarded=fail` simulates a rewarded ad that does not load.
 */

const PREFIX = "odomark.web.kv.";

type AdEvent = { placement: string; kind: "interstitial" | "rewarded"; result: AdShowResult; atMs: number };

declare global {
  interface Window {
    __odomarkAds?: AdEvent[];
  }
}

class WebLocalStorage implements KeyValueStoragePort {
  async getString(key: string): Promise<string | null> {
    return globalThis.localStorage?.getItem(PREFIX + key) ?? null;
  }
  async setString(key: string, value: string): Promise<void> {
    globalThis.localStorage?.setItem(PREFIX + key, value);
  }
  async deleteKey(key: string): Promise<void> {
    globalThis.localStorage?.removeItem(PREFIX + key);
  }
  async clearAll(): Promise<void> {
    const store = globalThis.localStorage;
    if (!store) return;
    const keys: string[] = [];
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    for (const key of keys) store.removeItem(key);
  }
}

function param(name: string): string | null {
  return typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(name);
}

function record(event: Omit<AdEvent, "atMs">): void {
  if (typeof window === "undefined") return;
  window.__odomarkAds = [...(window.__odomarkAds ?? []), { ...event, atMs: Date.now() }];
}

/** Web has no app-open ads, so there is nothing to suppress around system UI. */
export function beforeSystemUi(): void {}

export interface PlatformBootstrap {
  ready: boolean;
  consent: AdConsentState;
  storage: KeyValueStoragePort;
  recordCoreTaskCompleted: (placement?: string) => Promise<AdShowResult | undefined>;
  showRewardedUnlock: (placement?: string) => Promise<AdShowResult | undefined>;
  openPrivacyOptions: () => Promise<AdConsentState>;
  clearAllLocalData: () => Promise<void>;
}

const GUARD_KEY = "seori.meta.ad_frequency_state";

export function usePlatformBootstrap(options: {
  appSlug: string;
  onHydrate: (storage: KeyValueStoragePort) => Promise<void>;
}): PlatformBootstrap {
  const storage = useRef(new WebLocalStorage()).current;
  const guard = useRef<AdFrequencyGuard | null>(null);
  const onHydrate = useRef(options.onHydrate);
  onHydrate.current = options.onHydrate;
  const [ready, setReady] = useState(false);
  const consent = useRef<AdConsentState>({ canRequestAds: param("consent") !== "0", isPrivacyOptionsRequired: param("consent") === "eea" }).current;

  useEffect(() => {
    let active = true;
    void (async () => {
      const now = Date.now();
      const raw = await storage.getString(GUARD_KEY);
      try {
        guard.current = new AdFrequencyGuard(raw ? JSON.parse(raw) : createInitialAdFrequencyState(now));
        if (raw) guard.current.startNewSession(now);
      } catch {
        guard.current = new AdFrequencyGuard(createInitialAdFrequencyState(now));
      }
      try {
        // A full disk must not keep the app from opening; the guard state is only a cap on ads.
        await storage.setString(GUARD_KEY, JSON.stringify(guard.current.getState()));
      } catch (error: unknown) {
        console.warn("Odomark: saving the ad state failed", error);
      }
      try {
        await onHydrate.current(storage);
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [storage]);

  const persist = useCallback(async () => {
    if (!guard.current) return;
    try {
      await storage.setString(GUARD_KEY, JSON.stringify(guard.current.getState()));
    } catch (error: unknown) {
      console.warn("Odomark: saving the ad state failed", error);
    }
  }, [storage]);

  const recordCoreTaskCompleted = useCallback(
    async (placement = "interstitial_task_complete") => {
      const g = guard.current;
      if (!g) return undefined;
      g.recordCoreAction();
      const result = g.canShowInterstitial(Date.now(), consent.canRequestAds);
      if (result.shown) g.recordInterstitialShown(Date.now());
      record({ placement, kind: "interstitial", result });
      await persist();
      return result;
    },
    [consent.canRequestAds, persist],
  );

  const showRewardedUnlock = useCallback(
    async (placement = "rewarded_unlock") => {
      const g = guard.current;
      if (!g) return undefined;
      let result = g.canShowRewarded(consent.canRequestAds);
      if (result.shown && param("rewarded") === "fail") result = { shown: false, rewarded: false, reason: "not_loaded" };
      else if (result.shown) {
        g.recordRewardedCompleted(Date.now());
        result = { shown: true, rewarded: true };
      }
      record({ placement, kind: "rewarded", result });
      await persist();
      return result;
    },
    [consent.canRequestAds, persist],
  );

  const openPrivacyOptions = useCallback(async () => consent, [consent]);
  const clearAllLocalData = useCallback(() => storage.clearAll(), [storage]);

  return { ready, consent, storage, recordCoreTaskCompleted, showRewardedUnlock, openPrivacyOptions, clearAllLocalData };
}

export function BannerSlot({ canRequestAds, backgroundColor, dividerColor }: { canRequestAds: boolean; backgroundColor: string; dividerColor: string }) {
  if (!canRequestAds || param("hideDevBanner") === "1") return null;
  return (
    <View testID="dev-ad-banner-slot" style={[styles.slot, { backgroundColor, borderTopColor: dividerColor }]}>
      <Text style={[styles.label, { color: dividerColor === "#2E3439" ? "#A3A8AD" : "#5F6468" }]}>Adaptive banner (test slot)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { minHeight: 56, borderTopWidth: 1, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 11, fontWeight: "600", letterSpacing: 0.3 },
});
