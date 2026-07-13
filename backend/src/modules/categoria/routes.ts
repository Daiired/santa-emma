import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  createCategory,
  listCategories,
  toggleCategoryStatus,
  updateCategory
} from "./controller";

// Router del modulo de categorias.
export const categoryRoutes = Router();

// Todas las rutas de categorias requieren un usuario autenticado.
categoryRoutes.use(authMiddleware);

// GET /categories
categoryRoutes.get("/", listCategories);
// POST /categories
categoryRoutes.post("/", requireRole("Administrador"), createCategory);
// PATCH /categories/:categoryId
categoryRoutes.patch("/:categoryId", requireRole("Administrador"), updateCategory);
// PATCH /categories/:categoryId/toggle-status
categoryRoutes.patch(
  "/:categoryId/toggle-status",
  requireRole("Administrador"),
  toggleCategoryStatus
);
