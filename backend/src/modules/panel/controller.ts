import type { Request, Response } from "express";

import { dashboardSummaryQuerySchema } from "./domain";
import { buildDashboardSummary } from "./service";

export async function getTodayDashboard(_request: Request, response: Response) {
  const dashboard = await buildDashboardSummary(new Date());

  response.json(dashboard);
}

export async function getDashboardSummary(request: Request, response: Response) {
  const query = dashboardSummaryQuerySchema.parse(request.query);
  const dashboard = await buildDashboardSummary(query.date);

  response.json(dashboard);
}
