import { useEffect, useMemo, useState, type FormEvent } from "react";

import {
  createCategory,
  listCategories,
  toggleCategoryStatus,
  updateCategory
} from "../api/categories.api";
import {
  createProduct,
  createProductVariant,
  listProducts,
  toggleProductStatus,
  toggleProductVariantStatus,
  updateProduct,
  updateProductVariant
} from "../api/productos.api";
import { Badge } from "../components/ui/Insignia";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type { Category, Product, ProductVariant } from "../types/producto.types";
import { formatCurrency } from "../utils/formatCurrency";

type CategoryForm = {
  idCategoria: number | null;
  nombreCategoria: string;
  descripcion: string;
};

type ProductForm = {
  idProducto: number | null;
  idCategoria: number | "";
  nombreProducto: string;
  descripcion: string;
  permitePersonalizacion: boolean;
  nombreVariante: string;
  precio: number | "";
  stockActual: number | "";
  stockMinimo: number | "";
  controlaStock: boolean;
};

type VariantForm = {
  idVariante: number | null;
  idProducto: number | "";
  nombreVariante: string;
  precio: number | "";
  stockActual: number | "";
  stockMinimo: number | "";
  controlaStock: boolean;
};

type ProductFilters = {
  idCategoria: number | "";
  estado: string;
  permitePersonalizacion: string;
  busqueda: string;
};

type MaintenanceMode = "category" | "product" | "variant";

const catalogPageSize = 12;
const spanishCollator = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base"
});

function isLunchCategory(categoryName: string): boolean {
  return categoryName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es-CL")
    .includes("almuerzo");
}

function compareCategories(first: Category, second: Category): number {
  const lunchOrder = Number(!isLunchCategory(first.nombreCategoria)) -
    Number(!isLunchCategory(second.nombreCategoria));

  return lunchOrder || spanishCollator.compare(
    first.nombreCategoria,
    second.nombreCategoria
  );
}

const emptyCategoryForm: CategoryForm = {
  descripcion: "",
  idCategoria: null,
  nombreCategoria: ""
};

const emptyProductForm: ProductForm = {
  descripcion: "",
  idCategoria: "",
  idProducto: null,
  nombreProducto: "",
  nombreVariante: "",
  permitePersonalizacion: false,
  precio: "",
  stockActual: "",
  stockMinimo: "",
  controlaStock: true
};

const emptyVariantForm: VariantForm = {
  idProducto: "",
  idVariante: null,
  nombreVariante: "",
  precio: "",
  stockActual: "",
  stockMinimo: "",
  controlaStock: true
};

const emptyProductFilters: ProductFilters = {
  busqueda: "",
  estado: "",
  idCategoria: "",
  permitePersonalizacion: ""
};

function parseNumberInput(value: string): number | "" {
  return value === "" ? "" : Number(value);
}

function getNumberValue(value: number | ""): number {
  return value === "" ? 0 : value;
}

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

