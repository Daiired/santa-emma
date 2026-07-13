import type { Request, Response } from "express";

import { createPaymentSchema, paymentOrderParamsSchema } from "./domain";
import { crearPagoPedidoService, listarPagosPedidoService } from "./service";

export async function listOrderPayments(request: Request, response: Response) {
  const { orderId } = paymentOrderParamsSchema.parse(request.params);
  const pagos = await listarPagosPedidoService(orderId);

  response.json(pagos);
}

export async function createOrderPayment(request: Request, response: Response) {
  const { orderId } = paymentOrderParamsSchema.parse(request.params);
  const payload = createPaymentSchema.parse(request.body);
  const pago = await crearPagoPedidoService(orderId, payload);

  response.status(201).json(pago);
}
