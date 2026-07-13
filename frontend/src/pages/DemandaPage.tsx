import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  getDemandForecast,
  recalculateDemandForecast
} from "../api/demand.api";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type { DemandForecast } from "../types/demand.types";
import { formatDateTime, toInputDate } from "../utils/formatDate";

function getWeekdayLabel(date: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    weekday: "long"
  }).format(new Date(`${date}T12:00:00`));
}

function getConfidenceLabel(items: DemandForecast[]): string {
  if (!items.length) return "Sin datos";
  const withSuggestion = items.filter((item) => item.cantidadSugerida > 0).length;

  if (withSuggestion >= 5) return "Alta";
  if (withSuggestion >= 2) return "Media";

  return "Baja";
}

function getObservation(item: DemandForecast): string {
  const variant = item.varianteProducto;

  if (variant.stockActual <= variant.stockMinimo) {
    return "Stock bajo, revisar produccion";
  }

  if (item.cantidadSugerida > 0) {
    return "Reponer antes de la fecha objetivo";
  }

  return "Mantener disponibilidad";
}

export function DemandPage() {
  const didLoadInitialForecast = useRef(false);
  const [selectedDate, setSelectedDate] = useState(toInputDate());
  const [historyDays, setHistoryDays] = useState(56);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [forecast, setForecast] = useState<DemandForecast[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          forecast.map((item) => {
            const category = item.varianteProducto.producto.categoria;
            return [category.idCategoria, category.nombreCategoria];
          })
        ).entries()
      ),
    [forecast]
  );

  const filteredForecast = useMemo(
    () =>
      forecast.filter((item) => {
        if (!categoryFilter) return true;

        return (
          String(item.varianteProducto.producto.idCategoria) === categoryFilter
        );
      }),
    [categoryFilter, forecast]
  );

  const totalSuggested = filteredForecast.reduce(
    (total, item) => total + item.cantidadSugerida,
    0
  );
  const criticalProducts = filteredForecast.filter(
    (item) =>
      item.cantidadSugerida > 0 &&
      item.varianteProducto.stockActual <= item.varianteProducto.stockMinimo
  ).length;
  const possibleLowStock = filteredForecast.filter(
    (item) => item.varianteProducto.stockActual <= item.varianteProducto.stockMinimo
  ).length;
  const topTrend = filteredForecast
    .filter((item) => item.cantidadSugerida > 0)
    .slice(0, 4);
  const maxTrendValue = Math.max(
    1,
    ...topTrend.map((item) => item.cantidadSugerida)
  );

  const loadForecast = useCallback(async (date: string) => {
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const response = await getDemandForecast(date);
      setForecast(response);
      setSuccess(
        response.length
          ? "Prediccion consultada correctamente."
          : "No existe prediccion guardada para esta fecha. Puedes calcularla."
      );
    } catch (forecastError) {
      setForecast([]);
      setError(
        forecastError instanceof Error
          ? forecastError.message
          : "No se pudo consultar la prediccion"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  async function handleRecalculate() {
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      const response = await recalculateDemandForecast(selectedDate, historyDays);
      setForecast(response.forecast);
      setSuccess(
        `Prediccion calculada y guardada para ${response.summary.variantsCalculated} variantes.`
      );
    } catch (forecastError) {
      setError(
        forecastError instanceof Error
          ? forecastError.message
          : "No se pudo calcular la prediccion"
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (didLoadInitialForecast.current) return;

    didLoadInitialForecast.current = true;
    void loadForecast(selectedDate);
  }, [loadForecast, selectedDate]);

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Prediccion de demanda</h1>
          <p>
            Consulta sugerencias de produccion usando ventas historicas, pedidos
            registrados y comportamiento por fecha.
          </p>
        </div>
        <div className="quick-actions">
          <Link className="button button--secondary" to="/dashboard">
            Volver al panel
          </Link>
          <Button disabled={isLoading} type="button" onClick={handleRecalculate}>
            {isLoading ? "Calculando..." : "Calcular prediccion"}
          </Button>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <Card>
        <h2>Parametros de analisis</h2>
        <form
          className="filters-form filters-form--demand demand-parameters"
          onSubmit={(event) => {
            event.preventDefault();
            void loadForecast(selectedDate);
          }}
        >
          <Input
            label="Fecha objetivo"
            name="selectedDate"
            onChange={(event) => setSelectedDate(event.target.value)}
            type="date"
            value={selectedDate}
          />
          <Input
            label="Rango historico"
            min={7}
            name="historyDays"
            onChange={(event) => setHistoryDays(Number(event.target.value))}
            type="number"
            value={historyDays}
          />
          <label className="field">
            <span>Categoria</span>
            <select
              onChange={(event) => setCategoryFilter(event.target.value)}
              value={categoryFilter}
            >
              <option value="">Todas</option>
              {categories.map(([categoryId, categoryName]) => (
                <option key={categoryId} value={categoryId}>
                  {categoryName}
                </option>
              ))}
            </select>
          </label>
          <div className="filters-form__actions">
            <Button disabled={isLoading} type="submit" variant="secondary">
              Consultar
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCategoryFilter("");
                setSelectedDate(toInputDate());
                setHistoryDays(56);
              }}
            >
              Limpiar
            </Button>
          </div>
          <div className="detail-grid__field">
            <span className="detail-label">Dia de referencia</span>
            <strong>{getWeekdayLabel(selectedDate)}</strong>
          </div>
          <div className="detail-grid__field">
            <span className="detail-label">Periodo revisado</span>
            <strong>Ultimos {historyDays} dias con pedidos registrados</strong>
          </div>
          <div className="detail-grid__field">
            <span className="detail-label">Criterio calculo</span>
            <strong>Promedio ponderado por ventas y pedidos</strong>
          </div>
        </form>
      </Card>

      <section className="dashboard-grid dashboard-grid--products">
        <Card className="metric-card">
          <span>Variantes calculadas</span>
          <strong>{filteredForecast.length}</strong>
          <small>Segun filtros</small>
        </Card>
        <Card className="metric-card">
          <span>Unidades sugeridas</span>
          <strong>{totalSuggested}</strong>
          <small>Produccion recomendada</small>
        </Card>
        <Card className="metric-card">
          <span>Productos criticos</span>
          <strong>{criticalProducts}</strong>
          <small>Requieren reposicion</small>
        </Card>
        <Card className="metric-card">
          <span>Stock bajo posible</span>
          <strong>{possibleLowStock}</strong>
          <small>Variantes bajo minimo</small>
        </Card>
        <Card className="metric-card">
          <span>Confianza estimada</span>
          <strong>{getConfidenceLabel(filteredForecast)}</strong>
          <small>Indicador simple</small>
        </Card>
      </section>

      <section className="demand-grid">
        <Card>
          <div className="card-heading">
            <h2>Sugerencia de produccion por producto</h2>
          </div>
          <div className="table-wrapper">
            <table className="data-table data-table--large">
              <thead>
                <tr>
                  <th>Producto / Variante</th>
                  <th>Stock actual</th>
                  <th>Cantidad sugerida</th>
                  <th>Observacion</th>
                  <th>Fecha calculo</th>
                </tr>
              </thead>
              <tbody>
                {filteredForecast.length ? (
                  filteredForecast.map((item) => (
                    <tr key={item.idPrediccion}>
                      <td>
                        {item.varianteProducto.producto.nombreProducto} /{" "}
                        {item.varianteProducto.nombreVariante}
                        <small>{item.criterioCalculo}</small>
                      </td>
                      <td>{item.varianteProducto.stockActual}</td>
                      <td>{item.cantidadSugerida} unidades</td>
                      <td>{getObservation(item)}</td>
                      <td>{formatDateTime(item.fechaCalculo)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5}>
                      No hay prediccion para mostrar. Calcula o consulta otra fecha.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="card-heading">
            <h2>Tendencia estimada</h2>
          </div>
          {topTrend.length ? (
            <div className="trend-chart" aria-label="Tendencia estimada">
              {topTrend.map((item) => (
                <div className="trend-chart__bar" key={item.idPrediccion}>
                  <span>{item.cantidadSugerida}</span>
                  <strong
                    style={{
                      height: `${Math.max(
                        18,
                        (item.cantidadSugerida / maxTrendValue) * 130
                      )}px`
                    }}
                  />
                  <small>{item.varianteProducto.nombreVariante.slice(0, 10)}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              No hay cantidades sugeridas para graficar.
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
