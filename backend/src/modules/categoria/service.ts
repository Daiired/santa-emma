import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import type { createCategorySchema, updateCategorySchema } from "./domain";
import type { z } from "zod";

type CrearCategoriaPayload = z.infer<typeof createCategorySchema>;
type ActualizarCategoriaPayload = z.infer<typeof updateCategorySchema>;

export function listarCategoriasService() {
  return prisma.categoria.findMany({
    orderBy: {
      nombreCategoria: "asc"
    }
  });
}

export function crearCategoriaService(payload: CrearCategoriaPayload) {
  return prisma.categoria.create({
    data: payload
  });
}

export async function actualizarCategoriaService(
  idCategoria: number,
  payload: ActualizarCategoriaPayload
) {
  await obtenerCategoriaPorIdOError(idCategoria);

  return prisma.categoria.update({
    where: {
      idCategoria
    },
    data: payload
  });
}

export async function alternarEstadoCategoriaService(idCategoria: number) {
  const categoria = await obtenerCategoriaPorIdOError(idCategoria);

  return prisma.categoria.update({
    where: {
      idCategoria
    },
    data: {
      estado: categoria.estado.toLowerCase() === "activo" ? "inactivo" : "activo"
    }
  });
}

async function obtenerCategoriaPorIdOError(idCategoria: number) {
  const categoria = await prisma.categoria.findUnique({
    where: {
      idCategoria
    }
  });

  if (!categoria) {
    throw new AppError("La categoria indicada no existe", 404);
  }

  return categoria;
}
