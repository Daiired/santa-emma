import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  listAlerts,
  reviewAlert,
  unreviewAlert
} from "../api/alerts.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type { Alert, AlertsQuery } from "../types/alert.types";
import type { PaginatedResponse } from "../types/api.types";
import { formatDateTime } from "../utils/formatDate";

function getTodayInputDate(): string {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 10);
}

function getInitialQuery(): AlertsQuery {
  return {
    date: getTodayInputDate(),
    limit: 10,
    page: 1,
    status: "activa",
    type: ""
  };
}

const alertTypeLabels: Record<string, string> = {
  pago_pendiente: "Pago pendiente",
  pedido_proximo: "Pedido proximo",
  posible_sobreventa: "Posible sobreventa",
  stock_bajo: "Stock bajo"
};

const alertStatusLabels: Record<string, string> = {
  activa: "Activa",
  resuelta: "Resuelta",
  revisada: "Vista"
};

function getStatusTone(status: string) {
  if (status === "activa") return "danger";
  if (status === "revisada") return "warning";
  return "success";
}

function formatAlertType(type: string): string {
  return alertTypeLabels[type] ?? type;
}

function formatAlertStatus(status: string): string {
  return alertStatusLabels[status] ?? status;
}

function formatAlertMessage(message: string): string {
  return message.replace(
    /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z/g,
    (dateValue) => formatDateTime(dateValue)
  );
}

function getAlertAction(alert: Alert): { label: string; to: string } | null {
  if (alert.tipoAlerta === "stock_bajo" || alert.tipoAlerta === "posible_sobreventa") {
    return {
      label: "Ajustar stock",
      to: "/stock"
    };
  }

  if (alert.tipoAlerta === "pago_pendiente" && alert.pedido) {
    return {
      label: "Registrar pago",
      to: `/orders/${alert.pedido.idPedido}`
    };
  }

  if (alert.tipoAlerta === "pedido_proximo" && alert.pedido) {
    return {
      label: "Ver pedido",
      to: `/orders/${alert.pedido.idPedido}`
    };
  }

  if (alert.pedido) {
    return {
      label: "Ver pedido",
      to: `/orders/${alert.pedido.idPedido}`
    };
  }

  if (alert.varianteProducto) {
    return {
      label: "Ver stock",
      to: "/stock"
    };
  }

  return null;
}

