import type { Response } from "express";

import type { AuthenticatedRequest } from "../../middlewares/auth";
import { loginSchema } from "./domain";
import {
  loginService,
  logoutService,
  obtenerUsuarioAutenticadoService
} from "./service";

export async function login(request: AuthenticatedRequest, response: Response) {
  const payload = loginSchema.parse(request.body);
  const session = await loginService(payload);

  response.json(session);
}

export async function me(request: AuthenticatedRequest, response: Response) {
  const usuario = await obtenerUsuarioAutenticadoService(request.auth?.idUsuario);

  response.json(usuario);
}

export function logout(_request: AuthenticatedRequest, response: Response) {
  response.json(logoutService());
}
