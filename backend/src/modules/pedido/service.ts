import { Prisma } from "@prisma/client";
import type { Request } from "express";
import type { z } from "zod";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { chileLocalDateTimeToUtc, getChileDayRange } from "../../utils/chile-date";
import { getPaymentStatus } from "../../utils/order-summary";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import { ALERT_TYPE } from "../alerta/domain";
import {
  crearAlertaActivaSiNoExiste,
  resolverAlertasPedidoProximoSiCorresponde,
  resolverAlertasStockSiCorresponde
} from "../alerta/service";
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

function agregarResumenPago<T extends { subtotal: unknown; montoPagado: unknown }>(pedido: T) {
  const subtotal = Number(pedido.subtotal);
  const montoPagado = Number(pedido.montoPagado);

  return {
    ...pedido,
    estadoPago: getPaymentStatus(subtotal, montoPagado),
    saldoPendiente: subtotal - montoPagado
  };
}

function normalizarTexto(valor = "") {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

async function obtenerIdClienteGenerico(): Promise<number> {
  const buscarOCrear = () => prisma.$transaction(async (tx) => {
    const clienteExistente = await tx.cliente.findFirst({
      where: {
        nombreCliente: {
          equals: "Cliente Genérico",
          mode: "insensitive"
        }
      },
      orderBy: {
        idCliente: "asc"
      }
    });

    if (clienteExistente) {
      return clienteExistente.idCliente;
    }

    const cliente = await tx.cliente.create({
      data: {
        nombreCliente: "Cliente Genérico",
        telefono: "",
        observacion: "Pedido registrado sin datos de cliente"
      }
    });

    return cliente.idCliente;
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable
  });

  try {
    return await buscarOCrear();
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034") {
      throw error;
    }

    const clienteCreadoEnParalelo = await prisma.cliente.findFirst({
      where: {
        nombreCliente: {
          equals: "Cliente Genérico",
          mode: "insensitive"
        }
      },
      orderBy: {
        idCliente: "asc"
      }
    });

    if (!clienteCreadoEnParalelo) {
      throw error;
    }

    return clienteCreadoEnParalelo.idCliente;
  }
}

function esEmpanadaFrita(variante: {
  nombreVariante?: string;
  producto?: {
    nombreProducto?: string;
  };
}) {
  const nombreProducto = normalizarTexto(variante.producto?.nombreProducto);
  const nombreVariante = normalizarTexto(variante.nombreVariante);

  return nombreProducto.includes("empanada frita") || nombreVariante.includes("empanada frita");
}

function debeControlarStock(variante?: {
  controlaStock: boolean;
  nombreVariante?: string;
  producto?: {
    nombreProducto?: string;
  };
} | null) {
  return Boolean(variante?.controlaStock) && !esEmpanadaFrita(variante ?? {});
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
    const { start, end } = getChileDayRange(date);

    return {
      gte: start,
      lte: end
    };
  }

  if (!from && !to) {
    return undefined;
  }

  return {
    gte: from ? chileLocalDateTimeToUtc(from) : undefined,
    lte: to ? chileLocalDateTimeToUtc(to) : undefined
  };
}

