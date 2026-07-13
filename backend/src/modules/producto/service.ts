import type { Request } from "express";
import type { z } from "zod";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import type {
  createProductSchema,
  createVariantSchema,
  updateProductSchema,
  updateVariantSchema
} from "./domain";

type CrearProductoPayload = z.infer<typeof createProductSchema>;
type ActualizarProductoPayload = z.infer<typeof updateProductSchema>;
type CrearVariantePayload = z.infer<typeof createVariantSchema>;
type ActualizarVariantePayload = z.infer<typeof updateVariantSchema>;

export async function listarProductosService(requestQuery: Request["query"]) {
  const { page, limit, skip } = getPagination(requestQuery);

  const [productos, totalItems] = await Promise.all([
    prisma.producto.findMany({
      include: {
        categoria: true,
        variantes: true
      },
      orderBy: {
        nombreProducto: "asc"
      },
      skip,
      take: limit
    }),
    prisma.producto.count()
  ]);

  return buildPaginatedResponse(productos, totalItems, page, limit);
}

export async function listarProductosPorCategoriaService(
  idCategoria: number,
  requestQuery: Request["query"]
) {
  const { page, limit, skip } = getPagination(requestQuery);

  await obtenerCategoriaPorIdOError(idCategoria);

  const where = {
    idCategoria
  };

  const [productos, totalItems] = await Promise.all([
    prisma.producto.findMany({
      where,
      include: {
        categoria: true,
        variantes: true
      },
      orderBy: {
        nombreProducto: "asc"
      },
      skip,
      take: limit
    }),
    prisma.producto.count({
      where
    })
  ]);

  return buildPaginatedResponse(productos, totalItems, page, limit);
}

export async function crearProductoService(payload: CrearProductoPayload) {
  await obtenerCategoriaPorIdOError(payload.idCategoria);

  return prisma.producto.create({
    data: {
      idCategoria: payload.idCategoria,
      nombreProducto: payload.nombreProducto,
      descripcion: payload.descripcion,
      permitePersonalizacion: payload.permitePersonalizacion,
      estado: payload.estado,
      variantes: {
        create: payload.variantes
      }
    },
    include: {
      categoria: true,
      variantes: true
    }
  });
}

export async function actualizarProductoService(
  idProducto: number,
  payload: ActualizarProductoPayload
) {
  await obtenerProductoPorIdOError(idProducto);

  if (payload.idCategoria) {
    await obtenerCategoriaPorIdOError(payload.idCategoria);
  }

  return prisma.producto.update({
    where: {
      idProducto
    },
    data: payload,
    include: {
      categoria: true,
      variantes: true
    }
  });
}

export async function alternarEstadoProductoService(idProducto: number) {
  const producto = await obtenerProductoPorIdOError(idProducto);
  const nuevoEstado = producto.estado.toLowerCase() === "activo" ? "inactivo" : "activo";

  return prisma.producto.update({
    where: {
      idProducto
    },
    data: {
      estado: nuevoEstado,
      variantes: {
        updateMany: {
          where: {
            idProducto
          },
          data: {
            estado: nuevoEstado
          }
        }
      }
    },
    include: {
      categoria: true,
      variantes: true
    }
  });
}

export async function crearVarianteProductoService(
  idProducto: number,
  payload: CrearVariantePayload
) {
  await obtenerProductoPorIdOError(idProducto);

  return prisma.varianteProducto.create({
    data: {
      idProducto,
      ...payload
    },
    include: {
      producto: true
    }
  });
}

export async function actualizarVarianteProductoService(
  idVariante: number,
  payload: ActualizarVariantePayload
) {
  await obtenerVariantePorIdOError(idVariante);

  return prisma.varianteProducto.update({
    where: {
      idVariante
    },
    data: payload,
    include: {
      producto: true
    }
  });
}

export async function alternarEstadoVarianteProductoService(idVariante: number) {
  const variante = await obtenerVariantePorIdOError(idVariante);

  return prisma.varianteProducto.update({
    where: {
      idVariante
    },
    data: {
      estado: variante.estado.toLowerCase() === "activo" ? "inactivo" : "activo"
    },
    include: {
      producto: true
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

async function obtenerProductoPorIdOError(idProducto: number) {
  const producto = await prisma.producto.findUnique({
    where: {
      idProducto
    }
  });

  if (!producto) {
    throw new AppError("El producto indicado no existe", 404);
  }

  return producto;
}

async function obtenerVariantePorIdOError(idVariante: number) {
  const variante = await prisma.varianteProducto.findUnique({
    where: {
      idVariante
    }
  });

  if (!variante) {
    throw new AppError("La variante indicada no existe", 404);
  }

  return variante;
}
