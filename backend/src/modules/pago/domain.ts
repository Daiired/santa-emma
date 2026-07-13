import { z } from "zod";

export const paymentOrderParamsSchema = z.object({
  orderId: z.coerce.number().int().positive()
});

export const createPaymentSchema = z.object({
  fechaPago: z.string().datetime().optional(),
  monto: z.number().positive(),
  metodoPago: z.string().min(1),
  observacion: z.string().min(1).default("Sin observacion")
});
