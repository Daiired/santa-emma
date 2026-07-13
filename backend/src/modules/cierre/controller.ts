import type { Request, Response } from "express";

import { closeDaySchema } from "./domain";
import { cerrarDiaService, listarCierresService } from "./service";

export async function listClosures(_request: Request, response: Response) {
  const reportes = await listarCierresService();

  response.json(reportes);
}

export async function closeDay(request: Request, response: Response) {
  const payload = closeDaySchema.parse(request.body);
  const cierre = await cerrarDiaService(payload);

  response.status(201).json(cierre);
}
