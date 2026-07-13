import type { OrderSummary } from "./pedido.types";

export type DashboardAlert = {
  idAlerta: number;
  tipoAlerta: string;
  mensaje: string;
  estadoAlerta: string;
  fechaCreacion: string;
};

export type LowStockVariant = {
  idVariante: number;
  nombreVariante: string;
  stockActual: number;
  stockMinimo: number;
};

export type ProductionSuggestion = {
  idPrediccion: number;
  cantidadSugerida: number;
  criterioCalculo: string;
  varianteProducto: {
    nombreVariante: string;
    producto: {
      nombreProducto: string;
    };
  };
};

export type DashboardToday = {
  date: string;
  ordersToday: number;
  upcomingOrders: number;
  pendingPayments: number;
  activeAlerts: number;
  lowStockVariants: number;
  totalSales: number;
  totalPaid: number;
  totalPending: number;
  nextOrders: OrderSummary[];
  todayOrders: OrderSummary[];
  pendingPaymentOrders: OrderSummary[];
  lowStock: LowStockVariant[];
  alerts: DashboardAlert[];
  productionSuggestions: ProductionSuggestion[];
};
