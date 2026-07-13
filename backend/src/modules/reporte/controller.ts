import type { Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth";
import { AppError } from "../../utils/app-error";
import {
  closeDailyReportSchema,
  dailyReportQuerySchema,
  generateDailyReportSchema,
  reportParamsSchema
} from "./domain";
import {
  buildDailyReportExcel,
  closeDailyReport,
  generateDailyReport,
  getDailyReportByDate
} from "./service";

function getGeneratedBy(request: AuthenticatedRequest, generatedBy?: string) {
  return generatedBy ?? request.auth?.correo ?? "Sistema";
}

export async function getDailyReport(request: AuthenticatedRequest, response: Response) {
  const query = dailyReportQuerySchema.parse(request.query);
  const reporte = await getDailyReportByDate(query.date);

  if (!reporte) {
    throw new AppError("No existe reporte diario para la fecha indicada", 404);
  }

  response.json(reporte);
}

export async function generateDailyReportController(
  request: AuthenticatedRequest,
  response: Response
) {
  const payload = generateDailyReportSchema.parse(request.body);
  const result = await generateDailyReport(
    payload.date,
    getGeneratedBy(request, payload.generatedBy)
  );

  response.status(201).json(result);
}

export async function closeDailyReportController(
  request: AuthenticatedRequest,
  response: Response
) {
  const payload = closeDailyReportSchema.parse(request.body);
  const reporte = await closeDailyReport(
    payload.date,
    getGeneratedBy(request, payload.generatedBy)
  );

  response.json(reporte);
}

export async function exportDailyReportExcel(
  request: AuthenticatedRequest,
  response: Response
) {
  const { reportId } = reportParamsSchema.parse(request.params);
  const excel = await buildDailyReportExcel(reportId);

  response.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  response.setHeader(
    "Content-Disposition",
    `attachment; filename="reporte-diario-${reportId}.xlsx"`
  );
  response.send(excel);
}
