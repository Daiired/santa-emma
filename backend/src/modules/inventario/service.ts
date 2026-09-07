import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import type { z } from "zod";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import { ALERT_TYPE } from "../alerta/domain";
import {
  crearAlertaActivaSiNoExiste,
  resolverAlertasStockSiCorresponde
} from "../alerta/service";
import type { createInventoryMovementSchema } from "./domain";

type CrearMovimientoInventarioPayload = z.infer<typeof createInventoryMovementSchema>;

export async function listarMovimientosInventarioService(requestQuery: Request["query"]) {
  const { page, limit, skip } = getPagination(requestQuery);

  const [movimientos, totalItems] = await Promise.all([
    prisma.movimientoStock.findMany({
      include: {
        varianteProducto: {
          include: {
            producto: true
          }
        },
        pedidoReferencia: true
      },
      orderBy: {
        fechaMovimiento: "desc"
      },
      skip,
      take: limit
    }),
    prisma.movimientoStock.count()
  ]);

  return buildPaginatedResponse(movimientos, totalItems, page, limit);
}

export async function listarVariantesStockBajoService(requestQuery: Request["query"]) {
  const { page, limit, skip } = getPagination(requestQuery);
  const variantes = await prisma.varianteProducto.findMany({
    where: {
      estado: "activo",
      controlaStock: true
    },
    include: {
      producto: {
        include: {
          categoria: true
        }
      }
    },
    orderBy: {
      stockActual: "asc"
    }
  });

  const variantesBajoStock = variantes.filter(
    (variante) => variante.stockActual <= variante.stockMinimo
  );

  return buildPaginatedResponse(
    variantesBajoStock.slice(skip, skip + limit),
    variantesBajoStock.length,
    page,
    limit
  );
}

export async function crearMovimientoInventarioService(
  payload: CrearMovimientoInventarioPayload
) {
  const variante = await prisma.varianteProducto.findUnique({
    where: {
      idVariante: payload.idVariante
    }
  });

  if (!variante) {
    throw new AppError("La variante indicada no existe", 404);
  }

  if (!variante.controlaStock) {
    throw new AppError("La variante indicada no controla stock", 409);
  }

  const diferenciaStock =
    payload.tipoMovimiento === "salida" || payload.tipoMovimiento === "merma"
      ? -payload.cantidad
      : payload.cantidad;

  const nuevoStock = variante.stockActual + diferenciaStock;

  if (nuevoStock < 0) {
    throw new AppError("No hay stock suficiente para realizar este movimiento", 409);
  }

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.varianteProducto.update({
      where: {
        idVariante: payload.idVariante
      },
      data: {
        stockActual: nuevoStock
      }
    });

    const movimiento = await tx.movimientoStock.create({
      data: {
        idVariante: payload.idVariante,
        idPedidoReferencia: payload.idPedidoReferencia,
        fechaMovimiento: payload.fechaMovimiento
          ? new Date(payload.fechaMovimiento)
          : new Date(),
        tipoMovimiento: payload.tipoMovimiento,
        motivoMovimiento: payload.motivoMovimiento,
        cantidad: payload.cantidad,
        nota: payload.nota
      },
      include: {
        varianteProducto: {
          include: {
            producto: true
          }
        },
        pedidoReferencia: true
      }
    });

    if (nuevoStock <= variante.stockMinimo) {
      await crearAlertaActivaSiNoExiste(tx, {
        idVariante: variante.idVariante,
        tipoAlerta: ALERT_TYPE.lowStock,
        mensaje: `Stock bajo para ${variante.nombreVariante}. Stock actual: ${nuevoStock}, minimo: ${variante.stockMinimo}.`
      });
    } else {
      await resolverAlertasStockSiCorresponde(
        tx,
        variante.idVariante,
        nuevoStock,
        variante.stockMinimo
      );
    }

    return movimiento;
  });
}

export async function resetearStockVarianteService(idVariante: number) {
  const variante = await prisma.varianteProducto.findUnique({
    where: {
      idVariante
    },
    include: {
      producto: true
    }
  });

  if (!variante) {
    throw new AppError("La variante indicada no existe", 404);
  }

  if (!variante.controlaStock) {
    throw new AppError("La variante indicada no controla stock", 409);
  }

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const stockAnterior = variante.stockActual;
    const varianteActualizada = await tx.varianteProducto.update({
      where: {
        idVariante
      },
      data: {
        stockActual: 0
      },
      include: {
        producto: true
      }
    });

    let movimiento = null;

    if (stockAnterior !== 0) {
      movimiento = await tx.movimientoStock.create({
        data: {
          idVariante,
          fechaMovimiento: new Date(),
          tipoMovimiento: "ajuste",
          motivoMovimiento: "reseteo_variante",
          cantidad: Math.abs(stockAnterior),
          nota: `Reseteo de stock de ${variante.producto.nombreProducto} / ${variante.nombreVariante}`
        },
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          },
          pedidoReferencia: true
        }
      });
    }

    if (varianteActualizada.stockActual <= varianteActualizada.stockMinimo) {
      await crearAlertaActivaSiNoExiste(tx, {
        idVariante,
        tipoAlerta: ALERT_TYPE.lowStock,
        mensaje: `Stock bajo para ${varianteActualizada.nombreVariante}. Stock actual: ${varianteActualizada.stockActual}, minimo: ${varianteActualizada.stockMinimo}.`
      });
    } else {
      await resolverAlertasStockSiCorresponde(
        tx,
        idVariante,
        varianteActualizada.stockActual,
        varianteActualizada.stockMinimo
      );
    }

    return {
      variante: varianteActualizada,
      movimiento
    };
  });
}