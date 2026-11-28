import { config } from "../config/env.config.js";

// Estado de la API para el health check. Solo datos NO sensibles:
// nunca se incluyen la URI de la base, claves, rutas del servidor ni versiones internas.
export const getHealth = () => ({
  status: "ok",
  environment: config.nodeEnv,
  uptime: Math.round(process.uptime()), // segundos desde que arrancó el proceso
  timestamp: new Date().toISOString()
});
