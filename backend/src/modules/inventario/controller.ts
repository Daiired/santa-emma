import type { Request, Response } from "express";

import { createInventoryMovementSchema } from "./domain";
import {
  crearMovimientoInventarioService,
  listarMovimientosInventarioService,
  listarVariantesStockBajoService
} from "./service";

export async function listInventoryMovements(request: Request, response: Response) {
  const movimientos = await listarMovimientosInventarioService(request.query);

  response.json(movimientos);
}

export async function listLowStockVariants(request: Request, response: Response) {
  const variantes = await listarVariantesStockBajoService(request.query);

  response.json(variantes);
}

export async function createInventoryMovement(request: Request, response: Response) {
  const payload = createInventoryMovementSchema.parse(request.body);
  const movimiento = await crearMovimientoInventarioService(payload);

  response.status(201).json(movimiento);
}
