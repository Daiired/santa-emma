import { useState } from "react";

import {
  closeDailyReport,
  downloadDailyReportExcel,
  generateDailyReport,
  getDailyReport
} from "../api/reports.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import { useAuth } from "../hooks/useAuth";
import type { DailyReport, DailyReportResult } from "../types/report.types";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDateTime, toInputDate } from "../utils/formatDate";
import { hasRole } from "../utils/permissions";

function getReportTone(status: string) {
  return status === "cerrado" ? "success" : "warning";
}

function formatReportStatus(status: string) {
  return status === "cerrado" ? "Cerrado" : "Abierto";
}

function buildResultFromReport(report: DailyReport): DailyReportResult {
  const productosVendidos = report.reportesDetalle.map((detail) => ({
    cantidadVendida: detail.cantidadVendida,
    idVariante: detail.idVariante,
    nombreProducto: detail.varianteProducto.producto.nombreProducto,
    nombreVariante: detail.varianteProducto.nombreVariante,
    totalVendido: Number(detail.totalVendido)
  }));

  return {
    alertas: [],
    pagosDelDia: [],
    pagosPendientes: [],
    pedidos: [],
    predicciones: [],
    productosVendidos,
    reporte: report,
    resumen: {
      productosMasVendidos: productosVendidos.slice(0, 5),
      totalPagado: Number(report.totalPagado),
      totalPedidos: report.totalPedidos,
      totalPendiente: Number(report.totalPendiente),
      totalVentas: Number(report.totalVentas)
    }
  };
}

