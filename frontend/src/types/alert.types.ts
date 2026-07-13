import type { OrderListItem } from "./pedido.types";
import type { Product, ProductVariant } from "./producto.types";

export type AlertStatus = "activa" | "revisada" | "resuelta";

export type AlertType =
  | "stock_bajo"
  | "pago_pendiente"
  | "pedido_proximo"
  | "posible_sobreventa";

export type Alert = {
  idAlerta: number;
  idPedido: number | null;
  idVariante: number | null;
  tipoAlerta: AlertType | string;
  mensaje: string;
  fechaCreacion: string;
  estadoAlerta: AlertStatus | string;
  pedido?: OrderListItem | null;
  varianteProducto?: (ProductVariant & { producto: Product }) | null;
};

export type AlertsQuery = {
  status: string;
  type: string;
  date: string;
  page: number;
  limit: number;
};

export type GenerateAlertsPayload = {
  fechaReferencia?: string;
  horasPedidosProximos: number;
};