export function AlertsPage() {
  const [query, setQuery] = useState<AlertsQuery>(() => getInitialQuery());
  const [appliedQuery, setAppliedQuery] = useState<AlertsQuery>(() => getInitialQuery());
  const [alertsResponse, setAlertsResponse] =
    useState<PaginatedResponse<Alert> | null>(null);
  const [selectedAlertId, setSelectedAlertId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadAlerts = useCallback(async (currentQuery = appliedQuery) => {
    setIsLoading(true);
    setError("");

    try {
      const response = await listAlerts(currentQuery);
      setAlertsResponse(response);
    } catch (alertError) {
      setError(
        alertError instanceof Error
          ? alertError.message
          : "No se pudieron cargar las alertas"
      );
    } finally {
      setIsLoading(false);
    }
  }, [appliedQuery]);

  useEffect(() => {
    void loadAlerts(appliedQuery);
  }, [appliedQuery, loadAlerts]);

  const alerts = useMemo(() => alertsResponse?.data ?? [], [alertsResponse]);
  const pagination = alertsResponse?.pagination;
  const activeCount = alerts.filter((alert) => alert.estadoAlerta === "activa").length;
  const seenCount = alerts.filter(
    (alert) => alert.estadoAlerta === "revisada"
  ).length;
  const resolvedCount = alerts.filter(
    (alert) => alert.estadoAlerta === "resuelta"
  ).length;
  const selectedAlert = useMemo(
    () =>
      alerts.find((alert) => alert.idAlerta === selectedAlertId) ??
      alerts[0] ??
      null,
    [alerts, selectedAlertId]
  );

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedQuery({ ...query, page: 1 });
  }

  async function handleReview(alertId: number) {
    await reviewAlert(alertId);
    await loadAlerts();
  }

  async function handleUnreview(alertId: number) {
    await unreviewAlert(alertId);
    await loadAlerts();
  }

  function changePage(page: number) {
    setQuery((currentQuery) => ({ ...currentQuery, page }));
    setAppliedQuery((currentQuery) => ({ ...currentQuery, page }));
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Alertas operativas</h1>
          <p>
            Revisa alertas de stock, pagos pendientes, pedidos proximos y riesgos
            operativos.
          </p>
        </div>
        <div className="quick-actions">
          <Button
            disabled={isLoading}
            type="button"
            variant="secondary"
            onClick={() => void loadAlerts()}
          >
            Actualizar alertas
          </Button>
          <Button disabled type="button" variant="secondary">
            Configurar reglas
          </Button>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      <section className="dashboard-grid dashboard-grid--compact">
        <Card className="metric-card">
          <span>Activas</span>
          <strong>{activeCount}</strong>
          <small>En pagina actual</small>
        </Card>
        <Card className="metric-card">
          <span>Vistas</span>
          <strong>{seenCount}</strong>
          <small>En pagina actual</small>
        </Card>
        <Card className="metric-card">
          <span>Resueltas</span>
          <strong>{resolvedCount}</strong>
          <small>En pagina actual</small>
        </Card>
        <Card className="metric-card">
          <span>Total filtro</span>
          <strong>{pagination?.totalItems ?? 0}</strong>
          <small>Coincidencias</small>
        </Card>
      </section>

      <Card>
        <h2>Filtros de busqueda</h2>
        <form className="filters-form filters-form--alerts" onSubmit={handleFilterSubmit}>
          <label className="field">
            <span>Tipo de alerta</span>
            <select
              onChange={(event) =>
                setQuery((current) => ({
                  ...current,
                  type: event.target.value
                }))
              }
              value={query.type}
            >
              <option value="">Todas</option>
              <option value="stock_bajo">Stock bajo</option>
              <option value="pago_pendiente">Pago pendiente</option>
              <option value="pedido_proximo">Pedido proximo</option>
              <option value="posible_sobreventa">Posible sobreventa</option>
            </select>
          </label>
          <label className="field">
            <span>Estado</span>
            <select
              onChange={(event) =>
                setQuery((current) => ({
                  ...current,
                  status: event.target.value
                }))
              }
              value={query.status}
            >
              <option value="">Todos</option>
              <option value="activa">Activa</option>
              <option value="revisada">Vista</option>
              <option value="resuelta">Resuelta</option>
            </select>
          </label>

          <Input
            label="Fecha creacion"
            name="date"
            onChange={(event) =>
              setQuery((current) => ({
                ...current,
                date: event.target.value
              }))
            }
            type="date"
            value={query.date}
          />
          <div className="filters-form__actions">
            <Button type="submit">Filtrar</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const cleanQuery = getInitialQuery();
                setQuery(cleanQuery);
                setAppliedQuery(cleanQuery);
              }}
            >
              Limpiar
            </Button>
          </div>
        </form>
      </Card>

      <section className="alerts-layout">
        <Card className="alerts-list-card">
          <div className="card-heading">
            <h2>Listado de alertas activas</h2>
            <div className="inline-actions">
              <Link className="button button--secondary" to="/stock">
                Ir a stock
              </Link>
              {pagination ? (
                <span className="table-count">
                  Pagina {pagination.page} de {pagination.totalPages || 1}
                </span>
              ) : null}
            </div>
          </div>

          {isLoading ? (
            <div className="empty-state">Cargando alertas...</div>
          ) : alerts.length ? (
            <>
              <div className="table-wrapper">
                <table className="data-table data-table--large">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Mensaje</th>
                      <th>Estado</th>
                      <th>Relacion</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alerts.map((alert) => (
                      <tr
                        className={
                          selectedAlert?.idAlerta === alert.idAlerta
                            ? "selected-row"
                            : undefined
                        }
                        key={alert.idAlerta}
                        onClick={() => setSelectedAlertId(alert.idAlerta)}
                      >
                        <td>{formatDateTime(alert.fechaCreacion)}</td>
                        <td>{formatAlertType(alert.tipoAlerta)}</td>
                        <td>{formatAlertMessage(alert.mensaje)}</td>
                        <td>
                          <Badge tone={getStatusTone(alert.estadoAlerta)}>
                            {formatAlertStatus(alert.estadoAlerta)}
                          </Badge>
                        </td>
                        <td>
                          {alert.pedido ? (
                            <Link
                              className="table-link"
                              to={`/orders/${alert.pedido.idPedido}`}
                            >
                              Pedido #{alert.pedido.idPedido}
                            </Link>
                          ) : alert.varianteProducto ? (
                            `${alert.varianteProducto.producto.nombreProducto} / ${alert.varianteProducto.nombreVariante}`
                          ) : (
                            "Sin relacion"
                          )}
                        </td>
                        <td>
                          <div className="table-actions">
                            {getAlertAction(alert) ? (
                              <Link
                                className="table-action-button"
                                to={getAlertAction(alert)?.to ?? "/alerts"}
                                onClick={(event) => event.stopPropagation()}
                              >
                                {getAlertAction(alert)?.label}
                              </Link>
                            ) : null}
                            {alert.estadoAlerta === "activa" ? (
                              <button
                                className="table-action-button table-action-button--muted"
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleReview(alert.idAlerta);
                                }}
                              >
                                Visto
                              </button>
                            ) : null}
                            {alert.estadoAlerta === "revisada" ? (
                              <button
                                className="table-action-button table-action-button--muted"
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  void handleUnreview(alert.idAlerta);
                                }}
                              >
                                Quitar visto
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pagination ? (
                <div className="pagination">
                  <Button
                    disabled={pagination.page <= 1}
                    type="button"
                    variant="secondary"
                    onClick={() => changePage(pagination.page - 1)}
                  >
                    Anterior
                  </Button>
                  <span>
                    {pagination.page} / {pagination.totalPages || 1}
                  </span>
                  <Button
                    disabled={pagination.page >= pagination.totalPages}
                    type="button"
                    variant="secondary"
                    onClick={() => changePage(pagination.page + 1)}
                  >
                    Siguiente
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="empty-state">
              No hay alertas con los filtros actuales.
            </div>
          )}
        </Card>

        <Card className="alerts-detail-card">
          <div className="card-heading">
            <h2>Detalle de alerta seleccionada</h2>
          </div>
          {selectedAlert ? (
            <>
              <div className="detail-grid">
                <div>
                  <span className="detail-label">Tipo de alerta</span>
                  <strong>{formatAlertType(selectedAlert.tipoAlerta)}</strong>
                </div>
                <div>
                  <span className="detail-label">Estado</span>
                  <Badge tone={getStatusTone(selectedAlert.estadoAlerta)}>
                    {formatAlertStatus(selectedAlert.estadoAlerta)}
                  </Badge>
                </div>
                <div className="detail-grid__wide">
                  <span className="detail-label">Mensaje</span>
                  <strong>{formatAlertMessage(selectedAlert.mensaje)}</strong>
                </div>
                <div className="detail-grid__wide">
                  <span className="detail-label">Relacionado con</span>
                  <strong>
                    {selectedAlert.pedido
                      ? `Pedido #${selectedAlert.pedido.idPedido}`
                      : selectedAlert.varianteProducto
                        ? `${selectedAlert.varianteProducto.producto.nombreProducto} / ${selectedAlert.varianteProducto.nombreVariante}`
                        : "Sin relacion"}
                  </strong>
                </div>
              </div>
              <div className="summary-actions">
                {selectedAlert.pedido ? (
                  <Link
                    className="button button--secondary"
                    to={`/orders/${selectedAlert.pedido.idPedido}`}
                  >
                    Abrir pedido relacionado
                  </Link>
                ) : null}
                {selectedAlert.varianteProducto ? (
                  <Link className="button button--secondary" to="/stock">
                    Abrir producto relacionado
                  </Link>
                ) : null}
              </div>
            </>
          ) : (
            <div className="empty-state">Selecciona una alerta para ver detalle.</div>
          )}
        </Card>
      </section>

    </div>
  );
}
