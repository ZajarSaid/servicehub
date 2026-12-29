import { z } from "zod";

export const categoryLabels = {
  HOME: "Home services",
  REPAIR: "Repairs",
  BEAUTY: "Beauty and wellness",
  EVENTS: "Events",
  LESSONS: "Lessons",
  OTHER: "Other",
} as const;

export const categorySchema = z.enum(
  Object.keys(categoryLabels) as (keyof typeof categoryLabels)[],
);
export const serviceInput = z.object({
  title: z.string().trim().min(3, "Enter a service name.").max(100),
  description: z
    .string()
    .trim()
    .min(20, "Describe the service in at least 20 characters.")
    .max(1200),
  category: categorySchema,
  priceTzs: z.number().int().min(1, "Enter a price in whole shillings.").max(100_000_000),
  durationMinutes: z.number().int().min(5, "Enter a duration of at least 5 minutes.").max(1440),
  published: z.boolean(),
  image: z
    .string()
    .max(2_796_204)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, "Choose a JPG photo.")
    .optional(),
});

export const serviceSchema = serviceInput.omit({ image: true }).extend({
  providerId: z.string().optional(),
  id: z.string(),
  imageUrl: z.string().nullable(),
  provider: z.object({ businessName: z.string(), location: z.string() }),
});
export const catalogPage = z.object({ services: z.array(serviceSchema), hasNext: z.boolean() });
export const providerCatalog = catalogPage.extend({
  approval: z.enum(["DRAFT", "PENDING", "REJECTED", "APPROVED"]),
});
export type Service = z.infer<typeof serviceSchema>;
export type Category = z.infer<typeof categorySchema>;

export const catalogQuery = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  search: z.string().trim().max(100).default(""),
  category: categorySchema.optional(),
  id: z.string().min(1).max(64).optional(),
});
