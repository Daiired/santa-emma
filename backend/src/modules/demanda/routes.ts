import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import { getForecast, getHistory, recalculateForecast } from "./controller";

export const demandRoutes = Router();

// La prediccion apoya la planificacion, disponible para usuarios internos.
demandRoutes.use(authMiddleware);
demandRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /demand/forecast?date=YYYY-MM-DD
demandRoutes.get("/forecast", getForecast);
// POST /demand/recalculate
demandRoutes.post("/recalculate", recalculateForecast);
// GET /demand/history?variantId=&from=&to=
demandRoutes.get("/history", getHistory);
