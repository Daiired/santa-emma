import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { listCategories } from "../api/categories.api";
import { createCustomer, listCustomers } from "../api/customers.api";
import { createOrder, getOrderById, updateOrder } from "../api/pedidos.api";
import { listProducts } from "../api/productos.api";
import { Button } from "../components/ui/Boton";
import { Card } from "../components/ui/Tarjeta";
import { Input } from "../components/ui/Campo";
import type { Customer } from "../types/customer.types";
import type { OrderStatus, OrderType } from "../types/pedido.types";
import type {
  Category,
  Product
} from "../types/producto.types";
import { formatCurrency } from "../utils/formatCurrency";

type OrderItemDraft = {
  idVariante: number;
  nombreProducto: string;
  nombreVariante: string;
  cantidad: number | "";
  precioUnitario: number;
  cargoExtra: number | "";
  observacionPersonalizada: string;
};

type CustomerForm = {
  idCliente: number | "";
  nombreCliente: string;
  telefono: string;
  observacion: string;
};

type DeliveryForm = {
  direccion: string;
  comuna: string;
  referencia: string;
};

type InitialPaymentDraft = {
  id: number;
  monto: number;
  metodoPago: string;
  observacion: string;
};

function formatPaymentMethod(method: string): string {
  return method.charAt(0).toUpperCase() + method.slice(1);
}

const GENERIC_CUSTOMER_NAME = "Cliente Genérico";
const spanishAlphabeticalOrder = new Intl.Collator("es", {
  numeric: true,
  sensitivity: "base"
});

function isGenericCustomer(name: string): boolean {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase() === "cliente generico";
}

const chileInputFormatter = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  hour: "2-digit",
  hour12: false,
  hourCycle: "h23",
  minute: "2-digit",
  month: "2-digit",
  timeZone: "America/Santiago",
  year: "numeric"
});

function toInputDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = chileInputFormatter.formatToParts(date);
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return `${values.get("year")}-${values.get("month")}-${values.get("day")}T${values.get("hour")}:${values.get("minute")}`;
}

function getDefaultOrderDates() {
  const now = new Date();
  now.setSeconds(0, 0);

  return {
    fechaPedido: toInputDateTime(now),
    fechaEntrega: toInputDateTime(new Date(now.getTime() + 10 * 60 * 1000))
  };
}

function getInitialOrderDate(): string {
  return getDefaultOrderDates().fechaPedido;
}

function getInitialDeliveryDate(): string {
  return getDefaultOrderDates().fechaEntrega;
}

function toApiDateTime(value: string): string {
  return value;
}

function getItemSubtotal(item: OrderItemDraft): number {
  const cantidad = item.cantidad === "" ? 0 : item.cantidad;
  const cargoExtra = item.cargoExtra === "" ? 0 : item.cargoExtra;

  return item.precioUnitario * cantidad + cargoExtra;
}

function parseNumberInput(value: string): number | "" {
  return value === "" ? "" : Number(value);
}

function getNumberValue(value: number | ""): number {
  return value === "" ? 0 : value;
}