export function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categoryForm, setCategoryForm] =
    useState<CategoryForm>(emptyCategoryForm);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm);
  const [variantForm, setVariantForm] = useState<VariantForm>(emptyVariantForm);
  const [filters, setFilters] = useState<ProductFilters>(emptyProductFilters);
  const [maintenanceMode, setMaintenanceMode] =
    useState<MaintenanceMode>("variant");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [catalogPage, setCatalogPage] = useState(1);

  const sortedCategories = useMemo(
    () => [...categories].sort(compareCategories),
    [categories]
  );
  const sortedProducts = useMemo(
    () =>
      [...products].sort((first, second) => {
        const categoryOrder = compareCategories(
          first.categoria,
          second.categoria
        );

        return categoryOrder || spanishCollator.compare(
          first.nombreProducto,
          second.nombreProducto
        );
      }),
    [products]
  );
  const activeCategories = sortedCategories.filter((category) =>
    isActiveStatus(category.estado)
  );
  const allVariants = products.flatMap((product) => product.variantes);
  const activeProducts = products.filter((product) => isActiveStatus(product.estado));
  const activeVariants = allVariants.filter((variant) =>
    isActiveStatus(variant.estado)
  );
  const customizableProducts = products.filter(
    (product) => product.permitePersonalizacion
  );
  const inactiveRecords =
    products.length -
    activeProducts.length +
    (allVariants.length - activeVariants.length) +
    (categories.length - activeCategories.length);

  const filteredProducts = useMemo(
    () =>
      sortedProducts.filter((product) => {
        const search = filters.busqueda.trim().toLowerCase();
        const matchesCategory =
          !filters.idCategoria ||
          product.idCategoria === filters.idCategoria;
        const matchesStatus =
          !filters.estado ||
          product.estado.toLowerCase() === filters.estado;
        const matchesCustomization =
          !filters.permitePersonalizacion ||
          String(product.permitePersonalizacion) ===
            filters.permitePersonalizacion;
        const matchesSearch =
          !search ||
          product.nombreProducto.toLowerCase().includes(search) ||
          product.descripcion.toLowerCase().includes(search) ||
          product.variantes.some((variant) =>
            variant.nombreVariante.toLowerCase().includes(search)
          );

        return (
          matchesCategory &&
          matchesStatus &&
          matchesCustomization &&
          matchesSearch
        );
      }),
    [filters, sortedProducts]
  );

  const productRows = filteredProducts.flatMap((product) =>
    [...product.variantes]
      .sort((first, second) =>
        spanishCollator.compare(first.nombreVariante, second.nombreVariante)
      )
      .map((variant) => ({
      product,
      variant
      }))
  );
  const totalCatalogPages = Math.max(
    1,
    Math.ceil(productRows.length / catalogPageSize)
  );
  const visibleProductRows = productRows.slice(
    (catalogPage - 1) * catalogPageSize,
    catalogPage * catalogPageSize
  );

  useEffect(() => {
    setCatalogPage(1);
  }, [filters]);

  useEffect(() => {
    if (catalogPage > totalCatalogPages) {
      setCatalogPage(totalCatalogPages);
    }
  }, [catalogPage, totalCatalogPages]);

  async function loadCatalog() {
    setIsLoading(true);
    setError("");

    try {
      const [categoriesResponse, productsResponse] = await Promise.all([
        listCategories(),
        listProducts()
      ]);

      setCategories(categoriesResponse);
      setProducts(productsResponse.data);
    } catch (catalogError) {
      const message =
        catalogError instanceof Error
          ? catalogError.message
          : "No se pudo cargar el catalogo";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadCatalog();
  }, []);

  async function handleCategorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!categoryForm.nombreCategoria.trim() || !categoryForm.descripcion.trim()) {
      setError("Completa nombre y descripcion de la categoria.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        descripcion: categoryForm.descripcion,
        nombreCategoria: categoryForm.nombreCategoria
      };

      if (categoryForm.idCategoria) {
        await updateCategory(categoryForm.idCategoria, payload);
        setSuccess("Categoria actualizada correctamente.");
      } else {
        await createCategory(payload);
        setSuccess("Categoria creada correctamente.");
      }

      setCategoryForm(emptyCategoryForm);
      await loadCatalog();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar la categoria"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleProductSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !productForm.idCategoria ||
      !productForm.nombreProducto.trim() ||
      !productForm.descripcion.trim()
    ) {
      setError("Completa categoria, nombre y descripcion del producto.");
      return;
    }

    if (
      !productForm.idProducto &&
      (!productForm.nombreVariante.trim() ||
        productForm.precio === "" ||
        (productForm.controlaStock &&
          (productForm.stockActual === "" || productForm.stockMinimo === "")))
    ) {
      setError("Para crear un producto debes agregar su variante inicial.");
      return;
    }

    setIsSubmitting(true);

    try {
      const basePayload = {
        descripcion: productForm.descripcion,
        idCategoria: Number(productForm.idCategoria),
        nombreProducto: productForm.nombreProducto,
        permitePersonalizacion: productForm.permitePersonalizacion
      };

      if (productForm.idProducto) {
        await updateProduct(productForm.idProducto, basePayload);
        setSuccess("Producto actualizado correctamente.");
      } else {
        await createProduct({
          ...basePayload,
          variantes: [
            {
              nombreVariante: productForm.nombreVariante,
              precio: getNumberValue(productForm.precio),
              stockActual: productForm.controlaStock ? getNumberValue(productForm.stockActual) : 0,
              stockMinimo: productForm.controlaStock ? getNumberValue(productForm.stockMinimo) : 0,
              controlaStock: productForm.controlaStock
            }
          ]
        });
        setSuccess("Producto creado correctamente.");
      }

      setProductForm(emptyProductForm);
      await loadCatalog();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar el producto"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleVariantSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !variantForm.idProducto ||
      !variantForm.nombreVariante.trim() ||
      variantForm.precio === "" ||
      (variantForm.controlaStock &&
        (variantForm.stockActual === "" || variantForm.stockMinimo === ""))
    ) {
      setError("Completa producto, nombre, precio y stock de la variante.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        nombreVariante: variantForm.nombreVariante,
        precio: getNumberValue(variantForm.precio),
        stockActual: variantForm.controlaStock ? getNumberValue(variantForm.stockActual) : 0,
        stockMinimo: variantForm.controlaStock ? getNumberValue(variantForm.stockMinimo) : 0,
        controlaStock: variantForm.controlaStock
      };

      if (variantForm.idVariante) {
        await updateProductVariant(variantForm.idVariante, payload);
        setSuccess("Variante actualizada correctamente.");
      } else {
        await createProductVariant(Number(variantForm.idProducto), payload);
        setSuccess("Variante creada correctamente.");
      }

      setVariantForm(emptyVariantForm);
      await loadCatalog();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar la variante"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleCategory(categoryId: number) {
    await toggleCategoryStatus(categoryId);
    await loadCatalog();
  }

  async function handleToggleProduct(productId: number) {
    await toggleProductStatus(productId);
    await loadCatalog();
  }

  async function handleToggleVariant(variantId: number) {
    await toggleProductVariantStatus(variantId);
    await loadCatalog();
  }

  function editCategory(category: Category) {
    setMaintenanceMode("category");
    setCategoryForm({
      descripcion: category.descripcion,
      idCategoria: category.idCategoria,
      nombreCategoria: category.nombreCategoria
    });
    scrollToMaintenanceForm();
  }

  function editProduct(product: Product) {
    setMaintenanceMode("product");
    setProductForm({
      descripcion: product.descripcion,
      idCategoria: product.idCategoria,
      idProducto: product.idProducto,
      nombreProducto: product.nombreProducto,
      nombreVariante: "",
      permitePersonalizacion: product.permitePersonalizacion,
      precio: "",
      stockActual: "",
      stockMinimo: "",
      controlaStock: true
    });
    scrollToMaintenanceForm();
  }

  function editVariant(productId: number, variant: ProductVariant) {
    setMaintenanceMode("variant");
    setVariantForm({
      idProducto: productId,
      idVariante: variant.idVariante,
      nombreVariante: variant.nombreVariante,
      precio: Number(variant.precio),
      stockActual: variant.stockActual,
      stockMinimo: variant.stockMinimo,
      controlaStock: variant.controlaStock
    });
    scrollToMaintenanceForm();
  }

  function startNewCategory() {
    setMaintenanceMode("category");
    setCategoryForm(emptyCategoryForm);
    setError("");
    setSuccess("");
    scrollToMaintenanceForm();
  }

  function scrollToMaintenanceForm() {
    window.requestAnimationFrame(() => {
      document
        .getElementById("maintenance-form")
        ?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    });
  }

  function startNewProduct() {
    setMaintenanceMode("product");
    setProductForm(emptyProductForm);
    setError("");
    setSuccess("");
  }

  function startNewVariant() {
    setMaintenanceMode("variant");
    setVariantForm(emptyVariantForm);
    setError("");
    setSuccess("");
  }

  function clearFilters() {
    setFilters(emptyProductFilters);
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>Gestion de productos</h1>
          <p>
            Administra categorias, productos base y variantes con precio y stock.
          </p>
        </div>
        <div className="quick-actions">
          <Button type="button" variant="secondary" onClick={startNewCategory}>
            + Categoria
          </Button>
          <Button type="button" variant="secondary" onClick={startNewProduct}>
            + Producto
          </Button>
          <Button type="button" variant="secondary" onClick={startNewVariant}>
            + Variante
          </Button>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <section className="dashboard-grid dashboard-grid--products">
        <Card className="metric-card">
          <span>Categorias activas</span>
          <strong>{activeCategories.length}</strong>
          <small>Disponibles para venta</small>
        </Card>
        <Card className="metric-card">
          <span>Productos activos</span>
          <strong>{activeProducts.length}</strong>
          <small>Productos base</small>
        </Card>
        <Card className="metric-card">
          <span>Variantes activas</span>
          <strong>{activeVariants.length}</strong>
          <small>Sabores, formatos o tamanos</small>
        </Card>
        <Card className="metric-card">
          <span>Personalizables</span>
          <strong>{customizableProducts.length}</strong>
          <small>Permiten observaciones</small>
        </Card>
        <Card className="metric-card">
          <span>Inactivos</span>
          <strong>{inactiveRecords}</strong>
          <small>Registros desactivados</small>
        </Card>
      </section>

      <Card>
        <div className="filters-form filters-form--catalog">
          <label className="field">
            <span>Categoria</span>
            <select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  idCategoria: Number(event.target.value) || ""
                }))
              }
              value={filters.idCategoria}
            >
              <option value="">Todas</option>
              {sortedCategories.map((category) => (
                <option key={category.idCategoria} value={category.idCategoria}>
                  {category.nombreCategoria}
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
                  estado: event.target.value
                }))
              }
              value={filters.estado}
            >
              <option value="">Todos</option>
              <option value="activo">Activo</option>
              <option value="inactivo">Inactivo</option>
            </select>
          </label>
          <label className="field">
            <span>Personalizacion</span>
            <select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  permitePersonalizacion: event.target.value
                }))
              }
              value={filters.permitePersonalizacion}
            >
              <option value="">Todos</option>
              <option value="true">Permite</option>
              <option value="false">No permite</option>
            </select>
          </label>
          <Input
            label="Buscar producto"
            name="busquedaProducto"
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                busqueda: event.target.value
              }))
            }
            placeholder="Nombre o variante"
            value={filters.busqueda}
          />
          <div className="filters-form__actions">
            <Button
              type="button"
              variant="secondary"
              onClick={clearFilters}
            >
              Limpiar
            </Button>
          </div>
        </div>
      </Card>

      <section className="catalog-maintenance-grid">
        <Card className="catalog-list-card">
          <div className="card-heading">
            <h2>Listado de productos y variantes</h2>
            <span className="table-count">
              {isLoading
                ? "Cargando..."
                : `${productRows.length} variantes encontradas`}
            </span>
          </div>
          <div className="table-wrapper">
            <table className="data-table data-table--catalog">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th>Producto</th>
                  <th>Variante</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Personaliza</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibleProductRows.length ? (
                  visibleProductRows.map(({ product, variant }) => (
                    <tr key={variant.idVariante}>
                      <td>{product.categoria?.nombreCategoria ?? "Sin categoria"}</td>
                      <td>{product.nombreProducto}</td>
                      <td>{variant.nombreVariante}</td>
                      <td>{formatCurrency(variant.precio)}</td>
                      <td>{variant.controlaStock ? variant.stockActual : "Sin control"}</td>
                      <td>{product.permitePersonalizacion ? "Si" : "No"}</td>
                      <td>{getStatusBadge(variant.estado)}</td>
                      <td>
                        <div className="table-actions">
                          <button
                            className="table-action-button table-action-button--muted"
                            type="button"
                            onClick={() => editProduct(product)}
                          >
                            Editar producto
                          </button>
                          <button
                            className={`table-action-button ${
                              isActiveStatus(product.estado)
                                ? "table-action-button--danger"
                                : "table-action-button--success"
                            }`}
                            type="button"
                            onClick={() => void handleToggleProduct(product.idProducto)}
                          >
                            {isActiveStatus(product.estado)
                              ? "Desactivar producto"
                              : "Activar producto"}
                          </button>
                          <button
                            className="table-action-button table-action-button--muted"
                            type="button"
                            onClick={() => editVariant(product.idProducto, variant)}
                          >
                            Editar variante
                          </button>
                          <button
                            className={`table-action-button ${
                              isActiveStatus(variant.estado)
                                ? "table-action-button--danger"
                                : "table-action-button--success"
                            }`}
                            type="button"
                            onClick={() =>
                              void handleToggleVariant(variant.idVariante)
                            }
                          >
                            {isActiveStatus(variant.estado)
                              ? "Desactivar"
                              : "Activar"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8}>No hay productos con los filtros actuales.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {productRows.length > 0 ? (
            <div className="pagination catalog-pagination">
              <span>
                Mostrando {(catalogPage - 1) * catalogPageSize + 1}-
                {Math.min(catalogPage * catalogPageSize, productRows.length)} de {productRows.length}
              </span>
              <Button
                disabled={catalogPage <= 1}
                type="button"
                variant="secondary"
                onClick={() => setCatalogPage((page) => Math.max(1, page - 1))}
              >
                Anterior
              </Button>
              <span aria-live="polite">
                Pagina {catalogPage} de {totalCatalogPages}
              </span>
              <Button
                disabled={catalogPage >= totalCatalogPages}
                type="button"
                variant="secondary"
                onClick={() =>
                  setCatalogPage((page) => Math.min(totalCatalogPages, page + 1))
                }
              >
                Siguiente
              </Button>
            </div>
          ) : null}
        </Card>

        <div className="catalog-maintenance-side">
        <div id="maintenance-form">
          <Card className="maintenance-card">
            <h2>
            {maintenanceMode === "category"
              ? categoryForm.idCategoria
                ? "Editar categoria"
                : "Nueva categoria"
              : maintenanceMode === "product"
                ? productForm.idProducto
                  ? "Editar producto"
                  : "Nuevo producto"
                : variantForm.idVariante
                  ? "Editar variante"
                  : "Nueva variante"}
            </h2>

          {maintenanceMode === "category" ? (
            <form className="form-stack" onSubmit={handleCategorySubmit}>
              <Input
                label="Nombre categoria"
                name="nombreCategoria"
                onChange={(event) =>
                  setCategoryForm((current) => ({
                    ...current,
                    nombreCategoria: event.target.value
                  }))
                }
                value={categoryForm.nombreCategoria}
              />
              <Input
                label="Descripcion"
                name="descripcionCategoria"
                onChange={(event) =>
                  setCategoryForm((current) => ({
                    ...current,
                    descripcion: event.target.value
                  }))
                }
                value={categoryForm.descripcion}
              />
              <div className="inline-actions">
                <Button disabled={isSubmitting} type="submit">
                  {categoryForm.idCategoria ? "Guardar cambios" : "Crear categoria"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCategoryForm(emptyCategoryForm)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          ) : null}

          {maintenanceMode === "product" ? (
            <form className="form-stack" onSubmit={handleProductSubmit}>
              <label className="field">
                <span>Categoria</span>
                <select
                  onChange={(event) =>
                    setProductForm((current) => ({
                      ...current,
                      idCategoria: Number(event.target.value) || ""
                    }))
                  }
                  value={productForm.idCategoria}
                >
                  <option value="">Seleccionar</option>
                  {sortedCategories.map((category) => (
                    <option key={category.idCategoria} value={category.idCategoria}>
                      {category.nombreCategoria}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Nombre producto"
                name="nombreProducto"
                onChange={(event) =>
                  setProductForm((current) => ({
                    ...current,
                    nombreProducto: event.target.value
                  }))
                }
                value={productForm.nombreProducto}
              />
              <Input
                label="Descripcion"
                name="descripcionProducto"
                onChange={(event) =>
                  setProductForm((current) => ({
                    ...current,
                    descripcion: event.target.value
                  }))
                }
                value={productForm.descripcion}
              />
              <label className="checkbox-field">
                <input
                  checked={productForm.permitePersonalizacion}
                  onChange={(event) =>
                    setProductForm((current) => ({
                      ...current,
                      permitePersonalizacion: event.target.checked
                    }))
                  }
                  type="checkbox"
                />
                Permite personalizacion
              </label>

              {!productForm.idProducto ? (
                <div className="form-section">
                  <strong>Variante inicial</strong>
                  <Input
                    label="Nombre variante"
                    name="nombreVarianteInicial"
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        nombreVariante: event.target.value
                      }))
                    }
                    value={productForm.nombreVariante}
                  />
                  <label className="checkbox-field">
                    <input
                      checked={productForm.controlaStock}
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          controlaStock: event.target.checked,
                          stockActual: event.target.checked ? current.stockActual : 0,
                          stockMinimo: event.target.checked ? current.stockMinimo : 0
                        }))
                      }
                      type="checkbox"
                    />
                    Controla stock
                  </label>
                  <div className="form-grid form-grid--two">
                    <Input
                      label="Precio"
                      min={0}
                      name="precioInicial"
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          precio: parseNumberInput(event.target.value)
                        }))
                      }
                      type="number"
                      value={productForm.precio}
                    />
                    <Input
                                            disabled={!productForm.controlaStock}
