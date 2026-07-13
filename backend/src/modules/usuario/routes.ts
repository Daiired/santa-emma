import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/require-role";
import {
  createUser,
  getUserById,
  listUsers,
  resetUserPassword,
  toggleUserStatus,
  updateUser
} from "./controller";

export const userRoutes = Router();

// La gestion de usuarios es administrativa segun RF-02.
userRoutes.use(authMiddleware);
userRoutes.use(requireRole("Administrador"));

userRoutes.get("/", listUsers);
userRoutes.get("/:userId", getUserById);
userRoutes.post("/", createUser);
userRoutes.patch("/:userId", updateUser);
userRoutes.patch("/:userId/status", toggleUserStatus);
userRoutes.patch("/:userId/reset-password", resetUserPassword);
