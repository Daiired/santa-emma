import type { PaginatedResponse } from "./api.types";
import type { Product, ProductVariant } from "./producto.types";

export type DemandForecast = {
  idPrediccion: number;
  idVariante: number;
  fechaPrediccion: string;
  cantidadSugerida: number;
  criterioCalculo: string;
  fechaCalculo: string;
  varianteProducto: ProductVariant & {
    producto: Product;
  };
};

export type RecalculateDemandResponse = {
  forecast: DemandForecast[];
  summary: {
    date: string;
    historyDays: number;
    variantsCalculated: number;
  };
};

export type DemandHistoryResponse = PaginatedResponse<DemandForecast>;