export function ReportsPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(toInputDate());
  const [reportResult, setReportResult] = useState<DailyReportResult | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const report = reportResult?.reporte;
  const isAdmin = hasRole(user, ["Administrador"]);

  async function handleGetReport() {
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const response = await getDailyReport(selectedDate);
      setReportResult(buildResultFromReport(response));
      setSuccess("Reporte consultado correctamente.");
    } catch (reportError) {
      setReportResult(null);
      setError(
        reportError instanceof Error
          ? reportError.message
          : "No se pudo consultar el reporte"
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleGenerateReport() {
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const response = await generateDailyReport(selectedDate);
      setReportResult(response);
      setSuccess("Reporte generado correctamente.");
    } catch (reportError) {
      setError(
        reportError instanceof Error
          ? reportError.message
          : "No se pudo generar el reporte"
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCloseReport() {
    if (!report) return;

    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const response = await closeDailyReport(selectedDate);
      setReportResult(buildResultFromReport(response));
      setSuccess("Reporte cerrado correctamente.");
    } catch (reportError) {
      setError(
        reportError instanceof Error
          ? reportError.message
          : "No se pudo cerrar el reporte"
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDownloadExcel() {
    if (!report) return;

    setError("");
    setIsDownloading(true);

    try {
      const blob = await downloadDailyReportExcel(report.idReporte);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `reporte-diario-${report.idReporte}.xlsx`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (downloadError) {
      setError(
        downloadError instanceof Error
          ? downloadError.message
          : "No se pudo descargar el Excel"
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Reporte diario</h1>
          <p>
            Genera un resumen de ventas, pedidos, pagos y productos vendidos
            para apoyar el cierre diario del local.
          </p>
        </div>
        <div className="quick-actions">
          <Button disabled={isLoading} type="button" onClick={handleGenerateReport}>
            Actualizar reporte
          </Button>
          {isAdmin ? (
            <Button
              disabled={!report || report.estadoReporte === "cerrado" || isLoading}
              type="button"
              variant="secondary"
              onClick={handleCloseReport}
            >
              Cerrar jornada
            </Button>
          ) : null}
          <Button
            disabled={!report || isDownloading}
            type="button"
            variant="secondary"
            onClick={handleDownloadExcel}
          >
            {isDownloading ? "Descargando..." : "Descargar Excel"}
          </Button>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <Card>
        <h2>Parametros del reporte</h2>
        <div className="filters-form report-parameters">
          <Input
            label="Fecha reporte"
            name="selectedDate"
            onChange={(event) => setSelectedDate(event.target.value)}
            type="date"
            value={selectedDate}
          />
          <div className="filters-form__actions">
            <Button disabled={isLoading} type="button" onClick={handleGetReport}>
              Consultar
            </Button>
          </div>
          <div className="detail-grid__field">
            <span className="detail-label">Estado del reporte</span>
            <strong>{report ? formatReportStatus(report.estadoReporte) : "Sin generar"}</strong>
          </div>
          <div className="detail-grid__field">
            <span className="detail-label">Turno / Jornada</span>
            <strong>Dia completo</strong>
          </div>
        </div>
      </Card>

      <section className="dashboard-grid dashboard-grid--compact">
        <Card className="metric-card">
          <span>Total ventas</span>
          <strong>{formatCurrency(reportResult?.resumen.totalVentas ?? 0)}</strong>
          <small>Ventas del dia</small>
        </Card>
        <Card className="metric-card">
          <span>Total pedidos</span>
          <strong>{reportResult?.resumen.totalPedidos ?? 0}</strong>
          <small>Pedidos considerados</small>
        </Card>
        <Card className="metric-card">
          <span>Total pagado</span>
          <strong>{formatCurrency(reportResult?.resumen.totalPagado ?? 0)}</strong>
          <small>Pagos registrados</small>
        </Card>
        <Card className="metric-card">
          <span>Total pendiente</span>
          <strong>
            {formatCurrency(reportResult?.resumen.totalPendiente ?? 0)}
          </strong>
          <small>Saldos pendientes</small>
        </Card>
      </section>

      {report ? (
        <Card>
          <div className="card-heading">
            <h2>Detalle del reporte</h2>
            <Badge tone={getReportTone(report.estadoReporte)}>
              {formatReportStatus(report.estadoReporte)}
            </Badge>
          </div>
          <div className="detail-grid detail-grid--three">
            <div>
              <span className="detail-label">ID reporte</span>
              <strong>#{report.idReporte}</strong>
            </div>
            <div>
              <span className="detail-label">Generado por</span>
              <strong>{report.generadoPor}</strong>
            </div>
            <div>
              <span className="detail-label">Fecha generacion</span>
              <strong>{formatDateTime(report.fechaGeneracion)}</strong>
            </div>
          </div>
        </Card>
      ) : (
        <div className="empty-state">
          Consulta o genera un reporte para visualizar el resumen del dia.
        </div>
      )}

      <section className="order-form-grid">
        <Card>
          <div className="card-heading">
            <h2>Productos vendidos</h2>
            <span className="table-count">
              Detalle de cantidades vendidas y total por producto.
            </span>
          </div>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Producto / Variante</th>
                  <th>Cantidad</th>
                  <th>Total vendido</th>
                </tr>
              </thead>
              <tbody>
                {reportResult?.productosVendidos.length ? (
                  reportResult.productosVendidos.map((product) => (
                    <tr key={product.idVariante}>
                      <td>
                        {product.nombreProducto} / {product.nombreVariante}
                      </td>
                      <td>{product.cantidadVendida}</td>
                      <td>{formatCurrency(product.totalVendido)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3}>No hay productos vendidos para mostrar.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="card-heading">
            <h2>Resumen de pagos</h2>
            <span className="table-count">
              {reportResult?.pagosPendientes.length ?? 0} pendientes
            </span>
          </div>
          <div className="summary-grid summary-grid--payments-compact">
            <div className="payment-summary--paid">
              <span>Total pagado</span>
              <strong>{formatCurrency(reportResult?.resumen.totalPagado ?? 0)}</strong>
            </div>
            <div className="payment-summary--pending">
              <span>Pendiente</span>
              <strong>
                {formatCurrency(reportResult?.resumen.totalPendiente ?? 0)}
              </strong>
            </div>
          </div>
          <div className="stack-list">
            {reportResult?.pagosPendientes.length ? (
              reportResult.pagosPendientes.map((order) => (
                <div className="stack-list__item" key={order.idPedido}>
                  <span className="stack-list__eyebrow">
                    Pedido #{order.idPedido}
                  </span>
                  <strong>{order.cliente.nombreCliente}</strong>
                  <span>
                    Total {formatCurrency(order.subtotal)} | Pagado{" "}
                    {formatCurrency(order.montoPagado)}
                  </span>
                </div>
              ))
            ) : (
              <div className="empty-state">No hay pagos pendientes.</div>
            )}
          </div>
        </Card>
      </section>
      <Card>
        <div className="card-heading">
          <h2>Productos mas vendidos</h2>
          <span className="table-count">Top 5 del dia</span>
        </div>
        <div className="stack-list">
          {reportResult?.resumen.productosMasVendidos.length ? (
            reportResult.resumen.productosMasVendidos.map((product, index) => (
              <div className="stack-list__item" key={product.idVariante}>
                <strong>
                  {index + 1}. {product.nombreProducto} /{" "}
                  {product.nombreVariante}
                </strong>
                <span>{product.cantidadVendida} unidades vendidas</span>
              </div>
            ))
          ) : (
            <div className="empty-state">
              No hay ranking de productos para mostrar.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
