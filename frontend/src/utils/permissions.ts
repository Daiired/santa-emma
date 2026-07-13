import type { AuthUser, RoleName } from "../types/auth.types";

export function hasRole(user: AuthUser | null, allowedRoles: RoleName[]): boolean {
  if (!user) {
    return false;
  }

  return allowedRoles.includes(user.rol.nombreRol);
}
