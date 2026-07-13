import type { Request, Response } from "express";

import {
  createProductSchema,
  createVariantSchema,
  productParamsSchema,
  productsByCategoryParamsSchema,
  updateProductSchema,
  updateVariantSchema,
  variantParamsSchema
} from "./domain";
import {
  actualizarProductoService,
  actualizarVarianteProductoService,
  alternarEstadoProductoService,
  alternarEstadoVarianteProductoService,
  crearProductoService,
  crearVarianteProductoService,
  listarProductosPorCategoriaService,
  listarProductosService
} from "./service";

export async function listProducts(request: Request, response: Response) {
  const productos = await listarProductosService(request.query);

  response.json(productos);
}

export async function listProductsByCategory(request: Request, response: Response) {
  const { categoryId } = productsByCategoryParamsSchema.parse(request.params);
  const productos = await listarProductosPorCategoriaService(categoryId, request.query);

  response.json(productos);
}

export async function createProduct(request: Request, response: Response) {
  const payload = createProductSchema.parse(request.body);
  const producto = await crearProductoService(payload);

  response.status(201).json(producto);
}

export async function updateProduct(request: Request, response: Response) {
  const { productId } = productParamsSchema.parse(request.params);
  const payload = updateProductSchema.parse(request.body);
  const productoActualizado = await actualizarProductoService(productId, payload);

  response.json(productoActualizado);
}

export async function toggleProductStatus(request: Request, response: Response) {
  const { productId } = productParamsSchema.parse(request.params);
  const productoActualizado = await alternarEstadoProductoService(productId);

  response.json(productoActualizado);
}

export async function createProductVariant(request: Request, response: Response) {
  const { productId } = productParamsSchema.parse(request.params);
  const payload = createVariantSchema.parse(request.body);
  const variante = await crearVarianteProductoService(productId, payload);

  response.status(201).json(variante);
}

export async function updateProductVariant(request: Request, response: Response) {
  const { variantId } = variantParamsSchema.parse(request.params);
  const payload = updateVariantSchema.parse(request.body);
  const varianteActualizada = await actualizarVarianteProductoService(variantId, payload);

  response.json(varianteActualizada);
}

export async function toggleProductVariantStatus(request: Request, response: Response) {
  const { variantId } = variantParamsSchema.parse(request.params);
  const varianteActualizada = await alternarEstadoVarianteProductoService(variantId);

  response.json(varianteActualizada);
}
