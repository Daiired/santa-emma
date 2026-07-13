import type { Request, Response } from "express";

// Responde con un estado simple para verificar que la API esta viva.
export function getHealth(_request: Request, response: Response) {
  // Este endpoint se usa mucho para pruebas rapidas y monitoreo.
  response.json({
    ok: true,
    service: "santa-emma-backend"
  });
}
