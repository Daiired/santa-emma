import type { Prisma } from "@prisma/client";
import ExcelJS from "exceljs";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { REPORT_STATUS } from "./domain";

type ExcelCellValue = string | number | Date | null;

function getDateOnly(date: string | Date) {
  const parsedDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
    : typeof date === "string"
      ? new Date(date)
      : new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const dateOnly = new Date(parsedDate);
  dateOnly.setHours(0, 0, 0, 0);

  return dateOnly;
}

function getEndOfDay(date: Date) {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  return end;
}

function toNumber(value: unknown) {
  return Number(value);
}

function normalizeGeneratedBy(generatedBy?: string) {
  return (generatedBy ?? "Sistema").slice(0, 20);
}

function addWorksheet(
  workbook: ExcelJS.Workbook,
  name: string,
  rows: ExcelCellValue[][]
) {
  const worksheet = workbook.addWorksheet(name);
  worksheet.addRows(rows);

  const headerRow = worksheet.getRow(1);
  headerRow.font = {
    bold: true
  };

  worksheet.columns.forEach((column) => {
    let maxLength = 12;

    column.eachCell?.((cell) => {
      const value = cell.value instanceof Date
        ? cell.value.toISOString()
        : String(cell.value ?? "");

      maxLength = Math.max(maxLength, value.length + 2);
    });

    column.width = Math.min(maxLength, 45);
  });

  return worksheet;
}

async function getReportOrThrow(idReporte: number) {
  const reporte = await prisma.reporteDiario.findUnique({
    where: {
      idReporte
    },
    include: {
      reportesDetalle: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      }
    }
  });

  if (!reporte) {
    throw new AppError("El reporte indicado no existe", 404);
  }

  return reporte;
}

async function collectDailyData(date: string | Date) {
  const fechaReporte = getDateOnly(date);
  const fin = getEndOfDay(fechaReporte);

  const pedidos = await prisma.pedido.findMany({
    where: {
      fechaEntrega: {
        gte: fechaReporte,
        lte: fin
      },
      estadoPedido: {
        not: "cancelado"
      }
    },
    include: {
      cliente: true,
      pagos: true,
      detallesPedido: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      }
    },
    orderBy: {
      fechaEntrega: "asc"
    }
  });

  const pagosDelDia = await prisma.pago.findMany({
    where: {
      fechaPago: {
        gte: fechaReporte,
        lte: fin
      }
    },
    include: {
      pedido: {
        include: {
          cliente: true
        }
      }
    },
    orderBy: {
      fechaPago: "asc"
    }
  });

  const alertas = await prisma.alerta.findMany({
    where: {
      fechaCreacion: {
        gte: fechaReporte,
        lte: fin
      }
    },
    include: {
      pedido: true,
      varianteProducto: true
    },
    orderBy: {
      fechaCreacion: "asc"
    }
  });

  const predicciones = await prisma.prediccionDemanda.findMany({
    where: {
      fechaPrediccion: fechaReporte
    },
    include: {
      varianteProducto: {
        include: {
          producto: true
        }
      }
    },
    orderBy: {
      cantidadSugerida: "desc"
    }
  });

  const productosMap = new Map<
    number,
    {
      idVariante: number;
      nombreProducto: string;
      nombreVariante: string;
      cantidadVendida: number;
      totalVendido: number;
    }
  >();

  for (const pedido of pedidos) {
    for (const detalle of pedido.detallesPedido) {
      const current = productosMap.get(detalle.idVariante) ?? {
        idVariante: detalle.idVariante,
        nombreProducto: detalle.varianteProducto.producto.nombreProducto,
        nombreVariante: detalle.varianteProducto.nombreVariante,
        cantidadVendida: 0,
        totalVendido: 0
      };

      current.cantidadVendida += detalle.cantidad;
      current.totalVendido += toNumber(detalle.subtotal);
      productosMap.set(detalle.idVariante, current);
    }
  }

  const productosVendidos = Array.from(productosMap.values()).sort(
    (a, b) => b.cantidadVendida - a.cantidadVendida
  );

  const totalVentas = pedidos.reduce(
    (total: number, pedido) => total + toNumber(pedido.subtotal),
    0
  );
  const totalPagado = pedidos.reduce(
    (total: number, pedido) => total + toNumber(pedido.montoPagado),
    0
  );
  const totalPendiente = totalVentas - totalPagado;

  return {
    fechaReporte,
    pedidos,
    pagosDelDia,
    alertas,
    predicciones,
    productosVendidos,
    resumen: {
      totalVentas,
      totalPedidos: pedidos.length,
      totalPagado,
      totalPendiente,
      productosMasVendidos: productosVendidos.slice(0, 5)
    }
  };
}

