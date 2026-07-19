-- Estructura de Base de Datos - Sistema Santa Emma
-- Proyecto: Sistema Web Inteligente para la Gestion de Pedidos, Reservas y Planificacion de Produccion


CREATE TABLE "Rol" (
    "idRol" SERIAL PRIMARY KEY,
    "nombreRol" VARCHAR(30) NOT NULL,
    "descripcion" VARCHAR(150) NOT NULL
);

CREATE TABLE "Usuario" (
    "idUsuario" SERIAL PRIMARY KEY,
    "idRol" INTEGER NOT NULL,
    "nombre" VARCHAR(20) NOT NULL,
    "correo" VARCHAR(40) NOT NULL UNIQUE,
    "contrasena" VARCHAR(255) NOT NULL,
    "estado" VARCHAR(20) NOT NULL,
    CONSTRAINT "Usuario_idRol_fkey"
      FOREIGN KEY ("idRol") REFERENCES "Rol"("idRol")
);

CREATE TABLE "Cliente" (
    "idCliente" SERIAL PRIMARY KEY,
    "nombreCliente" VARCHAR(40) NOT NULL,
    "telefono" VARCHAR(10) NOT NULL,
    "observacion" VARCHAR(250) NOT NULL
);

CREATE TABLE "Categoria" (
    "idCategoria" SERIAL PRIMARY KEY,
    "nombreCategoria" VARCHAR(40) NOT NULL UNIQUE,
    "descripcion" VARCHAR(250) NOT NULL,
    "estado" VARCHAR(20) NOT NULL
);

CREATE TABLE "Producto" (
    "idProducto" SERIAL PRIMARY KEY,
    "idCategoria" INTEGER NOT NULL,
    "nombreProducto" VARCHAR(50) NOT NULL,
    "descripcion" VARCHAR(250) NOT NULL,
    "permitePersonalizacion" BOOLEAN NOT NULL,
    "estado" VARCHAR(20) NOT NULL,
    CONSTRAINT "Producto_idCategoria_fkey"
      FOREIGN KEY ("idCategoria") REFERENCES "Categoria"("idCategoria")
);

CREATE TABLE "VarianteProducto" (
    "idVariante" SERIAL PRIMARY KEY,
    "idProducto" INTEGER NOT NULL,
    "nombreVariante" VARCHAR(50) NOT NULL,
    "precio" DECIMAL(8,2) NOT NULL,
    "stockActual" INTEGER NOT NULL,
    "stockMinimo" INTEGER NOT NULL,
    "estado" VARCHAR(20) NOT NULL,
    CONSTRAINT "VarianteProducto_idProducto_fkey"
      FOREIGN KEY ("idProducto") REFERENCES "Producto"("idProducto")
);

CREATE TABLE "Pedido" (
    "idPedido" SERIAL PRIMARY KEY,
    "idCliente" INTEGER NOT NULL,
    "idUsuario" INTEGER NOT NULL,
    "fechaPedido" TIMESTAMP NOT NULL,
    "fechaEntrega" TIMESTAMP NOT NULL,
    "tipoPedido" VARCHAR(30) NOT NULL,
    "estadoPedido" VARCHAR(30) NOT NULL,
    "subtotal" DECIMAL(8,2) NOT NULL,
    "montoPagado" DECIMAL(8,2) NOT NULL,
    "observacionGeneral" VARCHAR(250) NOT NULL,
    CONSTRAINT "Pedido_idCliente_fkey"
      FOREIGN KEY ("idCliente") REFERENCES "Cliente"("idCliente"),
    CONSTRAINT "Pedido_idUsuario_fkey"
      FOREIGN KEY ("idUsuario") REFERENCES "Usuario"("idUsuario")
);

CREATE TABLE "DetallePedido" (
    "idDetallePedido" SERIAL PRIMARY KEY,
    "idPedido" INTEGER NOT NULL,
    "idVariante" INTEGER NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precioUnitario" DECIMAL(8,2) NOT NULL,
    "cargoExtra" DECIMAL(8,2) NOT NULL,
    "subtotal" DECIMAL(8,2) NOT NULL,
    "observacionPersonalizada" VARCHAR(250) NOT NULL,
    CONSTRAINT "DetallePedido_idPedido_fkey"
      FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido"),
    CONSTRAINT "DetallePedido_idVariante_fkey"
      FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante")
);

CREATE TABLE "Pago" (
    "idPago" SERIAL PRIMARY KEY,
    "idPedido" INTEGER NOT NULL,
    "fechaPago" TIMESTAMP NOT NULL,
    "monto" DECIMAL(8,2) NOT NULL,
    "metodoPago" VARCHAR(30) NOT NULL,
    "observacion" VARCHAR(250) NOT NULL,
    CONSTRAINT "Pago_idPedido_fkey"
      FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido")
);

