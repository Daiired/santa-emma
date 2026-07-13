import type { Request, Response } from "express";

import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
  userParamsSchema
} from "./domain";
import {
  actualizarUsuarioService,
  alternarEstadoUsuarioService,
  crearUsuarioService,
  listarUsuariosService,
  obtenerUsuarioPorIdService,
  restablecerContrasenaUsuarioService
} from "./service";

export async function listUsers(request: Request, response: Response) {
  const usuarios = await listarUsuariosService(request.query);

  response.json(usuarios);
}

export async function getUserById(request: Request, response: Response) {
  const { userId } = userParamsSchema.parse(request.params);
  const usuario = await obtenerUsuarioPorIdService(userId);

  response.json(usuario);
}

export async function createUser(request: Request, response: Response) {
  const payload = createUserSchema.parse(request.body);
  const usuario = await crearUsuarioService(payload);

  response.status(201).json(usuario);
}

export async function updateUser(request: Request, response: Response) {
  const { userId } = userParamsSchema.parse(request.params);
  const payload = updateUserSchema.parse(request.body);
  const usuarioActualizado = await actualizarUsuarioService(userId, payload);

  response.json(usuarioActualizado);
}

export async function toggleUserStatus(request: Request, response: Response) {
  const { userId } = userParamsSchema.parse(request.params);
  const usuarioActualizado = await alternarEstadoUsuarioService(userId);

  response.json(usuarioActualizado);
}

export async function resetUserPassword(request: Request, response: Response) {
  const { userId } = userParamsSchema.parse(request.params);
  const payload = resetPasswordSchema.parse(request.body);
  const result = await restablecerContrasenaUsuarioService(userId, payload);

  response.json(result);
}