export function NewOrderPage() {
  const navigate = useNavigate();
  const { orderId } = useParams();
  const parsedOrderId = Number(orderId);
  const isEditMode = Number.isFinite(parsedOrderId) && parsedOrderId > 0;
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [includeCustomerData, setIncludeCustomerData] = useState(false);
  const [includeOrderData, setIncludeOrderData] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerForm, setCustomerForm] = useState<CustomerForm>({
    idCliente: "",
    nombreCliente: "",
    observacion: "Sin observacion",
    telefono: ""
  });
  const [tipoPedido, setTipoPedido] = useState<OrderType>("retiro");
  const [estadoPedido, setEstadoPedido] = useState<OrderStatus>("pendiente");
  const [fechaPedido, setFechaPedido] = useState(getInitialOrderDate());
  const [fechaEntrega, setFechaEntrega] = useState(getInitialDeliveryDate());
  const [observacionGeneral, setObservacionGeneral] = useState("Sin observacion");
  const [deliveryCharge, setDeliveryCharge] = useState<number | "">("");
  const [deliveryForm, setDeliveryForm] = useState<DeliveryForm>({
    comuna: "",
    direccion: "",
    referencia: "Sin referencia"
  });
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "">("");
  const [selectedProductId, setSelectedProductId] = useState<number | "">("");
  const [selectedVariantId, setSelectedVariantId] = useState<number | "">("");
  const [quantity, setQuantity] = useState<number | "">(1);
  const [extraCharge, setExtraCharge] = useState<number | "">("");
  const [customObservation, setCustomObservation] = useState("Sin observacion");
  const [items, setItems] = useState<OrderItemDraft[]>([]);
  const [initialPayment, setInitialPayment] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [paymentObservation, setPaymentObservation] = useState("Pago inicial");
  const [initialPayments, setInitialPayments] = useState<InitialPaymentDraft[]>([]);
  const [currentPaidAmount, setCurrentPaidAmount] = useState(0);
  const [isLoadingOrder, setIsLoadingOrder] = useState(false);
  const [error, setError] = useState("");
  const [stockWarning, setStockWarning] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([listCategories(), listProducts()])
      .then(([categoriesResponse, productsResponse]) => {
        setCategories(
          categoriesResponse.filter(
            (category) => category.estado.toLowerCase() === "activo"
          )
        );
        setProducts(
          productsResponse.data.filter(
            (product) => product.estado.toLowerCase() === "activo"
          )
        );
      })
      .catch((catalogError) => {
        const message =
          catalogError instanceof Error
            ? catalogError.message
            : "No se pudo cargar el catalogo";

        setError(message);
      })
      .finally(() => {
        setIsLoadingCatalog(false);
      });
  }, []);

  useEffect(() => {
    if (!isEditMode) return;

    setIsLoadingOrder(true);
    setError("");

    getOrderById(parsedOrderId)
      .then((order) => {
        const isGeneric = isGenericCustomer(order.cliente.nombreCliente);
        setIncludeCustomerData(!isGeneric);
        setIncludeOrderData(true);
        setCustomerForm(isGeneric
          ? {
              idCliente: "",
              nombreCliente: "",
              observacion: "Sin observacion",
              telefono: ""
            }
          : {
              idCliente: order.cliente.idCliente,
              nombreCliente: order.cliente.nombreCliente,
              observacion: order.cliente.observacion || "Sin observacion",
              telefono: order.cliente.telefono
            });
        setCustomerSearch(isGeneric ? "" : order.cliente.nombreCliente);
        setTipoPedido(order.tipoPedido);
        setEstadoPedido(order.estadoPedido);
        setFechaPedido(toInputDateTime(order.fechaPedido));
        setFechaEntrega(toInputDateTime(order.fechaEntrega));
        setObservacionGeneral(order.observacionGeneral || "Sin observacion");
        setCurrentPaidAmount(Number(order.montoPagado));
        setDeliveryCharge(Number(order.costoDelivery ?? 0));
        setInitialPayments([]);
        setItems(
          order.detallesPedido.map((detail) => ({
            cargoExtra: Number(detail.cargoExtra),
            cantidad: detail.cantidad,
            idVariante: detail.idVariante,
            nombreProducto: detail.varianteProducto.producto.nombreProducto,
            nombreVariante: detail.varianteProducto.nombreVariante,
            observacionPersonalizada:
              detail.observacionPersonalizada || "Sin observacion",
            precioUnitario: Number(detail.precioUnitario)
          }))
        );
        setDeliveryForm({
          comuna: order.direccionEntrega?.comuna ?? "",
          direccion: order.direccionEntrega?.direccion ?? "",
          referencia: order.direccionEntrega?.referencia ?? "Sin referencia"
        });
      })
      .catch((orderError) => {
        const message =
          orderError instanceof Error
            ? orderError.message
            : "No se pudo cargar el pedido para editar";

        setError(message);
      })
      .finally(() => {
        setIsLoadingOrder(false);
      });
  }, [isEditMode, parsedOrderId]);
  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) =>
      spanishAlphabeticalOrder.compare(a.nombreCategoria, b.nombreCategoria)
    ),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const matchingProducts = selectedCategoryId
      ? products.filter((product) => product.idCategoria === selectedCategoryId)
      : products;

    return [...matchingProducts].sort((a, b) =>
      spanishAlphabeticalOrder.compare(a.nombreProducto, b.nombreProducto)
    );
  }, [products, selectedCategoryId]);

  const selectedProduct = useMemo(
    () =>
      products.find((product) => product.idProducto === Number(selectedProductId)),
    [products, selectedProductId]
  );

  const activeVariants = useMemo(
    () =>
      (selectedProduct?.variantes ?? [])
        .filter((variant) => variant.estado.toLowerCase() === "activo")
        .sort((a, b) =>
          spanishAlphabeticalOrder.compare(a.nombreVariante, b.nombreVariante)
        ),
    [selectedProduct]
  );

  const selectedVariant = useMemo(
    () =>
      activeVariants.find(
        (variant) => variant.idVariante === Number(selectedVariantId)
      ),
    [activeVariants, selectedVariantId]
  );

  const productsAmount = items.reduce(
    (total, item) => total + getItemSubtotal(item),
    0
  );
  const effectiveOrderType: OrderType = includeOrderData ? tipoPedido : "retiro";
  const effectiveOrderStatus: OrderStatus = includeOrderData ? estadoPedido : "pendiente";
  const effectiveOrderObservation = includeOrderData
    ? observacionGeneral || "Sin observacion"
    : "Sin observacion";
  const deliveryChargeAmount = effectiveOrderType === "delivery"
    ? getNumberValue(deliveryCharge)
    : 0;
  const totalAmount = productsAmount + deliveryChargeAmount;

  const totalProducts = items.reduce(
    (total, item) => total + getNumberValue(item.cantidad),
    0
  );
  const totalInitialPayments = initialPayments.reduce(
    (total, payment) => total + payment.monto,
    0
  );

  async function handleSearchCustomers() {
    setError("");

    try {
      const response = await listCustomers(customerSearch || customerForm.nombreCliente);
      setCustomerResults(response.data);
    } catch (customerError) {
      const message =
        customerError instanceof Error
          ? customerError.message
          : "No se pudieron buscar clientes";

      setError(message);
    }
  }

  function selectCustomer(customer: Customer) {
    setCustomerForm({
      idCliente: customer.idCliente,
      nombreCliente: customer.nombreCliente,
      observacion: customer.observacion,
      telefono: customer.telefono
    });
    setCustomerSearch(customer.nombreCliente);
  }

  function handleAddItem() {
    setError("");
    setStockWarning("");

    if (!selectedProduct || !selectedVariant) {
      setError("Selecciona categoria, producto y variante antes de agregar.");
      return;
    }

    const parsedQuantity = getNumberValue(quantity);
    const parsedExtraCharge = getNumberValue(extraCharge);

    if (parsedQuantity <= 0) {
      setError("La cantidad debe ser mayor a cero.");
      return;
    }

    const existingItem = items.find((item) => item.idVariante === selectedVariant.idVariante);
    const existingQuantity = existingItem ? getNumberValue(existingItem.cantidad) : 0;
    const availableQuantity = isEditMode
      ? selectedVariant.stockActual
      : selectedVariant.stockActual - existingQuantity;

    if (selectedVariant.controlaStock && availableQuantity < parsedQuantity) {
      const shortage = parsedQuantity - availableQuantity;
      setStockWarning(
        `Stock insuficiente para ${selectedVariant.nombreVariante}. Disponible: ${Math.max(0, availableQuantity)}. ` +
          `Se registrara igual y quedaran ${shortage} unidad(es) comprometidas para producir o reponer.`
      );
    }

    const observationToApply = customObservation || "Sin observacion";

    setItems((currentItems) => {
      const existingIndex = currentItems.findIndex((item) => item.idVariante === selectedVariant.idVariante);

      if (existingIndex === -1) {
        const item: OrderItemDraft = {
          cargoExtra: parsedExtraCharge,
          cantidad: parsedQuantity,
          idVariante: selectedVariant.idVariante,
          nombreProducto: selectedProduct.nombreProducto,
          nombreVariante: selectedVariant.nombreVariante,
          observacionPersonalizada: observationToApply,
          precioUnitario: Number(selectedVariant.precio)
        };

        return [...currentItems, item];
      }

      return currentItems.map((item, itemIndex) =>
        itemIndex === existingIndex
          ? {
              ...item,
              cargoExtra: getNumberValue(item.cargoExtra) + parsedExtraCharge,
              cantidad: getNumberValue(item.cantidad) + parsedQuantity,
              observacionPersonalizada:
                observationToApply !== "Sin observacion" ? observationToApply : item.observacionPersonalizada
            }
          : item
      );
    });
    setSelectedVariantId("");
    setQuantity(1);
    setExtraCharge("");
    setCustomObservation("Sin observacion");
  }

  function removeItem(index: number) {
    setItems((currentItems) =>
      currentItems.filter((_item, itemIndex) => itemIndex !== index)
    );
  }

  function updateItemQuantity(index: number, value: number | "") {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              cantidad: value
            }
          : item
      )
    );
  }

  function updateItemExtraCharge(index: number, value: number | "") {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              cargoExtra: value
            }
          : item
      )
    );
  }
  function updateItemObservation(index: number, value: string) {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              observacionPersonalizada: value
            }
          : item
      )
    );
  }

  function handleAddInitialPayment() {
    setError("");

    if (initialPayments.length >= 3) {
      setError("Puedes agregar hasta 3 pagos iniciales.");
      return;
    }

    const parsedInitialPayment = getNumberValue(initialPayment);

    if (parsedInitialPayment <= 0) {
      setError("El monto del pago inicial debe ser mayor a cero.");
      return;
    }

    if (totalInitialPayments + parsedInitialPayment > totalAmount) {
      setError("Los pagos iniciales no pueden superar el total del pedido.");
      return;
    }

    setInitialPayments((currentPayments) => [
      ...currentPayments,
      {
        id: Date.now(),
        metodoPago: paymentMethod,
        monto: parsedInitialPayment,
        observacion: paymentObservation || "Pago inicial"
      }
    ]);
    setInitialPayment("");
    setPaymentObservation("Pago inicial");
  }

  function removeInitialPayment(id: number) {
    setInitialPayments((currentPayments) =>
      currentPayments.filter((payment) => payment.id !== id)
    );
  }

  async function resolveCustomerId(): Promise<number> {
    if (customerForm.idCliente) {
      return customerForm.idCliente;
    }

    const customer = await createCustomer({
      nombreCliente: customerForm.nombreCliente,
      observacion: customerForm.observacion || "Sin observacion",
      telefono: customerForm.telefono.trim()
    });

    return customer.idCliente;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (includeCustomerData && !customerForm.nombreCliente.trim()) {
      setError("Ingresa el nombre del cliente.");
      return;
    }

    if (items.length === 0) {
      setError("Agrega al menos un producto al pedido.");
      return;
    }

    if (items.some((item) => getNumberValue(item.cantidad) <= 0)) {
      setError("Cada producto debe tener una cantidad mayor a cero.");
      return;
    }

    if (!isEditMode && totalInitialPayments > totalAmount) {
      setError("Los pagos iniciales no pueden superar el total del pedido.");
      return;
    }

    if (effectiveOrderType === "delivery" && !deliveryForm.direccion.trim()) {
      setError("Los pedidos delivery necesitan direccion de entrega.");
      return;
    }

    if (isEditMode && currentPaidAmount > totalAmount) {
      setError("El total editado no puede quedar menor al monto pagado.");
      return;
    }

    setIsSubmitting(true);

    try {
      const orderDates = includeOrderData
        ? { fechaPedido, fechaEntrega }
        : getDefaultOrderDates();
      const idCliente = includeCustomerData
        ? await resolveCustomerId()
        : undefined;
      const detallesPedido = items.map((item) => ({
        cargoExtra: getNumberValue(item.cargoExtra),
        cantidad: getNumberValue(item.cantidad),
        idVariante: item.idVariante,
        observacionPersonalizada: item.observacionPersonalizada || "Sin observacion"
      }));
      const direccionEntrega =
        effectiveOrderType === "delivery"
          ? {
              comuna: deliveryForm.comuna || "Sin comuna",
              direccion: deliveryForm.direccion,
              referencia: deliveryForm.referencia || "Sin referencia"
            }
          : undefined;

      if (isEditMode) {
        const order = await updateOrder(parsedOrderId, {
          clienteGenerico: !includeCustomerData,
          ...(includeCustomerData && idCliente ? {
            cliente: {
              nombreCliente: customerForm.nombreCliente.trim(),
              observacion: customerForm.observacion || "Sin observacion",
              telefono: customerForm.telefono.trim()
            },
            idCliente
          } : {}),
          costoDelivery: deliveryChargeAmount,
          detallesPedido,
          direccionEntrega,
          estadoPedido: effectiveOrderStatus,
          fechaEntrega: toApiDateTime(orderDates.fechaEntrega),
          fechaPedido: toApiDateTime(orderDates.fechaPedido),
          observacionGeneral: effectiveOrderObservation,
          tipoPedido: effectiveOrderType
        });

        setSuccess("Pedido actualizado correctamente.");
        navigate(`/orders/${order.idPedido}`);
        return;
      }

      const order = await createOrder({
        clienteGenerico: !includeCustomerData,
        costoDelivery: deliveryChargeAmount,
        detallesPedido,
        direccionEntrega,
        estadoPedido: effectiveOrderStatus,
        fechaEntrega: toApiDateTime(orderDates.fechaEntrega),
        fechaPedido: toApiDateTime(orderDates.fechaPedido),
        ...(includeCustomerData && idCliente ? { idCliente } : {}),
        observacionGeneral: effectiveOrderObservation,
        pagos: initialPayments.map((payment) => ({
          metodoPago: payment.metodoPago,
          monto: payment.monto,
          observacion: payment.observacion
        })),
        tipoPedido: effectiveOrderType
      });

      setSuccess("Pedido guardado correctamente.");
      navigate(`/orders/${order.idPedido}`);
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "No se pudo guardar el pedido";

      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="page-stack" onSubmit={handleSubmit}>
      <div className="page-heading">
        <div>
          <h1>{isEditMode ? `Editar pedido #${parsedOrderId}` : "Registrar pedido o reserva"}</h1>
          <p>
            {isEditMode
              ? "Modifica cliente, productos, entrega y observaciones del pedido."
              : "Ingresa los datos del cliente, productos solicitados, fecha de entrega y observaciones del pedido."}
          </p>
        </div>
        <div className="header-actions-inline">
          <Link className="button button--secondary" to="/orders">
            Volver al listado
          </Link>
          <Button disabled={isSubmitting} type="submit">
            {isSubmitting ? "Guardando..." : isEditMode ? "Guardar cambios" : "Guardar pedido"}
          </Button>
        </div>
      </div>

      {isLoadingOrder ? <p className="form-success">Cargando pedido para editar...</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
      {stockWarning ? <p className="form-warning">{stockWarning}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}

      <section className="order-form-grid">
        <Card>
          <div className="card-heading">
            <h2>Datos del cliente</h2>
          </div>
          <div className="form-grid form-grid--two">
            <label className="checkbox-field form-grid__wide">
              <input
                checked={includeCustomerData}
                onChange={(event) => {
                  setIncludeCustomerData(event.target.checked);
                  setCustomerResults([]);
                }}
                type="checkbox"
              />
              <span>Agregar datos del cliente</span>
            </label>
            {includeCustomerData ? (
              <>
                <div className="customer-search-block form-grid__wide">
                  <Input
                    label="Buscar cliente"
                    name="customerSearch"
                    onChange={(event) => setCustomerSearch(event.target.value)}
                    placeholder="Nombre o telefono"
                    value={customerSearch}
                  />
                  <Button type="button" variant="secondary" onClick={handleSearchCustomers}>
                    Buscar cliente
                  </Button>
                </div>
                {customerResults.length ? (
                  <div className="customer-results form-grid__wide">
                    {customerResults.map((customer) => (
                      <button
                        key={customer.idCliente}
                        type="button"
                        onClick={() => selectCustomer(customer)}
                      >
                        {customer.nombreCliente} | {customer.telefono}
                      </button>
                    ))}
                  </div>
                ) : null}
                <Input
                  label="Nombre cliente"
                  name="nombreCliente"
                  onChange={(event) =>
                    setCustomerForm((current) => ({
                      ...current,
                      idCliente: isEditMode ? current.idCliente : "",
                      nombreCliente: event.target.value
                    }))
                  }
                  placeholder="Ej: Maria Gonzalez"
                  value={customerForm.nombreCliente}
                />
                <Input
                  label="Telefono"
                  maxLength={10}
                  name="telefono"
                  onChange={(event) =>
                    setCustomerForm((current) => ({
                      ...current,
                      idCliente: isEditMode ? current.idCliente : "",
                      telefono: event.target.value
                    }))
                  }
                  placeholder="Ej: 912345678"
                  value={customerForm.telefono}
                />
                <label className="field form-grid__wide">
                  <span>Observacion cliente</span>
                  <textarea
                    onChange={(event) =>
                      setCustomerForm((current) => ({
                        ...current,
                        observacion: event.target.value
                      }))
                    }
                    value={customerForm.observacion}
                  />
                </label>
              </>
            ) : (
              <p className="customer-default-note form-grid__wide">
                El pedido se registrará a nombre de <strong>{GENERIC_CUSTOMER_NAME}</strong>.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <h2>Datos del pedido</h2>
          <div className="form-grid form-grid--two">
            <label className="checkbox-field form-grid__wide">
              <input
                checked={includeOrderData}
                onChange={(event) => setIncludeOrderData(event.target.checked)}
                type="checkbox"
              />
              <span>Agregar datos del pedido</span>
            </label>
            {includeOrderData ? (
              <>
                <label className="field">
                  <span>Tipo de pedido</span>
                  <select
                    onChange={(event) => {
                      const nextType = event.target.value as OrderType;
                      setTipoPedido(nextType);
                      if (nextType !== "delivery") {
                        setDeliveryCharge("");
                      }
                    }}
                    value={tipoPedido}
                  >
                    <option value="retiro">Retiro</option>
                    <option value="local">Local</option>
                    <option value="delivery">Delivery</option>
                  </select>
                </label>
                <Input
                  label="Fecha pedido"
                  name="fechaPedido"
                  onChange={(event) => setFechaPedido(event.target.value)}
                  type="datetime-local"
                  value={fechaPedido}
                />
                <Input
                  label="Fecha y hora entrega"
                  name="fechaEntrega"
                  onChange={(event) => setFechaEntrega(event.target.value)}
                  type="datetime-local"
                  value={fechaEntrega}
                />
                <label className="field">
                  <span>Estado pedido</span>
                  <select
                    onChange={(event) => setEstadoPedido(event.target.value as OrderStatus)}
                    value={estadoPedido}
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="en preparacion">En preparacion</option>
                    <option value="listo">Listo</option>
                    <option value="entregado">Entregado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </label>

                <label className="field form-grid__wide">
                  <span>Observacion general</span>
                  <textarea
                    onChange={(event) => setObservacionGeneral(event.target.value)}
                    value={observacionGeneral}
                  />
                </label>
              </>
            ) : (
              <p className="customer-default-note form-grid__wide">
                Se usarán los valores predeterminados: Retiro, pedido ahora, entrega en 10 minutos,
                estado Pendiente y sin observación.
              </p>
            )}
          </div>
        </Card>
      </section>

      <Card>
        <h2>Productos solicitados</h2>
        <div className="product-picker">
          <label className="field">
            <span>Categoria</span>
            <select
              disabled={isLoadingCatalog}
              onChange={(event) => {
                setSelectedCategoryId(Number(event.target.value) || "");
                setSelectedProductId("");
                setSelectedVariantId("");
              }}
              value={selectedCategoryId}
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
            <span>Producto</span>
            <select
              disabled={isLoadingCatalog}
              onChange={(event) => {
                setSelectedProductId(Number(event.target.value) || "");
                setSelectedVariantId("");
              }}
              value={selectedProductId}
            >
              <option value="">Seleccionar</option>
              {filteredProducts.map((product) => (
                <option key={product.idProducto} value={product.idProducto}>
                  {product.nombreProducto}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Variante</span>
            <select
              disabled={!selectedProduct}
              onChange={(event) =>
                setSelectedVariantId(Number(event.target.value) || "")
              }
              value={selectedVariantId}
            >
              <option value="">Seleccionar</option>
              {activeVariants.map((variant) => (
                <option key={variant.idVariante} value={variant.idVariante}>
                  {variant.nombreVariante} | {formatCurrency(variant.precio)} | {variant.controlaStock ? `Stock ${variant.stockActual}` : "Sin control de stock"}
                </option>
              ))}
            </select>
          </label>

          <Input
            label="Cantidad"
            min={1}
            name="quantity"
            onChange={(event) => setQuantity(parseNumberInput(event.target.value))}
            type="number"
            value={quantity}
          />

          <Input
            label="Cargo extra"
            min={0}
            name="extraCharge"
            onChange={(event) => setExtraCharge(parseNumberInput(event.target.value))}
            type="number"
            value={extraCharge}
          />

          <Input
            label="Observacion personalizada"
            name="customObservation"
            onChange={(event) => setCustomObservation(event.target.value)}
            placeholder="Ej: Sin aceituna"
            value={customObservation}
          />

          <Button type="button" variant="secondary" onClick={handleAddItem}>
            + Agregar producto
          </Button>
        </div>

        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Producto / Variante</th>
                <th>Cantidad</th>
                <th>Precio unitario</th>
                <th>Cargo extra</th>
                <th>Observacion</th>
                <th>Subtotal</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {items.length ? (
                items.map((item, index) => (
                  <tr key={`${item.idVariante}-${index}`}>
                    <td>
                      {item.nombreProducto} / {item.nombreVariante}
                    </td>
                    <td>
                      <input
                        className="table-input"
                        min={1}
                        onChange={(event) =>
                          updateItemQuantity(
                            index,
                            parseNumberInput(event.target.value)
                          )
                        }
                        type="number"
                        value={item.cantidad}
                      />
                    </td>
                    <td>{formatCurrency(item.precioUnitario)}</td>
                    <td>
                      <input
                        className="table-input"
                        min={0}
                        onChange={(event) =>
                          updateItemExtraCharge(
                            index,
                            parseNumberInput(event.target.value)
                          )
                        }
                        type="number"
                        value={item.cargoExtra}
                      />
                    </td>
                    <td>
                      <input
                        className="table-input table-input--wide"
                        onChange={(event) =>
                          updateItemObservation(index, event.target.value)
                        }
                        value={item.observacionPersonalizada}
                      />
                    </td>
                    <td>{formatCurrency(getItemSubtotal(item))}</td>
                    <td>
                      <button
                        className="table-action-button table-action-button--muted"
                        type="button"
                        onClick={() => removeItem(index)}
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>Agrega productos para crear el pedido.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <section className="order-form-grid">
        {effectiveOrderType === "delivery" ? (
          <Card>
            <h2>Direccion de entrega</h2>
            <div className="form-grid form-grid--two">
              <Input
                label="Cobro delivery"
                min={0}
                name="deliveryCharge"
                onChange={(event) => setDeliveryCharge(parseNumberInput(event.target.value))}
                type="number"
                value={deliveryCharge}
              />
              <Input
                label="Direccion"
                name="direccion"
                onChange={(event) =>
                  setDeliveryForm((current) => ({
                    ...current,
                    direccion: event.target.value
                  }))
                }
                placeholder="Av. Santa Emma 456"
                value={deliveryForm.direccion}
              />
              <Input
                label="Comuna"
                name="comuna"
                onChange={(event) =>
                  setDeliveryForm((current) => ({
                    ...current,
                    comuna: event.target.value
                  }))
                }
                placeholder="Maipu"
                value={deliveryForm.comuna}
              />
              <Input
                className="form-grid__wide"
                label="Referencia"
                name="referencia"
                onChange={(event) =>
                  setDeliveryForm((current) => ({
                    ...current,
                    referencia: event.target.value
                  }))
                }
                placeholder="Departamento 302"
                value={deliveryForm.referencia}
              />
            </div>
          </Card>
        ) : null}

        <Card>
          <h2>Resumen del pedido</h2>
          <div className="summary-grid">
            <div>
              <span>Total productos</span>
              <strong>{totalProducts}</strong>
            </div>
            {effectiveOrderType === "delivery" ? (
              <div>
                <span>Cobro delivery</span>
                <strong>{formatCurrency(deliveryChargeAmount)}</strong>
              </div>
            ) : null}
            <div>
              <span>Subtotal productos</span>
              <strong>{formatCurrency(productsAmount)}</strong>
            </div>
            <div>
              <span>Total pedido</span>
              <strong>{formatCurrency(totalAmount)}</strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{isEditMode ? "Editando" : "Pendiente"}</strong>
            </div>
          </div>
          {isEditMode ? (
            <div className="helper-text">
              Los pagos existentes no se editan en esta pantalla. Monto pagado actual:{" "}
              <strong>{formatCurrency(currentPaidAmount)}</strong>.
            </div>
          ) : (
            <>
              <div className="payment-builder">
                <h3>Pagos iniciales</h3>
              </div>
              <div className="form-grid form-grid--two payment-form-grid">
                <Input
                  label="Pago inicial"
                  min={0}
                  name="initialPayment"
                  onChange={(event) =>
                    setInitialPayment(parseNumberInput(event.target.value))
                  }
                  type="number"
                  value={initialPayment}
                />
                <label className="field">
                  <span>Metodo de pago</span>
                  <select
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
                  className="form-grid__wide"
                  label="Observacion pago"
                  name="paymentObservation"
                  onChange={(event) => setPaymentObservation(event.target.value)}
                  value={paymentObservation}
                />
              </div>

              {initialPayments.length ? (
                <div className="initial-payments-list">
                  {initialPayments.map((payment) => (
                    <div key={payment.id}>
                      <span>
                        {formatPaymentMethod(payment.metodoPago)} |{" "}
                        {formatCurrency(payment.monto)} | {payment.observacion}
                      </span>
                      <button
                        className="table-action-button table-action-button--muted"
                        type="button"
                        onClick={() => removeInitialPayment(payment.id)}
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="payment-actions-row">
                <Button
                  disabled={initialPayments.length >= 3}
                  type="button"
                  variant="secondary"
                  onClick={handleAddInitialPayment}
                >
                  + Agregar pago inicial
                </Button>
                <div className="initial-payments-total">
                  <span>Total pagos iniciales</span>
                  <strong>{formatCurrency(totalInitialPayments)}</strong>
                </div>
              </div>
            </>
          )}

          <div className="header-actions-inline summary-actions">
            <Link className="button button--secondary" to="/orders">
              Cancelar
            </Link>
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting ? "Guardando..." : isEditMode ? "Guardar cambios" : "Guardar pedido"}
            </Button>
          </div>
        </Card>
      </section>
    </form>
  );
}










