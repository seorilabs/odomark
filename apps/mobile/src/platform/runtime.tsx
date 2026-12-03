import React from "react";
import { AnchoredBanner, useAppBootstrap, type AppBootstrapController } from "@seorilabs/app-mobile-kit";
import type { KeyValueStoragePort } from "@seorilabs/product-core";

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
  return useAppBootstrap({ appSlug: options.appSlug, onHydrate: options.onHydrate });
}

export function BannerSlot({ canRequestAds, backgroundColor, dividerColor }: { canRequestAds: boolean; backgroundColor: string; dividerColor: string }) {
  return <AnchoredBanner canRequestAds={canRequestAds} backgroundColor={backgroundColor} dividerColor={dividerColor} />;
}
