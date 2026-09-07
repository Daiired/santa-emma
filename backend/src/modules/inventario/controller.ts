import type { Request, Response } from "express";

import { createInventoryMovementSchema, variantInventoryParamsSchema } from "./domain";
import {
  crearMovimientoInventarioService,
  listarMovimientosInventarioService,
  listarVariantesStockBajoService,
  resetearStockVarianteService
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

export async function resetVariantStock(request: Request, response: Response) {
  const { variantId } = variantInventoryParamsSchema.parse(request.params);
  const resultado = await resetearStockVarianteService(variantId);

  response.json(resultado);
}