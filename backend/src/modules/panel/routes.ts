import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import { getDashboardSummary, getTodayDashboard } from "./controller";

export const dashboardRoutes = Router();

// El dashboard es la pantalla inicial para administrador y trabajador.
dashboardRoutes.use(authMiddleware);
dashboardRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /dashboard/today
dashboardRoutes.get("/today", getTodayDashboard);
// GET /dashboard/summary?date=YYYY-MM-DD
dashboardRoutes.get("/summary", getDashboardSummary);
