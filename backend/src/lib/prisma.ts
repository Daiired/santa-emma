// PrismaClient es el cliente que Prisma genera para hablar con tu base de datos.
import { PrismaClient } from "@prisma/client";

// Exportamos una sola instancia para reutilizarla en todas las rutas y servicios.
export const prisma = new PrismaClient();
