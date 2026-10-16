import { prisma } from "../../lib/prisma";
import { addChileDays, getChileDateKey, getChileDayRange } from "../../utils/chile-date";
import { getPaymentStatus } from "../../utils/order-summary";

function toNumber(value: unknown) {
  return Number(value);
}

function isCancelledOrder(status: string) {
  return status.trim().toLocaleLowerCase("es-CL") === "cancelado";
}

function mapOrderSummary<T extends {
  idPedido: number;
  fechaEntrega: Date;
  fechaPedido: Date;
  tipoPedido: string;
  estadoPedido: string;
  subtotal: unknown;
  montoPagado: unknown;
  cliente: {
    nombreCliente: string;
    telefono: string;
  };
}>(pedido: T) {
  const subtotal = toNumber(pedido.subtotal);
  const montoPagado = toNumber(pedido.montoPagado);

  return {
    idPedido: pedido.idPedido,
    nombreCliente: pedido.cliente.nombreCliente,
    telefono: pedido.cliente.telefono,
    fechaPedido: pedido.fechaPedido,
    fechaEntrega: pedido.fechaEntrega,
    tipoPedido: pedido.tipoPedido,
    estadoPedido: pedido.estadoPedido,
    total: subtotal,
    montoPagado,
    saldoPendiente: subtotal - montoPagado,
    estadoPago: getPaymentStatus(subtotal, montoPagado)
  };
}

export async function buildDashboardSummary(date: string | Date) {
  const selectedRange = getChileDayRange(date);
  const selectedDate = selectedRange.start;
  const endOfSelectedDate = selectedRange.end;
  const dateKey = selectedRange.dateKey;
  const upcomingEnd = getChileDayRange(addChileDays(dateKey, 2)).end;

  const pedidosDelDia = await prisma.pedido.findMany({
    where: {
      fechaPedido: {
        gte: selectedDate,
        lte: endOfSelectedDate
      },
      estadoPedido: {
        not: "cancelado"
      }
    },
    include: {
      cliente: true
    },
    orderBy: {
      fechaEntrega: "asc"
    }
  });
  const pedidosDelDiaActivos = pedidosDelDia.filter(
    (pedido) => !isCancelledOrder(pedido.estadoPedido)
  );

  const pedidosProximos = await prisma.pedido.findMany({
    where: {
      fechaEntrega: {
        gte: selectedDate,
        lte: upcomingEnd
      },
      estadoPedido: {
        notIn: ["entregado", "cancelado"]
      }
    },
    include: {
      cliente: true
    },
    orderBy: {
      fechaEntrega: "asc"
    }
  });
  const pedidosProximosActivos = pedidosProximos.filter(
    (pedido) => !isCancelledOrder(pedido.estadoPedido)
  );

  const pedidosConPagoPendiente = await prisma.pedido.findMany({
    where: {
      estadoPedido: {
        not: "cancelado"
      }
    },
    include: {
      cliente: true
    },
    orderBy: {
      fechaEntrega: "asc"
    }
  });
  const pedidosConPagoPendienteActivos = pedidosConPagoPendiente.filter(
    (pedido) => !isCancelledOrder(pedido.estadoPedido)
  );

  const pagosPendientes = pedidosConPagoPendienteActivos.filter(
    (pedido) => toNumber(pedido.montoPagado) < toNumber(pedido.subtotal)
  );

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

  const stockBajo = variantes.filter(
    (variante) => variante.stockActual <= variante.stockMinimo
  );

  const alertasActivas = await prisma.alerta.findMany({
    where: {
      estadoAlerta: "activa"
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
    },
    orderBy: {
      fechaCreacion: "desc"
    },
    take: 8
  });

  const sugerenciasProduccion = await prisma.prediccionDemanda.findMany({
    where: {
      fechaPrediccion: selectedDate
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
    },
    take: 8
  });

  const totalVentas = pedidosDelDiaActivos.reduce(
    (total: number, pedido) => total + toNumber(pedido.subtotal),
    0
  );
  const totalPagado = pedidosDelDiaActivos.reduce(
    (total: number, pedido) => total + toNumber(pedido.montoPagado),
    0
  );
  const totalPendiente = totalVentas - totalPagado;

  return {
    date: dateKey,
    ordersToday: pedidosDelDiaActivos.length,
    upcomingOrders: pedidosProximosActivos.length,
    pendingPayments: pagosPendientes.length,
    activeAlerts: alertasActivas.length,
    lowStockVariants: stockBajo.length,
    totalSales: totalVentas,
    totalPaid: totalPagado,
    totalPending: totalPendiente,
    nextOrders: pedidosProximosActivos.slice(0, 8).map(mapOrderSummary),
    todayOrders: pedidosDelDiaActivos.map(mapOrderSummary),
    pendingPaymentOrders: pagosPendientes.slice(0, 8).map(mapOrderSummary),
    lowStock: stockBajo.slice(0, 8),
    alerts: alertasActivas,
    productionSuggestions: sugerenciasProduccion
  };
}
