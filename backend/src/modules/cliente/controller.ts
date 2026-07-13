import type { Request, Response } from "express";

import {
  createCustomerSchema,
  customerParamsSchema,
  listCustomersQuerySchema,
  updateCustomerSchema
} from "./domain";
import {
  actualizarClienteService,
  crearClienteService,
  listarClientesService,
  obtenerClientePorIdService
} from "./service";

export async function listCustomers(request: Request, response: Response) {
  const query = listCustomersQuerySchema.parse(request.query);
  const clientes = await listarClientesService(request.query, query);

  response.json(clientes);
}

export async function getCustomerById(request: Request, response: Response) {
  const { customerId } = customerParamsSchema.parse(request.params);
  const cliente = await obtenerClientePorIdService(customerId);

  response.json(cliente);
}

export async function createCustomer(request: Request, response: Response) {
  const payload = createCustomerSchema.parse(request.body);
  const cliente = await crearClienteService(payload);

  response.status(201).json(cliente);
}

export async function updateCustomer(request: Request, response: Response) {
  const { customerId } = customerParamsSchema.parse(request.params);
  const payload = updateCustomerSchema.parse(request.body);
  const clienteActualizado = await actualizarClienteService(customerId, payload);

  response.json(clienteActualizado);
}
