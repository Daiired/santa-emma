import type { Alert } from "./alert.types";
import type { OrderListItem } from "./pedido.types";
import type { Product, ProductVariant } from "./producto.types";

export type DailyReportStatus = "abierto" | "cerrado";

export type DailyReportItem = {
  idReporteDetalle: number;
  idReporte: number;
  idVariante: number;
  cantidadVendida: number;
  totalVendido: string | number;
  varianteProducto: ProductVariant & {
    producto: Product;
  };
};

export type DailyReport = {
  idReporte: number;
  fechaReporte: string;
  estadoReporte: DailyReportStatus | string;
  totalVentas: string | number;
  totalPedidos: number;
  totalPagado: string | number;
  totalPendiente: string | number;
  generadoPor: string;
  fechaGeneracion: string;
  reportesDetalle: DailyReportItem[];
};

export type SoldProductSummary = {
  idVariante: number;
  nombreProducto: string;
  nombreVariante: string;
  cantidadVendida: number;
  totalVendido: number;
};

export type DailyReportSummary = {
  totalVentas: number;
  totalPedidos: number;
  totalPagado: number;
  totalPendiente: number;
  productosMasVendidos: SoldProductSummary[];
};

export type DailyReportResult = {
  reporte: DailyReport;
  pedidos: OrderListItem[];
  pagosDelDia: unknown[];
  pagosPendientes: OrderListItem[];
  alertas: Alert[];
  predicciones: unknown[];
  productosVendidos: SoldProductSummary[];
  resumen: DailyReportSummary;
};
