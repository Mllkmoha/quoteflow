import { z } from "zod";

export const quoteRequestSchema = z
  .object({
    idempotencyKey: z.uuid(),

    name: z.string().trim().min(2).max(255),

    email: z.string().trim().email().max(255).transform((value) =>
      value.toLowerCase(),
    ),

    phone: z.string().trim().min(6).max(50),

    city: z.string().trim().min(2).max(120),

    postcode: z.string().trim().min(2).max(20),

    propertyType: z.enum([
      "DETACHED_HOUSE",
      "SEMI_DETACHED_HOUSE",
      "TERRACED_HOUSE",
      "APARTMENT",
      "OTHER",
    ]),

    annualElectricityConsumptionKwh: z
      .number()
      .int()
      .min(1)
      .max(100_000),

    monthlyElectricityBill: z
      .number()
      .finite()
      .min(0)
      .max(100_000)
      .nullable()
      .optional(),
  })
  .strict();

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;
