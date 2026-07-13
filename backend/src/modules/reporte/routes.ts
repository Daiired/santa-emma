import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  closeDailyReportController,
  exportDailyReportExcel,
  generateDailyReportController,
  getDailyReport
} from "./controller";

export const reportRoutes = Router();

// Los reportes son internos y contienen ventas, pagos y datos de clientes.
reportRoutes.use(authMiddleware);
reportRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /reports/daily?date=YYYY-MM-DD
reportRoutes.get("/daily", getDailyReport);
// POST /reports/daily/generate
reportRoutes.post("/daily/generate", generateDailyReportController);
// POST /reports/daily/close
reportRoutes.post("/daily/close", requireRole("Administrador"), closeDailyReportController);
// GET /reports/daily/:reportId/export-excel
reportRoutes.get("/daily/:reportId/export-excel", exportDailyReportExcel);