export async function getDailyReportByDate(date: string) {
  const fechaReporte = getDateOnly(date);

  return prisma.reporteDiario.findFirst({
    where: {
      fechaReporte
    },
    include: {
      reportesDetalle: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        },
        orderBy: {
          cantidadVendida: "desc"
        }
      }
    }
  });
}

export async function generateDailyReport(date: string, generatedBy?: string) {
  const dailyData = await collectDailyData(date);
  const existingReport = await getDailyReportByDate(date);

  if (existingReport?.estadoReporte === REPORT_STATUS.closed) {
    throw new AppError("No se puede regenerar un reporte cerrado", 409);
  }

  const reporte = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const savedReport = existingReport
      ? await tx.reporteDiario.update({
          where: {
            idReporte: existingReport.idReporte
          },
          data: {
            estadoReporte: REPORT_STATUS.open,
            totalVentas: dailyData.resumen.totalVentas,
            totalPedidos: dailyData.resumen.totalPedidos,
            totalPagado: dailyData.resumen.totalPagado,
            totalPendiente: dailyData.resumen.totalPendiente,
            generadoPor: normalizeGeneratedBy(generatedBy),
            fechaGeneracion: new Date()
          }
        })
      : await tx.reporteDiario.create({
          data: {
            fechaReporte: dailyData.fechaReporte,
            estadoReporte: REPORT_STATUS.open,
            totalVentas: dailyData.resumen.totalVentas,
            totalPedidos: dailyData.resumen.totalPedidos,
            totalPagado: dailyData.resumen.totalPagado,
            totalPendiente: dailyData.resumen.totalPendiente,
            generadoPor: normalizeGeneratedBy(generatedBy),
            fechaGeneracion: new Date()
          }
        });

    await tx.reporteDetalle.deleteMany({
      where: {
        idReporte: savedReport.idReporte
      }
    });

    for (const producto of dailyData.productosVendidos) {
      await tx.reporteDetalle.create({
        data: {
          idReporte: savedReport.idReporte,
          idVariante: producto.idVariante,
          cantidadVendida: producto.cantidadVendida,
          totalVendido: producto.totalVendido
        }
      });
    }

    return savedReport;
  });

  const reporteCompleto = await getReportOrThrow(reporte.idReporte);

  return {
    reporte: reporteCompleto,
    pedidos: dailyData.pedidos,
    pagosDelDia: dailyData.pagosDelDia,
    pagosPendientes: dailyData.pedidos.filter(
      (pedido) => toNumber(pedido.montoPagado) < toNumber(pedido.subtotal)
    ),
    alertas: dailyData.alertas,
    predicciones: dailyData.predicciones,
    productosVendidos: dailyData.productosVendidos,
    resumen: dailyData.resumen
  };
}

export async function closeDailyReport(date: string, generatedBy?: string) {
  const existingReport = await getDailyReportByDate(date);
  const result = existingReport
    ? { reporte: existingReport }
    : await generateDailyReport(date, generatedBy);

  const reporteCerrado = await prisma.reporteDiario.update({
    where: {
      idReporte: result.reporte.idReporte
    },
    data: {
      estadoReporte: REPORT_STATUS.closed,
      generadoPor: normalizeGeneratedBy(generatedBy ?? result.reporte.generadoPor),
      fechaGeneracion: new Date()
    },
    include: {
      reportesDetalle: {
        include: {
          varianteProducto: {
            include: {
              producto: true
            }
          }
        }
      }
    }
  });

  return reporteCerrado;
}