label="Stock minimo"
                      min={0}
                      name="stockMinimoInicial"
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          stockMinimo: parseNumberInput(event.target.value)
                        }))
                      }
                      type="number"
                      value={productForm.stockMinimo}
                    />
                    <Input
                                            disabled={!productForm.controlaStock}
label="Stock actual"
                      min={0}
                      name="stockActualInicial"
                      onChange={(event) =>
                        setProductForm((current) => ({
                          ...current,
                          stockActual: parseNumberInput(event.target.value)
                        }))
                      }
                      type="number"
                      value={productForm.stockActual}
                    />
                  </div>
                </div>
              ) : null}

              <div className="inline-actions">
                <Button disabled={isSubmitting} type="submit">
                  {productForm.idProducto ? "Guardar cambios" : "Crear producto"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setProductForm(emptyProductForm)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          ) : null}

          {maintenanceMode === "variant" ? (
            <form className="form-stack" onSubmit={handleVariantSubmit}>
              <label className="field">
                <span>Producto</span>
                <select
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      idProducto: Number(event.target.value) || ""
                    }))
                  }
                  value={variantForm.idProducto}
                >
                  <option value="">Seleccionar</option>
                  {sortedProducts.map((product) => (
                    <option key={product.idProducto} value={product.idProducto}>
                      {product.nombreProducto}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Nombre variante"
                name="nombreVariante"
                onChange={(event) =>
                  setVariantForm((current) => ({
                    ...current,
                    nombreVariante: event.target.value
                  }))
                }
                value={variantForm.nombreVariante}
              />
                                <label className="checkbox-field">
                <input
                  checked={variantForm.controlaStock}
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      controlaStock: event.target.checked,
                      stockActual: event.target.checked ? current.stockActual : 0,
                      stockMinimo: event.target.checked ? current.stockMinimo : 0
                    }))
                  }
                  type="checkbox"
                />
                Controla stock
              </label>              <div className="form-grid form-grid--two">
                <Input
                  label="Precio"
                  min={0}
                  name="precio"
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      precio: parseNumberInput(event.target.value)
                    }))
                  }
                  type="number"
                  value={variantForm.precio}
                />
                <Input
                                    disabled={!variantForm.controlaStock}
