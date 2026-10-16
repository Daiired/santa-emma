import { z } from "zod";

export const createOrderSchema = z.object({
  idCliente: z.coerce.number().int().positive().optional(),
  clienteGenerico: z.boolean().optional().default(false),
  idUsuario: z.coerce.number().int().positive().optional(),
  fechaPedido: z.string().min(1).optional(),
  fechaEntrega: z.string().min(1),
  tipoPedido: z.enum(["retiro", "local", "delivery"]),
  estadoPedido: z.string().min(1).default("pendiente"),
  costoDelivery: z.number().nonnegative().default(0),
  observacionGeneral: z.string().min(1).default("Sin observacion"),
  detallesPedido: z.array(
    z.object({
      idVariante: z.coerce.number().int().positive(),
      cantidad: z.number().int().positive(),
      cargoExtra: z.number().nonnegative().default(0),
      observacionPersonalizada: z.string().min(1).default("Sin observacion")
    })
  ).min(1),
  pagos: z.array(
    z.object({
      fechaPago: z.string().min(1).optional(),
      monto: z.number().positive(),
      metodoPago: z.string().min(1),
      observacion: z.string().min(1).default("Sin observacion")
    })
  ).default([]),
  direccionEntrega: z.object({
    direccion: z.string().min(1),
    comuna: z.string().min(1),
    referencia: z.string().min(1).default("Sin referencia")
  }).optional()
}).refine((payload) => payload.clienteGenerico || payload.idCliente, {
  message: "Debes indicar un cliente o usar Cliente Generico",
  path: ["idCliente"]
});

export const orderParamsSchema = z.object({
  orderId: z.coerce.number().int().positive()
});

export const listOrdersQuerySchema = z.object({
  date: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  status: z.string().optional(),
  type: z.string().optional(),
  customer: z.string().optional(),
  paymentStatus: z.enum(["PENDIENTE", "PARCIAL", "PAGADO"]).optional()
});

export const updateOrderSchema = z.object({
  idCliente: z.coerce.number().int().positive().optional(),
  clienteGenerico: z.boolean().optional(),
  cliente: z.object({
    nombreCliente: z.string().min(1),
    telefono: z.string().max(10),
    observacion: z.string().min(1).default("Sin observacion")
  }).optional(),
  fechaPedido: z.string().min(1).optional(),
  fechaEntrega: z.string().min(1).optional(),
  tipoPedido: z.enum(["retiro", "local", "delivery"]).optional(),
  estadoPedido: z.enum([
    "pendiente",
    "en preparacion",
    "listo",
    "entregado",
    "cancelado"
  ]).optional(),
  costoDelivery: z.number().nonnegative().optional(),
  observacionGeneral: z.string().min(1).optional(),
  detallesPedido: z.array(
    z.object({
      idVariante: z.coerce.number().int().positive(),
      cantidad: z.number().int().positive(),
      cargoExtra: z.number().nonnegative().default(0),
      observacionPersonalizada: z.string().min(1).default("Sin observacion")
    })
  ).min(1).optional(),
  direccionEntrega: z.object({
    direccion: z.string().min(1),
    comuna: z.string().min(1),
    referencia: z.string().min(1).default("Sin referencia")
  }).optional()
});

export const updateOrderStatusSchema = z.object({
  estadoPedido: z.enum([
    "pendiente",
    "en preparacion",
    "listo",
    "entregado",
    "cancelado"
  ])
});

export type VariantePedido = {
  idVariante: number;
  nombreVariante: string;
  precio: unknown;
  stockActual: number;
  stockMinimo: number;
  controlaStock: boolean;
  producto?: {
    nombreProducto: string;
  };
};
