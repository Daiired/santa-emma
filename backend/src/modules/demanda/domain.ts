import { z } from "zod";

export const forecastQuerySchema = z.object({
  date: z.string().min(1)
});

export const recalculateForecastSchema = z.object({
  date: z.string().min(1),
  historyDays: z.coerce.number().int().positive().default(56)
});

export const demandHistoryQuerySchema = z.object({
  variantId: z.coerce.number().int().positive().optional(),
  from: z.string().optional(),
  to: z.string().optional()
});
