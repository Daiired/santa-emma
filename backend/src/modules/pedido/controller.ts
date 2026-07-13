import type { Request, Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth";
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderParamsSchema,
  updateOrderSchema,
  updateOrderStatusSchema
} from "./domain";
import {
  actualizarEstadoPedidoService,
  actualizarPedidoService,
  cancelarPedidoService,
  crearPedidoService,
  listarPedidosDelDiaService,
  listarPedidosService,
  obtenerPedidoPorIdService
} from "./service";

export async function listOrders(request: Request, response: Response) {
  const query = listOrdersQuerySchema.parse(request.query);
  const pedidos = await listarPedidosService(request.query, query);

  response.json(pedidos);
}

export async function listTodayOrders(_request: Request, response: Response) {
  const pedidos = await listarPedidosDelDiaService();

  response.json(pedidos);
}

export async function getOrderById(request: Request, response: Response) {
  const { orderId } = orderParamsSchema.parse(request.params);
  const pedido = await obtenerPedidoPorIdService(orderId);

  response.json(pedido);
}

export async function createOrder(request: AuthenticatedRequest, response: Response) {
  const payload = createOrderSchema.parse(request.body);
  const pedido = await crearPedidoService(payload, request.auth?.idUsuario);

  response.status(201).json(pedido);
}

export async function updateOrder(request: Request, response: Response) {
  const { orderId } = orderParamsSchema.parse(request.params);
  const payload = updateOrderSchema.parse(request.body);
  const pedido = await actualizarPedidoService(orderId, payload);

  response.json(pedido);
}

export async function updateOrderStatus(request: Request, response: Response) {
  const { orderId } = orderParamsSchema.parse(request.params);
  const payload = updateOrderStatusSchema.parse(request.body);
  const pedido = await actualizarEstadoPedidoService(orderId, payload);

  response.json(pedido);
}

export async function cancelOrder(request: Request, response: Response) {
  const { orderId } = orderParamsSchema.parse(request.params);
  const pedido = await cancelarPedidoService(orderId);

  response.json(pedido);
}
