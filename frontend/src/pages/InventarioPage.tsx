import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import {
  createInventoryMovement,
  listInventoryMovements,
  listLowStockVariants,
  resetVariantStock
} from "../api/inventory.api";
import { listProducts } from "../api/productos.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type {
  InventoryMovement,
  StockMovementType
} from "../types/inventory.types";
import type { Product, ProductVariant } from "../types/producto.types";
import { formatDateTime } from "../utils/formatDate";

type StockVariant = ProductVariant & {
  producto: Product;
};

type MovementForm = {
  idVariante: number | "";
  tipoMovimiento: StockMovementType;
  motivoMovimiento: string;
  cantidad: number | "";
  nota: string;
};

type StockFilters = {
  idCategoria: number | "";
  estadoStock: string;
  busqueda: string;
};

type MovementFilters = {
  busqueda: string;
  tipoMovimiento: StockMovementType | "";
};

const emptyMovementForm: MovementForm = {
  cantidad: "",
  idVariante: "",
  motivoMovimiento: "Produccion",
  nota: "Movimiento registrado desde frontend",
  tipoMovimiento: "entrada"
};

const emptyStockFilters: StockFilters = {
  busqueda: "",
  estadoStock: "",
  idCategoria: ""
};

const emptyMovementFilters: MovementFilters = {
  busqueda: "",
  tipoMovimiento: ""
};

const stockTablePageSize = 10;
const lowStockPageSize = 6;

function parseNumberInput(value: string): number | "" {
  return value === "" ? "" : Number(value);
}

function getStockTone(variant: ProductVariant) {
  if (variant.stockActual <= 0) {
    return "danger";
  }

  if (variant.stockActual <= variant.stockMinimo) {
    return "warning";
  }

  return "success";
}

function getStockLabel(variant: ProductVariant) {
  if (variant.stockActual <= 0) {
    return "Critico";
  }

  if (variant.stockActual <= variant.stockMinimo) {
    return "Bajo";
  }

  return "Normal";
}

function formatMovementType(type: StockMovementType): string {
  const labels: Record<StockMovementType, string> = {
    ajuste: "Ajuste",
    entrada: "Entrada",
    merma: "Merma",
    salida: "Salida"
  };

  return labels[type];
}

