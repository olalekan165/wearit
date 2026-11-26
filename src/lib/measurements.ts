/**
 * Made-to-measure ("Custom") sizing, shared by the browser (cart, form) and
 * the server (checkout). Measurements are in inches, the usual unit for
 * tailoring in Nigeria, and stored as numbers with at most one decimal.
 */

export const CUSTOM_SIZE = "Custom";

export const MEASUREMENT_FIELDS = [
  { key: "bust", label: "Bust", short: "Bust", min: 20, max: 70 },
  { key: "waist", label: "Waist", short: "Waist", min: 18, max: 70 },
  { key: "hips", label: "Hips", short: "Hips", min: 20, max: 80 },
  { key: "height", label: "Height", short: "Height", min: 48, max: 90 },
  {
    key: "length",
    label: "Dress / trouser length",
    short: "Length",
    min: 10,
    max: 70,
  },
] as const;

export type MeasurementKey = (typeof MEASUREMENT_FIELDS)[number]["key"];
export type Measurements = Record<MeasurementKey, number>;
export type MeasurementInput = Record<MeasurementKey, string>;
export type MeasurementErrors = Partial<Record<MeasurementKey, string>>;

export const EMPTY_MEASUREMENTS: MeasurementInput = {
  bust: "",
  waist: "",
  hips: "",
  height: "",
  length: "",
};

function inRange(key: MeasurementKey, value: unknown): value is number {
  const field = MEASUREMENT_FIELDS.find((f) => f.key === key)!;
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= field.min &&
    value <= field.max &&
    Math.round(value * 10) === value * 10
  );
}

/** True for a complete, in-range set of measurements (trusted check). */
export function isMeasurements(value: unknown): value is Measurements {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return MEASUREMENT_FIELDS.every((f) => inRange(f.key, v[f.key]));
}

/** Parses what the shopper typed; returns numbers or per-field errors. */
export function parseMeasurements(
  input: MeasurementInput,
):
  { ok: true; value: Measurements } | { ok: false; errors: MeasurementErrors } {
  const errors: MeasurementErrors = {};
  const value = {} as Measurements;
  for (const field of MEASUREMENT_FIELDS) {
    const text = input[field.key].trim().replace(",", ".");
    if (!text) {
      errors[field.key] = `Enter your ${field.label.toLowerCase()}.`;
      continue;
    }
    const number = /^\d{1,3}(\.\d)?$/.test(text) ? Number(text) : NaN;
    if (!inRange(field.key, number)) {
      errors[field.key] = `Enter ${field.min}–${field.max} inches.`;
      continue;
    }
    value[field.key] = number;
  }
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value };
}

/** Stable text for comparing two sets, e.g. to merge identical cart lines. */
export function measurementsKey(m: Measurements | null | undefined) {
  return m ? MEASUREMENT_FIELDS.map((f) => m[f.key]).join("/") : "";
}

/** "Bust 36″ · Waist 30″ · …" for cart lines, summaries and receipts. */
export function formatMeasurements(m: Measurements) {
  return MEASUREMENT_FIELDS.map((f) => `${f.short} ${m[f.key]}″`).join(" · ");
}

/** Identifies a cart line: same product, size and (for custom) measurements. */
export function lineKey(item: {
  slug: string;
  size: string;
  measurements?: Measurements | null;
}) {
  return `${item.slug}|${item.size}|${measurementsKey(item.measurements)}`;
}
