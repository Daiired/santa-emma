/// <reference types="node" />
import "dotenv/config";

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/utils/password";

const prisma = new PrismaClient();

async function guardarRol(nombreRol: string, descripcion: string) {
  const rol = await prisma.rol.findFirst({
    where: {
      nombreRol
    }
  });

  if (rol) {
    return prisma.rol.update({
      where: {
        idRol: rol.idRol
      },
      data: {
        descripcion
      }
    });
  }

  return prisma.rol.create({
    data: {
      nombreRol,
      descripcion
    }
  });
}

async function guardarUsuario(
  idRol: number,
  nombre: string,
  correo: string,
  contrasena: string,
  estado: string
) {
  return prisma.usuario.upsert({
    where: {
      correo
    },
    update: {
      idRol,
      nombre,
      contrasena,
      estado
    },
    create: {
      idRol,
      nombre,
      correo,
      contrasena,
      estado
    }
  });
}

async function guardarCliente(
  nombreCliente: string,
  telefono: string,
  observacion: string
) {
  const cliente = await prisma.cliente.findFirst({
    where: {
      nombreCliente,
      telefono
    }
  });

  if (cliente) {
    return prisma.cliente.update({
      where: {
        idCliente: cliente.idCliente
      },
      data: {
        observacion
      }
    });
  }

  return prisma.cliente.create({
    data: {
      nombreCliente,
      telefono,
      observacion
    }
  });
}

async function guardarCategoria(
  nombreCategoria: string,
  descripcion: string,
  estado: string
) {
  return prisma.categoria.upsert({
    where: {
      nombreCategoria
    },
    update: {
      descripcion,
      estado
    },
    create: {
      nombreCategoria,
      descripcion,
      estado
    }
  });
}

async function guardarProducto(
  idCategoria: number,
  nombreProducto: string,
  descripcion: string,
  permitePersonalizacion: boolean,
  estado: string
) {
  const producto = await prisma.producto.findFirst({
    where: {
      idCategoria,
      nombreProducto
    }
  });

  if (producto) {
    return prisma.producto.update({
      where: {
        idProducto: producto.idProducto
      },
      data: {
        descripcion,
        permitePersonalizacion,
        estado
      }
    });
  }

  return prisma.producto.create({
    data: {
      idCategoria,
      nombreProducto,
      descripcion,
      permitePersonalizacion,
      estado
    }
  });
}

async function guardarVariante(
  idProducto: number,
  nombreVariante: string,
  precio: number,
  stockActual: number,
  stockMinimo: number,
  estado: string
) {
  const variante = await prisma.varianteProducto.findFirst({
    where: {
      idProducto,
      nombreVariante
    }
  });

  if (variante) {
    return prisma.varianteProducto.update({
      where: {
        idVariante: variante.idVariante
      },
      data: {
        precio,
        stockActual,
        stockMinimo,
        estado
      }
    });
  }

  return prisma.varianteProducto.create({
    data: {
      idProducto,
      nombreVariante,
      precio,
      stockActual,
      stockMinimo,
      estado
    }
  });
}

async function crearPedidoEjemplo(
  idCliente: number,
  idUsuario: number,
  idVariante: number,
  fechaPedido: Date,
  fechaEntrega: Date,
  tipoPedido: string,
  estadoPedido: string,
  cantidad: number,
  precioUnitario: number,
  cargoExtra: number,
  observacionGeneral: string,
  observacionPersonalizada: string,
  metodoPago: string,
  montoPagado: number,
  observacionPago: string
) {
  const pedidoExistente = await prisma.pedido.findFirst({
    where: {
      idCliente,
      fechaPedido
    }
  });

  if (pedidoExistente) {
    return pedidoExistente;
  }

  const subtotalDetalle = cantidad * precioUnitario + cargoExtra;

  return prisma.pedido.create({
    data: {
      idCliente,
      idUsuario,
      fechaPedido,
      fechaEntrega,
      tipoPedido,
      estadoPedido,
      subtotal: subtotalDetalle,
      montoPagado,
      observacionGeneral,
      detallesPedido: {
        create: {
          idVariante,
          cantidad,
          precioUnitario,
          cargoExtra,
          subtotal: subtotalDetalle,
          observacionPersonalizada
        }
      },
      pagos: {
        create: {
          fechaPago: fechaPedido,
          monto: montoPagado,
          metodoPago,
          observacion: observacionPago
        }
      }
    }
  });
}

