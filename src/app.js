import express from "express";
import { config } from "./config/env.config.js";
import { REQUEST_BODY_LIMIT } from "./constants/index.js";
import apiRouter from "./routes/index.js";
import docsRouter from "./routes/docs.router.js";
import { httpLogger } from "./middlewares/http.middleware.js";
import { notFoundHandler, errorHandler } from "./middlewares/error.middleware.js";

const app = express();

// No informar que el servidor usa Express (la cabecera X-Powered-By no aporta nada y da información de más)
app.disable("x-powered-by");

// Registra cada petición HTTP (nivel "http" del logger). Va primero para ver todas.
// En producción el nivel por defecto es "info", así que no genera ruido.
app.use(httpLogger);

// Permite leer el body de las peticiones en formato JSON.
// El límite evita que alguien mande un body enorme: si lo supera responde PAYLOAD_TOO_LARGE (413).
app.use(express.json({ limit: REQUEST_BODY_LIMIT }));

// Rutas de la API (health check, negocio y, fuera de producción, mocks y logger)
app.use("/api", apiRouter);

// Documentación interactiva (Swagger UI). Se puede apagar con SWAGGER_ENABLED=false
if (config?.swaggerEnabled ?? true) {
  app.use("/api/docs", docsRouter);
}

// Ruta inexistente y errores: siempre al final
app.use(notFoundHandler);
app.use(errorHandler);

// app.js solo configura Express. El servidor se levanta en server.js
export default app;
