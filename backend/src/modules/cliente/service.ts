import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import type {
  createCustomerSchema,
  listCustomersQuerySchema,
  updateCustomerSchema
} from "./domain";
import type { Request } from "express";
import type { z } from "zod";

type ListarClientesQuery = z.infer<typeof listCustomersQuerySchema>;
type CrearClientePayload = z.infer<typeof createCustomerSchema>;
type ActualizarClientePayload = z.infer<typeof updateCustomerSchema>;

export async function listarClientesService(
  requestQuery: Request["query"],
  query: ListarClientesQuery
) {
  const { page, limit, skip } = getPagination(requestQuery);
  const where = query.search
    ? {
        OR: [
          {
            nombreCliente: {
              contains: query.search,
              mode: "insensitive" as const
            }
          },
          {
            telefono: {
              contains: query.search
            }
          }
        ]
      }
    : undefined;

  const [clientes, totalItems] = await Promise.all([
    prisma.cliente.findMany({
      where,
      orderBy: {
        nombreCliente: "asc"
      },
      skip,
      take: limit
    }),
    prisma.cliente.count({
      where
    })
  ]);

  return buildPaginatedResponse(clientes, totalItems, page, limit);
}

export async function obtenerClientePorIdService(idCliente: number) {
  const cliente = await prisma.cliente.findUnique({
    where: {
      idCliente
    },
    include: {
      pedidos: true
    }
  });

  if (!cliente) {
    throw new AppError("El cliente indicado no existe", 404);
  }

  return cliente;
}

export function crearClienteService(payload: CrearClientePayload) {
  return prisma.cliente.create({
    data: payload
  });
}

export async function actualizarClienteService(
  idCliente: number,
  payload: ActualizarClientePayload
) {
  await obtenerClienteSimplePorIdOError(idCliente);

  return prisma.cliente.update({
    where: {
      idCliente
    },
    data: payload
  });
}

async function obtenerClienteSimplePorIdOError(idCliente: number) {
  const cliente = await prisma.cliente.findUnique({
    where: {
      idCliente
    }
  });

  if (!cliente) {
    throw new AppError("El cliente indicado no existe", 404);
  }

  return cliente;
}
