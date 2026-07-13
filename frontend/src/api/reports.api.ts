import { apiRequest, getStoredToken } from "./client";
import type { DailyReport, DailyReportResult } from "../types/report.types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export function getDailyReport(date: string): Promise<DailyReport> {
  return apiRequest<DailyReport>(`/reports/daily?date=${date}`);
}

export function generateDailyReport(date: string): Promise<DailyReportResult> {
  return apiRequest<DailyReportResult>("/reports/daily/generate", {
    body: {
      date
    },
    method: "POST"
  });
}

export function closeDailyReport(date: string): Promise<DailyReport> {
  return apiRequest<DailyReport>("/reports/daily/close", {
    body: {
      date
    },
    method: "POST"
  });
}

export async function downloadDailyReportExcel(
  reportId: number
): Promise<Blob> {
  const token = getStoredToken();
  const response = await fetch(
    `${API_URL}/reports/daily/${reportId}/export-excel`,
    {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    }
  );

  if (!response.ok) {
    throw new Error("No se pudo descargar el Excel del reporte.");
  }

  return response.blob();
}
