import { describe, expect, it } from "vitest";
import { parseUserNumber, priceUsesGrouping } from "../src/validation";

describe("parseUserNumber", () => {
  it("reads the locale's grouping mark followed by three digits as thousands", () => {
    expect(parseUserNumber("45.000", ",")).toBe(45000);
    expect(parseUserNumber("1.240", ",")).toBe(1240);
    expect(parseUserNumber("45,000", ".")).toBe(45000);
    expect(parseUserNumber("1.234.567", ",")).toBe(1234567);
    expect(parseUserNumber("1,234,567", ".")).toBe(1234567);
  });

  it("reads the locale's decimal mark as a decimal", () => {
    expect(parseUserNumber("45,5", ",")).toBe(45.5);
    expect(parseUserNumber("80,08", ",")).toBe(80.08);
    expect(parseUserNumber("45.000", ".")).toBe(45);
    expect(parseUserNumber("3.565", ".")).toBe(3.565);
  });

  it("accepts the other mark as a decimal when it cannot be grouping", () => {
    expect(parseUserNumber("45.5", ",")).toBe(45.5);
    expect(parseUserNumber("1,5", ".")).toBe(1.5);
    expect(parseUserNumber("0,400", ".")).toBe(0.4);
    expect(parseUserNumber("12345.000", ",")).toBe(12345);
  });

  it("uses the last mark as the decimal when both appear", () => {
    expect(parseUserNumber("1.240,50", ",")).toBe(1240.5);
    expect(parseUserNumber("1,240.50", ",")).toBe(1240.5);
    expect(parseUserNumber("1 240,50", ",")).toBe(1240.5);
    expect(parseUserNumber("1 240,5", ",")).toBe(1240.5);
  });

  it("rejects malformed numbers", () => {
    expect(parseUserNumber("1.2.3,4", ",")).toBeNaN();
    expect(parseUserNumber("12,34,5", ".")).toBeNaN();
    expect(parseUserNumber("1,2.3,4", ".")).toBeNaN();
    expect(parseUserNumber("abc", ".")).toBeNaN();
    expect(parseUserNumber("4-5", ".")).toBeNaN();
  });

  it("reads a single mark as a decimal when grouping is off", () => {
    expect(parseUserNumber("1.799", ",", false)).toBe(1.799);
    expect(parseUserNumber("45,000", ".", false)).toBe(45);
    expect(parseUserNumber("1.234.567", ",", false)).toBeNaN();
    expect(parseUserNumber("1.240,50", ",", false)).toBe(1240.5);
  });

  it("keeps empty, negative and bare decimals", () => {
    expect(parseUserNumber("  ", ".")).toBeUndefined();
    expect(parseUserNumber("-3", ",")).toBe(-3);
    expect(parseUserNumber(",5", ",")).toBe(0.5);
    expect(parseUserNumber("45.", ".")).toBe(45);
    expect(parseUserNumber("40")).toBe(40);
  });

  it("groups thousands in a fuel price only for currencies without minor units", () => {
    for (const currency of ["KRW", "JPY", "IDR", "VND", "HUF", "CLP"]) expect(priceUsesGrouping(currency)).toBe(true);
    for (const currency of ["EUR", "USD", "GBP", "PLN", "BRL", "TRY"]) expect(priceUsesGrouping(currency)).toBe(false);
    expect(priceUsesGrouping("not a currency")).toBe(false);
    expect(parseUserNumber("1,799", ".", priceUsesGrouping("KRW"))).toBe(1799);
    expect(parseUserNumber("10.000", ",", priceUsesGrouping("IDR"))).toBe(10000);
    expect(parseUserNumber("1.799", ",", priceUsesGrouping("EUR"))).toBe(1.799);
  });
});
