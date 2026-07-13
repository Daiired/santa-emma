import { apiRequest } from "./client";
import type {
  DemandForecast,
  DemandHistoryResponse,
  RecalculateDemandResponse
} from "../types/demand.types";

export function getDemandForecast(date: string): Promise<DemandForecast[]> {
  return apiRequest<DemandForecast[]>(`/demand/forecast?date=${date}`);
}

export function recalculateDemandForecast(
  date: string,
  historyDays: number
): Promise<RecalculateDemandResponse> {
  return apiRequest<RecalculateDemandResponse>("/demand/recalculate", {
    body: {
      date,
      historyDays
    },
    method: "POST"
  });
}

export function getDemandHistory(params: {
  variantId?: number;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}): Promise<DemandHistoryResponse> {
  const searchParams = new URLSearchParams();

  if (params.variantId) searchParams.set("variantId", String(params.variantId));
  if (params.from) searchParams.set("from", params.from);
  if (params.to) searchParams.set("to", params.to);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

  return apiRequest<DemandHistoryResponse>(
    `/demand/history?${searchParams.toString()}`
  );
}
