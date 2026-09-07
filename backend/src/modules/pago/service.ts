import type { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { getPaymentStatus } from "../../utils/order-summary";
import { resolverAlertasPagoSiCorresponde } from "../alerta/service";
import type { createPaymentSchema } from "./domain";
import type { z } from "zod";

type CrearPagoPayload = z.infer<typeof createPaymentSchema>;

async function obtenerResumenPagoPedido(idPedido: number) {
  const pedido = await prisma.pedido.findUnique({
    where: {
      idPedido
    },
    include: {
      pagos: {
        orderBy: {
          fechaPago: "desc"
        }
      },
      detallesPedido: true
    }
  });

  if (!pedido) {
    throw new AppError("El pedido indicado no existe", 404);
  }

  const subtotalProductos = pedido.detallesPedido.reduce(
    (total: number, detalle) => total + Number(detalle.subtotal),
    0
  );
  const subtotal = subtotalProductos + Number(pedido.costoDelivery);
  const montoPagado = Number(pedido.montoPagado);

  return {
    pedido,
    subtotal,
    montoPagado,
    saldoPendiente: subtotal - montoPagado,
    estadoPago: getPaymentStatus(subtotal, montoPagado)
  };
}

export async function listarPagosPedidoService(idPedido: number) {
  const summary = await obtenerResumenPagoPedido(idPedido);

  return {
    pagos: summary.pedido.pagos,
    resumen: {
      subtotal: summary.subtotal,
      montoPagado: summary.montoPagado,
      saldoPendiente: summary.saldoPendiente,
      estadoPago: summary.estadoPago
    }
  };
}

export async function crearPagoPedidoService(
  idPedido: number,
  payload: CrearPagoPayload
) {
  const summary = await obtenerResumenPagoPedido(idPedido);

  if (summary.pedido.estadoPedido === "cancelado") {
    throw new AppError("No se pueden registrar pagos en un pedido cancelado", 409);
  }

  if (payload.monto > summary.saldoPendiente) {
    throw new AppError("El pago no puede ser mayor al saldo pendiente", 409);
  }

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const pago = await tx.pago.create({
      data: {
        idPedido,
        fechaPago: payload.fechaPago ? new Date(payload.fechaPago) : new Date(),
        monto: payload.monto,
        metodoPago: payload.metodoPago,
        observacion: payload.observacion
      }
    });

    const pagos = await tx.pago.findMany({
      where: {
        idPedido
      }
    });

    const nuevoMontoPagado = pagos.reduce(
      (total: number, pagoRegistrado) => total + Number(pagoRegistrado.monto),
      0
    );

    const pedido = await tx.pedido.update({
      where: {
        idPedido
      },
      data: {
        montoPagado: nuevoMontoPagado,
        subtotal: summary.subtotal
      }
    });

    await resolverAlertasPagoSiCorresponde(
      tx,
      idPedido,
      summary.subtotal,
      nuevoMontoPagado
    );

    return {
      pago,
      pedido,
      nuevoMontoPagado
    };
  });

  const subtotal = summary.subtotal;

  return {
    pago: result.pago,
    resumen: {
      subtotal,
      montoPagado: result.nuevoMontoPagado,
      saldoPendiente: subtotal - result.nuevoMontoPagado,
      estadoPago: getPaymentStatus(subtotal, result.nuevoMontoPagado)
    }
  };
}









