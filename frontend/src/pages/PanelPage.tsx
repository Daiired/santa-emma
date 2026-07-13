import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getTodayDashboard } from "../api/dashboard.api";
import { Badge } from "../components/ui/Insignia";
import { Card } from "../components/ui/Tarjeta";
import type { DashboardToday } from "../types/dashboard.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, formatTime, toInputDate } from "../utils/formatDate";

const alertTypeLabels: Record<string, string> = {
  alta_demanda: "Alta demanda",
  pago_pendiente: "Pago pendiente",
  pedido_proximo: "Pedido proximo",
  posible_sobreventa: "Posible sobreventa",
  stock_bajo: "Stock bajo"
};

function formatAlertType(type: string): string {
  return alertTypeLabels[type] ?? type.replaceAll("_", " ");
}

function formatAlertMessage(message: string): string {
  return message.replace(
    /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z/g,
    (date) => formatDateTime(date)
  );
}

export function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardToday | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getTodayDashboard()
      .then((response) => {
        setDashboard(response);
      })
      .catch((dashboardError) => {
        const message =
          dashboardError instanceof Error
            ? dashboardError.message
            : "No se pudo cargar el dashboard";

        setError(message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const summaryCards = [
    {
      label: "Pedidos del dia",
      value: dashboard?.ordersToday ?? 0,
      detail: "Registrados hoy"
    },
    {
      label: "Pagos pendientes",
      value: dashboard?.pendingPayments ?? 0,
      detail: "Requieren revision"
    },
    {
      label: "Alertas activas",
      value: dashboard?.activeAlerts ?? 0,
      detail: "Stock, pagos y pedidos"
    },
    {
      label: "Stock bajo",
      value: dashboard?.lowStockVariants ?? 0,
      detail: "Productos bajo minimo"
    }
  ];

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Resumen operativo del dia</h1>
          <p>Fecha: {dashboard?.date ?? toInputDate()} | Jornada actual</p>
        </div>
        <Badge tone="success">Conectado al backend</Badge>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      <section className="dashboard-grid">
        {summaryCards.map((card) => (
          <Card className="metric-card" key={card.label}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
            <small>{card.detail}</small>
          </Card>
        ))}
      </section>

      <section className="quick-actions">
        <Link className="button button--primary" to="/orders/new">
          + Registrar pedido
        </Link>
        <Link className="button button--secondary" to="/stock">
          Revisar stock
        </Link>
        <Link className="button button--secondary" to="/reports">
          Generar reporte
        </Link>
        <Link className="button button--secondary" to="/alerts">
          Ver alertas
        </Link>
      </section>

      <section className="dashboard-grid dashboard-grid--compact">
        <Card className="metric-card">
          <span>Total ventas</span>
          <strong>{formatCurrency(dashboard?.totalSales ?? 0)}</strong>
          <small>Venta registrada del dia</small>
        </Card>
        <Card className="metric-card">
          <span>Total pagado</span>
          <strong>{formatCurrency(dashboard?.totalPaid ?? 0)}</strong>
          <small>Pagos recibidos</small>
        </Card>
        <Card className="metric-card">
          <span>Total pendiente</span>
          <strong>{formatCurrency(dashboard?.totalPending ?? 0)}</strong>
          <small>Saldo por cobrar</small>
        </Card>
        <Card className="metric-card">
          <span>Proximos pedidos</span>
          <strong>{dashboard?.upcomingOrders ?? 0}</strong>
          <small>Entrega cercana</small>
        </Card>
      </section>

      <section className="dashboard-columns">
        <Card>
          <div className="card-heading">
            <h2>Pedidos proximos a entregar</h2>
            <Link to="/orders">Ver todos los pedidos</Link>
          </div>
          {isLoading ? (
            <div className="empty-state">Cargando pedidos proximos...</div>
          ) : dashboard?.nextOrders.length ? (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th>Hora</th>
                    <th>Estado</th>
                    <th>Pago</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.nextOrders.map((order) => (
                    <tr key={order.idPedido}>
                      <td>{order.nombreCliente}</td>
                      <td>{formatTime(order.fechaEntrega)}</td>
                      <td>{order.estadoPedido}</td>
                      <td>{order.estadoPago}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No hay pedidos proximos registrados.</div>
          )}
        </Card>

        <Card>
          <div className="card-heading">
            <h2>Alertas activas</h2>
            <Link to="/alerts">Ver alertas</Link>
          </div>
          {isLoading ? (
            <div className="empty-state">Cargando alertas...</div>
          ) : dashboard?.alerts.length ? (
            <div className="stack-list">
              {dashboard.alerts.map((alert) => (
                <Link
                  className="stack-list__item"
                  key={alert.idAlerta}
                  to="/alerts"
                >
                  <span className="stack-list__eyebrow">
                    {formatAlertType(alert.tipoAlerta)}
                  </span>
                  <span>{formatAlertMessage(alert.mensaje)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">No hay alertas activas.</div>
          )}
        </Card>

        <Card className="dashboard-card-wide">
          <div className="card-heading">
            <h2>Sugerencias de produccion</h2>
            <Link to="/demand">Ver prediccion</Link>
          </div>
          {isLoading ? (
            <div className="empty-state">Cargando sugerencias...</div>
          ) : dashboard?.productionSuggestions.length ? (
            <div className="stack-list">
              {dashboard.productionSuggestions.map((suggestion) => (
                <div
                  className="stack-list__item"
                  key={suggestion.idPrediccion}
                >
                  {suggestion.varianteProducto.nombreVariante}:{" "}
                  {suggestion.cantidadSugerida} unidades
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              No hay sugerencias de produccion para esta fecha.
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
