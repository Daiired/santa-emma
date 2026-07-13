import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  createUser,
  listUsers,
  toggleUserStatus,
  updateUser
} from "../api/users.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type { InternalUser } from "../types/usuario.types";

type UserForm = {
  idUsuario: number | null;
  idRol: number | "";
  nombre: string;
  correo: string;
  estado: string;
  contrasena: string;
};

type UserFilters = {
  search: string;
  role: string;
  status: string;
  lastAccess: string;
};

const emptyUserForm: UserForm = {
  contrasena: "",
  correo: "",
  estado: "activo",
  idRol: "",
  idUsuario: null,
  nombre: ""
};

const emptyFilters: UserFilters = {
  lastAccess: "",
  role: "",
  search: "",
  status: ""
};

function isActiveStatus(status: string): boolean {
  return status.toLowerCase() === "activo";
}

function getStatusBadge(status: string) {
  return (
    <Badge tone={isActiveStatus(status) ? "success" : "neutral"}>
      {isActiveStatus(status) ? "Activo" : "Inactivo"}
    </Badge>
  );
}

export function UsersPage() {
  const [users, setUsers] = useState<InternalUser[]>([]);
  const [form, setForm] = useState<UserForm>(emptyUserForm);
  const [filters, setFilters] = useState<UserFilters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<UserFilters>(emptyFilters);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleOptions = useMemo(
    () =>
      Array.from(
        new Map(
          users.map((user) => [
            user.rol.idRol,
            {
              idRol: user.rol.idRol,
              nombreRol: user.rol.nombreRol
            }
          ])
        ).values()
      ),
    [users]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const search = appliedFilters.search.trim().toLowerCase();
        const matchesSearch =
          !search ||
          user.nombre.toLowerCase().includes(search) ||
          user.correo.toLowerCase().includes(search);
        const matchesRole =
          !appliedFilters.role || user.rol.nombreRol === appliedFilters.role;
        const matchesStatus =
          !appliedFilters.status ||
          user.estado.toLowerCase() === appliedFilters.status;

        return matchesSearch && matchesRole && matchesStatus;
      }),
    [appliedFilters, users]
  );

  const activeUsers = users.filter((user) => isActiveStatus(user.estado));
  const adminUsers = users.filter(
    (user) => user.rol.nombreRol === "Administrador"
  );
  const workerUsers = users.filter((user) => user.rol.nombreRol === "Trabajador");

  async function loadUsers() {
    setIsLoading(true);
    setError("");

    try {
      const response = await listUsers();
      setUsers(response.data);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los usuarios"
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  function startNewUser() {
    setForm(emptyUserForm);
    setSelectedUserId(null);
    setError("");
    setSuccess("");
  }

  function editUser(user: InternalUser) {
    setSelectedUserId(user.idUsuario);
    setForm({
      contrasena: "",
      correo: user.correo,
      estado: user.estado,
      idRol: user.idRol,
      idUsuario: user.idUsuario,
      nombre: user.nombre
    });
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.idRol || !form.nombre.trim() || !form.correo.trim()) {
      setError("Completa nombre, correo y rol del usuario.");
      return;
    }

    if (!form.idUsuario && form.contrasena.length < 6) {
      setError("La contrasena temporal debe tener al menos 6 caracteres.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (form.idUsuario) {
        await updateUser(form.idUsuario, {
          correo: form.correo,
          estado: form.estado,
          idRol: Number(form.idRol),
          nombre: form.nombre
        });
        setSuccess("Usuario actualizado correctamente.");
      } else {
        await createUser({
          contrasena: form.contrasena,
          correo: form.correo,
          estado: form.estado,
          idRol: Number(form.idRol),
          nombre: form.nombre
        });
        setSuccess("Usuario creado correctamente.");
        setForm(emptyUserForm);
      }

      await loadUsers();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar el usuario"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleUser(userId: number) {
    await toggleUserStatus(userId);
    await loadUsers();
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Gestion de usuarios</h1>
          <p>
            Administra las cuentas internas del sistema, diferenciando permisos
            entre administrador y trabajador.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={startNewUser}>
          + Nuevo usuario
        </Button>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <section className="dashboard-grid dashboard-grid--compact">
        <Card className="metric-card">
          <span>Usuarios registrados</span>
          <strong>{users.length}</strong>
          <small>Total cuentas</small>
        </Card>
        <Card className="metric-card">
          <span>Usuarios activos</span>
          <strong>{activeUsers.length}</strong>
          <small>Con acceso</small>
        </Card>
        <Card className="metric-card">
          <span>Administradores</span>
          <strong>{adminUsers.length}</strong>
          <small>Perfil completo</small>
        </Card>
        <Card className="metric-card">
          <span>Trabajadores</span>
          <strong>{workerUsers.length}</strong>
          <small>Perfil operativo</small>
        </Card>
      </section>

      <Card>
        <h2>Filtros de busqueda</h2>
        <form
          className="filters-form filters-form--users"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedFilters(filters);
          }}
        >
          <Input
            label="Buscar usuario"
            name="search"
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                search: event.target.value
              }))
            }
            placeholder="Nombre o correo"
            value={filters.search}
          />
          <label className="field">
            <span>Rol</span>
            <select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  role: event.target.value
                }))
              }
              value={filters.role}
            >
              <option value="">Todos</option>
              {roleOptions.map((role) => (
                <option key={role.idRol} value={role.nombreRol}>
                  {role.nombreRol}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Estado</span>
            <select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status: event.target.value
                }))
              }
              value={filters.status}
            >
              <option value="">Todos</option>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </label>
          <label className="field">
            <span>Ultimo acceso</span>
            <select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  lastAccess: event.target.value
                }))
              }
              value={filters.lastAccess}
            >
              <option value="">Todos</option>
              <option value="30">Ultimos 30 dias</option>
            </select>
          </label>
          <div className="filters-form__actions">
            <Button type="submit">Filtrar</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFilters(emptyFilters);
                setAppliedFilters(emptyFilters);
              }}
            >
              Limpiar
            </Button>
          </div>
        </form>
      </Card>

      <section className="users-grid">
        <Card>
          <div className="card-heading">
            <h2>Usuarios internos registrados</h2>
            <span className="table-count">
              {isLoading ? "Cargando..." : `${filteredUsers.length} usuarios`}
            </span>
          </div>
          <div className="table-wrapper">
            <table className="data-table data-table--large">
              <thead>
                <tr>
                  <th>Usuario / Correo</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  <th>Ultimo acceso</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length ? (
                  filteredUsers.map((user) => (
                    <tr
                      className={
                        selectedUserId === user.idUsuario ? "selected-row" : undefined
                      }
                      key={user.idUsuario}
                    >
                      <td>
                        <strong>{user.nombre}</strong>
                        <small>{user.correo}</small>
                      </td>
                      <td>{user.rol.nombreRol}</td>
                      <td>{getStatusBadge(user.estado)}</td>
                      <td>No registrado</td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="table-link"
                            type="button"
                            onClick={() => editUser(user)}
                          >
                            Editar
                          </button>
                          <button
                            className="table-link"
                            type="button"
                            onClick={() => void handleToggleUser(user.idUsuario)}
                          >
                            {isActiveStatus(user.estado) ? "Desactivar" : "Activar"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5}>No hay usuarios con los filtros actuales.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2>Formulario de usuario</h2>
          <form className="form-stack" onSubmit={handleSubmit}>
            <Input
              label="Nombre completo"
              maxLength={20}
              name="nombre"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  nombre: event.target.value
                }))
              }
              placeholder="Trabajador nuevo"
              value={form.nombre}
            />
            <Input
              label="Correo"
              maxLength={40}
              name="correo"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  correo: event.target.value
                }))
              }
              placeholder="trabajador@santaemma.cl"
              type="email"
              value={form.correo}
            />
            <div className="form-grid form-grid--two">
              <label className="field">
                <span>Rol</span>
                <select
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      idRol: Number(event.target.value) || ""
                    }))
                  }
                  value={form.idRol}
                >
                  <option value="">Seleccionar</option>
                  {roleOptions.map((role) => (
                    <option key={role.idRol} value={role.idRol}>
                      {role.nombreRol}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Estado</span>
                <select
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      estado: event.target.value
                    }))
                  }
                  value={form.estado}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </label>
            </div>
            {!form.idUsuario ? (
              <Input
                label="Contrasena temporal"
                name="contrasena"
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    contrasena: event.target.value
                  }))
                }
                placeholder="Minimo 6 caracteres"
                type="password"
                value={form.contrasena}
              />
            ) : null}
            <div className="inline-actions">
              <Button disabled={isSubmitting} type="submit">
                {form.idUsuario ? "Guardar cambios" : "Guardar usuario"}
              </Button>
              <Button type="button" variant="secondary" onClick={startNewUser}>
                Cancelar
              </Button>
            </div>
          </form>
        </Card>
      </section>

    </div>
  );
}
