import type { NextFunction, Response } from "express";

import { AppError } from "../utils/app-error";
import type { AuthenticatedRequest } from "./auth";

export function requireRole(...allowedRoles: string[]) {
  return (request: AuthenticatedRequest, _response: Response, next: NextFunction) => {
    const currentRole = request.auth?.nombreRol;

    if (!currentRole || !allowedRoles.includes(currentRole)) {
      throw new AppError("No tienes permisos para realizar esta accion", 403);
    }

    next();
  };
}
