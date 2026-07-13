-- DropForeignKey
ALTER TABLE "Product" DROP CONSTRAINT "Product_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "ProductVariant" DROP CONSTRAINT "ProductVariant_productId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryMovement" DROP CONSTRAINT "InventoryMovement_productVariantId_fkey";

-- DropForeignKey
ALTER TABLE "InventoryMovement" DROP CONSTRAINT "InventoryMovement_referenceOrderId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_orderId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_productVariantId_fkey";

-- DropForeignKey
ALTER TABLE "Payment" DROP CONSTRAINT "Payment_orderId_fkey";

-- DropForeignKey
ALTER TABLE "DeliveryAddress" DROP CONSTRAINT "DeliveryAddress_orderId_fkey";

-- DropForeignKey
ALTER TABLE "CalendarEvent" DROP CONSTRAINT "CalendarEvent_orderId_fkey";

-- DropTable
DROP TABLE "Category";

-- DropTable
DROP TABLE "Product";

-- DropTable
DROP TABLE "ProductVariant";

-- DropTable
DROP TABLE "InventoryMovement";

-- DropTable
DROP TABLE "Order";

-- DropTable
DROP TABLE "OrderItem";

-- DropTable
DROP TABLE "Payment";

-- DropTable
DROP TABLE "DeliveryAddress";

-- DropTable
DROP TABLE "CalendarEvent";

-- DropTable
DROP TABLE "DailyClosure";

-- DropEnum
DROP TYPE "ProductStatus";

-- DropEnum
DROP TYPE "InventoryMovementType";

-- DropEnum
DROP TYPE "InventoryMovementReason";

-- DropEnum
DROP TYPE "OrderType";

-- DropEnum
DROP TYPE "OrderStatus";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "DailyClosureStatus";

-- CreateTable
CREATE TABLE "Rol" (
    "idRol" SERIAL NOT NULL,
    "nombreRol" VARCHAR(30) NOT NULL,
    "descripcion" VARCHAR(150) NOT NULL,

    CONSTRAINT "Rol_pkey" PRIMARY KEY ("idRol")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "idUsuario" SERIAL NOT NULL,
    "idRol" INTEGER NOT NULL,
    "nombre" VARCHAR(20) NOT NULL,
    "correo" VARCHAR(40) NOT NULL,
    "contraseña" VARCHAR(255) NOT NULL,
    "estado" VARCHAR(20) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("idUsuario")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "idCliente" SERIAL NOT NULL,
    "nombreCliente" VARCHAR(40) NOT NULL,
    "telefono" VARCHAR(10) NOT NULL,
    "observacion" VARCHAR(250) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("idCliente")
);

-- CreateTable
CREATE TABLE "Categoria" (
    "idCategoria" SERIAL NOT NULL,
    "nombreCategoria" VARCHAR(40) NOT NULL,
    "descripcion" VARCHAR(250) NOT NULL,
    "estado" VARCHAR(20) NOT NULL,

    CONSTRAINT "Categoria_pkey" PRIMARY KEY ("idCategoria")
);

-- CreateTable
CREATE TABLE "Producto" (
    "idProducto" SERIAL NOT NULL,
    "idCategoria" INTEGER NOT NULL,
    "nombreProducto" VARCHAR(50) NOT NULL,
    "descripcion" VARCHAR(250) NOT NULL,
    "permitePersonalizacion" BOOLEAN NOT NULL,
    "estado" VARCHAR(20) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("idProducto")
);

-- CreateTable
CREATE TABLE "VarianteProducto" (
    "idVariante" SERIAL NOT NULL,
    "idProducto" INTEGER NOT NULL,
    "nombreVariante" VARCHAR(50) NOT NULL,
    "precio" DECIMAL(8,2) NOT NULL,
    "stockActual" INTEGER NOT NULL,
    "stockMinimo" INTEGER NOT NULL,
    "estado" VARCHAR(20) NOT NULL,

    CONSTRAINT "VarianteProducto_pkey" PRIMARY KEY ("idVariante")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "idPedido" SERIAL NOT NULL,
    "idCliente" INTEGER NOT NULL,
    "idUsuario" INTEGER NOT NULL,
    "fechaPedido" TIMESTAMP(3) NOT NULL,
    "fechaEntrega" TIMESTAMP(3) NOT NULL,
    "tipoPedido" VARCHAR(30) NOT NULL,
    "estadoPedido" VARCHAR(30) NOT NULL,
    "subtotal" DECIMAL(8,2) NOT NULL,
    "montoPagado" DECIMAL(8,2) NOT NULL,
    "observacionGeneral" VARCHAR(250) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("idPedido")
);

