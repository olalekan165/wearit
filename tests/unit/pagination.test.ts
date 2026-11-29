import { describe, expect, it } from "vitest";

import { pageList } from "@/lib/pagination";

describe("pageList", () => {
  it("shows neighbours, ends and gaps", () => {
    expect(pageList(5, 20)).toEqual([1, "gap", 4, 5, 6, "gap", 20]);
    expect(pageList(1, 20)).toEqual([1, 2, "gap", 20]);
    expect(pageList(20, 20)).toEqual([1, "gap", 19, 20]);
  });

  it("doesn't add gaps between consecutive pages", () => {
    expect(pageList(2, 4)).toEqual([1, 2, 3, 4]);
    expect(pageList(1, 1)).toEqual([1]);
  });
});
