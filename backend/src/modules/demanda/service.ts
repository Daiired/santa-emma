import type { Prisma } from "@prisma/client";

import { prisma } from "../../lib/prisma";
import { addChileDays, getChileDateKey, getChileDayRange, getChileWeekday } from "../../utils/chile-date";

type ForecastItem = {
  idVariante: number;
  nombreVariante: string;
  nombreProducto: string;
  stockActual: number;
  promedioHistorico: number;
  pedidosProgramados: number;
  cantidadSugerida: number;
  diasFuente: number;
  criterioCalculo: string;
};

function getDateOnly(date: string | Date) {
  return getChileDayRange(date).start;
}

function getEndOfDay(date: Date) {
  return getChileDayRange(date).end;
}

function getDateKey(date: Date) {
  return getChileDateKey(date);
}

function buildCriteria(
  promedioHistorico: number,
  pedidosProgramados: number,
  stockActual: number,
  diasFuente: number,
  historyDays: number
) {
  const criteria = `Promedio por dia de semana (${historyDays} dias): ${promedioHistorico}; pedidos programados: ${pedidosProgramados}; stock actual: ${stockActual}; dias usados: ${diasFuente}.`;

  return criteria.slice(0, 250);
}

export async function recalculateDemandForecast(date: string, historyDays: number) {
  const targetDate = getDateOnly(date);
  const targetEnd = getEndOfDay(targetDate);
  const targetWeekDay = getChileWeekday(targetDate);
  const historyStart = getChileDayRange(addChileDays(getChileDateKey(targetDate), -historyDays)).start;

  const variantes = await prisma.varianteProducto.findMany({
    where: {
      estado: "activo"
    },
    include: {
      producto: true
    },
    orderBy: {
      nombreVariante: "asc"
    }
  });

  const forecastItems: ForecastItem[] = [];

  for (const variante of variantes) {
    const ventasHistoricas = await prisma.detallePedido.findMany({
      where: {
        idVariante: variante.idVariante,
        pedido: {
          estadoPedido: {
            in: ["listo", "entregado"]
          },
          fechaEntrega: {
            gte: historyStart,
            lt: targetDate
          }
        }
      },
      include: {
        pedido: true
      }
    });

    const ventasMismoDiaSemana = ventasHistoricas.filter(
      (detalle) => getChileWeekday(detalle.pedido.fechaEntrega) === targetWeekDay
    );

    const fechasFuente = new Set(
      ventasMismoDiaSemana.map((detalle) => getDateKey(detalle.pedido.fechaEntrega))
    );

    const cantidadHistorica = ventasMismoDiaSemana.reduce(
      (total: number, detalle) => total + detalle.cantidad,
      0
    );

    const diasFuente = fechasFuente.size;
    const promedioHistorico = diasFuente > 0
      ? Math.ceil(cantidadHistorica / diasFuente)
      : 0;

    const pedidosProgramados = await prisma.detallePedido.aggregate({
      where: {
        idVariante: variante.idVariante,
        pedido: {
          estadoPedido: {
            notIn: ["cancelado"]
          },
          fechaEntrega: {
            gte: targetDate,
            lte: targetEnd
          }
        }
      },
      _sum: {
        cantidad: true
      }
    });

    const cantidadProgramada = pedidosProgramados._sum.cantidad ?? 0;
    const demandaEstimada = promedioHistorico + cantidadProgramada;
    const cantidadSugerida = Math.max(0, demandaEstimada - variante.stockActual);
    const criterioCalculo = buildCriteria(
      promedioHistorico,
      cantidadProgramada,
      variante.stockActual,
      diasFuente,
      historyDays
    );

    forecastItems.push({
      idVariante: variante.idVariante,
      nombreVariante: variante.nombreVariante,
      nombreProducto: variante.producto.nombreProducto,
      stockActual: variante.stockActual,
      promedioHistorico,
      pedidosProgramados: cantidadProgramada,
      cantidadSugerida,
      diasFuente,
      criterioCalculo
    });
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.prediccionDemanda.deleteMany({
      where: {
        fechaPrediccion: targetDate
      }
    });

    if (forecastItems.length > 0) {
      await tx.prediccionDemanda.createMany({
        data: forecastItems.map((item) => ({
          idVariante: item.idVariante,
          fechaPrediccion: targetDate,
          cantidadSugerida: item.cantidadSugerida,
          criterioCalculo: item.criterioCalculo,
          fechaCalculo: new Date()
        }))
      });
    }
  }, {
    timeout: 15000
  });

  return getDemandForecastByDate(targetDate);
}

export async function getDemandForecastByDate(date: string | Date) {
  const targetDate = getDateOnly(date);

  return prisma.prediccionDemanda.findMany({
    where: {
      fechaPrediccion: targetDate
    },
    include: {
      varianteProducto: {
        include: {
          producto: {
            include: {
              categoria: true
            }
          }
        }
      }
    },
    orderBy: {
      cantidadSugerida: "desc"
    }
  });
}

export async function getDemandHistory(filters: {
  variantId?: number;
  from?: string;
  to?: string;
  skip?: number;
  limit?: number;
}) {
  const where: Prisma.PrediccionDemandaWhereInput = {
    idVariante: filters.variantId,
    fechaPrediccion:
      filters.from || filters.to
        ? {
            gte: filters.from ? getDateOnly(filters.from) : undefined,
            lte: filters.to ? getEndOfDay(getDateOnly(filters.to)) : undefined
          }
        : undefined
  };

  const [history, totalItems] = await Promise.all([
    prisma.prediccionDemanda.findMany({
      where,
      include: {
        varianteProducto: {
          include: {
            producto: {
              include: {
                categoria: true
              }
            }
          }
        }
      },
      orderBy: {
        fechaPrediccion: "desc"
      },
      skip: filters.skip,
      take: filters.limit
    }),
    prisma.prediccionDemanda.count({
      where
    })
  ]);

  return {
    history,
    totalItems
  };
}

