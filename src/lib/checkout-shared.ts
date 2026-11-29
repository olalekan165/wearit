/**
 * Checkout rules shared by the server (authoritative) and the checkout form
 * (live preview). Amounts are kobo.
 */
import { FREE_DELIVERY_THRESHOLD } from "@/content/site";

export const DELIVERY_FEE_LAGOS = 250_000;
export const DELIVERY_FEE_OTHER = 500_000;

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT (Abuja)",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export type NigerianState = (typeof NIGERIAN_STATES)[number];

export function isNigerianState(value: string): value is NigerianState {
  return (NIGERIAN_STATES as readonly string[]).includes(value);
}

/** Free from the threshold up; otherwise a Lagos or rest-of-Nigeria flat fee. */
export function deliveryFee(state: NigerianState, subtotal: number) {
  if (subtotal >= FREE_DELIVERY_THRESHOLD) return 0;
  return state === "Lagos" ? DELIVERY_FEE_LAGOS : DELIVERY_FEE_OTHER;
}

export type CheckoutFields = {
  email: string;
  customerName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
};

export type FieldErrors = Partial<Record<keyof CheckoutFields, string>>;

/** Same checks in the browser (instant feedback) and on the server (trusted). */
export function validateFields(fields: CheckoutFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()))
    errors.email = "Enter a valid email address.";
  if (fields.customerName.trim().length < 2)
    errors.customerName = "Enter your full name.";
  // Nigerian numbers: 0801 234 5678 or +234 801 234 5678.
  const digits = fields.phone.replace(/[\s()-]/g, "");
  if (!/^(\+?234|0)[789][01]\d{8}$/.test(digits))
    errors.phone = "Enter a Nigerian phone number, e.g. 0801 234 5678.";
  if (fields.addressLine.trim().length < 5)
    errors.addressLine = "Enter your street address.";
  if (fields.city.trim().length < 2) errors.city = "Enter your city or town.";
  if (!isNigerianState(fields.state)) errors.state = "Choose your state.";
  return errors;
}
