import { Router } from "express";

import { getHealth } from "./controller";

// Router del modulo de salud del sistema.
export const healthRoutes = Router();

// GET /health
healthRoutes.get("/", getHealth);
