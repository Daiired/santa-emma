import { app } from "./server";
import { envConfig } from "./config/env";
import { prisma } from "./lib/prisma";

async function bootstrap() {
  try {
    // Intentamos conectar la base antes de levantar el servidor.
    await prisma.$connect();
    console.log("Base de datos conectada");

    // Solo si la base responde, exponemos la API.
    app.listen(envConfig.port, () => {
      console.log(`Servidor corriendo en http://localhost:${envConfig.port}`);
    });
  } catch (error) {
    console.error("Error al iniciar la aplicacion:", error);
    process.exit(1);
  }
}

bootstrap();
