import { prisma } from "../../lib/prisma";
import { getPaymentStatus } from "../../utils/order-summary";

function getDateOnly(date: string | Date) {
  const parsedDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
    : typeof date === "string"
      ? new Date(date)
      : date;
  const dateOnly = new Date(parsedDate);
  dateOnly.setHours(0, 0, 0, 0);

  return dateOnly;
}

function getEndOfDay(date: Date) {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return end;
}

function getDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function toNumber(value: unknown) {
  return Number(value);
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
  const selectedDate = getDateOnly(date);
  const endOfSelectedDate = getEndOfDay(selectedDate);
  const upcomingLimit = new Date(selectedDate);
  upcomingLimit.setDate(upcomingLimit.getDate() + 2);
  upcomingLimit.setHours(23, 59, 59, 999);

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

  const pedidosProximos = await prisma.pedido.findMany({
    where: {
      fechaEntrega: {
        gte: selectedDate,
        lte: upcomingLimit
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
    },
    take: 8
  });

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

  const pagosPendientes = pedidosConPagoPendiente.filter(
    (pedido) => toNumber(pedido.montoPagado) < toNumber(pedido.subtotal)
  );

  const variantes = await prisma.varianteProducto.findMany({
    where: {
      estado: "activo"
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

  const totalVentas = pedidosDelDia.reduce(
    (total: number, pedido) => total + toNumber(pedido.subtotal),
    0
  );
  const totalPagado = pedidosDelDia.reduce(
    (total: number, pedido) => total + toNumber(pedido.montoPagado),
    0
  );
  const totalPendiente = totalVentas - totalPagado;

  return {
    date: getDateKey(selectedDate),
    ordersToday: pedidosDelDia.length,
    upcomingOrders: pedidosProximos.length,
    pendingPayments: pagosPendientes.length,
    activeAlerts: alertasActivas.length,
    lowStockVariants: stockBajo.length,
    totalSales: totalVentas,
    totalPaid: totalPagado,
    totalPending: totalPendiente,
    nextOrders: pedidosProximos.map(mapOrderSummary),
    todayOrders: pedidosDelDia.map(mapOrderSummary),
    pendingPaymentOrders: pagosPendientes.slice(0, 8).map(mapOrderSummary),
    lowStock: stockBajo.slice(0, 8),
    alerts: alertasActivas,
    productionSuggestions: sugerenciasProduccion
  };
}
