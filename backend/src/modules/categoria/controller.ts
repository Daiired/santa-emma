import type { Request, Response } from "express";

import { categoryParamsSchema, createCategorySchema, updateCategorySchema } from "./domain";
import {
  actualizarCategoriaService,
  alternarEstadoCategoriaService,
  crearCategoriaService,
  listarCategoriasService
} from "./service";

export async function listCategories(_request: Request, response: Response) {
  const categorias = await listarCategoriasService();

  response.json(categorias);
}

export async function createCategory(request: Request, response: Response) {
  const payload = createCategorySchema.parse(request.body);
  const categoria = await crearCategoriaService(payload);

  response.status(201).json(categoria);
}

export async function updateCategory(request: Request, response: Response) {
  const { categoryId } = categoryParamsSchema.parse(request.params);
  const payload = updateCategorySchema.parse(request.body);
  const categoriaActualizada = await actualizarCategoriaService(categoryId, payload);

  response.json(categoriaActualizada);
}

export async function toggleCategoryStatus(request: Request, response: Response) {
  const { categoryId } = categoryParamsSchema.parse(request.params);
  const categoriaActualizada = await alternarEstadoCategoriaService(categoryId);

  response.json(categoriaActualizada);
}
