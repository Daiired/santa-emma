import { z } from "zod";

export const alertParamsSchema = z.object({
  alertId: z.coerce.number().int().positive()
});

export const listAlertsQuerySchema = z.object({
  status: z.string().optional(),
  type: z.string().optional(),
  date: z.string().optional(),
  severity: z.string().optional()
});

export const generateAlertsSchema = z.object({
  fechaReferencia: z.string().datetime().optional(),
  horasPedidosProximos: z.coerce.number().int().positive().default(24)
});

export const ALERT_STATUS = {
  active: "activa",
  reviewed: "revisada",
  resolved: "resuelta"
} as const;

export const ALERT_TYPE = {
  lowStock: "stock_bajo",
  pendingPayment: "pago_pendiente",
  upcomingOrder: "pedido_proximo",
  possibleOversale: "posible_sobreventa"
} as const;
