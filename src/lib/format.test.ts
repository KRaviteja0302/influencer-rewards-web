import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatINR,
  formatShortDate,
  humanize,
  istDayToISO,
  paiseToRupeesInput,
  rupeesToPaise,
  toISTDateInput,
  toPaise,
} from "./format";

describe("formatINR", () => {
  it("formats paise with Indian digit grouping", () => {
    expect(formatINR(12345678)).toBe("₹1,23,456.78");
    expect(formatINR(10000000000)).toBe("₹10,00,00,000.00");
  });

  it("handles zero, null and string paise", () => {
    expect(formatINR(0)).toBe("₹0.00");
    expect(formatINR(null)).toBe("₹0.00");
    expect(formatINR("15050")).toBe("₹150.50");
  });

  it("supports whole-rupee output", () => {
    expect(formatINR(12345678, { whole: true })).toBe("₹1,23,457");
  });

  it("formats negatives", () => {
    expect(formatINR(-5000)).toMatch(/-₹50\.00|₹-50\.00/);
  });
});

describe("rupeesToPaise", () => {
  it("parses rupee strings without float drift", () => {
    expect(rupeesToPaise("100")).toBe(10000);
    expect(rupeesToPaise("0.1")).toBe(10);
    expect(rupeesToPaise("19.99")).toBe(1999);
    expect(rupeesToPaise("1,23,456.78")).toBe(12345678);
    expect(rupeesToPaise("₹ 50")).toBe(5000);
    expect(rupeesToPaise(".5")).toBe(50);
    expect(rupeesToPaise(1.1)).toBe(110);
  });

  it("rejects invalid input", () => {
    expect(rupeesToPaise("")).toBeNull();
    expect(rupeesToPaise("abc")).toBeNull();
    expect(rupeesToPaise("1.234")).toBeNull();
    expect(rupeesToPaise("1.2.3")).toBeNull();
    expect(rupeesToPaise(null)).toBeNull();
  });

  it("round-trips with paiseToRupeesInput", () => {
    for (const p of [0, 1, 99, 100, 15050, 12345678]) {
      expect(rupeesToPaise(paiseToRupeesInput(p))).toBe(p);
    }
    expect(paiseToRupeesInput(15000)).toBe("150");
    expect(paiseToRupeesInput(15005)).toBe("150.05");
  });
});

describe("toPaise", () => {
  it("coerces numbers, numeric strings and garbage", () => {
    expect(toPaise(42)).toBe(42);
    expect(toPaise("42")).toBe(42);
    expect(toPaise("nope")).toBe(0);
    expect(toPaise(undefined)).toBe(0);
  });
});

describe("dates in Asia/Kolkata", () => {
  // 2026-01-31T20:00:00Z is 1 Feb 2026, 01:30 IST — the calendar day differs from UTC.
  const iso = "2026-01-31T20:00:00.000Z";

  it("formats dates in IST", () => {
    expect(formatDate(iso)).toBe("01 Feb 2026");
    expect(formatDateTime(iso).toLowerCase()).toContain("1:30");
    expect(formatDateTime(iso).toLowerCase()).toContain("am");
  });

  it("returns a fallback for empty/invalid input", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not a date")).toBe("—");
  });

  it("converts to/from IST calendar days", () => {
    expect(toISTDateInput(iso)).toBe("2026-02-01");
    expect(istDayToISO("2026-02-01", "start")).toBe("2026-01-31T18:30:00.000Z");
    expect(istDayToISO("2026-02-01", "end")).toBe("2026-02-01T18:29:59.999Z");
  });

  it("renders day buckets without timezone shift", () => {
    expect(formatShortDate("2026-03-01")).toBe("01 Mar");
  });
});

describe("humanize", () => {
  it("turns enum values into labels", () => {
    expect(humanize("PENDING_APPROVAL")).toBe("Pending approval");
    expect(humanize(null)).toBe("—");
  });
});