export async function buildDailyReportExcel(idReporte: number) {
  const reporte = await getReportOrThrow(idReporte);
  const dailyData = await collectDailyData(reporte.fechaReporte);

  const rowsResumen = [
    ["Campo", "Valor"],
    ["Fecha reporte", reporte.fechaReporte],
    ["Estado", reporte.estadoReporte],
    ["Total ventas", toNumber(reporte.totalVentas)],
    ["Total pedidos", reporte.totalPedidos],
    ["Total pagado", toNumber(reporte.totalPagado)],
    ["Total pendiente", toNumber(reporte.totalPendiente)],
    ["Generado por", reporte.generadoPor],
    ["Fecha generacion", reporte.fechaGeneracion]
  ];

  const rowsPedidos = [
    ["ID", "Cliente", "Tipo", "Estado", "Fecha pedido", "Fecha entrega", "Total", "Pagado", "Pendiente"],
    ...dailyData.pedidos.map((pedido) => [
      pedido.idPedido,
      pedido.cliente.nombreCliente,
      pedido.tipoPedido,
      pedido.estadoPedido,
      pedido.fechaPedido,
      pedido.fechaEntrega,
      toNumber(pedido.subtotal),
      toNumber(pedido.montoPagado),
      toNumber(pedido.subtotal) - toNumber(pedido.montoPagado)
    ])
  ];

  const rowsProductos = [
    ["Producto", "Variante", "Cantidad vendida", "Total vendido"],
    ...reporte.reportesDetalle.map((detalle) => [
      detalle.varianteProducto.producto.nombreProducto,
      detalle.varianteProducto.nombreVariante,
      detalle.cantidadVendida,
      toNumber(detalle.totalVendido)
    ])
  ];

  const rowsPagos = [
    ["ID pago", "ID pedido", "Cliente", "Fecha pago", "Metodo", "Monto", "Observacion"],
    ...dailyData.pagosDelDia.map((pago) => [
      pago.idPago,
      pago.idPedido,
      pago.pedido.cliente.nombreCliente,
      pago.fechaPago,
      pago.metodoPago,
      toNumber(pago.monto),
      pago.observacion
    ])
  ];

  const rowsPagosPendientes = [
    ["ID pedido", "Cliente", "Total", "Pagado", "Pendiente"],
    ...dailyData.pedidos
      .filter((pedido) => toNumber(pedido.montoPagado) < toNumber(pedido.subtotal))
      .map((pedido) => [
        pedido.idPedido,
        pedido.cliente.nombreCliente,
        toNumber(pedido.subtotal),
        toNumber(pedido.montoPagado),
        toNumber(pedido.subtotal) - toNumber(pedido.montoPagado)
      ])
  ];

  const rowsAlertas = [
    ["ID alerta", "Tipo", "Estado", "Fecha", "Mensaje"],
    ...dailyData.alertas.map((alerta) => [
      alerta.idAlerta,
      alerta.tipoAlerta,
      alerta.estadoAlerta,
      alerta.fechaCreacion,
      alerta.mensaje
    ])
  ];

  const rowsProduccion = [
    ["Producto", "Variante", "Cantidad sugerida", "Criterio"],
    ...dailyData.predicciones.map((prediccion) => [
      prediccion.varianteProducto.producto.nombreProducto,
      prediccion.varianteProducto.nombreVariante,
      prediccion.cantidadSugerida,
      prediccion.criterioCalculo
    ])
  ];

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Santa Emma";
  workbook.created = new Date();

  addWorksheet(workbook, "Resumen", rowsResumen);
  addWorksheet(workbook, "Pedidos", rowsPedidos);
  addWorksheet(workbook, "Productos vendidos", rowsProductos);
  addWorksheet(workbook, "Pagos", rowsPagos);
  addWorksheet(workbook, "Pagos pendientes", rowsPagosPendientes);
  addWorksheet(workbook, "Alertas", rowsAlertas);
  addWorksheet(workbook, "Produccion sugerida", rowsProduccion);

  const buffer = await workbook.xlsx.writeBuffer();

  return Buffer.from(buffer);
}
