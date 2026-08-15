import { apiRequest } from "./client";
import type { PaginatedResponse } from "../types/api.types";
import type {
  Alert,
  AlertsQuery,
  GenerateAlertsPayload
} from "../types/alert.types";

function buildAlertsParams(query: AlertsQuery): string {
  const params = new URLSearchParams({
    limit: String(query.limit),
    page: String(query.page)
  });

  if (query.status) params.set("status", query.status);
  if (query.type) params.set("type", query.type);
  if (query.date) params.set("date", query.date);

  return params.toString();
}

export function listAlerts(
  query: AlertsQuery
): Promise<PaginatedResponse<Alert>> {
  return apiRequest<PaginatedResponse<Alert>>(
    `/alerts?${buildAlertsParams(query)}`
  );
}

export function generateAlerts(
  payload: GenerateAlertsPayload
): Promise<{ created: number; skipped: number }> {
  return apiRequest<{ created: number; skipped: number }>("/alerts/generate", {
    body: payload,
    method: "POST"
  });
}

export function reviewAlert(alertId: number): Promise<Alert> {
  return apiRequest<Alert>(`/alerts/${alertId}/review`, {
    method: "PATCH"
  });
}

export function unreviewAlert(alertId: number): Promise<Alert> {
  return apiRequest<Alert>(`/alerts/${alertId}/unreview`, {
    method: "PATCH"
  });
}

export function resolveAlert(alertId: number): Promise<Alert> {
  return apiRequest<Alert>(`/alerts/${alertId}/resolve`, {
    method: "PATCH"
  });
}
