import type { Request, Response } from "express";

import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import {
  demandHistoryQuerySchema,
  forecastQuerySchema,
  recalculateForecastSchema
} from "./domain";
import {
  getDemandForecastByDate,
  getDemandHistory,
  recalculateDemandForecast
} from "./service";

export async function getForecast(request: Request, response: Response) {
  const query = forecastQuerySchema.parse(request.query);
  const forecast = await getDemandForecastByDate(query.date);

  response.json(forecast);
}

export async function recalculateForecast(request: Request, response: Response) {
  const payload = recalculateForecastSchema.parse(request.body);
  const forecast = await recalculateDemandForecast(payload.date, payload.historyDays);

  response.status(201).json({
    forecast,
    summary: {
      date: payload.date,
      historyDays: payload.historyDays,
      variantsCalculated: forecast.length
    }
  });
}

export async function getHistory(request: Request, response: Response) {
  const query = demandHistoryQuerySchema.parse(request.query);
  const { page, limit, skip } = getPagination(request.query);
  const result = await getDemandHistory({
    variantId: query.variantId,
    from: query.from,
    to: query.to,
    skip,
    limit
  });

  response.json(buildPaginatedResponse(result.history, result.totalItems, page, limit));
}
