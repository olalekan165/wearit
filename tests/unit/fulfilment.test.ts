import { describe, expect, it } from "vitest";

import { nextStages } from "@/lib/fulfilment";

describe("nextStages", () => {
  it("lets ready-made orders skip production", () => {
    expect(nextStages("new", { hasCustom: false })).toEqual([
      "in_production",
      "ready",
      "cancelled",
    ]);
  });

  it("makes made-to-measure orders go through production", () => {
    expect(nextStages("new", { hasCustom: true })).toEqual([
      "in_production",
      "cancelled",
    ]);
    expect(nextStages("in_production", { hasCustom: true })).toEqual([
      "ready",
      "cancelled",
    ]);
  });

  it("can't cancel once shipped, and ends at delivered or cancelled", () => {
    expect(nextStages("shipped", { hasCustom: false })).toEqual(["delivered"]);
    expect(nextStages("delivered", { hasCustom: false })).toEqual([]);
    expect(nextStages("cancelled", { hasCustom: false })).toEqual([]);
  });
});
