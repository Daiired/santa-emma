import { z } from "zod";

export const createProductSchema = z.object({
  idCategoria: z.coerce.number().int().positive(),
  nombreProducto: z.string().min(1),
  descripcion: z.string().min(1),
  permitePersonalizacion: z.boolean().default(false),
  estado: z.string().min(1).default("activo"),
  variantes: z.array(
    z.object({
      nombreVariante: z.string().min(1),
      precio: z.number().nonnegative(),
      stockActual: z.number().int().nonnegative(),
      stockMinimo: z.number().int().nonnegative(),
      controlaStock: z.boolean().default(true),
      estado: z.string().min(1).default("activo")
    })
  ).min(1)
});

export const productsByCategoryParamsSchema = z.object({
  categoryId: z.coerce.number().int().positive()
});

export const productParamsSchema = z.object({
  productId: z.coerce.number().int().positive()
});

export const variantParamsSchema = z.object({
  variantId: z.coerce.number().int().positive()
});

export const updateProductSchema = z.object({
  idCategoria: z.coerce.number().int().positive().optional(),
  nombreProducto: z.string().min(1).optional(),
  descripcion: z.string().min(1).optional(),
  permitePersonalizacion: z.boolean().optional(),
  estado: z.string().min(1).optional()
}).refine(
  (payload) => Object.keys(payload).length > 0,
  {
    message: "Debes enviar al menos un campo para actualizar"
  }
);

export const createVariantSchema = z.object({
  nombreVariante: z.string().min(1),
  precio: z.number().nonnegative(),
  stockActual: z.number().int().nonnegative(),
  stockMinimo: z.number().int().nonnegative(),
  controlaStock: z.boolean().default(true),
  estado: z.string().min(1).default("activo")
});

export const updateVariantSchema = createVariantSchema.partial().refine(
  (payload) => Object.keys(payload).length > 0,
  {
    message: "Debes enviar al menos un campo para actualizar"
  }
);