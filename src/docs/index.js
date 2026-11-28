import { config } from "../config/env.config.js";
import { buildOpenApiBase } from "./swagger.config.js";
import { schemas } from "./schemas.js";
import { responses } from "./responses.js";
import { healthPaths } from "./paths/health.paths.js";
import { usersPaths } from "./paths/users.paths.js";
import { productsPaths } from "./paths/products.paths.js";
import { ordersPaths } from "./paths/orders.paths.js";
import { deliveriesPaths } from "./paths/deliveries.paths.js";
import { mocksPaths } from "./paths/mocks.paths.js";
import { loggerPaths } from "./paths/logger.paths.js";

// Arma la especificación OpenAPI completa a partir de sus partes:
// información general, endpoints (uno por módulo), schemas y respuestas reutilizables.
// Si los endpoints internos (Mocks y Logger) están deshabilitados, tampoco se documentan:
// así Swagger solo muestra lo que existe en ese entorno.
export const buildSwaggerSpec = ({ internalEndpointsEnabled }) => ({
  ...buildOpenApiBase({ internalEndpointsEnabled }),
  paths: {
    ...healthPaths,
    ...usersPaths,
    ...productsPaths,
    ...ordersPaths,
    ...deliveriesPaths,
    ...(internalEndpointsEnabled ? { ...mocksPaths, ...loggerPaths } : {})
  },
  components: { schemas, responses }
});

// Especificación del entorno actual
export const swaggerSpec = buildSwaggerSpec({ internalEndpointsEnabled: config?.internalEndpointsEnabled ?? true });