-- CreateTable
CREATE TABLE "DetallePedido" (
    "idDetallePedido" SERIAL NOT NULL,
    "idPedido" INTEGER NOT NULL,
    "idVariante" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precioUnitario" DECIMAL(8,2) NOT NULL,
    "cargoExtra" DECIMAL(8,2) NOT NULL,
    "subtotal" DECIMAL(8,2) NOT NULL,
    "observacionPersonalizada" VARCHAR(250) NOT NULL,

    CONSTRAINT "DetallePedido_pkey" PRIMARY KEY ("idDetallePedido")
);

-- CreateTable
CREATE TABLE "Pago" (
    "idPago" SERIAL NOT NULL,
    "idPedido" INTEGER NOT NULL,
    "fechaPago" TIMESTAMP(3) NOT NULL,
    "monto" DECIMAL(8,2) NOT NULL,
    "metodoPago" VARCHAR(30) NOT NULL,
    "observacion" VARCHAR(250) NOT NULL,

    CONSTRAINT "Pago_pkey" PRIMARY KEY ("idPago")
);

-- CreateTable
CREATE TABLE "DireccionEntrega" (
    "idDireccion" SERIAL NOT NULL,
    "idPedido" INTEGER NOT NULL,
    "direccion" VARCHAR(100) NOT NULL,
    "comuna" VARCHAR(20) NOT NULL,
    "referencia" VARCHAR(200) NOT NULL,

    CONSTRAINT "DireccionEntrega_pkey" PRIMARY KEY ("idDireccion")
);

-- CreateTable
CREATE TABLE "MovimientoStock" (
    "idMovimiento" SERIAL NOT NULL,
    "idVariante" INTEGER NOT NULL,
    "idPedidoReferencia" INTEGER,
    "fechaMovimiento" TIMESTAMP(3) NOT NULL,
    "tipoMovimiento" VARCHAR(20) NOT NULL,
    "motivoMovimiento" VARCHAR(50) NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "nota" VARCHAR(250) NOT NULL,

    CONSTRAINT "MovimientoStock_pkey" PRIMARY KEY ("idMovimiento")
);

-- CreateTable
CREATE TABLE "Alerta" (
    "idAlerta" SERIAL NOT NULL,
    "idPedido" INTEGER,
    "idVariante" INTEGER,
    "tipoAlerta" VARCHAR(50) NOT NULL,
    "mensaje" VARCHAR(250) NOT NULL,
    "fechaCreacion" TIMESTAMP(3) NOT NULL,
    "estadoAlerta" VARCHAR(30) NOT NULL,

    CONSTRAINT "Alerta_pkey" PRIMARY KEY ("idAlerta")
);

-- CreateTable
CREATE TABLE "ReporteDiario" (
    "idReporte" SERIAL NOT NULL,
    "fechaReporte" DATE NOT NULL,
    "estadoReporte" VARCHAR(30) NOT NULL,
    "totalVentas" DECIMAL(8,2) NOT NULL,
    "totalPedidos" INTEGER NOT NULL,
    "totalPagado" DECIMAL(8,2) NOT NULL,
    "totalPendiente" DECIMAL(8,2) NOT NULL,
    "generadoPor" VARCHAR(20) NOT NULL,
    "fechaGeneracion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReporteDiario_pkey" PRIMARY KEY ("idReporte")
);

-- CreateTable
CREATE TABLE "ReporteDetalle" (
    "idReporteDetalle" SERIAL NOT NULL,
    "idReporte" INTEGER NOT NULL,
    "idVariante" INTEGER NOT NULL,
    "cantidadVendida" INTEGER NOT NULL,
    "totalVendido" DECIMAL(8,2) NOT NULL,

    CONSTRAINT "ReporteDetalle_pkey" PRIMARY KEY ("idReporteDetalle")
);

