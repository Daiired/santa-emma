import { prisma } from "../../lib/prisma";
import type { closeDaySchema, PedidoResumen } from "./domain";
import type { z } from "zod";

type CerrarDiaPayload = z.infer<typeof closeDaySchema>;

export function listarCierresService() {
  return prisma.reporteDiario.findMany({
    include: {
      reportesDetalle: {
        include: {
          varianteProducto: true
        }
      }
    },
    orderBy: {
      fechaReporte: "desc"
    }
  });
}

export async function cerrarDiaService(payload: CerrarDiaPayload) {
  const fecha = new Date(payload.fechaReporte);
  const inicio = new Date(fecha);
  inicio.setHours(0, 0, 0, 0);

  const fin = new Date(fecha);
  fin.setHours(23, 59, 59, 999);

  const pedidos = (await prisma.pedido.findMany({
    where: {
      fechaPedido: {
        gte: inicio,
        lte: fin
      },
      estadoPedido: {
        not: "cancelado"
      }
    },
    select: {
      subtotal: true,
      montoPagado: true
    }
  })) as unknown as PedidoResumen[];

  const totalVentas = pedidos.reduce(
    (suma: number, pedido: PedidoResumen) => suma + Number(pedido.subtotal),
    0
  );

  const totalPagado = pedidos.reduce(
    (suma: number, pedido: PedidoResumen) => suma + Number(pedido.montoPagado),
    0
  );

  const reporteExistente = await prisma.reporteDiario.findFirst({
    where: {
      fechaReporte: inicio
    }
  });

  const data = {
    fechaReporte: inicio,
    estadoReporte: "cerrado",
    totalVentas,
    totalPedidos: pedidos.length,
    totalPagado,
    totalPendiente: totalVentas - totalPagado,
    generadoPor: payload.generadoPor,
    fechaGeneracion: new Date()
  };

  const reporte = reporteExistente
    ? await prisma.reporteDiario.update({
        where: {
          idReporte: reporteExistente.idReporte
        },
        data
      })
    : await prisma.reporteDiario.create({
        data
      });

  return {
    reporte,
    resumen: {
      totalVentas,
      totalPedidos: pedidos.length,
      totalPagado,
      totalPendiente: totalVentas - totalPagado
    }
  };
}
