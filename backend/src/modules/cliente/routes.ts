import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  createCustomer,
  getCustomerById,
  listCustomers,
  updateCustomer
} from "./controller";

export const customerRoutes = Router();

// Los clientes se gestionan desde el sistema interno por administrador y trabajador.
customerRoutes.use(authMiddleware);
customerRoutes.use(requireRole("Administrador", "Trabajador"));

customerRoutes.get("/", listCustomers);
customerRoutes.get("/:customerId", getCustomerById);
customerRoutes.post("/", createCustomer);
customerRoutes.patch("/:customerId", updateCustomer);