async function main(): Promise<void> {
  console.log("Iniciando seed academico de Santa Emma...");

  const rolAdministrador = await guardarRol(
    "Administrador",
    "Rol encargado de administrar usuarios, productos, reportes y configuracion"
  );

  const rolTrabajador = await guardarRol(
    "Trabajador",
    "Rol encargado de registrar pedidos, pagos y movimientos de stock"
  );

  const usuarioAdministrador = await guardarUsuario(
    rolAdministrador.idRol,
    "Diego",
    "admin@santaemma.cl",
    hashPassword("admin123"),
    "activo"
  );

  await guardarUsuario(
    rolTrabajador.idRol,
    "Trabajador",
    "trabajador@santaemma.cl",
    hashPassword("trabajador123"),
    "activo"
  );

  const clienteMaria = await guardarCliente(
    "Maria Gonzalez",
    "912345678",
    "Cliente frecuente de pedidos para retiro"
  );

  const clienteCarlos = await guardarCliente(
    "Carlos Perez",
    "987654321",
    "Cliente con solicitudes personalizadas"
  );

  const categoriaEmpanadas = await guardarCategoria(
    "Empanadas",
    "Empanadas preparadas para retiro, local o delivery",
    "activo"
  );

  const categoriaReposteria = await guardarCategoria(
    "Reposteria",
    "Productos dulces y preparaciones de pasteleria",
    "activo"
  );

  const categoriaAlmuerzos = await guardarCategoria(
    "Almuerzos",
    "Preparaciones caseras listas para servir",
    "activo"
  );

  const categoriaCongelados = await guardarCategoria(
    "Congelados",
    "Productos congelados para venta programada",
    "activo"
  );

  const categoriaBebidas = await guardarCategoria(
    "Bebidas",
    "Bebidas individuales para acompanamiento",
    "activo"
  );

  const productoEmpanada = await guardarProducto(
    categoriaEmpanadas.idCategoria,
    "Empanada",
    "Producto principal del local",
    true,
    "activo"
  );

  const productoKuchen = await guardarProducto(
    categoriaReposteria.idCategoria,
    "Kuchen",
    "Producto de reposteria vendido por encargo",
    false,
    "activo"
  );

  const productoAlmuerzo = await guardarProducto(
    categoriaAlmuerzos.idCategoria,
    "Almuerzo casero",
    "Preparacion casera para venta diaria",
    false,
    "activo"
  );

  const productoMasa = await guardarProducto(
    categoriaCongelados.idCategoria,
    "Masa de empanadas",
    "Masa congelada para preparaciones",
    false,
    "activo"
  );

  const productoBebida = await guardarProducto(
    categoriaBebidas.idCategoria,
    "Bebida individual",
    "Bebida individual para acompanamiento",
    false,
    "activo"
  );

  const empanadaPino = await guardarVariante(
    productoEmpanada.idProducto,
    "Empanada de pino",
    2500,
    20,
    5,
    "activo"
  );

  const empanadaQueso = await guardarVariante(
    productoEmpanada.idProducto,
    "Empanada de queso",
    2300,
    18,
    5,
    "activo"
  );

  await guardarVariante(
    productoKuchen.idProducto,
    "Kuchen de frutos rojos 24cm",
    16900,
    2,
    1,
    "activo"
  );

  const pastelChoclo = await guardarVariante(
    productoAlmuerzo.idProducto,
    "Pastel de choclo",
    6500,
    8,
    2,
    "activo"
  );

  await guardarVariante(
    productoMasa.idProducto,
    "Masa de empanadas 22cm",
    3500,
    25,
    8,
    "activo"
  );

  await guardarVariante(
    productoBebida.idProducto,
    "Bebida lata",
    1500,
    24,
    6,
    "activo"
  );

  const pedidoRetiro = await crearPedidoEjemplo(
    clienteMaria.idCliente,
    usuarioAdministrador.idUsuario,
    empanadaPino.idVariante,
    new Date("2026-06-25T10:00:00.000Z"),
    new Date("2026-06-25T13:00:00.000Z"),
    "retiro",
    "pendiente",
    2,
    Number(empanadaPino.precio),
    0,
    "Pedido recibido por WhatsApp",
    "Sin aceituna",
    "efectivo",
    3000,
    "Abono inicial del pedido"
  );

  const pedidoDelivery = await crearPedidoEjemplo(
    clienteCarlos.idCliente,
    usuarioAdministrador.idUsuario,
    pastelChoclo.idVariante,
    new Date("2026-06-25T11:00:00.000Z"),
    new Date("2026-06-25T15:30:00.000Z"),
    "delivery",
    "pendiente",
    1,
    Number(pastelChoclo.precio),
    0,
    "Pedido delivery programado",
    "Sin ensalada adicional",
    "transferencia",
    Number(pastelChoclo.precio),
    "Pago completo por transferencia"
  );

  const direccionExistente = await prisma.direccionEntrega.findUnique({
    where: {
      idPedido: pedidoDelivery.idPedido
    }
  });

  if (!direccionExistente) {
    await prisma.direccionEntrega.create({
      data: {
        idPedido: pedidoDelivery.idPedido,
        direccion: "Los Aromos 123",
        comuna: "Talca",
        referencia: "Casa esquina porton negro"
      }
    });
  }

  const movimientoExistente = await prisma.movimientoStock.findFirst({
    where: {
      idPedidoReferencia: pedidoRetiro.idPedido
    }
  });

  if (!movimientoExistente) {
    await prisma.movimientoStock.createMany({
      data: [
        {
          idVariante: empanadaPino.idVariante,
          idPedidoReferencia: pedidoRetiro.idPedido,
          fechaMovimiento: pedidoRetiro.fechaPedido,
          tipoMovimiento: "salida",
          motivoMovimiento: "venta",
          cantidad: 2,
          nota: "Salida asociada a pedido de retiro"
        },
        {
          idVariante: pastelChoclo.idVariante,
          idPedidoReferencia: pedidoDelivery.idPedido,
          fechaMovimiento: pedidoDelivery.fechaPedido,
          tipoMovimiento: "salida",
          motivoMovimiento: "venta",
          cantidad: 1,
          nota: "Salida asociada a pedido delivery"
        }
      ]
    });
  }

  const alertaExistente = await prisma.alerta.findFirst({
    where: {
      idPedido: pedidoRetiro.idPedido,
      tipoAlerta: "pago pendiente"
    }
  });

  if (!alertaExistente) {
    await prisma.alerta.create({
      data: {
        idPedido: pedidoRetiro.idPedido,
        idVariante: empanadaPino.idVariante,
        tipoAlerta: "pago pendiente",
        mensaje: "El pedido mantiene saldo pendiente de pago",
        fechaCreacion: new Date("2026-06-25T10:10:00.000Z"),
        estadoAlerta: "activa"
      }
    });
  }

  const reporteExistente = await prisma.reporteDiario.findFirst({
    where: {
      fechaReporte: new Date("2026-06-25T00:00:00.000Z")
    }
  });

  if (!reporteExistente) {
    await prisma.reporteDiario.create({
      data: {
        fechaReporte: new Date("2026-06-25T00:00:00.000Z"),
        estadoReporte: "abierto",
        totalVentas: Number(pedidoRetiro.subtotal) + Number(pedidoDelivery.subtotal),
        totalPedidos: 2,
        totalPagado: Number(pedidoRetiro.montoPagado) + Number(pedidoDelivery.montoPagado),
        totalPendiente:
          Number(pedidoRetiro.subtotal) -
          Number(pedidoRetiro.montoPagado) +
          Number(pedidoDelivery.subtotal) -
          Number(pedidoDelivery.montoPagado),
        generadoPor: usuarioAdministrador.nombre,
        fechaGeneracion: new Date("2026-06-25T18:00:00.000Z"),
        reportesDetalle: {
          create: [
            {
              idVariante: empanadaPino.idVariante,
              cantidadVendida: 2,
              totalVendido: 2 * Number(empanadaPino.precio)
            },
            {
              idVariante: pastelChoclo.idVariante,
              cantidadVendida: 1,
              totalVendido: Number(pastelChoclo.precio)
            }
          ]
        }
      }
    });
  }

  const prediccionExistente = await prisma.prediccionDemanda.findFirst({
    where: {
      idVariante: empanadaQueso.idVariante,
      fechaPrediccion: new Date("2026-06-28T00:00:00.000Z")
    }
  });

  if (!prediccionExistente) {
    await prisma.prediccionDemanda.create({
      data: {
        idVariante: empanadaQueso.idVariante,
        fechaPrediccion: new Date("2026-06-28T00:00:00.000Z"),
        cantidadSugerida: 18,
        criterioCalculo: "Promedio historico de ventas y pedidos programados",
        fechaCalculo: new Date("2026-06-25T18:00:00.000Z")
      }
    });
  }

  console.log("Seed academico completado correctamente.");
}

main()
  .catch((error: unknown) => {
    console.error("Error ejecutando seed academico:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
