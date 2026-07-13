import cors from "cors";
import express from "express";

import { envConfig } from "./config/env";
import { errorHandler } from "./middlewares/error-handler";
import { apiRouter } from "./routes";

// app representa la aplicacion principal de Express.
export const app = express();

const allowedOrigins = envConfig.corsOrigin
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Habilita CORS para que el frontend pueda consumir la API.
app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true
  })
);
// Permite leer JSON en req.body.
app.use(express.json());

// Monta todas las rutas del backend desde un solo punto.
app.use(apiRouter);

// Middleware final para transformar errores en respuestas HTTP.
app.use(errorHandler);
