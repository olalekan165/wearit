import { describe, expect, it } from "vitest";

import {
  koboToNairaText,
  parseNaira,
  parseStock,
  slugify,
  validateProduct,
  type ProductInput,
} from "@/lib/admin/validation";

describe("parseNaira", () => {
  it("converts naira text to kobo without floating-point errors", () => {
    expect(parseNaira("19.99")).toBe(1999);
    expect(parseNaira("0.29")).toBe(29);
    expect(parseNaira("189,000")).toBe(18_900_000);
    expect(parseNaira("₦ 45000.5")).toBe(4_500_050);
  });

  it("rejects anything that isn't an amount", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1e5", "10000000000"])
      expect(parseNaira(bad), bad).toBeNull();
  });

  it("round-trips through koboToNairaText", () => {
    for (const kobo of [0, 29, 1999, 18_900_000, 4_500_050])
      expect(parseNaira(koboToNairaText(kobo))).toBe(kobo);
  });
});

describe("parseStock", () => {
  it("accepts whole numbers from 0", () => {
    expect(parseStock("0")).toBe(0);
    expect(parseStock(" 12 ")).toBe(12);
    for (const bad of ["-1", "1.5", "", "lots"])
      expect(parseStock(bad), bad).toBeNull();
  });
});

describe("slugify", () => {
  it("makes stable web addresses", () => {
    expect(slugify("Satin Bomber Jacket!")).toBe("satin-bomber-jacket");
    expect(slugify("  Àdìrẹ  Wrap — Dress ")).toBe("adire-wrap-dress");
  });
});

describe("validateProduct", () => {
  const good: ProductInput = {
    name: "Satin Bomber",
    slug: "satin-bomber",
    description: "A lightweight bomber jacket.",
    categoryId: "1",
    price: "98000",
    compareAtPrice: "",
    stock: "4",
    imageUrl: "https://images.unsplash.com/photo-1",
    imageAlt: "Rust bomber jacket",
  };

  it("returns kobo values for a valid product", () => {
    const result = validateProduct(good);
    expect(result.ok && result.values).toMatchObject({
      priceCents: 9_800_000,
      compareAtPriceCents: null,
      stockQuantity: 4,
      categoryId: 1,
    });
  });

  it("requires the was-price to be above the price", () => {
    const result = validateProduct({ ...good, compareAtPrice: "98000" });
    expect(!result.ok && result.errors.compareAtPrice).toBe(
      "Must be higher than the price.",
    );
  });

  it("rejects fractional stock and bad slugs", () => {
    const result = validateProduct({ ...good, stock: "1.5", slug: "Bad Slug" });
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual([
      "slug",
      "stock",
    ]);
  });
});
