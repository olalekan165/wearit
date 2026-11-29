import { describe, expect, it } from "vitest";

import { FREE_DELIVERY_THRESHOLD } from "@/content/site";
import {
  DELIVERY_FEE_LAGOS,
  DELIVERY_FEE_OTHER,
  deliveryFee,
  validateFields,
} from "@/lib/checkout-shared";

describe("deliveryFee", () => {
  it("charges Lagos and the rest of Nigeria differently", () => {
    expect(deliveryFee("Lagos", 100_000)).toBe(DELIVERY_FEE_LAGOS);
    expect(deliveryFee("Kano", 100_000)).toBe(DELIVERY_FEE_OTHER);
  });

  it("is free from the threshold up", () => {
    expect(deliveryFee("Kano", FREE_DELIVERY_THRESHOLD)).toBe(0);
    expect(deliveryFee("Lagos", FREE_DELIVERY_THRESHOLD - 1)).toBe(
      DELIVERY_FEE_LAGOS,
    );
  });
});

describe("validateFields", () => {
  const good = {
    email: "ada@example.com",
    customerName: "Ada Obi",
    phone: "0801 234 5678",
    addressLine: "1 Test Street",
    city: "Ikeja",
    state: "Lagos",
  };

  it("accepts a complete Nigerian address", () => {
    expect(validateFields(good)).toEqual({});
    expect(validateFields({ ...good, phone: "+234 801 234 5678" })).toEqual({});
  });

  it("rejects foreign phone numbers and unknown states", () => {
    expect(
      Object.keys(
        validateFields({ ...good, phone: "+44 7700 900123", state: "Texas" }),
      ).sort(),
    ).toEqual(["phone", "state"]);
  });
});
