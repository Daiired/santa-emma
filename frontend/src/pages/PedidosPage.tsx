import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { listOrders } from "../api/pedidos.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type { PaginatedResponse } from "../types/api.types";
import type {
  OrderListItem,
  OrdersQuery,
  PaymentStatus
} from "../types/pedido.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, toInputDate } from "../utils/formatDate";
import { formatOrderStatus, formatOrderType } from "../utils/formatLabels";

const initialQuery: OrdersQuery = {
  customer: "",
  date: toInputDate(),
  limit: 10,
  page: 1,
  paymentStatus: "",
  status: "",
  type: ""
};

function getPaymentBadgeTone(status: PaymentStatus) {
  if (status === "PAGADO") {
    return "success";
  }

  if (status === "PARCIAL") {
    return "warning";
  }

  return "danger";
}

function getOrderStats(orders: OrderListItem[]) {
  return {
    delivery: orders.filter((order) => order.tipoPedido === "delivery").length,
    inPreparation: orders.filter(
      (order) => order.estadoPedido === "en preparacion"
    ).length,
    pending: orders.filter((order) => order.estadoPedido === "pendiente").length,
    pendingPayments: orders.filter((order) => order.estadoPago !== "PAGADO").length
  };
}

export function OrdersPage() {
  const [query, setQuery] = useState<OrdersQuery>(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState<OrdersQuery>(initialQuery);
  const [ordersResponse, setOrdersResponse] =
    useState<PaginatedResponse<OrderListItem> | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    setError("");

    listOrders(appliedQuery)
      .then((response) => {
        setOrdersResponse(response);
      })
      .catch((ordersError) => {
        const message =
          ordersError instanceof Error
            ? ordersError.message
            : "No se pudieron cargar los pedidos";

        setError(message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [appliedQuery]);

  const orders = ordersResponse?.data ?? [];
  const pagination = ordersResponse?.pagination;
  const stats = getOrderStats(orders);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAppliedQuery({
      ...query,
      page: 1
    });
  }

  function handleClearFilters() {
    setQuery(initialQuery);
    setAppliedQuery(initialQuery);
  }

  function changePage(page: number) {
    setQuery((currentQuery) => ({
      ...currentQuery,
      page
    }));
    setAppliedQuery((currentQuery) => ({
      ...currentQuery,
      page
    }));
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Listado de pedidos y reservas</h1>
          <p>
            Consulta, filtra y revisa los pedidos recibidos por WhatsApp o
            atencion presencial.
          </p>
        </div>
        <Link className="button button--primary" to="/orders/new">
          + Nuevo pedido
        </Link>
      </div>

      <Card>
        <form className="filters-form" onSubmit={handleSubmit}>
          <Input
            label="Fecha de entrega"
            name="date"
            onChange={(event) =>
              setQuery((currentQuery) => ({
                ...currentQuery,
                date: event.target.value
              }))
            }
            type="date"
            value={query.date}
          />

          <label className="field">
            <span>Estado pedido</span>
            <select
              onChange={(event) =>
                setQuery((currentQuery) => ({
                  ...currentQuery,
                  status: event.target.value
                }))
              }
              value={query.status}
            >
              <option value="">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="en preparacion">En preparacion</option>
              <option value="listo">Listo</option>
              <option value="entregado">Entregado</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </label>

          <label className="field">
            <span>Tipo pedido</span>
            <select
              onChange={(event) =>
                setQuery((currentQuery) => ({
                  ...currentQuery,
                  type: event.target.value
                }))
              }
              value={query.type}
            >
              <option value="">Retiro / Local / Delivery</option>
              <option value="retiro">Retiro</option>
              <option value="local">Local</option>
              <option value="delivery">Delivery</option>
            </select>
          </label>

          <Input
            label="Buscar cliente"
            name="customer"
            onChange={(event) =>
              setQuery((currentQuery) => ({
                ...currentQuery,
                customer: event.target.value
              }))
            }
            placeholder="Nombre o telefono"
            value={query.customer}
          />

          <label className="field">
            <span>Estado pago</span>
            <select
              onChange={(event) =>
                setQuery((currentQuery) => ({
                  ...currentQuery,
                  paymentStatus: event.target.value as PaymentStatus | ""
                }))
              }
              value={query.paymentStatus}
            >
              <option value="">Todos</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="PARCIAL">Parcial</option>
              <option value="PAGADO">Pagado</option>
            </select>
          </label>

          <div className="filters-form__actions">
            <Button type="submit">Filtrar</Button>
            <Button type="button" variant="secondary" onClick={handleClearFilters}>
              Limpiar
            </Button>
          </div>
        </form>
      </Card>

      <section className="dashboard-grid dashboard-grid--orders">
        <Card className="metric-card">
          <span>Pedidos hoy</span>
          <strong>{pagination?.totalItems ?? 0}</strong>
          <small>Coinciden con filtros</small>
        </Card>
        <Card className="metric-card">
          <span>Pendientes</span>
          <strong>{stats.pending}</strong>
          <small>En pagina actual</small>
        </Card>
        <Card className="metric-card">
          <span>En preparacion</span>
          <strong>{stats.inPreparation}</strong>
          <small>En pagina actual</small>
        </Card>
        <Card className="metric-card">
          <span>Pagos pendientes</span>
          <strong>{stats.pendingPayments}</strong>
          <small>En pagina actual</small>
        </Card>
        <Card className="metric-card">
          <span>Delivery</span>
          <strong>{stats.delivery}</strong>
          <small>En pagina actual</small>
        </Card>
      </section>

      <Card>
        <div className="card-heading">
          <h2>Pedidos registrados</h2>
          {pagination ? (
            <span className="table-count">
              Pagina {pagination.page} de {pagination.totalPages || 1}
            </span>
          ) : null}
        </div>

        {error ? <p className="form-error">{error}</p> : null}

        {isLoading ? (
          <div className="empty-state">Cargando pedidos...</div>
        ) : orders.length ? (
          <>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Cliente</th>
                    <th>Entrega</th>
                    <th>Tipo</th>
                    <th>Estado pedido</th>
                    <th>Estado pago</th>
                    <th>Total</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.idPedido}>
                      <td>#{order.idPedido}</td>
                      <td>{order.cliente.nombreCliente}</td>
                      <td>{formatDateTime(order.fechaEntrega)}</td>
                      <td>{formatOrderType(order.tipoPedido)}</td>
                      <td>{formatOrderStatus(order.estadoPedido)}</td>
                      <td>
                        <Badge tone={getPaymentBadgeTone(order.estadoPago)}>
                          {order.estadoPago}
                        </Badge>
                      </td>
                      <td>{formatCurrency(order.subtotal)}</td>
                      <td>
                        <Link
                          className="table-action-button"
                          to={`/orders/${order.idPedido}`}
                        >
                          Ver detalle
                        </Link>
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
            No se encontraron pedidos con los filtros seleccionados.
          </div>
        )}
      </Card>
    </div>
  );
}
