/// <reference types="node" />
import "dotenv/config";

import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type DetalleSeed = {
  variante: string;
  cantidad: number;
  observacion?: string;
  cargoExtra?: number;
};

type PedidoSeed = {
  cliente: string;
  telefono: string;
  observacionCliente: string;
  fechaPedido: Date;
  fechaEntrega: Date;
  tipoPedido: "retiro" | "local" | "delivery";
  estadoPedido: "listo" | "entregado";
  observacionGeneral: string;
  metodoPago: string;
  observacionPago: string;
  detalles: DetalleSeed[];
  direccionEntrega?: {
    direccion: string;
    comuna: string;
    referencia: string;
  };
};

function fechaLocal(dia: string, hora: string) {
  const [year, month, day] = dia.split("-").map(Number);
  const [hours, minutes] = hora.split(":").map(Number);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

async function obtenerUsuarioRegistro() {
  const usuario = await prisma.usuario.findFirst({
    where: {
      estado: "activo"
    },
    orderBy: {
      idUsuario: "asc"
    }
  });

  if (!usuario) {
    throw new Error("No hay usuarios activos para registrar pedidos.");
  }

  return usuario;
}

async function guardarCliente(seed: PedidoSeed) {
  const existente = await prisma.cliente.findFirst({
    where: {
      nombreCliente: seed.cliente,
      telefono: seed.telefono
    }
  });

  if (existente) {
    return existente;
  }

  return prisma.cliente.create({
    data: {
      nombreCliente: seed.cliente,
      telefono: seed.telefono,
      observacion: seed.observacionCliente
    }
  });
}

async function cargarVariantes() {
  const variantes = await prisma.varianteProducto.findMany({
    where: {
      estado: "activo"
    },
    include: {
      producto: true
    }
  });

  return new Map(variantes.map((variante) => [variante.nombreVariante, variante]));
}

function calcularSubtotal(
  detalle: DetalleSeed,
  variante: { precio: Prisma.Decimal }
) {
  return detalle.cantidad * Number(variante.precio) + (detalle.cargoExtra ?? 0);
}

async function crearPedidoHistorico(
  seed: PedidoSeed,
  idUsuario: number,
  variantesPorNombre: Awaited<ReturnType<typeof cargarVariantes>>
) {
  const cliente = await guardarCliente(seed);
  const existente = await prisma.pedido.findFirst({
    where: {
      idCliente: cliente.idCliente,
      fechaEntrega: seed.fechaEntrega,
      observacionGeneral: seed.observacionGeneral
    }
  });

  if (existente) {
    return {
      creado: false,
      idPedido: existente.idPedido,
      total: Number(existente.subtotal)
    };
  }

  const detalles = seed.detalles.map((detalle) => {
    const variante = variantesPorNombre.get(detalle.variante);

    if (!variante) {
      throw new Error(`No existe la variante activa "${detalle.variante}".`);
    }

    const subtotal = calcularSubtotal(detalle, variante);

    return {
      idVariante: variante.idVariante,
      cantidad: detalle.cantidad,
      precioUnitario: Number(variante.precio),
      cargoExtra: detalle.cargoExtra ?? 0,
      subtotal,
      observacionPersonalizada: detalle.observacion ?? "Sin observacion"
    };
  });

  const subtotal = detalles.reduce((total, detalle) => total + detalle.subtotal, 0);

  const pedido = await prisma.pedido.create({
    data: {
      idCliente: cliente.idCliente,
      idUsuario,
      fechaPedido: seed.fechaPedido,
      fechaEntrega: seed.fechaEntrega,
      tipoPedido: seed.tipoPedido,
      estadoPedido: seed.estadoPedido,
      subtotal,
      montoPagado: subtotal,
      observacionGeneral: seed.observacionGeneral,
      detallesPedido: {
        create: detalles
      },
      pagos: {
        create: {
          fechaPago: seed.fechaPedido,
          monto: subtotal,
          metodoPago: seed.metodoPago,
          observacion: seed.observacionPago
        }
      },
      direccionEntrega: seed.direccionEntrega
        ? {
            create: seed.direccionEntrega
          }
        : undefined
    }
  });

  await prisma.movimientoStock.createMany({
    data: detalles.map((detalle) => ({
      idVariante: detalle.idVariante,
      idPedidoReferencia: pedido.idPedido,
      fechaMovimiento: seed.fechaEntrega,
      tipoMovimiento: "salida",
      motivoMovimiento: "venta",
      cantidad: detalle.cantidad,
      nota: "Salida asociada a venta registrada"
    }))
  });

  return {
    creado: true,
    idPedido: pedido.idPedido,
    total: subtotal
  };
}

const pedidos: PedidoSeed[] = [
  {
    cliente: "Maria Gonzalez",
    telefono: "912345678",
    observacionCliente: "Cliente frecuente de pedidos para retiro",
    fechaPedido: fechaLocal("2026-06-14", "09:10"),
    fechaEntrega: fechaLocal("2026-06-14", "13:00"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Pedido recibido por WhatsApp",
    metodoPago: "efectivo",
    observacionPago: "Pago recibido al retirar",
    detalles: [
      { variante: "Empanada de pino", cantidad: 8, observacion: "Mitad sin aceituna" },
      { variante: "Empanada de queso", cantidad: 6 }
    ]
  },
  {
    cliente: "Carlos Perez",
    telefono: "987654321",
    observacionCliente: "Cliente con solicitudes personalizadas",
    fechaPedido: fechaLocal("2026-06-14", "10:30"),
    fechaEntrega: fechaLocal("2026-06-14", "14:30"),
    tipoPedido: "delivery",
    estadoPedido: "entregado",
    observacionGeneral: "Delivery para almuerzo familiar",
    metodoPago: "transferencia",
    observacionPago: "Transferencia confirmada",
    direccionEntrega: {
      direccion: "Los Aromos 123",
      comuna: "Talca",
      referencia: "Casa esquina porton negro"
    },
    detalles: [
      { variante: "Pastel de choclo", cantidad: 3 },
      { variante: "Bebida lata", cantidad: 4 }
    ]
  },
  {
    cliente: "Fernanda Soto",
    telefono: "956781234",
    observacionCliente: "Prefiere pago por transferencia",
    fechaPedido: fechaLocal("2026-06-18", "16:20"),
    fechaEntrega: fechaLocal("2026-06-18", "18:40"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Encargo para once familiar",
    metodoPago: "transferencia",
    observacionPago: "Pago completo antes del retiro",
    detalles: [
      { variante: "Kuchen de frutos rojos 24cm", cantidad: 1 },
      { variante: "Empanada de queso", cantidad: 4 }
    ]
  },
  {
    cliente: "Luis Ramirez",
    telefono: "934567812",
    observacionCliente: "Retira despues del trabajo",
    fechaPedido: fechaLocal("2026-06-21", "08:50"),
    fechaEntrega: fechaLocal("2026-06-21", "12:45"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Reserva para almuerzo del domingo",
    metodoPago: "debito",
    observacionPago: "Pago con tarjeta en local",
    detalles: [
      { variante: "Empanada de pino", cantidad: 10 },
      { variante: "Empanada de queso", cantidad: 8 },
      { variante: "Bebida lata", cantidad: 6 }
    ]
  },
  {
    cliente: "Ana Morales",
    telefono: "978901245",
    observacionCliente: "Pide con anticipacion por telefono",
    fechaPedido: fechaLocal("2026-06-21", "11:15"),
    fechaEntrega: fechaLocal("2026-06-21", "15:00"),
    tipoPedido: "delivery",
    estadoPedido: "entregado",
    observacionGeneral: "Pedido para visita en casa",
    metodoPago: "transferencia",
    observacionPago: "Comprobante enviado por WhatsApp",
    direccionEntrega: {
      direccion: "Pasaje Las Rosas 455",
      comuna: "Talca",
      referencia: "Tocar timbre del segundo piso"
    },
    detalles: [
      { variante: "Pastel de choclo", cantidad: 4 },
      { variante: "Empanada de queso", cantidad: 5 }
    ]
  },
  {
    cliente: "Javiera Torres",
    telefono: "921456789",
    observacionCliente: "Cliente nueva por recomendacion",
    fechaPedido: fechaLocal("2026-06-25", "12:05"),
    fechaEntrega: fechaLocal("2026-06-25", "17:30"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Retiro coordinado para la tarde",
    metodoPago: "efectivo",
    observacionPago: "Pago recibido en caja",
    detalles: [
      { variante: "Masa de empanadas 22cm", cantidad: 3 },
      { variante: "Empanada de pino", cantidad: 6 }
    ]
  },
  {
    cliente: "Pedro Alarcon",
    telefono: "965432187",
    observacionCliente: "Solicita boleta impresa",
    fechaPedido: fechaLocal("2026-06-28", "09:00"),
    fechaEntrega: fechaLocal("2026-06-28", "13:20"),
    tipoPedido: "local",
    estadoPedido: "entregado",
    observacionGeneral: "Compra para compartir en local",
    metodoPago: "debito",
    observacionPago: "Pago con tarjeta",
    detalles: [
      { variante: "Empanada de pino", cantidad: 7 },
      { variante: "Empanada de queso", cantidad: 7 },
      { variante: "Bebida lata", cantidad: 5 }
    ]
  },
  {
    cliente: "Camila Rojas",
    telefono: "944556677",
    observacionCliente: "Prefiere delivery por la tarde",
    fechaPedido: fechaLocal("2026-06-28", "10:40"),
    fechaEntrega: fechaLocal("2026-06-28", "16:10"),
    tipoPedido: "delivery",
    estadoPedido: "entregado",
    observacionGeneral: "Entrega para reunion familiar",
    metodoPago: "transferencia",
    observacionPago: "Pago completo por transferencia",
    direccionEntrega: {
      direccion: "Avenida San Miguel 820",
      comuna: "Talca",
      referencia: "Conserjeria torre B"
    },
    detalles: [
      { variante: "Kuchen de frutos rojos 24cm", cantidad: 1 },
      { variante: "Pastel de choclo", cantidad: 5 }
    ]
  },
  {
    cliente: "Valentina Herrera",
    telefono: "932109876",
    observacionCliente: "Generalmente retira al mediodia",
    fechaPedido: fechaLocal("2026-07-02", "09:35"),
    fechaEntrega: fechaLocal("2026-07-02", "12:30"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Retiro para almuerzo de oficina",
    metodoPago: "transferencia",
    observacionPago: "Transferencia recibida",
    detalles: [
      { variante: "Empanada de pino", cantidad: 12 },
      { variante: "Empanada de queso", cantidad: 10 },
      { variante: "Bebida lata", cantidad: 8 }
    ]
  },
  {
    cliente: "Rodrigo Fuentes",
    telefono: "976543210",
    observacionCliente: "Compra productos congelados",
    fechaPedido: fechaLocal("2026-07-03", "17:00"),
    fechaEntrega: fechaLocal("2026-07-03", "18:15"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Compra para preparar el fin de semana",
    metodoPago: "efectivo",
    observacionPago: "Pago exacto en efectivo",
    detalles: [
      { variante: "Masa de empanadas 22cm", cantidad: 4 },
      { variante: "Empanada de queso", cantidad: 6 }
    ]
  },
  {
    cliente: "Sofia Castillo",
    telefono: "911223344",
    observacionCliente: "Pide para domingos familiares",
    fechaPedido: fechaLocal("2026-07-05", "08:45"),
    fechaEntrega: fechaLocal("2026-07-05", "12:50"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Pedido dominical para la familia",
    metodoPago: "debito",
    observacionPago: "Pago en local",
    detalles: [
      { variante: "Empanada de pino", cantidad: 9 },
      { variante: "Empanada de queso", cantidad: 9 },
      { variante: "Pastel de choclo", cantidad: 2 }
    ]
  },
  {
    cliente: "Nicolas Vega",
    telefono: "955667788",
    observacionCliente: "Solicita entrega puntual",
    fechaPedido: fechaLocal("2026-07-05", "10:20"),
    fechaEntrega: fechaLocal("2026-07-05", "14:00"),
    tipoPedido: "delivery",
    estadoPedido: "entregado",
    observacionGeneral: "Delivery de almuerzo familiar",
    metodoPago: "transferencia",
    observacionPago: "Pago confirmado antes del despacho",
    direccionEntrega: {
      direccion: "Calle 5 Oriente 310",
      comuna: "Talca",
      referencia: "Porton blanco"
    },
    detalles: [
      { variante: "Pastel de choclo", cantidad: 4 },
      { variante: "Bebida lata", cantidad: 6 }
    ]
  },
  {
    cliente: "Daniela Munoz",
    telefono: "988776655",
    observacionCliente: "Cliente de pedidos de tarde",
    fechaPedido: fechaLocal("2026-07-09", "15:25"),
    fechaEntrega: fechaLocal("2026-07-09", "18:20"),
    tipoPedido: "retiro",
    estadoPedido: "entregado",
    observacionGeneral: "Retiro para once con visitas",
    metodoPago: "transferencia",
    observacionPago: "Transferencia validada",
    detalles: [
      { variante: "Kuchen de frutos rojos 24cm", cantidad: 1 },
      { variante: "Empanada de queso", cantidad: 5 }
    ]
  },
  {
    cliente: "Marcela Pizarro",
    telefono: "966778899",
    observacionCliente: "Encarga para reuniones familiares",
    fechaPedido: fechaLocal("2026-07-12", "09:05"),
    fechaEntrega: fechaLocal("2026-07-12", "12:40"),
    tipoPedido: "retiro",
    estadoPedido: "listo",
    observacionGeneral: "Retiro reservado para el mediodia",
    metodoPago: "efectivo",
    observacionPago: "Pago recibido en caja",
    detalles: [
      { variante: "Empanada de pino", cantidad: 8 },
      { variante: "Empanada de queso", cantidad: 8 },
      { variante: "Bebida lata", cantidad: 4 }
    ]
  },
  {
    cliente: "Hector Salinas",
    telefono: "922334455",
    observacionCliente: "Prefiere pedidos por telefono",
    fechaPedido: fechaLocal("2026-07-12", "10:10"),
    fechaEntrega: fechaLocal("2026-07-12", "14:15"),
    tipoPedido: "delivery",
    estadoPedido: "listo",
    observacionGeneral: "Entrega programada para almuerzo",
    metodoPago: "transferencia",
    observacionPago: "Pago confirmado",
    direccionEntrega: {
      direccion: "Villa Don Sebastian 1045",
      comuna: "Talca",
      referencia: "Dejar en recepcion"
    },
    detalles: [
      { variante: "Pastel de choclo", cantidad: 3 },
      { variante: "Empanada de queso", cantidad: 6 }
    ]
  },
  {
    cliente: "Paula Contreras",
    telefono: "933445566",
    observacionCliente: "Compra productos para congelar",
    fechaPedido: fechaLocal("2026-07-12", "11:30"),
    fechaEntrega: fechaLocal("2026-07-12", "16:30"),
    tipoPedido: "retiro",
    estadoPedido: "listo",
    observacionGeneral: "Retiro de productos para la semana",
    metodoPago: "debito",
    observacionPago: "Pago con tarjeta",
    detalles: [
      { variante: "Masa de empanadas 22cm", cantidad: 5 },
      { variante: "Empanada de pino", cantidad: 6 }
    ]
  }
];

async function main() {
  console.log("Cargando pedidos historicos para pruebas de reporte y demanda...");

  const usuario = await obtenerUsuarioRegistro();
  const variantesPorNombre = await cargarVariantes();
  let creados = 0;
  let omitidos = 0;
  let totalVentas = 0;

  for (const pedido of pedidos) {
    const resultado = await crearPedidoHistorico(
      pedido,
      usuario.idUsuario,
      variantesPorNombre
    );

    if (resultado.creado) {
      creados += 1;
      totalVentas += resultado.total;
    } else {
      omitidos += 1;
    }
  }

  console.log(`Pedidos creados: ${creados}`);
  console.log(`Pedidos omitidos por existir: ${omitidos}`);
  console.log(`Total ventas nuevas: ${totalVentas}`);
}

main()
  .catch((error: unknown) => {
    console.error("Error cargando pedidos historicos:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
