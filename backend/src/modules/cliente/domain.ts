import { z } from "zod";

export const customerParamsSchema = z.object({
  customerId: z.coerce.number().int().positive()
});

export const listCustomersQuerySchema = z.object({
  search: z.string().optional()
});

export const createCustomerSchema = z.object({
  nombreCliente: z.string().min(1),
  telefono: z.string().max(10).default(""),
  observacion: z.string().min(1).default("Sin observacion")
});

export const updateCustomerSchema = createCustomerSchema.partial().refine(
  (payload) => Object.keys(payload).length > 0,
  {
    message: "Debes enviar al menos un campo para actualizar"
  }
);
