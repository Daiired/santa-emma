export type RoleName = "Administrador" | "Trabajador";

export type Role = {
  idRol: string;
  nombreRol: RoleName;
  descripcion?: string | null;
};

export type AuthUser = {
  idUsuario: string;
  idRol: string;
  nombre: string;
  correo: string;
  estado: string;
  rol: Role;
};

export type LoginPayload = {
  correo: string;
  contrasena: string;
};

export type LoginResponse = {
  token: string;
  usuario: AuthUser;
};

export type AuthSession = {
  token: string;
  usuario: AuthUser;
};
