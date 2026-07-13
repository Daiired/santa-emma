import type { PaginatedResponse } from "./api.types";
import type { Role } from "./auth.types";

export type InternalUser = {
  idUsuario: number;
  idRol: number;
  nombre: string;
  correo: string;
  estado: string;
  rol: Role & {
    idRol: number;
  };
};

export type UserPayload = {
  idRol: number;
  nombre: string;
  correo: string;
  contrasena: string;
  estado: string;
};

export type UserUpdatePayload = {
  idRol?: number;
  nombre?: string;
  correo?: string;
  estado?: string;
};

export type UsersResponse = PaginatedResponse<InternalUser>;
