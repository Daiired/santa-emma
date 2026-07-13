import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";
import { login, logout, me } from "./controller";

export const authRoutes = Router();

authRoutes.post("/login", login);
authRoutes.post("/logout", authMiddleware, logout);
authRoutes.get("/me", authMiddleware, me);
