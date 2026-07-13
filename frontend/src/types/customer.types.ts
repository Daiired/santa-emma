export type Customer = {
  idCliente: number;
  nombreCliente: string;
  telefono: string;
  observacion: string;
};

export type CreateCustomerPayload = {
  nombreCliente: string;
  telefono: string;
  observacion: string;
};
