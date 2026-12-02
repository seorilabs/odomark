import { addDays, addMonths, daysBetween } from "./dates.js";
import type { GarageState, IsoDate, ReminderRule, ServiceEntry } from "./model.js";
import { estimateOdometer, type OdometerEstimate } from "./odometer.js";

export type ReminderStatus = "ok" | "soon" | "overdue" | "never_done";

export interface ReminderEvaluation {
  rule: ReminderRule;
  status: ReminderStatus;
  lastDone: { dateIso: IsoDate; odometer?: number } | null;
  dueOdometer?: number;
  dueDateIso?: IsoDate;
  remainingDistance?: number;
  remainingDays?: number;
  /** When the distance limit is expected to be reached at the current daily rate. */
  estimatedDistanceDueIso?: IsoDate;
  /** The earlier of the date limit and the estimated distance date. */
  nextDueIso?: IsoDate;
  /** Which limit comes first. */
  primary: "distance" | "date" | null;
  /** Share of the interval used, by whichever limit is further along. Above 1 is overdue. */
  progress: number;
}

const SOON_DAYS = 14;
const SOON_SHARE = 0.1;

export function lastServiceFor(serviceTypeId: string, services: ServiceEntry[]): ServiceEntry | null {
  let best: ServiceEntry | null = null;
  for (const s of services) {
    if (!s.serviceTypeIds.includes(serviceTypeId)) continue;
    if (
      best === null ||
      s.dateIso > best.dateIso ||
      (s.dateIso === best.dateIso && (s.odometer ?? 0) > (best.odometer ?? 0))
    ) {
      best = s;
    }
  }
  return best;
}

/** `services` must already be filtered to the rule's vehicle. */
export function evaluateReminder(
  rule: ReminderRule,
  services: ServiceEntry[],
  odometer: Pick<OdometerEstimate, "current" | "ratePerDay">,
  todayIso: IsoDate,
): ReminderEvaluation {
  const last = lastServiceFor(rule.serviceTypeId, services);
  const base: ReminderEvaluation = { rule, status: "never_done", lastDone: null, primary: null, progress: 0 };
  if (last === null) {
    return base;
  }
  const result: ReminderEvaluation = {
    ...base,
    lastDone: last.odometer === undefined ? { dateIso: last.dateIso } : { dateIso: last.dateIso, odometer: last.odometer },
  };

  let distanceProgress: number | null = null;
  let distanceSoon = false;
  if (rule.everyDistance !== undefined && rule.everyDistance > 0 && last.odometer !== undefined) {
    result.dueOdometer = last.odometer + rule.everyDistance;
    if (odometer.current !== null) {
      const remaining = result.dueOdometer - odometer.current;
      result.remainingDistance = Math.round(remaining);
      distanceProgress = (odometer.current - last.odometer) / rule.everyDistance;
      distanceSoon = remaining <= rule.everyDistance * SOON_SHARE;
      if (odometer.ratePerDay !== null && odometer.ratePerDay > 0) {
        result.estimatedDistanceDueIso = addDays(todayIso, Math.max(0, remaining) / odometer.ratePerDay);
      }
    }
  }

  let dateProgress: number | null = null;
  let dateSoon = false;
  if (rule.everyMonths !== undefined && rule.everyMonths > 0) {
    result.dueDateIso = addMonths(last.dateIso, rule.everyMonths);
    result.remainingDays = daysBetween(todayIso, result.dueDateIso);
    const total = daysBetween(last.dateIso, result.dueDateIso);
    dateProgress = total > 0 ? daysBetween(last.dateIso, todayIso) / total : 1;
    dateSoon = result.remainingDays <= SOON_DAYS;
  }

  if (distanceProgress === null && dateProgress === null) {
    return { ...result, status: "never_done" };
  }

  result.progress = Math.max(distanceProgress ?? 0, dateProgress ?? 0);
  const overdue =
    (result.remainingDistance !== undefined && result.remainingDistance <= 0) ||
    (result.remainingDays !== undefined && result.remainingDays < 0);
  result.status = overdue ? "overdue" : distanceSoon || dateSoon ? "soon" : "ok";

  const candidates: { kind: "distance" | "date"; iso: IsoDate }[] = [];
  if (result.estimatedDistanceDueIso !== undefined) candidates.push({ kind: "distance", iso: result.estimatedDistanceDueIso });
  if (result.dueDateIso !== undefined) candidates.push({ kind: "date", iso: result.dueDateIso });
  candidates.sort((a, b) => a.iso.localeCompare(b.iso));
  const first = candidates[0];
  if (first) {
    result.nextDueIso = first.iso;
    result.primary = first.kind;
  } else {
    result.primary = distanceProgress !== null ? "distance" : "date";
  }
  return result;
}

export function evaluateVehicleReminders(state: GarageState, vehicleId: string, todayIso: IsoDate): ReminderEvaluation[] {
  const fuel = state.fuel.filter((f) => f.vehicleId === vehicleId);
  const services = state.services.filter((s) => s.vehicleId === vehicleId);
  const odometer = estimateOdometer(fuel, services, todayIso);
  const order: Record<ReminderStatus, number> = { overdue: 0, soon: 1, ok: 2, never_done: 3 };
  return state.reminders
    .filter((r) => r.vehicleId === vehicleId && r.enabled)
    .map((r) => evaluateReminder(r, services, odometer, todayIso))
    .sort(
      (a, b) =>
        order[a.status] - order[b.status] ||
        (a.nextDueIso ?? "9999").localeCompare(b.nextDueIso ?? "9999") ||
        b.progress - a.progress,
    );
}

export interface PlannedNotification {
  /** Stable per vehicle and rule, so a reschedule replaces the old one. */
  id: string;
  vehicleId: string;
  ruleId: string;
  serviceTypeId: string;
  fireOnIso: IsoDate;
  hour: number;
}

export const NOTIFICATION_HOUR = 9;

/** One local notification per enabled, notifying rule whose next due date is after today. */
export function planReminderNotifications(state: GarageState, todayIso: IsoDate): PlannedNotification[] {
  const plan: PlannedNotification[] = [];
  for (const vehicle of state.vehicles) {
    if (vehicle.archived) continue;
    for (const evaluation of evaluateVehicleReminders(state, vehicle.id, todayIso)) {
      const { rule } = evaluation;
      if (!rule.notify || evaluation.status === "overdue" || evaluation.nextDueIso === undefined) continue;
      if (evaluation.nextDueIso <= todayIso) continue;
      plan.push({
        id: `${vehicle.id}:${rule.id}`,
        vehicleId: vehicle.id,
        ruleId: rule.id,
        serviceTypeId: rule.serviceTypeId,
        fireOnIso: evaluation.nextDueIso,
        hour: NOTIFICATION_HOUR,
      });
    }
  }
  return plan;
}
