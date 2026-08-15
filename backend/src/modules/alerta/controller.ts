import type { Request, Response } from "express";

import {
  alertParamsSchema,
  generateAlertsSchema,
  listAlertsQuerySchema
} from "./domain";
import {
  generateOperationalAlerts,
  listarAlertasActivasService,
  listarAlertasService,
  marcarAlertaActivaService,
  marcarAlertaRevisadaService,
  resolverAlertaService
} from "./service";

export async function listAlerts(request: Request, response: Response) {
  const query = listAlertsQuerySchema.parse(request.query);
  const alertas = await listarAlertasService(request.query, query);

  response.json(alertas);
}

export async function listActiveAlerts(request: Request, response: Response) {
  const alertas = await listarAlertasActivasService(request.query);

  response.json(alertas);
}

export async function generateAlerts(request: Request, response: Response) {
  const payload = generateAlertsSchema.parse(request.body);
  const fechaReferencia = payload.fechaReferencia
    ? new Date(payload.fechaReferencia)
    : new Date();

  const result = await generateOperationalAlerts(
    fechaReferencia,
    payload.horasPedidosProximos
  );

  response.status(201).json(result);
}

export async function reviewAlert(request: Request, response: Response) {
  const { alertId } = alertParamsSchema.parse(request.params);
  const alerta = await marcarAlertaRevisadaService(alertId);

  response.json(alerta);
}

export async function unreviewAlert(request: Request, response: Response) {
  const { alertId } = alertParamsSchema.parse(request.params);
  const alerta = await marcarAlertaActivaService(alertId);

  response.json(alerta);
}
export async function resolveAlert(request: Request, response: Response) {
  const { alertId } = alertParamsSchema.parse(request.params);
  const alerta = await resolverAlertaService(alertId);

  response.json(alerta);
}