CREATE TABLE "DireccionEntrega" (
    "idDireccion" SERIAL PRIMARY KEY,
    "idPedido" INTEGER NOT NULL UNIQUE,
    "direccion" VARCHAR(100) NOT NULL,
    "comuna" VARCHAR(20) NOT NULL,
    "referencia" VARCHAR(200) NOT NULL,
    CONSTRAINT "DireccionEntrega_idPedido_fkey"
      FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido")
);

CREATE TABLE "MovimientoStock" (
    "idMovimiento" SERIAL PRIMARY KEY,
    "idVariante" INTEGER NOT NULL,
    "idPedidoReferencia" INTEGER,
    "fechaMovimiento" TIMESTAMP NOT NULL,
    "tipoMovimiento" VARCHAR(20) NOT NULL,
    "motivoMovimiento" VARCHAR(50) NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "nota" VARCHAR(250) NOT NULL,
    CONSTRAINT "MovimientoStock_idVariante_fkey"
      FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante"),
    CONSTRAINT "MovimientoStock_idPedidoReferencia_fkey"
      FOREIGN KEY ("idPedidoReferencia") REFERENCES "Pedido"("idPedido")
);

CREATE TABLE "Alerta" (
    "idAlerta" SERIAL PRIMARY KEY,
    "idPedido" INTEGER,
    "idVariante" INTEGER,
    "tipoAlerta" VARCHAR(50) NOT NULL,
    "mensaje" VARCHAR(250) NOT NULL,
    "fechaCreacion" TIMESTAMP NOT NULL,
    "estadoAlerta" VARCHAR(30) NOT NULL,
    CONSTRAINT "Alerta_idPedido_fkey"
      FOREIGN KEY ("idPedido") REFERENCES "Pedido"("idPedido"),
    CONSTRAINT "Alerta_idVariante_fkey"
      FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante")
);

CREATE TABLE "ReporteDiario" (
    "idReporte" SERIAL PRIMARY KEY,
    "fechaReporte" DATE NOT NULL,
    "estadoReporte" VARCHAR(30) NOT NULL,
    "totalVentas" DECIMAL(8,2) NOT NULL,
    "totalPedidos" INTEGER NOT NULL,
    "totalPagado" DECIMAL(8,2) NOT NULL,
    "totalPendiente" DECIMAL(8,2) NOT NULL,
    "generadoPor" VARCHAR(20) NOT NULL,
    "fechaGeneracion" TIMESTAMP NOT NULL
);

CREATE TABLE "ReporteDetalle" (
    "idReporteDetalle" SERIAL PRIMARY KEY,
    "idReporte" INTEGER NOT NULL,
    "idVariante" INTEGER NOT NULL,
    "cantidadVendida" INTEGER NOT NULL,
    "totalVendido" DECIMAL(8,2) NOT NULL,
    CONSTRAINT "ReporteDetalle_idReporte_fkey"
      FOREIGN KEY ("idReporte") REFERENCES "ReporteDiario"("idReporte"),
    CONSTRAINT "ReporteDetalle_idVariante_fkey"
      FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante")
);

CREATE TABLE "PrediccionDemanda" (
    "idPrediccion" SERIAL PRIMARY KEY,
    "idVariante" INTEGER NOT NULL,
    "fechaPrediccion" DATE NOT NULL,
    "cantidadSugerida" INTEGER NOT NULL,
    "criterioCalculo" VARCHAR(250) NOT NULL,
    "fechaCalculo" TIMESTAMP NOT NULL,
    CONSTRAINT "PrediccionDemanda_idVariante_fkey"
      FOREIGN KEY ("idVariante") REFERENCES "VarianteProducto"("idVariante")
);

CREATE INDEX "Usuario_idRol_idx" ON "Usuario"("idRol");
CREATE INDEX "Producto_idCategoria_idx" ON "Producto"("idCategoria");
CREATE INDEX "VarianteProducto_idProducto_idx" ON "VarianteProducto"("idProducto");
CREATE INDEX "Pedido_idCliente_idx" ON "Pedido"("idCliente");
CREATE INDEX "Pedido_idUsuario_idx" ON "Pedido"("idUsuario");
CREATE INDEX "DetallePedido_idPedido_idx" ON "DetallePedido"("idPedido");
CREATE INDEX "DetallePedido_idVariante_idx" ON "DetallePedido"("idVariante");
CREATE INDEX "Pago_idPedido_idx" ON "Pago"("idPedido");
CREATE INDEX "MovimientoStock_idVariante_idx" ON "MovimientoStock"("idVariante");
CREATE INDEX "MovimientoStock_idPedidoReferencia_idx" ON "MovimientoStock"("idPedidoReferencia");
CREATE INDEX "Alerta_idPedido_idx" ON "Alerta"("idPedido");
CREATE INDEX "Alerta_idVariante_idx" ON "Alerta"("idVariante");
CREATE INDEX "ReporteDetalle_idReporte_idx" ON "ReporteDetalle"("idReporte");
CREATE INDEX "ReporteDetalle_idVariante_idx" ON "ReporteDetalle"("idVariante");
CREATE INDEX "PrediccionDemanda_idVariante_idx" ON "PrediccionDemanda"("idVariante");

