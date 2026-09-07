export type Category = {
  idCategoria: number;
  nombreCategoria: string;
  descripcion: string;
  estado: string;
};

export type CategoryPayload = {
  nombreCategoria: string;
  descripcion: string;
};

export type ProductVariant = {
  idVariante: number;
  idProducto: number;
  nombreVariante: string;
  precio: string | number;
  stockActual: number;
  stockMinimo: number;
  controlaStock: boolean;
  estado: string;
};

export type Product = {
  idProducto: number;
  idCategoria: number;
  nombreProducto: string;
  descripcion: string;
  permitePersonalizacion: boolean;
  estado: string;
  categoria: Category;
  variantes: ProductVariant[];
};

export type VariantPayload = {
  nombreVariante: string;
  precio: number;
  stockActual: number;
  stockMinimo: number;
  controlaStock: boolean;
};

export type ProductPayload = {
  idCategoria: number;
  nombreProducto: string;
  descripcion: string;
  permitePersonalizacion: boolean;
  variantes: VariantPayload[];
};

export type ProductUpdatePayload = {
  idCategoria: number;
  nombreProducto: string;
  descripcion: string;
  permitePersonalizacion: boolean;
};
