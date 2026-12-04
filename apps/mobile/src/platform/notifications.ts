import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { PlannedNotification } from "@seorilabs/product-core";
import { beforeSystemUi } from "./runtime";

export type NotificationPermission = "granted" | "denied" | "undetermined";

const CHANNEL_ID = "service-reminders";

export interface ReminderNotificationText {
  channelName: string;
  title: (item: PlannedNotification) => string;
  body: (item: PlannedNotification) => string;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function ensureChannel(name: string): Promise<void> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name, importance: Notifications.AndroidImportance.DEFAULT });
  }
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted" ? "granted" : status === "denied" ? "denied" : "undetermined";
}

/** Shows the system prompt. Android 13+ needs the channel to exist before asking. */
export async function requestNotificationPermission(channelName: string): Promise<NotificationPermission> {
  await ensureChannel(channelName);
  beforeSystemUi();
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted" ? "granted" : status === "denied" ? "denied" : "undetermined";
}

function fireDate(item: PlannedNotification): Date {
  const [y, m, d] = item.fireOnIso.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, item.hour, 0, 0);
}

/** Replace every scheduled reminder with the given plan. Inexact delivery, no exact-alarm permission. */
export async function syncReminderNotifications(plan: PlannedNotification[], text: ReminderNotificationText): Promise<number> {
  if ((await getNotificationPermission()) !== "granted") return 0;
  await ensureChannel(text.channelName);
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = Date.now();
  let scheduled = 0;
  for (const item of plan) {
    const date = fireDate(item);
    if (date.getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: item.id,
      content: { title: text.title(item), body: text.body(item), data: { vehicleId: item.vehicleId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    });
    scheduled += 1;
  }
  return scheduled;
}

export async function cancelAllReminderNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