function getCostoDelivery(tipoPedido: string, costoDelivery?: number) {
  return tipoPedido === "delivery" ? costoDelivery ?? 0 : 0;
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
  const { start, end } = getChileDayRange();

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

  const idCliente = payload.clienteGenerico
    ? await obtenerIdClienteGenerico()
    : payload.idCliente;

  if (!idCliente) {
    throw new AppError("Debes indicar un cliente para el pedido", 400);
  }

  const cliente = await prisma.cliente.findUnique({
    where: {
      idCliente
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
      stockActual: true,
      stockMinimo: true,
      controlaStock: true,
      producto: {
        select: {
          nombreProducto: true
        }
      }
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

  const subtotalProductos = detallesParaCrear.reduce(
    (total: number, detalle) => total + Number(detalle.subtotal),
    0
  );
  const costoDelivery = getCostoDelivery(payload.tipoPedido, payload.costoDelivery);
  const subtotal = subtotalProductos + costoDelivery;

  const montoPagado = payload.pagos.reduce(
    (total: number, pago) => total + pago.monto,
    0
  );

  const fechaPedido = payload.fechaPedido ? chileLocalDateTimeToUtc(payload.fechaPedido) : new Date();

  const pedido = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const pedidoCreado = await tx.pedido.create({
      data: {
        idCliente,
        idUsuario,
        fechaPedido,
        fechaEntrega: chileLocalDateTimeToUtc(payload.fechaEntrega),
        tipoPedido: payload.tipoPedido,
        estadoPedido: payload.estadoPedido,
        subtotal,
        costoDelivery,
        montoPagado,
        observacionGeneral: payload.observacionGeneral,
        detallesPedido: {
          create: detallesParaCrear
        },
        pagos: {
          create: payload.pagos.map((pago) => ({
            fechaPago: pago.fechaPago ? chileLocalDateTimeToUtc(pago.fechaPago) : new Date(),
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
      const variante = variantesPorId.get(detalle.idVariante);

      if (!debeControlarStock(variante)) {
        continue;
      }

      const varianteActualizada = await tx.varianteProducto.update({
        where: {
          idVariante: detalle.idVariante
        },
        data: {
          stockActual: {
            decrement: detalle.cantidad
          }
        }
      });

      if (varianteActualizada.stockActual <= varianteActualizada.stockMinimo) {
        await crearAlertaActivaSiNoExiste(tx, {
          idVariante: detalle.idVariante,
          tipoAlerta: ALERT_TYPE.lowStock,
          mensaje: `Stock bajo para ${varianteActualizada.nombreVariante}. Stock actual: ${varianteActualizada.stockActual}, minimo: ${varianteActualizada.stockMinimo}.`
        });
      }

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

  return agregarResumenPago(pedido);
}

export async function actualizarPedidoService(
  idPedido: number,
  payload: ActualizarPedidoPayload
) {
  const pedidoActual = await obtenerPedidoPorIdOError(idPedido);
  const tipoPedido = payload.tipoPedido ?? pedidoActual.tipoPedido;

  if (tipoPedido === "delivery" && !payload.direccionEntrega && !pedidoActual.direccionEntrega) {
    throw new AppError("Los pedidos delivery necesitan direccion de entrega", 400);
  }

  const idCliente = payload.clienteGenerico
    ? await obtenerIdClienteGenerico()
    : payload.idCliente ?? pedidoActual.idCliente;

  if (payload.idCliente || payload.clienteGenerico) {
    const cliente = await prisma.cliente.findUnique({
      where: {
        idCliente
      }
    });

    if (!cliente) {
      throw new AppError("El cliente indicado no existe", 404);
    }
  }

  const detallesPayload = payload.detallesPedido;
  const detallesParaCrear = [] as Array<{
    idVariante: number;
    cantidad: number;
    precioUnitario: number;
    cargoExtra: number;
    subtotal: number;
    observacionPersonalizada: string;
  }>;
  const diferenciasPorVariante = new Map<number, number>();
  const costoDelivery = tipoPedido === "delivery"
    ? payload.costoDelivery ?? Number(pedidoActual.costoDelivery)
    : 0;
  let subtotal = Number(pedidoActual.subtotal) - Number(pedidoActual.costoDelivery) + costoDelivery;

  if (detallesPayload) {
    const variantes = (await prisma.varianteProducto.findMany({
      where: {
        idVariante: {
          in: Array.from(new Set(detallesPayload.map((detalle) => detalle.idVariante)))
        },
        estado: "activo"
      },
      select: {
        idVariante: true,
        nombreVariante: true,
        precio: true,
        stockActual: true,
        stockMinimo: true,
        controlaStock: true,
        producto: {
          select: {
            nombreProducto: true
          }
        }
      }
    })) as unknown as VariantePedido[];

    const variantesPorId = new Map<number, VariantePedido>(
      variantes.map((variante) => [variante.idVariante, variante])
    );

    if (variantesPorId.size !== new Set(detallesPayload.map((detalle) => detalle.idVariante)).size) {
      throw new AppError("Una o mas variantes no existen o estan inactivas", 404);
    }

    const cantidadesAnteriores = new Map<number, number>();
    for (const detalle of pedidoActual.detallesPedido) {
      cantidadesAnteriores.set(
        detalle.idVariante,
        (cantidadesAnteriores.get(detalle.idVariante) ?? 0) + detalle.cantidad
      );
    }

    const cantidadesNuevas = new Map<number, number>();
    for (const detalle of detallesPayload) {
      cantidadesNuevas.set(
        detalle.idVariante,
        (cantidadesNuevas.get(detalle.idVariante) ?? 0) + detalle.cantidad
      );

      const variante = variantesPorId.get(detalle.idVariante);

      if (!variante) {
        throw new AppError("Variante no encontrada", 404);
      }

      const precioUnitario = Number(variante.precio);
      const subtotalDetalle = precioUnitario * detalle.cantidad + detalle.cargoExtra;

      detallesParaCrear.push({
        idVariante: detalle.idVariante,
        cantidad: detalle.cantidad,
        precioUnitario,
        cargoExtra: detalle.cargoExtra,
        subtotal: subtotalDetalle,
        observacionPersonalizada: detalle.observacionPersonalizada
      });
    }

    const variantesEditadas = new Set<number>([
      ...cantidadesAnteriores.keys(),
      ...cantidadesNuevas.keys()
    ]);

    for (const idVariante of variantesEditadas) {
      const cantidadAnterior = cantidadesAnteriores.get(idVariante) ?? 0;
      const cantidadNueva = cantidadesNuevas.get(idVariante) ?? 0;
      const diferencia = cantidadNueva - cantidadAnterior;
      const varianteNueva = variantesPorId.get(idVariante);
      const detalleAnterior = pedidoActual.detallesPedido.find(
        (detalle) => detalle.idVariante === idVariante
      );
      const controlaStock = varianteNueva
        ? debeControlarStock(varianteNueva)
        : debeControlarStock(detalleAnterior?.varianteProducto);

      if (diferencia !== 0 && controlaStock) {
        diferenciasPorVariante.set(idVariante, diferencia);
      }
    }

    const subtotalProductos = detallesParaCrear.reduce(
      (total: number, detalle) => total + Number(detalle.subtotal),
      0
    );
    subtotal = subtotalProductos + costoDelivery;
  }

  const pedido = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    if (payload.cliente && !payload.clienteGenerico) {
      await tx.cliente.update({
        where: {
          idCliente
        },
        data: payload.cliente
      });
    }

    const movimientosParaCrear: Prisma.MovimientoStockCreateManyInput[] = [];

    for (const [idVariante, diferencia] of diferenciasPorVariante.entries()) {
      const varianteActualizada = await tx.varianteProducto.update({
        where: {
          idVariante
        },
        data: {
          stockActual: {
            increment: -diferencia
          }
        }
      });

      movimientosParaCrear.push({
        idVariante,
        idPedidoReferencia: idPedido,
        fechaMovimiento: new Date(),
        tipoMovimiento: diferencia > 0 ? "salida" : "entrada",
        motivoMovimiento: "edicion_pedido",
        cantidad: Math.abs(diferencia),
        nota: diferencia > 0
          ? `Ajuste de stock por aumento del pedido ${idPedido}`
          : `Reposicion de stock por edicion del pedido ${idPedido}`
      });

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
    }

    if (movimientosParaCrear.length > 0) {
      await tx.movimientoStock.createMany({
        data: movimientosParaCrear
      });
    }

    if (detallesPayload) {
      await tx.detallePedido.deleteMany({
        where: {
          idPedido
        }
      });

      if (detallesParaCrear.length > 0) {
        await tx.detallePedido.createMany({
          data: detallesParaCrear.map((detalle) => ({
            ...detalle,
            idPedido
          }))
        });
      }
    }

    const pedidoActualizado = await tx.pedido.update({
      where: {
        idPedido
      },
      data: {
        idCliente,
        fechaPedido: payload.fechaPedido ? chileLocalDateTimeToUtc(payload.fechaPedido) : undefined,
        fechaEntrega: payload.fechaEntrega ? chileLocalDateTimeToUtc(payload.fechaEntrega) : undefined,
        tipoPedido: payload.tipoPedido,
        estadoPedido: payload.estadoPedido,
        subtotal,
        costoDelivery,
        observacionGeneral: payload.observacionGeneral,
        direccionEntrega: tipoPedido === "delivery" && payload.direccionEntrega
          ? {
              upsert: {
                create: payload.direccionEntrega,
                update: payload.direccionEntrega
              }
            }
          : tipoPedido !== "delivery" && pedidoActual.direccionEntrega
            ? {
                delete: true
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

    await resolverAlertasPedidoProximoSiCorresponde(
      tx,
      idPedido,
      pedidoActualizado.estadoPedido
    );

    return pedidoActualizado;
  }, {
    timeout: 15000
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

  const pedido = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const pedidoActualizado = await tx.pedido.update({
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

    await resolverAlertasPedidoProximoSiCorresponde(
      tx,
      idPedido,
      pedidoActualizado.estadoPedido
    );

    return pedidoActualizado;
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
      if (!debeControlarStock(detalle.varianteProducto)) {
        continue;
      }

      const varianteActualizada = await tx.varianteProducto.update({
        where: {
          idVariante: detalle.idVariante
        },
        data: {
          stockActual: {
            increment: detalle.cantidad
          }
        }
      });

      await resolverAlertasStockSiCorresponde(
        tx,
        detalle.idVariante,
        varianteActualizada.stockActual,
        varianteActualizada.stockMinimo
      );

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

    await resolverAlertasPedidoProximoSiCorresponde(
      tx,
      idPedido,
      pedidoCancelado.estadoPedido
    );

    return pedidoCancelado;
  });

  return agregarResumenPago(pedido);
}
