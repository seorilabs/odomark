import React, { useEffect } from "react";
import { AnchoredBanner, useAppBootstrap, type AdUnitIdInput, type AppBootstrapController } from "@seorilabs/app-mobile-kit";
import type { KeyValueStoragePort } from "@seorilabs/product-core";

/**
 * Production ad units come from the release build's environment. Expo inlines `EXPO_PUBLIC_*`
 * only in app source, not inside node_modules, so they must be read here and handed to the kit.
 * Development builds and builds without these values use Google's test units.
 */
const AD_UNIT_IDS: AdUnitIdInput = {
  android: {
    banner: process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
    rewarded: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID,
    appOpen: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_OPEN_ID,
  },
  ios: {
    banner: process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER_ID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID,
    rewarded: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID,
    appOpen: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_OPEN_ID,
  },
};

let suppressAppOpen: (() => void) | null = null;

/**
 * Call right before opening system UI (share sheet, file picker, permission prompt). Coming
 * back from it is part of what the person is doing, so it must not show an app-open ad.
 */
export function beforeSystemUi(): void {
  suppressAppOpen?.();
}

export interface PlatformBootstrap {
  ready: boolean;
  consent: AppBootstrapController["consent"];
  storage: KeyValueStoragePort;
  recordCoreTaskCompleted: AppBootstrapController["recordCoreTaskCompleted"];
  showRewardedUnlock: AppBootstrapController["showRewardedUnlock"];
  openPrivacyOptions: AppBootstrapController["openPrivacyOptions"];
  clearAllLocalData: () => Promise<void>;
}

export function usePlatformBootstrap(options: {
  appSlug: string;
  onHydrate: (storage: KeyValueStoragePort) => Promise<void>;
}): PlatformBootstrap {
  const controller = useAppBootstrap({ appSlug: options.appSlug, onHydrate: options.onHydrate, adUnitIds: AD_UNIT_IDS });
  const { suppressNextAppOpen } = controller;
  useEffect(() => {
    const suppress = () => suppressNextAppOpen();
    suppressAppOpen = suppress;
    return () => {
      if (suppressAppOpen === suppress) suppressAppOpen = null;
    };
  }, [suppressNextAppOpen]);
  return controller;
}

export function BannerSlot({ canRequestAds, backgroundColor, dividerColor }: { canRequestAds: boolean; backgroundColor: string; dividerColor: string }) {
  return <AnchoredBanner canRequestAds={canRequestAds} adUnitIds={AD_UNIT_IDS} backgroundColor={backgroundColor} dividerColor={dividerColor} />;
}
