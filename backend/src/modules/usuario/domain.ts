import { z } from "zod";

export const userParamsSchema = z.object({
  userId: z.coerce.number().int().positive()
});

export const createUserSchema = z.object({
  idRol: z.coerce.number().int().positive(),
  nombre: z.string().min(1).max(20),
  correo: z.string().email().max(40),
  contrasena: z.string().min(6).max(100),
  estado: z.string().min(1).default("activo")
});

export const updateUserSchema = z.object({
  idRol: z.coerce.number().int().positive().optional(),
  nombre: z.string().min(1).max(20).optional(),
  correo: z.string().email().max(40).optional(),
  estado: z.string().min(1).optional()
}).refine(
  (payload) => Object.keys(payload).length > 0,
  {
    message: "Debes enviar al menos un campo para actualizar"
  }
);

export const resetPasswordSchema = z.object({
  contrasenaTemporal: z.string().min(6).max(100)
});
