import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import type { z } from "zod";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import {
  ALERT_STATUS,
  ALERT_TYPE,
  type listAlertsQuerySchema
} from "./domain";

type ListarAlertasQuery = z.infer<typeof listAlertsQuerySchema>;

type CreateAlertInput = {
  idPedido?: number;
  idVariante?: number;
  tipoAlerta: string;
  mensaje: string;
};

function construirFiltroFecha(date?: string) {
  if (!date) {
    return undefined;
  }

  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
    : new Date(date);
  const start = new Date(selectedDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(selectedDate);
  end.setHours(23, 59, 59, 999);

  return {
    gte: start,
    lte: end
  };
}

async function obtenerAlertaPorIdOError(idAlerta: number) {
  const alerta = await prisma.alerta.findUnique({
    where: {
      idAlerta
    },
    include: {
      pedido: {
        include: {
          cliente: true
        }
      },
      varianteProducto: {
        include: {
          producto: true
        }
      }
    }
  });

  if (!alerta) {
    throw new AppError("La alerta indicada no existe", 404);
  }

  return alerta;
}

export async function listarAlertasService(
  requestQuery: Request["query"],
  query: ListarAlertasQuery
) {
  const { page, limit, skip } = getPagination(requestQuery);
  const fechaCreacion = construirFiltroFecha(query.date);

  const where: Prisma.AlertaWhereInput = {
    estadoAlerta: query.status,
    tipoAlerta: query.type,
    fechaCreacion
  };

  const [alertas, totalItems] = await Promise.all([
    prisma.alerta.findMany({
      where,
      include: {
        pedido: {
          include: {
            cliente: true
          }
        },
        varianteProducto: {
          include: {
            producto: true
          }
        }
      },
      orderBy: {
        fechaCreacion: "desc"
      },
      skip,
      take: limit
    }),
    prisma.alerta.count({
      where
    })
  ]);

  return buildPaginatedResponse(alertas, totalItems, page, limit);
}

export async function listarAlertasActivasService(requestQuery: Request["query"]) {
  const { page, limit, skip } = getPagination(requestQuery);
  const where = {
    estadoAlerta: ALERT_STATUS.active
  };

  const [alertas, totalItems] = await Promise.all([
    prisma.alerta.findMany({
      where,
      include: {
        pedido: {
          include: {
            cliente: true
          }
        },
        varianteProducto: {
          include: {
            producto: true
          }
        }
      },
      orderBy: {
        fechaCreacion: "desc"
      },
      skip,
      take: limit
    }),
    prisma.alerta.count({
      where
    })
  ]);

  return buildPaginatedResponse(alertas, totalItems, page, limit);
}

export async function marcarAlertaRevisadaService(idAlerta: number) {
  await obtenerAlertaPorIdOError(idAlerta);

  return prisma.alerta.update({
    where: {
      idAlerta
    },
    data: {
      estadoAlerta: ALERT_STATUS.reviewed
    },
    include: {
      pedido: true,
      varianteProducto: true
    }
  });
}

export async function marcarAlertaActivaService(idAlerta: number) {
  await obtenerAlertaPorIdOError(idAlerta);

  return prisma.alerta.update({
    where: {
      idAlerta
    },
    data: {
      estadoAlerta: ALERT_STATUS.active
    },
    include: {
      pedido: true,
      varianteProducto: true
    }
  });
}
export async function resolverAlertaService(idAlerta: number) {
  await obtenerAlertaPorIdOError(idAlerta);

  return prisma.alerta.update({
    where: {
      idAlerta
    },
    data: {
      estadoAlerta: ALERT_STATUS.resolved
    },
    include: {
      pedido: true,
      varianteProducto: true
    }
  });
}

export async function resolverAlertasStockSiCorresponde(
  tx: Prisma.TransactionClient,
  idVariante: number,
  stockActual: number,
  stockMinimo: number
) {
  if (stockActual <= stockMinimo) {
    return;
  }

  await tx.alerta.updateMany({
    where: {
      idVariante,
      tipoAlerta: ALERT_TYPE.lowStock,
      estadoAlerta: {
        in: [ALERT_STATUS.active, ALERT_STATUS.reviewed]
      }
    },
    data: {
      estadoAlerta: ALERT_STATUS.resolved
    }
  });
}

export async function resolverAlertasPagoSiCorresponde(
  tx: Prisma.TransactionClient,
  idPedido: number,
  subtotal: number,
  montoPagado: number
) {
  if (montoPagado < subtotal) {
    return;
  }

  await tx.alerta.updateMany({
    where: {
      idPedido,
      tipoAlerta: ALERT_TYPE.pendingPayment,
      estadoAlerta: {
        in: [ALERT_STATUS.active, ALERT_STATUS.reviewed]
      }
    },
    data: {
      estadoAlerta: ALERT_STATUS.resolved
    }
  });
}

export async function resolverAlertasPedidoProximoSiCorresponde(
  tx: Prisma.TransactionClient,
  idPedido: number,
  estadoPedido: string
) {
  if (!["listo", "entregado", "cancelado"].includes(estadoPedido)) {
    return;
  }

  await tx.alerta.updateMany({
    where: {
      idPedido,
      tipoAlerta: ALERT_TYPE.upcomingOrder,
      estadoAlerta: {
        in: [ALERT_STATUS.active, ALERT_STATUS.reviewed]
      }
    },
    data: {
      estadoAlerta: ALERT_STATUS.resolved
    }
  });
}
export async function crearAlertaActivaSiNoExiste(
  tx: Prisma.TransactionClient,
  input: CreateAlertInput
) {
  const existingAlert = await tx.alerta.findFirst({
    where: {
      idPedido: input.idPedido,
      idVariante: input.idVariante,
      tipoAlerta: input.tipoAlerta,
      estadoAlerta: ALERT_STATUS.active
    }
  });

  if (existingAlert) {
    return {
      created: false,
      alert: existingAlert
    };
  }

  const alert = await tx.alerta.create({
    data: {
      idPedido: input.idPedido,
      idVariante: input.idVariante,
      tipoAlerta: input.tipoAlerta,
      mensaje: input.mensaje,
      fechaCreacion: new Date(),
      estadoAlerta: ALERT_STATUS.active
    }
  });

  return {
    created: true,
    alert
  };
}

export async function generateOperationalAlerts(
  fechaReferencia: Date,
  horasPedidosProximos: number
) {
  const fechaLimite = new Date(fechaReferencia);
  fechaLimite.setHours(fechaLimite.getHours() + horasPedidosProximos);

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const createdAlerts = [];
    const skippedAlerts = [];

    const variantes = await tx.varianteProducto.findMany({
      where: {
        estado: "activo"
      },
      include: {
        producto: true
      }
    });

    for (const variante of variantes) {
      if (variante.stockActual <= variante.stockMinimo) {
        const result = await crearAlertaActivaSiNoExiste(tx, {
          idVariante: variante.idVariante,
          tipoAlerta: ALERT_TYPE.lowStock,
          mensaje: `Stock bajo para ${variante.nombreVariante}. Stock actual: ${variante.stockActual}, minimo: ${variante.stockMinimo}.`
        });

        result.created ? createdAlerts.push(result.alert) : skippedAlerts.push(result.alert);
      }

      if (variante.stockActual < 0) {
        const result = await crearAlertaActivaSiNoExiste(tx, {
          idVariante: variante.idVariante,
          tipoAlerta: ALERT_TYPE.possibleOversale,
          mensaje: `Posible sobreventa para ${variante.nombreVariante}. El stock actual es ${variante.stockActual}.`
        });

        result.created ? createdAlerts.push(result.alert) : skippedAlerts.push(result.alert);
      }
    }

    const pedidosPendientesPago = await tx.pedido.findMany({
      where: {
        estadoPedido: {
          notIn: ["cancelado"]
        }
      },
      include: {
        cliente: true
      }
    });

    for (const pedido of pedidosPendientesPago) {
      const subtotal = Number(pedido.subtotal);
      const montoPagado = Number(pedido.montoPagado);

      if (montoPagado < subtotal) {
        const result = await crearAlertaActivaSiNoExiste(tx, {
          idPedido: pedido.idPedido,
          tipoAlerta: ALERT_TYPE.pendingPayment,
          mensaje: `Pago pendiente del pedido ${pedido.idPedido} para ${pedido.cliente.nombreCliente}. Saldo pendiente: ${subtotal - montoPagado}.`
        });

        result.created ? createdAlerts.push(result.alert) : skippedAlerts.push(result.alert);
      }
    }

    const pedidosProximos = await tx.pedido.findMany({
      where: {
        fechaEntrega: {
          gte: fechaReferencia,
          lte: fechaLimite
        },
        estadoPedido: {
          notIn: ["entregado", "cancelado"]
        }
      },
      include: {
        cliente: true
      }
    });

    for (const pedido of pedidosProximos) {
      const result = await crearAlertaActivaSiNoExiste(tx, {
        idPedido: pedido.idPedido,
        tipoAlerta: ALERT_TYPE.upcomingOrder,
        mensaje: `Pedido ${pedido.idPedido} proximo a entregar para ${pedido.cliente.nombreCliente}. Fecha de entrega: ${pedido.fechaEntrega.toISOString()}.`
      });

      result.created ? createdAlerts.push(result.alert) : skippedAlerts.push(result.alert);
    }

    return {
      createdAlerts,
      skippedAlerts,
      summary: {
        created: createdAlerts.length,
        skippedDuplicates: skippedAlerts.length
      }
    };
  });
}
