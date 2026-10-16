// Libreria para acceder a .env
import "dotenv/config";

import env from "env-var";

// Centraliza la lectura de variables de entorno para que el resto de la app
// no tenga que leer process.env directamente.
export const envConfig = {
  // URL completa de PostgreSQL / Supabase usada por Prisma.
  databaseUrl: env.get("DATABASE_URL").required().asString(),
  // Origenes permitidos para CORS, separados por coma. Vacio permite desarrollo local abierto.
  corsOrigin: env.get("CORS_ORIGIN").default("").asString(),
  // Secreto para firmar tokens internos. En produccion debe cambiarse.
  jwtSecret: env.get("JWT_SECRET").default("santa-emma-dev-secret").asString(),
  // Puerto HTTP donde se levanta Express.
  port: env.get("PORT").default("3000").asPortNumber()
};
