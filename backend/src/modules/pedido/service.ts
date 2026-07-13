import type { Prisma } from "@prisma/client";
import type { Request } from "express";
import type { z } from "zod";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { getPaymentStatus } from "../../utils/order-summary";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import type {
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderSchema,
  updateOrderStatusSchema,
  VariantePedido
} from "./domain";

type CrearPedidoPayload = z.infer<typeof createOrderSchema>;
type ListarPedidosQuery = z.infer<typeof listOrdersQuerySchema>;
type ActualizarPedidoPayload = z.infer<typeof updateOrderSchema>;
type ActualizarEstadoPedidoPayload = z.infer<typeof updateOrderStatusSchema>;

function agregarResumenPago<T extends { subtotal: unknown; montoPagado: unknown }>(
  pedido: T
) {
  const subtotal = Number(pedido.subtotal);
  const montoPagado = Number(pedido.montoPagado);

  return {
    ...pedido,
    estadoPago: getPaymentStatus(subtotal, montoPagado),
    saldoPendiente: subtotal - montoPagado
  };
}

async function obtenerPedidoPorIdOError(idPedido: number) {
  const pedido = await prisma.pedido.findUnique({
    where: {
      idPedido
    },
    include: {
      cliente: true,
      usuario: true,
      detallesPedido: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      },
      pagos: {
        orderBy: {
          fechaPago: "desc"
        }
      },
      direccionEntrega: true,
      movimientosStock: true,
      alertas: true
    }
  });

  if (!pedido) {
    throw new AppError("El pedido indicado no existe", 404);
  }

  return pedido;
}

function construirRangoFecha(date?: string, from?: string, to?: string) {
  if (date) {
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

  if (!from && !to) {
    return undefined;
  }

  return {
    gte: from ? new Date(from) : undefined,
    lte: to ? new Date(to) : undefined
  };
}

export async function listarPedidosService(
  requestQuery: Request["query"],
  query: ListarPedidosQuery
) {
  const { page, limit, skip } = getPagination(requestQuery);
  const fechaEntrega = construirRangoFecha(query.date, query.from, query.to);

  const where: Prisma.PedidoWhereInput = {
    fechaEntrega,
    estadoPedido: query.status,
    tipoPedido: query.type,
    cliente: query.customer
      ? {
          OR: [
            {
              nombreCliente: {
                contains: query.customer,
                mode: "insensitive"
              }
            },
            {
              telefono: {
                contains: query.customer
              }
            }
          ]
        }
      : undefined
  };

  const pedidos = await prisma.pedido.findMany({
    where,
    include: {
      cliente: true,
      usuario: true,
      detallesPedido: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      },
      pagos: true,
      direccionEntrega: true
    },
    orderBy: {
      fechaPedido: "desc"
    }
  });

  const pedidosConResumen = pedidos.map((pedido: (typeof pedidos)[number]) =>
    agregarResumenPago(pedido)
  );

  const pedidosFiltrados = query.paymentStatus
    ? pedidosConResumen.filter((pedido) => pedido.estadoPago === query.paymentStatus)
    : pedidosConResumen;

  return buildPaginatedResponse(
    pedidosFiltrados.slice(skip, skip + limit),
    pedidosFiltrados.length,
    page,
    limit
  );
}

export async function listarPedidosDelDiaService() {
  const today = new Date();
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);

  const end = new Date(today);
  end.setHours(23, 59, 59, 999);

  const pedidos = await prisma.pedido.findMany({
    where: {
      fechaPedido: {
        gte: start,
        lte: end
      }
    },
    include: {
      cliente: true,
      usuario: true,
      detallesPedido: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      },
      pagos: true,
      direccionEntrega: true
    },
    orderBy: {
      fechaEntrega: "asc"
    }
  });

  return pedidos.map((pedido: (typeof pedidos)[number]) => agregarResumenPago(pedido));
}

export async function obtenerPedidoPorIdService(idPedido: number) {
  const pedido = await obtenerPedidoPorIdOError(idPedido);

  return agregarResumenPago(pedido);
}

