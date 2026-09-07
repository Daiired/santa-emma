import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  createInventoryMovement,
  listInventoryMovements,
  listLowStockVariants,
  resetVariantStock
} from "./controller";

// Router del modulo de inventario.
export const inventoryRoutes = Router();

// Inventario es una seccion interna: administrador y trabajador pueden operar stock.
inventoryRoutes.use(authMiddleware);
inventoryRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /inventory/movements
inventoryRoutes.get("/movements", listInventoryMovements);
// GET /inventory/low-stock
inventoryRoutes.get("/low-stock", listLowStockVariants);
// POST /inventory/movements
inventoryRoutes.post("/movements", createInventoryMovement);
// POST /inventory/variants/:variantId/reset-stock
inventoryRoutes.post("/variants/:variantId/reset-stock", resetVariantStock);
