import { z } from "zod";

export const dashboardSummaryQuerySchema = z.object({
  date: z.string().min(1)
});
