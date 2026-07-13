import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  cancelOrder,
  createOrder,
  getOrderById,
  listOrders,
  listTodayOrders,
  updateOrder,
  updateOrderStatus
} from "./controller";

// Router del modulo de pedidos.
export const orderRoutes = Router();

// Los pedidos son de uso interno para administrador y trabajador.
orderRoutes.use(authMiddleware);
orderRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /orders
orderRoutes.get("/", listOrders);
// GET /orders/today
orderRoutes.get("/today", listTodayOrders);
// GET /orders/:orderId
orderRoutes.get("/:orderId", getOrderById);
// POST /orders
orderRoutes.post("/", createOrder);
// PATCH /orders/:orderId
orderRoutes.patch("/:orderId", updateOrder);
// PATCH /orders/:orderId/status
orderRoutes.patch("/:orderId/status", updateOrderStatus);
// DELETE /orders/:orderId/cancel
orderRoutes.delete("/:orderId/cancel", cancelOrder);
