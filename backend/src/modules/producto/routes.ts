import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  createProduct,
  createProductVariant,
  listProducts,
  listProductsByCategory,
  toggleProductStatus,
  toggleProductVariantStatus,
  updateProduct,
  updateProductVariant
} from "./controller";

// Router del modulo de productos.
export const productRoutes = Router();

// Todas las rutas de productos requieren un usuario autenticado.
productRoutes.use(authMiddleware);

// GET /products
productRoutes.get("/", listProducts);
// GET /products/category/:categoryId
productRoutes.get("/category/:categoryId", listProductsByCategory);
// POST /products
productRoutes.post("/", requireRole("Administrador"), createProduct);
// PATCH /products/:productId
productRoutes.patch("/:productId", requireRole("Administrador"), updateProduct);
// PATCH /products/:productId/toggle-status
productRoutes.patch(
  "/:productId/toggle-status",
  requireRole("Administrador"),
  toggleProductStatus
);
// POST /products/:productId/variants
productRoutes.post(
  "/:productId/variants",
  requireRole("Administrador"),
  createProductVariant
);
// PATCH /products/variants/:variantId
productRoutes.patch(
  "/variants/:variantId",
  requireRole("Administrador"),
  updateProductVariant
);
// PATCH /products/variants/:variantId/toggle-status
productRoutes.patch(
  "/variants/:variantId/toggle-status",
  requireRole("Administrador"),
  toggleProductVariantStatus
);