export async function crearPedidoService(
  payload: CrearPedidoPayload,
  idUsuarioAutenticado?: number
) {
  const idUsuario = payload.idUsuario ?? idUsuarioAutenticado;

  if (!idUsuario) {
    throw new AppError("No se pudo identificar el usuario que registra el pedido", 401);
  }

  if (payload.tipoPedido === "delivery" && !payload.direccionEntrega) {
    throw new AppError("Los pedidos delivery necesitan direccion de entrega", 400);
  }

  const cliente = await prisma.cliente.findUnique({
    where: {
      idCliente: payload.idCliente
    }
  });

  if (!cliente) {
    throw new AppError("El cliente indicado no existe", 404);
  }

  const usuario = await prisma.usuario.findUnique({
    where: {
      idUsuario
    }
  });

  if (!usuario) {
    throw new AppError("El usuario indicado no existe", 404);
  }

  const variantes = (await prisma.varianteProducto.findMany({
    where: {
      idVariante: {
        in: payload.detallesPedido.map((detalle) => detalle.idVariante)
      },
      estado: "activo"
    },
    select: {
      idVariante: true,
      nombreVariante: true,
      precio: true,
      stockActual: true
    }
  })) as unknown as VariantePedido[];

  if (variantes.length !== payload.detallesPedido.length) {
    throw new AppError("Una o mas variantes no existen o estan inactivas", 404);
  }

  const variantesPorId = new Map<number, VariantePedido>(
    variantes.map((variante) => [variante.idVariante, variante])
  );

  const detallesParaCrear = payload.detallesPedido.map((detalle) => {
    const variante = variantesPorId.get(detalle.idVariante);

    if (!variante) {
      throw new AppError("Variante no encontrada", 404);
    }

    if (variante.stockActual < detalle.cantidad) {
      throw new AppError(`Stock insuficiente para ${variante.nombreVariante}`, 409);
    }

    const precioUnitario = Number(variante.precio);
    const subtotal = precioUnitario * detalle.cantidad + detalle.cargoExtra;

    return {
      idVariante: detalle.idVariante,
      cantidad: detalle.cantidad,
      precioUnitario,
      cargoExtra: detalle.cargoExtra,
      subtotal,
      observacionPersonalizada: detalle.observacionPersonalizada
    };
  });

  const subtotal = detallesParaCrear.reduce(
    (total: number, detalle) => total + Number(detalle.subtotal),
    0
  );

  const montoPagado = payload.pagos.reduce(
    (total: number, pago) => total + pago.monto,
    0
  );

  const fechaPedido = payload.fechaPedido ? new Date(payload.fechaPedido) : new Date();

  const pedido = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const pedidoCreado = await tx.pedido.create({
      data: {
        idCliente: payload.idCliente,
        idUsuario,
        fechaPedido,
        fechaEntrega: new Date(payload.fechaEntrega),
        tipoPedido: payload.tipoPedido,
        estadoPedido: payload.estadoPedido,
        subtotal,
        montoPagado,
        observacionGeneral: payload.observacionGeneral,
        detallesPedido: {
          create: detallesParaCrear
        },
        pagos: {
          create: payload.pagos.map((pago) => ({
            fechaPago: pago.fechaPago ? new Date(pago.fechaPago) : new Date(),
            monto: pago.monto,
            metodoPago: pago.metodoPago,
            observacion: pago.observacion
          }))
        },
        direccionEntrega: payload.direccionEntrega
          ? {
              create: payload.direccionEntrega
            }
          : undefined
      },
      include: {
        cliente: true,
        usuario: true,
        detallesPedido: true,
        pagos: true,
        direccionEntrega: true
      }
    });

    for (const detalle of detallesParaCrear) {
      await tx.varianteProducto.update({
        where: {
          idVariante: detalle.idVariante
        },
        data: {
          stockActual: {
            decrement: detalle.cantidad
          }
        }
      });

      await tx.movimientoStock.create({
        data: {
          idVariante: detalle.idVariante,
          idPedidoReferencia: pedidoCreado.idPedido,
          fechaMovimiento: fechaPedido,
          tipoMovimiento: "salida",
          motivoMovimiento: "venta",
          cantidad: detalle.cantidad,
          nota: `Salida por pedido ${pedidoCreado.idPedido}`
        }
      });
    }

    return pedidoCreado;
  });

  return {
    ...pedido,
    estadoPago: getPaymentStatus(subtotal, montoPagado),
    saldoPendiente: subtotal - montoPagado
  };
}

