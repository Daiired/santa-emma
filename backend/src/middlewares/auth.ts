import type { NextFunction, Request, Response } from "express";

import { prisma } from "../lib/prisma";
import { AppError } from "../utils/app-error";
import { verifyAuthToken, type AuthTokenPayload } from "../utils/token";

export type AuthenticatedRequest = Request & {
  auth?: AuthTokenPayload;
};

export async function authMiddleware(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction
) {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    throw new AppError("Token de autenticacion requerido", 401);
  }

  const token = authorization.replace("Bearer ", "");
  const payload = verifyAuthToken(token);

  if (!payload) {
    throw new AppError("Token invalido o expirado", 401);
  }

  const usuario = await prisma.usuario.findUnique({
    where: {
      idUsuario: payload.idUsuario
    },
    include: {
      rol: true
    }
  });

  if (!usuario || usuario.estado.toLowerCase() !== "activo") {
    throw new AppError("Usuario no autorizado", 401);
  }

  request.auth = {
    idUsuario: usuario.idUsuario,
    correo: usuario.correo,
    nombreRol: usuario.rol.nombreRol,
    exp: payload.exp
  };

  next();
}
