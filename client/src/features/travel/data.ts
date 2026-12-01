import { z } from "zod";
import seed from "./dublin.json";
import type { Destination, Preferences, Trip } from "./types";
import { INTERESTS } from "./types";

const safeUrl = z
  .string()
  .url()
  .refine(
    s => /^https?:\/\//i.test(s),
    "Only HTTP(S) source links are supported."
  );
const safeImage = z
  .string()
  .refine(
    s => /^https:\/\//i.test(s) || /^\/images\/[a-zA-Z0-9._-]+$/.test(s),
    "Use HTTPS images or /images/project-file paths."
  );
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    s =>
      !Number.isNaN(Date.parse(s)) &&
      new Date(`${s}T12:00:00Z`).toISOString().slice(0, 10) === s,
    "Use a real calendar date."
  );
const interest = z.enum(INTERESTS.map(i => i.id) as [string, ...string[]]);
export const preferencesSchema = z.object({
  city: z.string().min(1).max(80),
  date,
  days: z.number().int().min(1).max(7),
  budget: z.number().finite().min(0).max(100000),
  interests: z.array(interest).max(10),
  transport: z.enum(["walking-public", "walking", "cycling", "taxi"]),
  pace: z.enum(["relaxed", "balanced", "packed"]),
});
const hours = z.object({
  weekly: z.record(
    z.string().regex(/^[0-6]$/),
    z
      .tuple([z.number().min(0).max(1440), z.number().min(0).max(1440)])
      .refine(
        ([start, end]) => end > start,
        "Closing time must follow opening time."
      )
      .nullable()
  ),
  closedDates: z.array(z.string().regex(/^\d{2}-\d{2}$/)),
  note: z.string(),
});
export const destinationSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-zA-Z0-9_-]+$/)
      .max(100),
    city: z.string().min(1).max(80),
    country: z.string().default("Ireland"),
    name: z.string().min(1).max(180),
    area: z.string().default("Location details unavailable"),
    description: z.string().default("Further information unavailable."),
    image: safeImage.nullable().default(null),
    imageCredit: z.string().nullable().default(null),
    imageSource: safeUrl.nullable().default(null),
    imageLicense: z.string().nullable().default(null),
    imageAlt: z.string().min(10).nullable().default(null),
    imageNote: z.string().nullable().default(null),
    interests: z.array(interest).default([]),
    environment: z.enum(["indoor", "outdoor", "mixed"]),
    admission: z.number().finite().min(0).nullable().default(null),
    priceType: z
      .enum(["free", "from", "fixed", "unavailable"])
      .default("unavailable"),
    priceNote: z.string().default("Confirm admission directly."),
    durationMinutes: z.number().int().min(5).max(720).nullable().default(null),
    durationStatus: z
      .enum(["verified", "estimated", "unavailable"])
      .default("unavailable"),
    accessible: z.boolean().nullable().default(null),
    reviewSentiment: z.number().min(0).max(100).nullable().default(null),
    status: z.enum(["open", "closed", "unknown"]).default("unknown"),
    hiddenCandidate: z.boolean().default(false),
    bookingRequired: z.boolean().default(false),
    crowdingCaution: z.string().nullable().default(null),
    cautions: z.array(z.string()).default([]),
    expectation: z.string().nullable().default(null),
    reality: z.string().nullable().default(null),
    alternativeId: z.string().nullable().default(null),
    hours: hours.nullable().default(null),
    coordinates: z
      .object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
        sourceUrl: safeUrl,
      })
      .nullable()
      .default(null),
    sources: z.array(z.object({ label: z.string(), url: safeUrl })).default([]),
    verifiedAt: date.nullable().default(null),
    provenance: z
      .enum(["verified", "pre-researched"])
      .default("pre-researched"),
    datasetDate: date.nullable().default(null),
    proposedCategory: z.string().nullable().default(null),
    variableCosts: z.boolean().default(false),
    reviewNote: z.string().nullable().default(null),
  })
  .superRefine((d, ctx) => {
    if (d.priceType === "free" && d.admission !== 0)
      ctx.addIssue({
        code: "custom",
        message:
          "Free admission requires a verified zero admission, never null.",
        path: ["admission"],
      });
    if (d.admission !== null && d.priceType === "unavailable")
      ctx.addIssue({
        code: "custom",
        message: "Known admission needs a free, fixed or from priceType.",
        path: ["priceType"],
      });
    if (d.provenance === "verified" && (!d.sources.length || !d.verifiedAt))
      ctx.addIssue({
        code: "custom",
        message: "Verified data requires source URLs and a verification date.",
        path: ["provenance"],
      });
    if (d.reviewSentiment !== null && !d.sources.length)
      ctx.addIssue({
        code: "custom",
        message: "Review sentiment requires supporting sources.",
        path: ["reviewSentiment"],
      });
    if (d.image !== null && (!d.imageCredit || !d.imageSource || !d.imageLicense || !d.imageAlt))
      ctx.addIssue({
        code: "custom",
        message: "External images require creator credit, source, license and descriptive alt text.",
        path: ["image"],
      });
  });
export function parseDataset(input: unknown): Destination[] {
  const raw = Array.isArray(input)
    ? input
    : (input as { destinations?: unknown })?.destinations;
  const parsed = z.array(destinationSchema).min(1).max(1000).parse(raw);
  if (new Set(parsed.map(d => d.id)).size !== parsed.length)
    throw new Error("Each destination needs a unique id.");
  return parsed as Destination[];
}
export const starterDestinations = parseDataset(seed);
export function readStorage<T>(
  key: string,
  fallback: T,
  parse?: (value: unknown) => T
): T {
  try {
    const raw = localStorage.getItem(`travellens:${key}`);
    if (!raw) return fallback;
    const value = JSON.parse(raw);
    return parse ? parse(value) : (value as T);
  } catch {
    return fallback;
  }
}
export function writeStorage(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(`travellens:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function parsePreferences(value: unknown): Preferences {
  return preferencesSchema.parse(value) as Preferences;
}
const activitySchema = z.object({
  id: z.string(),
  type: z.enum(["visit", "meal", "rest"]),
  destinationId: z.string().nullable(),
  title: z.string(),
  start: z.number().min(0).max(1440),
  duration: z.number().min(0).max(1440),
  cost: z.number().min(0).nullable(),
  costType: z.enum([
    "verified",
    "pre-researched",
    "minimum",
    "estimated",
    "unavailable",
  ]),
  variableExpense: z.boolean().optional(),
  note: z.string(),
});
export const tripSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
  preferences: preferencesSchema,
  days: z.array(z.object({ date, activities: z.array(activitySchema) })).max(7),
  transportEstimate: z.number().min(0),
  warnings: z.array(z.string()),
  simulated: z.boolean(),
  conditions: z
    .object({
      heavyRain: z.boolean().optional(),
      closedId: z.string().optional(),
      hoursLimit: z.number().min(0).max(24).optional(),
    })
    .optional(),
});
export function parseTrips(value: unknown): Trip[] {
  return z.array(tripSchema).max(100).parse(value) as Trip[];
}
export function downloadJSON(name: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function importError(error: unknown): string {
  if (error instanceof z.ZodError)
    return error.issues
      .slice(0, 3)
      .map(i => `${i.path.join(".")}: ${i.message}`)
      .join(" · ");
  return error instanceof Error
    ? error.message
    : "This JSON file could not be imported.";
}