-- CreateTable
CREATE TABLE "PrediccionDemanda" (
    "idPrediccion" SERIAL NOT NULL,
    "idVariante" INTEGER NOT NULL,
    "fechaPredicción" DATE NOT NULL,
    "cantidadSugerida" INTEGER NOT NULL,
    "criterioCalculo" VARCHAR(250) NOT NULL,
    "fechaCalculo" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrediccionDemanda_pkey" PRIMARY KEY ("idPrediccion")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_correo_key" ON "Usuario"("correo");

-- CreateIndex
CREATE INDEX "Usuario_idRol_idx" ON "Usuario"("idRol");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_nombreCategoria_key" ON "Categoria"("nombreCategoria");

-- CreateIndex
CREATE INDEX "Producto_idCategoria_idx" ON "Producto"("idCategoria");

-- CreateIndex
CREATE INDEX "VarianteProducto_idProducto_idx" ON "VarianteProducto"("idProducto");

-- CreateIndex
CREATE INDEX "Pedido_idCliente_idx" ON "Pedido"("idCliente");

-- CreateIndex
CREATE INDEX "Pedido_idUsuario_idx" ON "Pedido"("idUsuario");

-- CreateIndex
CREATE INDEX "DetallePedido_idPedido_idx" ON "DetallePedido"("idPedido");

-- CreateIndex
CREATE INDEX "DetallePedido_idVariante_idx" ON "DetallePedido"("idVariante");

-- CreateIndex
CREATE INDEX "Pago_idPedido_idx" ON "Pago"("idPedido");

-- CreateIndex
CREATE UNIQUE INDEX "DireccionEntrega_idPedido_key" ON "DireccionEntrega"("idPedido");

-- CreateIndex
CREATE INDEX "MovimientoStock_idVariante_idx" ON "MovimientoStock"("idVariante");

-- CreateIndex
CREATE INDEX "MovimientoStock_idPedidoReferencia_idx" ON "MovimientoStock"("idPedidoReferencia");

-- CreateIndex
CREATE INDEX "Alerta_idPedido_idx" ON "Alerta"("idPedido");

-- CreateIndex
CREATE INDEX "Alerta_idVariante_idx" ON "Alerta"("idVariante");

-- CreateIndex
CREATE INDEX "ReporteDetalle_idReporte_idx" ON "ReporteDetalle"("idReporte");

-- CreateIndex
CREATE INDEX "ReporteDetalle_idVariante_idx" ON "ReporteDetalle"("idVariante");

-- CreateIndex
CREATE INDEX "PrediccionDemanda_idVariante_idx" ON "PrediccionDemanda"("idVariante");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_idRol_fkey" FOREIGN KEY ("idRol") REFERENCES "Rol"("idRol") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_idCategoria_fkey" FOREIGN KEY ("idCategoria") REFERENCES "Categoria"("idCategoria") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VarianteProducto" ADD CONSTRAINT "VarianteProducto_idProducto_fkey" FOREIGN KEY ("idProducto") REFERENCES "Producto"("idProducto") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_idCliente_fkey" FOREIGN KEY ("idCliente") REFERENCES "Cliente"("idCliente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_idUsuario_fkey" FOREIGN KEY ("idUsuario") REFERENCES "Usuario"("idUsuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_idPedido_fkey" FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_idVariante_fkey" FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_idPedido_fkey" FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DireccionEntrega" ADD CONSTRAINT "DireccionEntrega_idPedido_fkey" FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_idVariante_fkey" FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimientoStock" ADD CONSTRAINT "MovimientoStock_idPedidoReferencia_fkey" FOREIGN KEY ("idPedidoReferencia") REFERENCES "Pedido"("idPedido") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerta" ADD CONSTRAINT "Alerta_idPedido_fkey" FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerta" ADD CONSTRAINT "Alerta_idVariante_fkey" FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReporteDetalle" ADD CONSTRAINT "ReporteDetalle_idReporte_fkey" FOREIGN KEY ("idReporte") REFERENCES "ReporteDiario"("idReporte") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReporteDetalle" ADD CONSTRAINT "ReporteDetalle_idVariante_fkey" FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrediccionDemanda" ADD CONSTRAINT "PrediccionDemanda_idVariante_fkey" FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante") ON DELETE RESTRICT ON UPDATE CASCADE;

