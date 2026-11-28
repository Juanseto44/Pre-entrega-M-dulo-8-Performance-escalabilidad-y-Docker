import { successResponse, schemaRef } from "../helpers.js";

export const healthPaths = {
  "/api/health": {
    get: {
      tags: ["Health"],
      summary: "Health check: estado de la API",
      description: [
        "Responde si la API está funcionando. Sirve para monitoreo, balanceadores y para el `HEALTHCHECK` de Docker.",
        "",
        "Devuelve el estado (`ok`), el entorno de ejecución, el tiempo que lleva encendida (`uptime`, en segundos) y la fecha y hora actual. **No expone información sensible** (ni la URI de la base, ni claves, ni rutas del servidor).",
        "",
        "No recibe parámetros y no tiene respuestas de error propias."
      ].join("\n"),
      operationId: "getHealth",
      responses: {
        200: successResponse("La API está funcionando", schemaRef("HealthStatus"))
      }
    }
  }
};
