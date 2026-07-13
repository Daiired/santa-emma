import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import { createOrderPayment, listOrderPayments } from "./controller";

export const paymentRoutes = Router();

// Los pagos pertenecen al flujo interno de pedidos y caja.
paymentRoutes.use(authMiddleware);
paymentRoutes.use(requireRole("Administrador", "Trabajador"));

// GET /orders/:orderId/payments
paymentRoutes.get("/:orderId/payments", listOrderPayments);
// POST /orders/:orderId/payments
paymentRoutes.post("/:orderId/payments", createOrderPayment);
