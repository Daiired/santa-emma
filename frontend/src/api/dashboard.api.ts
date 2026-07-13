import { apiRequest } from "./client";
import type { DashboardToday } from "../types/dashboard.types";

export function getTodayDashboard(): Promise<DashboardToday> {
  return apiRequest<DashboardToday>("/dashboard/today");
}
