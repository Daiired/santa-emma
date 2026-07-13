import { z } from "zod";

export const createCategorySchema = z.object({
  nombreCategoria: z.string().min(1),
  descripcion: z.string().min(1),
  estado: z.string().min(1).default("activo")
});

export const categoryParamsSchema = z.object({
  categoryId: z.coerce.number().int().positive()
});

export const updateCategorySchema = createCategorySchema.partial().refine(
  (payload) => Object.keys(payload).length > 0,
  {
    message: "Debes enviar al menos un campo para actualizar"
  }
);
