import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { verifyPassword } from "../../utils/password";
import { createAuthToken } from "../../utils/token";
import type { loginSchema } from "./domain";
import type { z } from "zod";

type LoginPayload = z.infer<typeof loginSchema>;

const usuarioSelect = {
  idUsuario: true,
  idRol: true,
  nombre: true,
  correo: true,
  estado: true,
  rol: true
};

export async function loginService(payload: LoginPayload) {
  const usuario = await prisma.usuario.findUnique({
    where: {
      correo: payload.correo
    },
    include: {
      rol: true
    }
  });

  if (!usuario || usuario.estado.toLowerCase() !== "activo") {
    throw new AppError("Credenciales invalidas", 401);
  }

  const validPassword = verifyPassword(payload.contrasena, usuario.contrasena);

  if (!validPassword) {
    throw new AppError("Credenciales invalidas", 401);
  }

  const token = createAuthToken({
    idUsuario: usuario.idUsuario,
    correo: usuario.correo,
    nombreRol: usuario.rol.nombreRol
  });

  return {
    token,
    usuario: {
      idUsuario: usuario.idUsuario,
      idRol: usuario.idRol,
      nombre: usuario.nombre,
      correo: usuario.correo,
      estado: usuario.estado,
      rol: usuario.rol
    }
  };
}

export async function obtenerUsuarioAutenticadoService(idUsuario?: number) {
  if (!idUsuario) {
    throw new AppError("Token de autenticacion requerido", 401);
  }

  const usuario = await prisma.usuario.findUnique({
    where: {
      idUsuario
    },
    select: usuarioSelect
  });

  if (!usuario) {
    throw new AppError("Usuario no encontrado", 404);
  }

  return usuario;
}

export function logoutService() {
  return {
    message: "Sesion cerrada correctamente"
  };
}
