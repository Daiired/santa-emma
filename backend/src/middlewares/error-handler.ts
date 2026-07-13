import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

import { AppError } from "../utils/app-error";

// Convierte errores tecnicos o de validacion en respuestas HTTP entendibles.
export function errorHandler(
  error: unknown,
  _request: Request,
  response: Response,
  _next: NextFunction
) {
  // Error lanzado por Zod cuando el body o params no cumplen el esquema.
  if (error instanceof ZodError) {
    return response.status(400).json({
      message: "Datos invalidos",
      issues: error.flatten()
    });
  }

  // Error de negocio controlado por la aplicacion.
  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      message: error.message
    });
  }

  // Error inesperado que dejamos logueado para debugging.
  console.error(error);

  return response.status(500).json({
    message: "Error interno del servidor"
  });
}
