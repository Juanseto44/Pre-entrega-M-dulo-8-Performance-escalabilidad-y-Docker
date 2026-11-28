import { Router } from "express";
import { config } from "../config/env.config.js";
import healthRouter from "./health.router.js";
import productsRouter from "./products.router.js";
import usersRouter from "./users.router.js";
import ordersRouter from "./orders.router.js";
import deliveriesRouter from "./deliveries.router.js";
import mocksRouter from "./mocks.router.js";
import loggerRouter from "./logger.router.js";

// Arma el router con todos los endpoints de la API (cuelga de /api).
//
// Criterio sobre los endpoints internos (Mocks y Logger test):
//  - NO son funcionalidades de negocio: sirven para desarrollar y probar.
//  - POST /api/mocks/seed escribe datos falsos en la base y /api/logger/test genera logs de error falsos.
//  - Por eso solo se publican si internalEndpointsEnabled es true (todos los entornos MENOS producción).
//  - En producción ni siquiera se registran las rutas: responden 404 como cualquier ruta inexistente.
export const createApiRouter = ({ internalEndpointsEnabled }) => {
  const router = Router();

  // Endpoints de negocio y health check: siempre disponibles
  router.use("/health", healthRouter);
  router.use("/products", productsRouter);
  router.use("/users", usersRouter);
  router.use("/orders", ordersRouter);
  router.use("/deliveries", deliveriesRouter);

  // Endpoints internos: nunca en producción
  if (internalEndpointsEnabled) {
    router.use("/mocks", mocksRouter);
    router.use("/logger", loggerRouter);
  }

  return router;
};

// Si la configuración fuera inválida, server.js detiene el arranque antes de publicar nada
export default createApiRouter({ internalEndpointsEnabled: config?.internalEndpointsEnabled ?? true });
