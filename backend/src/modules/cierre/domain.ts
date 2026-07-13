import { z } from "zod";

export const closeDaySchema = z.object({
  fechaReporte: z.string().datetime(),
  generadoPor: z.string().min(1)
});

export type PedidoResumen = {
  subtotal: unknown;
  montoPagado: unknown;
};
