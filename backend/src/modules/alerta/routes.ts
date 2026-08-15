import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  generateAlerts,
  listActiveAlerts,
  listAlerts,
  resolveAlert,
  reviewAlert,
  unreviewAlert
} from "./controller";

export const alertRoutes = Router();

// Las alertas son operativas, por eso las pueden usar administrador y trabajador.
alertRoutes.use(authMiddleware);
alertRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /alerts
alertRoutes.get("/", listAlerts);
// GET /alerts/active
alertRoutes.get("/active", listActiveAlerts);
// POST /alerts/generate
alertRoutes.post("/generate", generateAlerts);
// PATCH /alerts/:alertId/review
alertRoutes.patch("/:alertId/review", reviewAlert);
// PATCH /alerts/:alertId/unreview
alertRoutes.patch("/:alertId/unreview", unreviewAlert);
// PATCH /alerts/:alertId/resolve
alertRoutes.patch("/:alertId/resolve", resolveAlert);
