import { Router } from "express";

import { alertRoutes as rutasAlerta } from "../modules/alerta/routes";
import { authRoutes as rutasAutenticacion } from "../modules/autenticacion/routes";
import { categoryRoutes as rutasCategoria } from "../modules/categoria/routes";
import { closureRoutes as rutasCierre } from "../modules/cierre/routes";
import { customerRoutes as rutasCliente } from "../modules/cliente/routes";
import { dashboardRoutes as rutasPanel } from "../modules/panel/routes";
import { demandRoutes as rutasDemanda } from "../modules/demanda/routes";
import { healthRoutes as rutasSalud } from "../modules/salud/routes";
import { inventoryRoutes as rutasInventario } from "../modules/inventario/routes";
import { orderRoutes as rutasPedido } from "../modules/pedido/routes";
import { paymentRoutes as rutasPago } from "../modules/pago/routes";
import { productRoutes as rutasProducto } from "../modules/producto/routes";
import { reportRoutes as rutasReporte } from "../modules/reporte/routes";
import { userRoutes as rutasUsuario } from "../modules/usuario/routes";

// Este router funciona como barril central para conectar todos los modulos.
export const apiRouter = Router();

// Cada use monta un modulo completo sobre una ruta base.
apiRouter.use("/auth", rutasAutenticacion);
apiRouter.use("/health", rutasSalud);
apiRouter.use("/customers", rutasCliente);
apiRouter.use("/users", rutasUsuario);
apiRouter.use("/categories", rutasCategoria);
apiRouter.use("/products", rutasProducto);
apiRouter.use("/inventory", rutasInventario);
apiRouter.use("/orders", rutasPedido);
apiRouter.use("/orders", rutasPago);
apiRouter.use("/alerts", rutasAlerta);
apiRouter.use("/demand", rutasDemanda);
apiRouter.use("/reports", rutasReporte);
apiRouter.use("/dashboard", rutasPanel);
apiRouter.use("/closures", rutasCierre);
