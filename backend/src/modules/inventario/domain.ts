import { z } from "zod";

export const createInventoryMovementSchema = z.object({
  idVariante: z.coerce.number().int().positive(),
  idPedidoReferencia: z.coerce.number().int().positive().optional(),
  fechaMovimiento: z.string().datetime().optional(),
  tipoMovimiento: z.enum(["entrada", "salida", "ajuste", "merma"]),
  motivoMovimiento: z.string().min(1),
  cantidad: z.number().int().positive(),
  nota: z.string().min(1).default("Sin nota")
});

export const variantInventoryParamsSchema = z.object({
  variantId: z.coerce.number().int().positive()
});