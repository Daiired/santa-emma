export type PaymentStatus = "PENDIENTE" | "PARCIAL" | "PAGADO";

export type OrderStatus =
  | "pendiente"
  | "en preparacion"
  | "listo"
  | "entregado"
  | "cancelado";

export type OrderType = "retiro" | "local" | "delivery";

export type CustomerSummary = {
  idCliente: number;
  nombreCliente: string;
  telefono: string;
  observacion?: string | null;
};

export type OrderListItem = {
  idPedido: number;
  idCliente: number;
  idUsuario: number;
  fechaPedido: string;
  fechaEntrega: string;
  tipoPedido: OrderType;
  estadoPedido: OrderStatus;
  subtotal: string | number;
  costoDelivery: string | number;
  montoPagado: string | number;
  observacionGeneral?: string | null;
  cliente: CustomerSummary;
  estadoPago: PaymentStatus;
  saldoPendiente: number;
};

export type OrderDetailItem = {
  idDetallePedido: number;
  idPedido: number;
  idVariante: number;
  cantidad: number;
  precioUnitario: string | number;
  cargoExtra: string | number;
  subtotal: string | number;
  observacionPersonalizada: string;
  varianteProducto: {
    idVariante: number;
    nombreVariante: string;
    controlaStock?: boolean;
    producto: {
      idProducto: number;
      nombreProducto: string;
    };
  };
};

export type OrderPayment = {
  idPago: number;
  idPedido: number;
  fechaPago: string;
  monto: string | number;
  metodoPago: string;
  observacion: string;
};

export type DeliveryAddress = {
  idDireccion: number;
  idPedido: number;
  direccion: string;
  comuna: string;
  referencia: string;
};

export type OrderDetail = OrderListItem & {
  usuario: {
    idUsuario: number;
    nombre: string;
    correo: string;
  };
  detallesPedido: OrderDetailItem[];
  pagos: OrderPayment[];
  direccionEntrega?: DeliveryAddress | null;
};

export type OrderSummary = {
  idPedido: number;
  nombreCliente: string;
  telefono: string;
  fechaPedido: string;
  fechaEntrega: string;
  tipoPedido: OrderType;
  estadoPedido: OrderStatus;
  total: number;
  montoPagado: number;
  saldoPendiente: number;
  estadoPago: PaymentStatus;
};

export type OrdersQuery = {
  page?: number;
  limit?: number;
  date?: string;
  status?: string;
  type?: string;
  customer?: string;
  paymentStatus?: PaymentStatus | "";
};

export type CreateOrderItemPayload = {
  idVariante: number;
  cantidad: number;
  cargoExtra: number;
  observacionPersonalizada: string;
};

export type CreateOrderPaymentPayload = {
  monto: number;
  metodoPago: string;
  observacion: string;
};

export type CreateOrderPayload = {
  idCliente?: number;
  clienteGenerico?: boolean;
  fechaPedido?: string;
  fechaEntrega: string;
  tipoPedido: OrderType;
  estadoPedido: OrderStatus;
  observacionGeneral: string;
  costoDelivery?: number;
  detallesPedido: CreateOrderItemPayload[];
  pagos: CreateOrderPaymentPayload[];
  direccionEntrega?: {
    direccion: string;
    comuna: string;
    referencia: string;
  };
};

export type UpdateOrderPayload = {
  idCliente?: number;
  clienteGenerico?: boolean;
  cliente?: {
    nombreCliente: string;
    telefono: string;
    observacion: string;
  };
  fechaPedido: string;
  fechaEntrega: string;
  tipoPedido: OrderType;
  estadoPedido: OrderStatus;
  observacionGeneral: string;
  costoDelivery?: number;
  detallesPedido: CreateOrderItemPayload[];
  direccionEntrega?: {
    direccion: string;
    comuna: string;
    referencia: string;
  };
};

export type UpdateOrderStatusPayload = {
  estadoPedido: OrderStatus;
};
