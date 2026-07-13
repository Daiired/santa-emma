import { z } from "zod";

export const dailyReportQuerySchema = z.object({
  date: z.string().min(1)
});

export const generateDailyReportSchema = z.object({
  date: z.string().min(1),
  generatedBy: z.string().min(1).max(20).optional()
});

export const closeDailyReportSchema = z.object({
  date: z.string().min(1),
  generatedBy: z.string().min(1).max(20).optional()
});

export const reportParamsSchema = z.object({
  reportId: z.coerce.number().int().positive()
});

export const REPORT_STATUS = {
  open: "abierto",
  closed: "cerrado"
} as const;
