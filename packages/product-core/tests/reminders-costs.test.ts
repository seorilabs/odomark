import { describe, expect, it } from "vitest";
import {
  addMonths,
  costPerDistance,
  daysBetween,
  estimateOdometer,
  evaluateReminder,
  monthlyCosts,
  planReminderNotifications,
  type ReminderRule,
} from "../src/index";
import { fill, garageWith, service, vehicle } from "./helpers";

const rule = (overrides: Partial<ReminderRule> = {}): ReminderRule => ({
  id: "r-oil",
  vehicleId: "car",
  serviceTypeId: "engine_oil",
  everyDistance: 8000,
  everyMonths: 6,
  enabled: true,
  notify: true,
  ...overrides,
});

describe("dates", () => {
  it("adds months with end-of-month clamping and counts days", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-20", 6)).toBe("2027-05-20");
    expect(daysBetween("2026-12-01", "2026-12-15")).toBe(14);
    expect(daysBetween("2026-12-15", "2026-12-01")).toBe(-14);
  });
});

describe("odometer estimate", () => {
  it("projects the latest reading with the 90-day daily rate", () => {
    const readings = [
      fill(10000, 30, { dateIso: "2026-09-01" }),
      fill(13000, 30, { dateIso: "2026-11-30" }),
    ];
    const estimate = estimateOdometer(readings, [], "2026-12-10");
    expect(estimate.latest).toEqual({ odometer: 13000, dateIso: "2026-11-30" });
    expect(estimate.ratePerDay).toBeCloseTo(3000 / 90, 6);
    expect(estimate.current).toBeCloseTo(13000 + (3000 / 90) * 10, 6);
  });

  it("does not estimate with fewer than two readings", () => {
    const estimate = estimateOdometer([fill(500, 30, { dateIso: "2026-11-01" })], [], "2026-12-01");
    expect(estimate.ratePerDay).toBeNull();
    expect(estimate.current).toBe(500);
  });
});

describe("reminder evaluation", () => {
  const odo = (current: number | null, ratePerDay: number | null) => ({ current, ratePerDay, latest: null });

  it("is never_done without a matching service", () => {
    expect(evaluateReminder(rule(), [], odo(10000, 30), "2026-12-02").status).toBe("never_done");
  });

  it("is ok, soon and overdue by distance or date, whichever comes first", () => {
    const last = [service("2026-11-20", 47600, ["engine_oil", "oil_filter"])];
    const ok = evaluateReminder(rule(), last, odo(48000, 20), "2026-12-02");
    expect(ok).toMatchObject({ status: "ok", dueOdometer: 55600, dueDateIso: "2027-05-20", remainingDistance: 7600 });
    expect(ok.estimatedDistanceDueIso).toBe("2027-12-17");
    expect(ok.nextDueIso).toBe("2027-05-20");
    expect(ok.primary).toBe("date");

    const soonByDistance = evaluateReminder(rule(), last, odo(54900, 20), "2026-12-02");
    expect(soonByDistance.status).toBe("soon");
    expect(soonByDistance.primary).toBe("distance");

    const soonByDate = evaluateReminder(rule(), last, odo(48000, 20), "2027-05-10");
    expect(soonByDate).toMatchObject({ status: "soon", remainingDays: 10 });

    const overdue = evaluateReminder(rule(), last, odo(56020, 20), "2026-12-02");
    expect(overdue).toMatchObject({ status: "overdue", remainingDistance: -420 });
    expect(overdue.progress).toBeGreaterThan(1);
  });

  it("uses only the date part when the last service has no odometer", () => {
    const last = [service("2026-06-01", undefined, ["engine_oil"])];
    const result = evaluateReminder(rule(), last, odo(50000, 20), "2026-12-02");
    expect(result.dueOdometer).toBeUndefined();
    expect(result).toMatchObject({ status: "overdue", dueDateIso: "2026-12-01", primary: "date" });
  });

  it("plans one 09:00 notification per future reminder and none for past ones", () => {
    const state = garageWith({
      services: [service("2026-11-20", 47600, ["engine_oil"]), service("2026-01-10", 30000, ["brake_fluid"])],
      reminders: [rule(), rule({ id: "r-brake", serviceTypeId: "brake_fluid", everyDistance: undefined, everyMonths: 6 }), rule({ id: "r-off", notify: false })],
      fuel: [fill(47000, 30, { dateIso: "2026-11-01" }), fill(48000, 30, { dateIso: "2026-12-01" })],
    });
    const plan = planReminderNotifications(state, "2026-12-02");
    expect(plan).toEqual([{ id: "car:r-oil", vehicleId: "car", ruleId: "r-oil", serviceTypeId: "engine_oil", fireOnIso: "2027-05-20", hour: 9 }]);
  });
});

describe("costs", () => {
  const state = garageWith({
    fuel: [
      fill(10000, 40, { dateIso: "2026-10-03", totalCost: 60 }),
      fill(10600, 40, { dateIso: "2026-11-02", totalCost: 64 }),
    ],
    services: [service("2026-11-20", 10900, ["brake_pads"], { cost: 240 })],
    expenses: [{ id: "e1", vehicleId: "car", dateIso: "2026-11-25", category: "insurance", amount: 92 }],
  });

  it("groups cost per month by fuel, service and other", () => {
    expect(monthlyCosts(state, "car")).toEqual([
      { month: "2026-10", fuel: 60, service: 0, other: 0 },
      { month: "2026-11", fuel: 64, service: 240, other: 92 },
    ]);
  });

  it("fills months without costs with zero rows so the chart keeps a steady time axis", () => {
    const gappy = garageWith({
      fuel: [
        fill(10000, 40, { dateIso: "2025-12-03", totalCost: 60 }),
        fill(10600, 40, { dateIso: "2026-03-02", totalCost: 64 }),
      ],
    });
    expect(monthlyCosts(gappy, "car").map((r) => [r.month, r.fuel])).toEqual([
      ["2025-12", 60],
      ["2026-01", 0],
      ["2026-02", 0],
      ["2026-03", 64],
    ]);
  });

  it("divides total cost by distance driven in the vehicle unit", () => {
    const result = costPerDistance(state, "car");
    expect(result).toEqual({ total: 456, distance: 900, perDistance: 456 / 900 });
    expect(costPerDistance(garageWith({ vehicles: [vehicle()] }), "car")).toBeNull();
  });
});