label="Stock minimo"
                  min={0}
                  name="stockMinimo"
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      stockMinimo: parseNumberInput(event.target.value)
                    }))
                  }
                  type="number"
                  value={variantForm.stockMinimo}
                />
                <Input
                                    disabled={!variantForm.controlaStock}
label="Stock actual"
                  min={0}
                  name="stockActual"
                  onChange={(event) =>
                    setVariantForm((current) => ({
                      ...current,
                      stockActual: parseNumberInput(event.target.value)
                    }))
                  }
                  type="number"
                  value={variantForm.stockActual}
                />
              </div>
              <div className="inline-actions">
                <Button disabled={isSubmitting} type="submit">
                  {variantForm.idVariante ? "Guardar cambios" : "Crear variante"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setVariantForm(emptyVariantForm)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          ) : null}
          </Card>
        </div>

        <Card className="categories-summary-card">
        <div className="card-heading">
          <h2>Administrar categorias</h2>
          <span className="table-count">{categories.length} registradas</span>
        </div>
        {sortedCategories.length ? (
          <div className="category-chip-list">
            {sortedCategories.map((category) => (
              <div className="category-chip" key={category.idCategoria}>
                <strong className="category-chip__name">
                  {category.nombreCategoria}
                </strong>
                {getStatusBadge(category.estado)}
                <div className="table-actions">
                  <button
                    className="table-action-button table-action-button--muted"
                    type="button"
                    onClick={() => editCategory(category)}
                  >
                    Editar
                  </button>
                  <button
                    className={`table-action-button ${
                      isActiveStatus(category.estado)
                        ? "table-action-button--danger"
                        : "table-action-button--success"
                    }`}
                    type="button"
                    onClick={() => void handleToggleCategory(category.idCategoria)}
                  >
                    {isActiveStatus(category.estado) ? "Desactivar" : "Activar"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No hay categorias registradas.</div>
        )}
        </Card>
        </div>
      </section>
    </div>
  );
}








