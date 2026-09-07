import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { getOrderById, updateOrderStatus } from "../api/pedidos.api";
import { createOrderPayment } from "../api/pagos.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type {
  OrderDetail,
  OrderStatus,
  PaymentStatus
} from "../types/pedido.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, formatDateTimeWithWeekday } from "../utils/formatDate";
import {
  formatOrderStatus,
  formatOrderType
} from "../utils/formatLabels";

function getPaymentBadgeTone(status: PaymentStatus) {
  if (status === "PAGADO") {
    return "success";
  }

  if (status === "PARCIAL") {
    return "warning";
  }

  return "danger";
}

function getOrderTotalProducts(order: OrderDetail): number {
  return order.detallesPedido.reduce(
    (total, detail) => total + detail.cantidad,
    0
  );
}

function getOrderProductsSubtotal(order: OrderDetail): number {
  return order.detallesPedido.reduce(
    (total, detail) => total + Number(detail.subtotal),
    0
  );
}
export function OrderDetailPage() {
  const { orderId } = useParams();
  const parsedOrderId = Number(orderId);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [paymentObservation, setPaymentObservation] = useState("Abono inicial");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!parsedOrderId) {
      setError("Pedido no valido.");
      setIsLoading(false);
      return;
    }

    getOrderById(parsedOrderId)
      .then((response) => {
        setOrder(response);
      })
      .catch((detailError) => {
        const message =
          detailError instanceof Error
            ? detailError.message
            : "No se pudo cargar el pedido";

        setError(message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [parsedOrderId]);

  async function reloadOrder() {
    const response = await getOrderById(parsedOrderId);
    setOrder(response);
  }

  async function handlePaymentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!order) {
      return;
    }

    const totalPedidoConDelivery = getOrderProductsSubtotal(order) + Number(order.costoDelivery ?? 0);
    const saldoPendienteConDelivery = totalPedidoConDelivery - Number(order.montoPagado);

    const parsedPaymentAmount = Number(paymentAmount);

    if (!Number.isFinite(parsedPaymentAmount) || parsedPaymentAmount <= 0) {
      setError("El monto del pago debe ser mayor a cero.");
      return;
    }

    if (parsedPaymentAmount > saldoPendienteConDelivery) {
      setError(`El pago no puede superar el saldo pendiente de ${formatCurrency(saldoPendienteConDelivery)}.`);
      return;
    }

    setIsSubmittingPayment(true);

    try {
      await createOrderPayment(order.idPedido, {
        metodoPago: paymentMethod,
        monto: parsedPaymentAmount,
        observacion: paymentObservation || "Sin observacion"
      });
      await reloadOrder();
      setPaymentAmount("");
      setPaymentObservation("Abono inicial");
      setSuccess("Pago registrado correctamente.");
    } catch (paymentError) {
      const message =
        paymentError instanceof Error
          ? paymentError.message
          : "No se pudo registrar el pago";

      setError(message);
    } finally {
      setIsSubmittingPayment(false);
    }
  }

  async function handleStatusChange(status: OrderStatus) {
    if (!order) {
      return;
    }

    setError("");
    setSuccess("");
    setIsUpdatingStatus(true);

    try {
      const response = await updateOrderStatus(order.idPedido, {
        estadoPedido: status
      });
      setOrder(response);
      setSuccess("Estado del pedido actualizado.");
    } catch (statusError) {
      const message =
        statusError instanceof Error
          ? statusError.message
          : "No se pudo actualizar el estado";

      setError(message);
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  if (isLoading) {
    return <div className="empty-state">Cargando detalle de pedido...</div>;
  }

  if (!order) {
    return (
      <div className="page-stack">
        <Card>
          <p className="form-error">{error || "Pedido no encontrado."}</p>
          <Link className="button button--secondary" to="/orders">
            Volver al listado
          </Link>
        </Card>
      </div>
    );
  }


  const totalPedidoConDelivery = getOrderProductsSubtotal(order) + Number(order.costoDelivery ?? 0);
  const saldoPendienteConDelivery = totalPedidoConDelivery - Number(order.montoPagado);
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Detalle de pedido #{order.idPedido}</h1>
          <p>
            Revisa cliente, productos, personalizaciones, pago, entrega y estado
            operativo del pedido.
          </p>
        </div>
        <div className="header-actions-inline">
          <Link className="button button--secondary" to="/orders">
            Volver al listado
          </Link>
          <Link className="button button--primary" to={`/orders/${order.idPedido}/edit`}>
            Editar pedido
          </Link>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <section className="dashboard-grid dashboard-grid--compact">
        <Card className="metric-card">
          <span>Estado pedido</span>
          <strong>{formatOrderStatus(order.estadoPedido)}</strong>
        </Card>
        <Card className="metric-card">
          <span>Estado pago</span>
          <Badge tone={getPaymentBadgeTone(order.estadoPago)}>
            {order.estadoPago}
          </Badge>
        </Card>
        <Card className="metric-card">
          <span>Fecha entrega</span>
          <strong>{formatDateTimeWithWeekday(order.fechaEntrega)}</strong>
        </Card>
        <Card className="metric-card">
          <span>Tipo de pedido</span>
          <strong>{formatOrderType(order.tipoPedido)}</strong>
        </Card>
      </section>

      <section className="order-form-grid">
        <Card>
          <h2>Informacion del cliente</h2>
          <div className="detail-grid">
            <div>
              <span className="detail-label">Cliente</span>
              <strong>{order.cliente.nombreCliente}</strong>
            </div>
            <div>
              <span className="detail-label">Telefono</span>
              <strong>{order.cliente.telefono}</strong>
            </div>
            <div className="detail-grid__wide">
              <span className="detail-label">Observacion cliente</span>
              <strong>{order.cliente.observacion ?? "Sin observacion"}</strong>
            </div>
          </div>
        </Card>

        <Card>
          <h2>Datos generales del pedido</h2>
          <div className="detail-grid">
            <div>
              <span className="detail-label">Registrado por</span>
              <strong>{order.usuario.nombre}</strong>
            </div>
            <div>
              <span className="detail-label">Fecha pedido</span>
              <strong>{formatDateTimeWithWeekday(order.fechaPedido)}</strong>
            </div>
            <div className="detail-grid__wide">
              <span className="detail-label">Observacion general</span>
              <strong>{order.observacionGeneral ?? "Sin observacion"}</strong>
            </div>
          </div>
        </Card>
      </section>

      <section className="detail-main-grid">
        <Card>
          <h2>Productos solicitados y personalizaciones</h2>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Producto / Variante</th>
                  <th>Cantidad</th>
                  <th>Precio</th>
                  <th>Observacion personalizada</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {order.detallesPedido.map((detail) => (
                  <tr key={detail.idDetallePedido}>
                    <td>
                      {detail.varianteProducto.producto.nombreProducto} /{" "}
                      {detail.varianteProducto.nombreVariante}
                    </td>
                    <td>{detail.cantidad}</td>
                    <td>{formatCurrency(detail.precioUnitario)}</td>
                    <td>{detail.observacionPersonalizada}</td>
                    <td>{formatCurrency(detail.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5}>
                    Total productos: {getOrderTotalProducts(order)} unidades |
                    Subtotal productos: {formatCurrency(getOrderProductsSubtotal(order))} |
                    {Number(order.costoDelivery) > 0 ? (
                      <>Delivery: {formatCurrency(order.costoDelivery)} | </>
                    ) : null}
                    Total pedido: {formatCurrency(totalPedidoConDelivery)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>

        <Card>
          <div className="card-heading">
            <h2>Pagos del pedido</h2>
          </div>
          <div className="summary-grid summary-grid--payments">
                        {Number(order.costoDelivery) > 0 ? (
              <div className="payment-summary">
                <span>Cobro delivery</span>
                <strong>{formatCurrency(order.costoDelivery)}</strong>
              </div>
            ) : null}            <div className="payment-summary payment-summary--total">
              <span>Total pedido</span>
              <strong>{formatCurrency(totalPedidoConDelivery)}</strong>
            </div>
            <div className="payment-summary payment-summary--paid">
              <span>Monto pagado</span>
              <strong>{formatCurrency(order.montoPagado)}</strong>
            </div>
            <div className="payment-summary payment-summary--pending">
              <span>Saldo pendiente</span>
              <strong>{formatCurrency(saldoPendienteConDelivery)}</strong>
            </div>
          </div>

          <form className="form-stack" onSubmit={handlePaymentSubmit}>
            <Input
              disabled={saldoPendienteConDelivery <= 0 || order.estadoPedido === "cancelado"}
              label="Monto"
              max={saldoPendienteConDelivery}
              min={1}
              name="paymentAmount"
              onChange={(event) =>
                setPaymentAmount(event.target.value === "" ? "" : Number(event.target.value))
              }
              placeholder={String(saldoPendienteConDelivery)}
              type="number"
              value={paymentAmount}
            />
            <label className="field">
              <span>Metodo de pago</span>
              <select
                disabled={saldoPendienteConDelivery <= 0 || order.estadoPedido === "cancelado"}
                onChange={(event) => setPaymentMethod(event.target.value)}
                value={paymentMethod}
              >
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="debito">Debito</option>
                <option value="credito">Credito</option>
                <option value="otro">Otro</option>
              </select>
            </label>
            <Input
              disabled={saldoPendienteConDelivery <= 0 || order.estadoPedido === "cancelado"}
              label="Observacion"
              name="paymentObservation"
              onChange={(event) => setPaymentObservation(event.target.value)}
              value={paymentObservation}
            />
            <Button
              disabled={
                isSubmittingPayment ||
                saldoPendienteConDelivery <= 0 ||
                order.estadoPedido === "cancelado"
              }
              type="submit"
            >
              {isSubmittingPayment ? "Registrando..." : "Registrar pago"}
            </Button>
          </form>

          <div className="payment-history">
            {order.pagos.length ? (
              order.pagos.map((payment) => (
                <div key={payment.idPago}>
                  {formatDateTime(payment.fechaPago)} | {payment.metodoPago} |{" "}
                  {formatCurrency(payment.monto)} | {payment.observacion}
                </div>
              ))
            ) : (
              <div>No hay pagos registrados.</div>
            )}
          </div>
        </Card>
      </section>

      <section className="order-form-grid">
        <Card>
          <h2>Direccion de entrega</h2>
          {order.direccionEntrega ? (
            <div className="detail-grid detail-grid--three">
              <div>Direccion: {order.direccionEntrega.direccion}</div>
              <div>Comuna: {order.direccionEntrega.comuna}</div>
              <div>Referencia: {order.direccionEntrega.referencia}</div>
            </div>
          ) : (
            <div className="empty-state">Este pedido no tiene direccion delivery.</div>
          )}
        </Card>

        <Card>
          <h2>Acciones disponibles</h2>
          <div className="status-actions">
            <Button
              disabled={isUpdatingStatus || order.estadoPedido === "cancelado"}
              type="button"
              variant="secondary"
              onClick={() => handleStatusChange("en preparacion")}
            >
              Cambiar a En preparacion
            </Button>
            <Button
              disabled={isUpdatingStatus || order.estadoPedido === "cancelado"}
              type="button"
              variant="secondary"
              onClick={() => handleStatusChange("listo")}
            >
              Marcar como listo
            </Button>
            <Button
              disabled={isUpdatingStatus || order.estadoPedido === "cancelado"}
              type="button"
              variant="secondary"
              onClick={() => handleStatusChange("entregado")}
            >
              Marcar entregado
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}