export async function actualizarPedidoService(
  idPedido: number,
  payload: ActualizarPedidoPayload
) {
  const pedidoActual = await obtenerPedidoPorIdOError(idPedido);

  if (["entregado", "cancelado"].includes(pedidoActual.estadoPedido)) {
    throw new AppError("No se puede modificar un pedido entregado o cancelado", 409);
  }

  if (payload.tipoPedido === "delivery" && !payload.direccionEntrega && !pedidoActual.direccionEntrega) {
    throw new AppError("Los pedidos delivery necesitan direccion de entrega", 400);
  }

  if (payload.idCliente) {
    const cliente = await prisma.cliente.findUnique({
      where: {
        idCliente: payload.idCliente
      }
    });

    if (!cliente) {
      throw new AppError("El cliente indicado no existe", 404);
    }
  }

  const pedido = await prisma.pedido.update({
    where: {
      idPedido
    },
    data: {
      idCliente: payload.idCliente,
      fechaEntrega: payload.fechaEntrega ? new Date(payload.fechaEntrega) : undefined,
      tipoPedido: payload.tipoPedido,
      observacionGeneral: payload.observacionGeneral,
      direccionEntrega: payload.direccionEntrega
        ? {
            upsert: {
              create: payload.direccionEntrega,
              update: payload.direccionEntrega
            }
          }
        : undefined
    },
    include: {
      cliente: true,
      usuario: true,
      detallesPedido: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      },
      pagos: true,
      direccionEntrega: true
    }
  });

  return agregarResumenPago(pedido);
}

export async function actualizarEstadoPedidoService(
  idPedido: number,
  payload: ActualizarEstadoPedidoPayload
) {
  const pedidoActual = await obtenerPedidoPorIdOError(idPedido);

  if (pedidoActual.estadoPedido === "cancelado") {
    throw new AppError("No se puede cambiar el estado de un pedido cancelado", 409);
  }

  const pedido = await prisma.pedido.update({
    where: {
      idPedido
    },
    data: {
      estadoPedido: payload.estadoPedido
    },
    include: {
      cliente: true,
      usuario: true,
      detallesPedido: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      },
      pagos: true,
      direccionEntrega: true
    }
  });

  return agregarResumenPago(pedido);
}

export async function cancelarPedidoService(idPedido: number) {
  const pedidoActual = await obtenerPedidoPorIdOError(idPedido);

  if (pedidoActual.estadoPedido === "cancelado") {
    throw new AppError("El pedido ya esta cancelado", 409);
  }

  if (pedidoActual.estadoPedido === "entregado") {
    throw new AppError("No se puede cancelar un pedido entregado", 409);
  }

  const pedido = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const pedidoCancelado = await tx.pedido.update({
      where: {
        idPedido
      },
      data: {
        estadoPedido: "cancelado"
      },
      include: {
        cliente: true,
        usuario: true,
        detallesPedido: {
          include: {
            varianteProducto: {
              include: {
                producto: true
              }
            }
          }
        },
        pagos: true,
        direccionEntrega: true
      }
    });

    for (const detalle of pedidoActual.detallesPedido) {
      await tx.varianteProducto.update({
        where: {
          idVariante: detalle.idVariante
        },
        data: {
          stockActual: {
            increment: detalle.cantidad
          }
        }
      });

      await tx.movimientoStock.create({
        data: {
          idVariante: detalle.idVariante,
          idPedidoReferencia: idPedido,
          fechaMovimiento: new Date(),
          tipoMovimiento: "entrada",
          motivoMovimiento: "cancelacion",
          cantidad: detalle.cantidad,
          nota: `Reposicion de stock por cancelacion del pedido ${idPedido}`
        }
      });
    }

    return pedidoCancelado;
  });

  return agregarResumenPago(pedido);
}
