import type { Request } from "express";
import type { z } from "zod";

import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/app-error";
import { buildPaginatedResponse, getPagination } from "../../utils/pagination";
import { hashPassword } from "../../utils/password";
import type {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema
} from "./domain";

type CrearUsuarioPayload = z.infer<typeof createUserSchema>;
type ActualizarUsuarioPayload = z.infer<typeof updateUserSchema>;
type RestablecerContrasenaPayload = z.infer<typeof resetPasswordSchema>;

const usuarioSelect = {
  idUsuario: true,
  idRol: true,
  nombre: true,
  correo: true,
  estado: true,
  rol: true
};

export async function listarUsuariosService(requestQuery: Request["query"]) {
  const { page, limit, skip } = getPagination(requestQuery);

  const [usuarios, totalItems] = await Promise.all([
    prisma.usuario.findMany({
      select: usuarioSelect,
      orderBy: {
        nombre: "asc"
      },
      skip,
      take: limit
    }),
    prisma.usuario.count()
  ]);

  return buildPaginatedResponse(usuarios, totalItems, page, limit);
}

export async function obtenerUsuarioPorIdService(idUsuario: number) {
  const usuario = await prisma.usuario.findUnique({
    where: {
      idUsuario
    },
    select: usuarioSelect
  });

  if (!usuario) {
    throw new AppError("El usuario indicado no existe", 404);
  }

  return usuario;
}

export async function crearUsuarioService(payload: CrearUsuarioPayload) {
  await obtenerRolPorIdOError(payload.idRol);

  const existingUser = await prisma.usuario.findUnique({
    where: {
      correo: payload.correo
    }
  });

  if (existingUser) {
    throw new AppError("Ya existe un usuario con ese correo", 409);
  }

  return prisma.usuario.create({
    data: {
      idRol: payload.idRol,
      nombre: payload.nombre,
      correo: payload.correo,
      contrasena: hashPassword(payload.contrasena),
      estado: payload.estado
    },
    select: usuarioSelect
  });
}

export async function actualizarUsuarioService(
  idUsuario: number,
  payload: ActualizarUsuarioPayload
) {
  await obtenerUsuarioSimplePorIdOError(idUsuario);

  if (payload.idRol) {
    await obtenerRolPorIdOError(payload.idRol);
  }

  return prisma.usuario.update({
    where: {
      idUsuario
    },
    data: payload,
    select: usuarioSelect
  });
}

export async function alternarEstadoUsuarioService(idUsuario: number) {
  const usuario = await obtenerUsuarioSimplePorIdOError(idUsuario);

  return prisma.usuario.update({
    where: {
      idUsuario
    },
    data: {
      estado: usuario.estado.toLowerCase() === "activo" ? "inactivo" : "activo"
    },
    select: usuarioSelect
  });
}

export async function restablecerContrasenaUsuarioService(
  idUsuario: number,
  payload: RestablecerContrasenaPayload
) {
  await obtenerUsuarioSimplePorIdOError(idUsuario);

  await prisma.usuario.update({
    where: {
      idUsuario
    },
    data: {
      contrasena: hashPassword(payload.contrasenaTemporal)
    }
  });

  return {
    message: "Contrasena actualizada correctamente"
  };
}

async function obtenerRolPorIdOError(idRol: number) {
  const rol = await prisma.rol.findUnique({
    where: {
      idRol
    }
  });

  if (!rol) {
    throw new AppError("El rol indicado no existe", 404);
  }

  return rol;
}

async function obtenerUsuarioSimplePorIdOError(idUsuario: number) {
  const usuario = await prisma.usuario.findUnique({
    where: {
      idUsuario
    }
  });

  if (!usuario) {
    throw new AppError("El usuario indicado no existe", 404);
  }

  return usuario;
}