export function StockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [lowStock, setLowStock] = useState<ProductVariant[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [movementForm, setMovementForm] =
    useState<MovementForm>(emptyMovementForm);
  const movementFormRef = useRef<HTMLFormElement | null>(null);
  const movementVariantSelectRef = useRef<HTMLSelectElement | null>(null);
  const [filters, setFilters] = useState<StockFilters>(emptyStockFilters);
  const [movementFilters, setMovementFilters] =
    useState<MovementFilters>(emptyMovementFilters);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resettingVariantId, setResettingVariantId] = useState<number | null>(null);
  const [variantsPage, setVariantsPage] = useState(1);
  const [lowStockPage, setLowStockPage] = useState(1);

  const variants = useMemo<StockVariant[]>(
    () =>
      products.flatMap((product) =>
        product.variantes.map((variant) => ({
          ...variant,
          producto: product
        }))
      ),
    [products]
  );

  const stockControlledVariants = variants.filter((variant) => variant.controlaStock);
  const totalStock = stockControlledVariants.reduce(
    (total, variant) => total + variant.stockActual,
    0
  );
  const criticalVariants = stockControlledVariants.filter((variant) => variant.stockActual <= 0);
  const categories = useMemo(
    () =>
      Array.from(
        new Map(
          products
            .map((product) => product.categoria)
            .filter((category) => Boolean(category))
            .map((category) => [category.idCategoria, category])
        ).values()
      ),
    [products]
  );
  const movementsToday = movements.filter((movement) => {
    const movementDate = new Date(movement.fechaMovimiento).toDateString();
    return movementDate === new Date().toDateString();
  });
  const filteredVariants = useMemo(
    () =>
      variants.filter((variant) => {
        const search = filters.busqueda.trim().toLowerCase();
        const matchesCategory =
          !filters.idCategoria ||
          variant.producto.idCategoria === filters.idCategoria;
        const matchesStock =
          !filters.estadoStock ||
          getStockLabel(variant).toLowerCase() === filters.estadoStock;
        const matchesSearch =
          !search ||
          variant.nombreVariante.toLowerCase().includes(search) ||
          variant.producto.nombreProducto.toLowerCase().includes(search);

        return matchesCategory && matchesStock && matchesSearch;
      }),
    [
      filters.busqueda,
      filters.estadoStock,
      filters.idCategoria,
      variants
    ]
  );
  const filteredMovements = useMemo(
    () => {
      const search = movementFilters.busqueda.trim().toLowerCase();

      return movements.filter((movement) => {
        const productName =
          movement.varianteProducto.producto.nombreProducto.toLowerCase();
        const variantName =
          movement.varianteProducto.nombreVariante.toLowerCase();
        const matchesSearch =
          !search || productName.includes(search) || variantName.includes(search);
        const matchesType =
          !movementFilters.tipoMovimiento ||
          movement.tipoMovimiento === movementFilters.tipoMovimiento;

        return matchesSearch && matchesType;
      });
    },
    [movementFilters.busqueda, movementFilters.tipoMovimiento, movements]
  );
  const totalVariantsPages = Math.max(
    1,
    Math.ceil(filteredVariants.length / stockTablePageSize)
  );
  const totalLowStockPages = Math.max(
    1,
    Math.ceil(lowStock.length / lowStockPageSize)
  );
  const paginatedVariants = filteredVariants.slice(
    (variantsPage - 1) * stockTablePageSize,
    variantsPage * stockTablePageSize
  );
  const paginatedLowStock = lowStock.slice(
    (lowStockPage - 1) * lowStockPageSize,
    lowStockPage * lowStockPageSize
  );

  useEffect(() => {
    setVariantsPage((page) => Math.min(page, totalVariantsPages));
  }, [totalVariantsPages]);

  useEffect(() => {
    setLowStockPage((page) => Math.min(page, totalLowStockPages));
  }, [totalLowStockPages]);

  async function loadStock() {
    setIsLoading(true);
    setError("");

    try {
      const [productsResponse, lowStockResponse, movementsResponse] =
        await Promise.all([
          listProducts(),
          listLowStockVariants(),
          listInventoryMovements()
        ]);

      setProducts(productsResponse.data);
      setLowStock(lowStockResponse.data);
      setMovements(movementsResponse.data);
    } catch (stockError) {
      setError(
        stockError instanceof Error
          ? stockError.message
          : "No se pudo cargar el stock"
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadStock();
  }, []);

  async function handleMovementSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!movementForm.idVariante || !movementForm.cantidad) {
      setError("Selecciona variante e ingresa una cantidad mayor a cero.");
      return;
    }

    if (!movementForm.motivoMovimiento.trim()) {
      setError("Ingresa el motivo del movimiento.");
      return;
    }

    setIsSubmitting(true);

    try {
      await createInventoryMovement({
        cantidad: Number(movementForm.cantidad),
        idVariante: Number(movementForm.idVariante),
        motivoMovimiento: movementForm.motivoMovimiento,
        nota: movementForm.nota || "Sin nota",
        tipoMovimiento: movementForm.tipoMovimiento
      });

      setSuccess("Movimiento de stock registrado correctamente.");
      setMovementForm(emptyMovementForm);
      await loadStock();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo registrar el movimiento"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResetVariant(variant: StockVariant) {
    setError("");
    setSuccess("");

    if (!variant.controlaStock) {
      setError("Esta variante no controla stock.");
      return;
    }

    const confirmed = window.confirm(
      `Seguro que quieres resetear el stock de ${variant.producto.nombreProducto} / ${variant.nombreVariante} a 0?`
    );

    if (!confirmed) {
      return;
    }

    setResettingVariantId(variant.idVariante);

    try {
      await resetVariantStock(variant.idVariante);
      setSuccess("Stock de la variante reseteado correctamente.");
      await loadStock();
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : "No se pudo resetear el stock"
      );
    } finally {
      setResettingVariantId(null);
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Control de stock</h1>
          <p>
            Revisa stock actual, stock minimo y registra movimientos de inventario.
          </p>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <section className="dashboard-grid dashboard-grid--compact dashboard-grid--stock">
        <Card className="metric-card">
          <span>Variantes activas</span>
          <strong>{variants.length}</strong>
          <small>Productos vendibles</small>
        </Card>
        <Card className="metric-card">
          <span>Stock total</span>
          <strong>{totalStock}</strong>
          <small>Unidades registradas</small>
        </Card>
        <Card className="metric-card">
          <span>Stock bajo</span>
          <strong>{lowStock.length}</strong>
          <small>Bajo o igual al minimo</small>
        </Card>
        <Card className="metric-card">
          <span>Movimientos hoy</span>
          <strong>{movementsToday.length}</strong>
          <small>Entradas, salidas y ajustes</small>
        </Card>
        <Card className="metric-card">
          <span>Criticos</span>
          <strong>{criticalVariants.length}</strong>
          <small>Sin unidades</small>
        </Card>
      </section>

      <Card>
        <div className="filters-form filters-form--stock">
          <label className="field">
            <span>Categoria</span>
            <select
              onChange={(event) => {
                setVariantsPage(1);
                setFilters((current) => ({
                  ...current,
                  idCategoria: Number(event.target.value) || ""
                }));
              }}
              value={filters.idCategoria}
            >
              <option value="">Todas</option>
              {categories.map((category) => (
                <option key={category.idCategoria} value={category.idCategoria}>
                  {category.nombreCategoria}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Estado stock</span>
            <select
              onChange={(event) => {
                setVariantsPage(1);
                setFilters((current) => ({
                  ...current,
                  estadoStock: event.target.value
                }));
              }}
              value={filters.estadoStock}
            >
              <option value="">Todos</option>
              <option value="normal">Normal</option>
              <option value="bajo">Bajo</option>
              <option value="critico">Critico</option>
              <option value="sin control">Sin control</option>
            </select>
          </label>
          <Input
            label="Buscar variante"
            name="buscarVariante"
            onChange={(event) => {
              setVariantsPage(1);
              setFilters((current) => ({
                ...current,
                busqueda: event.target.value
              }));
            }}
            placeholder="Variante o producto"
            value={filters.busqueda}
          />
          <div className="filters-form__actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFilters(emptyStockFilters);
                setVariantsPage(1);
              }}
            >
              Limpiar
            </Button>
          </div>
        </div>
      </Card>

      <section className="stock-main-grid">
        <Card>
          <div className="card-heading">
            <h2>Tabla de variantes de producto</h2>
            <span className="table-count">
              {isLoading
                ? "Cargando variantes..."
                : `${filteredVariants.length} variantes filtradas`}
            </span>
          </div>
          <div className="table-wrapper">
            <table className="data-table data-table--stock">
              <thead>
                <tr>
                  <th>Variante / Producto</th>
                  <th>Stock actual</th>
                  <th>Stock minimo</th>
                  <th>Estado</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {filteredVariants.length ? (
                  paginatedVariants.map((variant) => (
                    <tr key={variant.idVariante}>
                      <td>
                        {variant.producto.nombreProducto} / {variant.nombreVariante}
                      </td>
                      <td>{variant.stockActual}</td>
                      <td>{variant.stockMinimo}</td>
                      <td>
                        <Badge tone={getStockTone(variant)}>
                          {getStockLabel(variant)}
                        </Badge>
                      </td>
                      <td>
                        {variant.controlaStock ? (
                          <div className="table-actions">
                            <button
                              className="table-action-button"
                              type="button"
                              onClick={() => {
                                setMovementForm((current) => ({
                                  ...current,
                                  idVariante: variant.idVariante,
                                  tipoMovimiento:
                                    variant.stockActual <= variant.stockMinimo
                                      ? "entrada"
                                      : current.tipoMovimiento
                                }));
                                movementFormRef.current?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "center"
                                });
                                movementVariantSelectRef.current?.focus({
                                  preventScroll: true
                                });
                              }}
                            >
                              Registrar movimiento
                            </button>
                            <button
                              className="table-action-button table-action-button--muted"
                              disabled={resettingVariantId === variant.idVariante}
                              type="button"
                              onClick={() => void handleResetVariant(variant)}
                            >
                              {resettingVariantId === variant.idVariante ? "Reseteando..." : "Resetear stock"}
                            </button>
                          </div>
                        ) : (
                          <span className="helper-text">Sin accion de stock</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5}>No hay variantes con los filtros actuales.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filteredVariants.length > 0 ? (
            <div className="pagination stock-pagination">
              <span>
                Mostrando {(variantsPage - 1) * stockTablePageSize + 1}-
                {Math.min(variantsPage * stockTablePageSize, filteredVariants.length)} de {filteredVariants.length}
              </span>
              <Button
                disabled={variantsPage <= 1}
                type="button"
                variant="secondary"
                onClick={() => setVariantsPage((page) => Math.max(1, page - 1))}
              >
                Anterior
              </Button>
              <span aria-live="polite">
                Pagina {variantsPage} de {totalVariantsPages}
              </span>
              <Button
                disabled={variantsPage >= totalVariantsPages}
                type="button"
                variant="secondary"
                onClick={() =>
                  setVariantsPage((page) => Math.min(totalVariantsPages, page + 1))
                }
              >
                Siguiente
              </Button>
            </div>
          ) : null}
        </Card>

        <div className="stock-side-stack">
          <Card>
            <h2>Registrar movimiento</h2>
            <form
              className="form-stack"
              onSubmit={handleMovementSubmit}
              ref={movementFormRef}
            >
              <label className="field">
                <span>Variante</span>
                <select
                  onChange={(event) =>
                    setMovementForm((current) => ({
                      ...current,
                      idVariante: Number(event.target.value) || ""
                    }))
                  }
                  value={movementForm.idVariante}
                  ref={movementVariantSelectRef}
                >
                  <option value="">Seleccionar</option>
                  {stockControlledVariants.map((variant) => (
                    <option key={variant.idVariante} value={variant.idVariante}>
                      {variant.producto.nombreProducto} / {variant.nombreVariante}
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-grid form-grid--two">
                <label className="field">
                  <span>Tipo movimiento</span>
                  <select
                    onChange={(event) =>
                      setMovementForm((current) => ({
                        ...current,
                        tipoMovimiento: event.target.value as StockMovementType
                      }))
                    }
                    value={movementForm.tipoMovimiento}
                  >
                    <option value="entrada">Entrada</option>
                    <option value="salida">Salida</option>
                    <option value="ajuste">Ajuste</option>
                    <option value="merma">Merma</option>
                  </select>
                </label>
                <Input
                  label="Cantidad"
                  min={1}
                  name="cantidad"
                  onChange={(event) =>
                    setMovementForm((current) => ({
                      ...current,
                      cantidad: parseNumberInput(event.target.value)
                    }))
                  }
                  type="number"
                  value={movementForm.cantidad}
                />
              </div>

              <Input
                label="Motivo"
                name="motivoMovimiento"
                onChange={(event) =>
                  setMovementForm((current) => ({
                    ...current,
                    motivoMovimiento: event.target.value
                  }))
                }
                value={movementForm.motivoMovimiento}
              />
              <Input
                label="Nota"
                name="nota"
                onChange={(event) =>
                  setMovementForm((current) => ({
                    ...current,
                    nota: event.target.value
                  }))
                }
                value={movementForm.nota}
              />
              <div className="inline-actions">
                <Button disabled={isSubmitting} type="submit">
                  {isSubmitting ? "Guardando..." : "Guardar movimiento"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setMovementForm(emptyMovementForm)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <div className="card-heading">
              <h2>Stock bajo</h2>
              <span className="table-count">{lowStock.length} alertas</span>
            </div>
            <div className="stack-list">
              {lowStock.length ? (
                paginatedLowStock.map((variant) => (
                  <div className="stack-list__item" key={variant.idVariante}>
                    <span className="stack-list__eyebrow">Revisar produccion</span>
                    <strong>{variant.nombreVariante}</strong>
                    <span>
                      Stock {variant.stockActual} / minimo {variant.stockMinimo}
                    </span>
                  </div>
                ))
              ) : (
                <div className="empty-state">No hay variantes con stock bajo.</div>
              )}
            </div>
            {lowStock.length > 0 ? (
              <div className="pagination stock-pagination">
                <span>
                  Mostrando {(lowStockPage - 1) * lowStockPageSize + 1}-
                  {Math.min(lowStockPage * lowStockPageSize, lowStock.length)} de {lowStock.length}
                </span>
                <Button
                  disabled={lowStockPage <= 1}
                  type="button"
                  variant="secondary"
                  onClick={() => setLowStockPage((page) => Math.max(1, page - 1))}
                >
                  Anterior
                </Button>
                <span aria-live="polite">
                  Pagina {lowStockPage} de {totalLowStockPages}
                </span>
                <Button
                  disabled={lowStockPage >= totalLowStockPages}
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    setLowStockPage((page) => Math.min(totalLowStockPages, page + 1))
                  }
                >
                  Siguiente
                </Button>
              </div>
            ) : null}
          </Card>
        </div>
      </section>

      <Card>
        <div className="card-heading">
          <h2>Historial de movimientos</h2>
          <span className="table-count">Ultimos {filteredMovements.length}</span>
        </div>
        <div className="filters-form filters-form--movement-history">
          <label className="field">
            <span>Tipo de movimiento</span>
            <select
              onChange={(event) =>
                setMovementFilters((current) => ({
                  ...current,
                  tipoMovimiento: event.target.value as StockMovementType | ""
                }))
              }
              value={movementFilters.tipoMovimiento}
            >
              <option value="">Todos</option>
              <option value="entrada">Entrada</option>
              <option value="salida">Salida</option>
              <option value="ajuste">Ajuste</option>
              <option value="merma">Merma</option>
            </select>
          </label>
          <Input
            label="Buscar producto o variante"
            name="buscarMovimiento"
            onChange={(event) =>
              setMovementFilters((current) => ({
                ...current,
                busqueda: event.target.value
              }))
            }
            placeholder="Nombre del producto o variante"
            value={movementFilters.busqueda}
          />
          <div className="filters-form__actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setMovementFilters(emptyMovementFilters)}
            >
              Limpiar historial
            </Button>
          </div>
        </div>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Variante</th>
                <th>Tipo</th>
                <th>Cantidad</th>
                <th>Motivo</th>
                <th>Nota</th>
              </tr>
            </thead>
            <tbody>
              {filteredMovements.length ? (
                filteredMovements.map((movement) => (
                  <tr key={movement.idMovimientoStock}>
                    <td>{formatDateTime(movement.fechaMovimiento)}</td>
                    <td>
                      {movement.varianteProducto.producto.nombreProducto} /{" "}
                      {movement.varianteProducto.nombreVariante}
                    </td>
                    <td>{formatMovementType(movement.tipoMovimiento)}</td>
                    <td>{movement.cantidad}</td>
                    <td>{movement.motivoMovimiento}</td>
                    <td>{movement.nota}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>No hay movimientos con los filtros actuales.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}




