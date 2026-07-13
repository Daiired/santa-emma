import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import { closeDay, listClosures } from "./controller";

// Router del modulo de cierre diario.
export const closureRoutes = Router();

// Los reportes/cierres son internos; cerrar el dia queda reservado al administrador.
closureRoutes.use(authMiddleware);

// GET /closures
closureRoutes.get("/", listClosures);
// POST /closures/close-day
closureRoutes.post("/close-day", requireRole("Administrador"), closeDay);
