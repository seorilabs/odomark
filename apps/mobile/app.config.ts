import type { ExpoConfig } from "expo/config";
import { createSeoriExpoPlugins } from "@seorilabs/expo-release-plugin";

const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || "Odomark";
const APP_SLUG = process.env.EXPO_PUBLIC_APP_SLUG || "odomark";
const ANDROID_PACKAGE = process.env.EXPO_PUBLIC_ANDROID_PACKAGE || "com.seorilabs.odomark";
const IOS_BUNDLE_ID = process.env.EXPO_PUBLIC_IOS_BUNDLE_ID || "com.seorilabs.odomark";
/** Racing green from the design tokens; the icon, adaptive icon and splash share it. */
const BRAND = "#1E5B45";

/**
 * The release tag is the only version source. The release build passes it as APP_VERSION_NAME
 * (Gradle step) or SEORI_RELEASE_VERSION (native prepare step); Settings shows this value.
 */
const APP_VERSION = process.env.APP_VERSION_NAME || process.env.SEORI_RELEASE_VERSION || "0.1.0";

const config: ExpoConfig = {
  name: APP_NAME,
  slug: APP_SLUG,
  version: APP_VERSION,
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  android: {
    package: ANDROID_PACKAGE,
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: BRAND,
    },
    // Android Auto Backup keeps the garage database when people move to a new phone.
    allowBackup: true,
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_COARSE_LOCATION",
      // Files go through the system picker and the app's own folders, so no shared storage access.
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
    ],
  },
  ios: {
    bundleIdentifier: IOS_BUNDLE_ID,
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSUserTrackingUsageDescription:
        "This identifier will be used to deliver more relevant ads and keep the app free.",
    },
  },
  plugins: [
    ...createSeoriExpoPlugins({
      splashBackgroundColor: BRAND,
      splashImage: "./assets/splash-icon.png",
      adMobAndroidAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID,
      adMobIosAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID,
    }),
    // Service reminders: monochrome status bar icon and the channel the app schedules on.
    ["expo-notifications", { icon: "./assets/notification-icon.png", color: BRAND, defaultChannel: "service-reminders" }],
  ],
  extra: {
    appSlug: APP_SLUG,
    privacyPolicyUrl:
      process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "https://www.seorilabs.com/en/apps/odomark/privacy/",
    supportEmail: "cs@seorilabs.com",
  },
};

export default config;
