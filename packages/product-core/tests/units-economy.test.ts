import { describe, expect, it } from "vitest";
import {
  averageEconomy,
  computeSegments,
  convertDistance,
  convertVolume,
  economyValue,
  resolveFuelAmounts,
  validateFillUp,
} from "../src/index";
import { fill, vehicle } from "./helpers";

describe("units", () => {
  it("round-trips distance and volume within 0.01%", () => {
    const km = convertDistance(123456.7, "mi", "km");
    expect(km).toBeCloseTo(198684.3, 1);
    expect(convertDistance(km, "km", "mi")).toBeCloseTo(123456.7, 6);
    for (const unit of ["galUS", "galUK"] as const) {
      const liters = convertVolume(41.5, unit, "L");
      expect(Math.abs(convertVolume(liters, "L", unit) - 41.5) / 41.5).toBeLessThan(0.0001);
    }
    expect(convertVolume(1, "galUS", "L")).toBeCloseTo(3.785411784, 9);
    expect(convertVolume(1, "galUK", "L")).toBeCloseTo(4.54609, 9);
  });

  it("expresses economy in every unit from km and liters", () => {
    expect(economyValue(500, 32, "L/100km")).toBeCloseTo(6.4, 6);
    expect(economyValue(500, 32, "km/L")).toBeCloseTo(15.625, 6);
    expect(economyValue(500, 32, "mpgUS")).toBeCloseTo(36.75, 2);
    expect(economyValue(500, 32, "mpgUK")).toBeCloseTo(44.14, 2);
  });
});

describe("full-to-full economy", () => {
  it("adds partial fills into the next full segment and skips the first full fill", () => {
    const entries = [
      fill(1000, 40),
      fill(1300, 10, { isFull: false }),
      fill(1600, 30),
      fill(2100, 32),
    ];
    const segments = computeSegments(entries, vehicle());
    expect(segments).toHaveLength(2);
    expect(segments[0]).toMatchObject({ endEntryId: "f-1600", distanceKm: 600, liters: 40 });
    expect(segments[1]).toMatchObject({ endEntryId: "f-2100", distanceKm: 500, liters: 32 });
    const avg = averageEconomy(segments);
    expect(avg).toEqual({ distanceKm: 1100, liters: 72 });
  });

  it("drops segments that contain a missed fill-up or a backwards odometer", () => {
    const entries = [
      fill(1000, 40),
      fill(1500, 30, { missedBefore: true }),
      fill(2000, 31),
      fill(2000, 5, { id: "same-odo" }),
    ];
    const segments = computeSegments(entries, vehicle());
    expect(segments.map((s) => s.endEntryId)).toEqual(["f-2000"]);
  });

  it("sorts by odometer regardless of input order and converts miles and gallons", () => {
    const car = vehicle({ distanceUnit: "mi", volumeUnit: "galUS" });
    const segments = computeSegments([fill(200, 10), fill(100, 9)], car);
    expect(segments).toHaveLength(1);
    expect(segments[0]!.distanceKm).toBeCloseTo(160.9344, 4);
    expect(segments[0]!.liters).toBeCloseTo(37.85411784, 6);
  });

  it("returns null average when there are no valid segments", () => {
    expect(averageEconomy([])).toBeNull();
  });
});

describe("fill-up input", () => {
  it("derives the missing value from any two of volume, total and unit price", () => {
    expect(resolveFuelAmounts({ volume: 38.2, totalCost: 61.12 })).toEqual({ volume: 38.2, totalCost: 61.12, unitPrice: 1.6 });
    expect(resolveFuelAmounts({ totalCost: 50, unitPrice: 2 })).toEqual({ volume: 25, totalCost: 50, unitPrice: 2 });
    expect(resolveFuelAmounts({ volume: 10, unitPrice: 1.555 })).toEqual({ volume: 10, totalCost: 15.55, unitPrice: 1.555 });
    expect(resolveFuelAmounts({ volume: 10 })).toEqual({ volume: 10 });
  });

  it("flags negative, zero and lower-than-previous odometer and missing volume", () => {
    expect(validateFillUp({ odometer: 48050, volume: 38 }, 48102)).toEqual({ odometer: "lower_than_previous" });
    expect(validateFillUp({ odometer: -1, volume: 0 }, null)).toEqual({ odometer: "negative", volume: "not_positive" });
    expect(validateFillUp({ odometer: Number.NaN }, null)).toEqual({ odometer: "invalid", volume: "required" });
    expect(validateFillUp({ odometer: 48200, volume: 38, totalCost: -3 }, 48102)).toEqual({ totalCost: "negative" });
    expect(validateFillUp({ odometer: 48200, volume: 38 }, 48102)).toEqual({});
    expect(validateFillUp({ odometer: 48200, volume: 38 }, 48102, 48150)).toEqual({ odometer: "higher_than_next" });
    expect(validateFillUp({ odometer: 48120, volume: 38 }, 48102, 48150)).toEqual({});
  });
});
