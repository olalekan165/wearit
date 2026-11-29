import { describe, expect, it } from "vitest";

import {
  EMPTY_MEASUREMENTS,
  formatMeasurements,
  isMeasurements,
  lineKey,
  parseMeasurements,
} from "@/lib/measurements";

const valid = {
  bust: "36",
  waist: "30",
  hips: "40",
  height: "66",
  length: "45.5",
};

describe("parseMeasurements", () => {
  it("accepts in-range numbers with one decimal", () => {
    expect(parseMeasurements(valid)).toEqual({
      ok: true,
      value: { bust: 36, waist: 30, hips: 40, height: 66, length: 45.5 },
    });
  });

  it("accepts a comma as the decimal separator", () => {
    const result = parseMeasurements({ ...valid, bust: "36,5" });
    expect(result.ok && result.value.bust).toBe(36.5);
  });

  it("reports every empty field", () => {
    const result = parseMeasurements(EMPTY_MEASUREMENTS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toHaveLength(5);
  });

  it("rejects out-of-range values and two decimals", () => {
    for (const bad of ["19", "71", "36.25", "abc", "-36"]) {
      const result = parseMeasurements({ ...valid, bust: bad });
      expect(result.ok, `bust ${bad}`).toBe(false);
    }
  });
});

describe("isMeasurements", () => {
  it("is the trusted check used by checkout", () => {
    expect(
      isMeasurements({ bust: 36, waist: 30, hips: 40, height: 66, length: 45 }),
    ).toBe(true);
    expect(isMeasurements({ bust: 36, waist: 30, hips: 40, height: 66 })).toBe(
      false,
    );
    expect(
      isMeasurements({
        bust: "36",
        waist: 30,
        hips: 40,
        height: 66,
        length: 45,
      }),
    ).toBe(false);
    expect(isMeasurements(null)).toBe(false);
  });
});

describe("lineKey", () => {
  const m = { bust: 36, waist: 30, hips: 40, height: 66, length: 45 };

  it("merges identical custom lines and separates different measurements", () => {
    expect(lineKey({ slug: "a", size: "Custom", measurements: m })).toBe(
      lineKey({ slug: "a", size: "Custom", measurements: { ...m } }),
    );
    expect(lineKey({ slug: "a", size: "Custom", measurements: m })).not.toBe(
      lineKey({ slug: "a", size: "Custom", measurements: { ...m, waist: 31 } }),
    );
  });

  it("separates sizes of the same product", () => {
    expect(lineKey({ slug: "a", size: "M" })).not.toBe(
      lineKey({ slug: "a", size: "L" }),
    );
  });

  it("formats for receipts", () => {
    expect(formatMeasurements(m)).toBe(
      "Bust 36″ · Waist 30″ · Hips 40″ · Height 66″ · Length 45″",
    );
  });
});
