import type { Product, ProductVariant } from "./producto.types";

export type StockMovementType = "entrada" | "salida" | "ajuste" | "merma";

export type InventoryMovement = {
  idMovimientoStock: number;
  idVariante: number;
  idPedidoReferencia: number | null;
  fechaMovimiento: string;
  tipoMovimiento: StockMovementType;
  motivoMovimiento: string;
  cantidad: number;
  nota: string;
  varianteProducto: ProductVariant & {
    producto: Product;
  };
};

export type InventoryMovementPayload = {
  idVariante: number;
  tipoMovimiento: StockMovementType;
  motivoMovimiento: string;
  cantidad: number;
  nota: string;
};
