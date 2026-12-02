import type { PlannedNotification } from "@seorilabs/product-core";

/**
 * RN Web review runtime: nothing is delivered. The latest plan is kept on
 * `window.__odomarkNotifications` so browser tests can check what would be scheduled.
 * `?notify=denied` simulates a refused permission.
 */

export type NotificationPermission = "granted" | "denied" | "undetermined";

export interface ReminderNotificationText {
  channelName: string;
  title: (item: PlannedNotification) => string;
  body: (item: PlannedNotification) => string;
}

declare global {
  interface Window {
    __odomarkNotifications?: { id: string; fireOnIso: string; hour: number; title: string; body: string }[];
    __odomarkNotificationPermission?: NotificationPermission;
  }
}

function denied(): boolean {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("notify") === "denied";
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined") return "undetermined";
  return window.__odomarkNotificationPermission ?? "undetermined";
}

export async function requestNotificationPermission(_channelName: string): Promise<NotificationPermission> {
  const result: NotificationPermission = denied() ? "denied" : "granted";
  if (typeof window !== "undefined") window.__odomarkNotificationPermission = result;
  return result;
}

export async function syncReminderNotifications(plan: PlannedNotification[], text: ReminderNotificationText): Promise<number> {
  if ((await getNotificationPermission()) !== "granted") return 0;
  const items = plan.map((p) => ({ id: p.id, fireOnIso: p.fireOnIso, hour: p.hour, title: text.title(p), body: text.body(p) }));
  if (typeof window !== "undefined") window.__odomarkNotifications = items;
  return items.length;
}

export async function cancelAllReminderNotifications(): Promise<void> {
  if (typeof window !== "undefined") window.__odomarkNotifications = [];
}
