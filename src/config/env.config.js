import dotenv from "dotenv";
import { ENVIRONMENTS, ENVIRONMENT_VALUES, LOG_LEVEL_VALUES } from "../constants/index.js";

// Configuración de la aplicación a partir de variables de entorno.
// Este es el UNICO archivo del proyecto que lee process.env: el resto de la
// aplicación importa el objeto `config` que se exporta al final.

// ------------------------------------------------------------------
// 1. Qué archivo de variables se carga según el entorno
// ------------------------------------------------------------------
//  - NODE_ENV=test        -> .env.test        (los tests tienen su propia base de datos)
//  - NODE_ENV=production  -> .env.production  (si existe; en Docker/hosting las variables llegan
//                                              directo del entorno y no hace falta ningún archivo)
//  - cualquier otro caso  -> .env             (desarrollo)
// dotenv NUNCA pisa una variable que ya está definida en el entorno: lo que se pasa por
// docker run -e / --env-file o por el hosting siempre gana sobre el archivo.
const ENV_FILE_BY_ENVIRONMENT = {
  [ENVIRONMENTS.TEST]: ".env.test",
  [ENVIRONMENTS.PRODUCTION]: ".env.production"
};
dotenv.config({ path: ENV_FILE_BY_ENVIRONMENT[process.env.NODE_ENV] ?? ".env" });

// Variables sin las cuales la app NO arranca
const REQUIRED_VARS = ["PORT", "MONGODB_URI", "NODE_ENV"];

const isEmpty = (value) => value === undefined || String(value).trim() === "";

// Convierte "true" / "false" en booleano. Si la variable no está definida usa `defaultValue`.
const parseBoolean = (name, value, defaultValue) => {
  if (isEmpty(value)) return defaultValue;

  const normalized = String(value).trim().toLowerCase();
  if (normalized !== "true" && normalized !== "false") {
    throw new Error(`La variable ${name} debe ser "true" o "false". Valor recibido: "${value}"`);
  }
  return normalized === "true";
};

// ------------------------------------------------------------------
// 2. Validación
// ------------------------------------------------------------------
// Recibe el objeto de variables (process.env) y devuelve la configuración ya validada.
// Si algo falla, lanza un error que explica exactamente qué hay que corregir.
// Es una función pura (no lee process.env por su cuenta): por eso se puede probar en los tests.
export const buildConfig = (env) => {
  const missing = REQUIRED_VARS.filter((name) => isEmpty(env[name]));
  if (missing.length > 0) {
    throw new Error(
      `Faltan variables de entorno obligatorias: ${missing.join(", ")}. ` +
        "Revisá tu archivo .env (podés copiar .env.example como punto de partida)."
    );
  }

  const port = Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`La variable PORT debe ser un número de puerto válido (1-65535). Valor recibido: "${env.PORT}"`);
  }

  const nodeEnv = env.NODE_ENV.trim();
  if (!ENVIRONMENT_VALUES.includes(nodeEnv)) {
    throw new Error(
      `La variable NODE_ENV debe ser una de: ${ENVIRONMENT_VALUES.join(", ")}. Valor recibido: "${nodeEnv}"`
    );
  }

  // LOG_LEVEL (opcional): si no se define, el logger usa el nivel de cada entorno
  const logLevel = isEmpty(env.LOG_LEVEL) ? undefined : env.LOG_LEVEL.trim();
  if (logLevel !== undefined && !LOG_LEVEL_VALUES.includes(logLevel)) {
    throw new Error(
      `La variable LOG_LEVEL debe ser una de: ${LOG_LEVEL_VALUES.join(", ")}. Valor recibido: "${logLevel}"`
    );
  }

  // API_BASE_URL (opcional): URL pública de la API; es la que muestra Swagger como servidor
  let apiBaseUrl = `http://localhost:${port}`;
  if (!isEmpty(env.API_BASE_URL)) {
    try {
      const url = new URL(env.API_BASE_URL.trim());
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("protocolo inválido");
      apiBaseUrl = url.origin + url.pathname.replace(/\/$/, "");
    } catch {
      throw new Error(
        `La variable API_BASE_URL debe ser una URL válida que empiece con http:// o https://. Valor recibido: "${env.API_BASE_URL}"`
      );
    }
  }

  // Criterio sobre los endpoints internos (ver README, sección Producción y Docker):
  //  - Mocks y Logger test: SOLO fuera de producción (no son funcionalidades de negocio y el seed escribe en la base).
  //  - Swagger: habilitado por defecto en todos los entornos; se puede apagar con SWAGGER_ENABLED=false.
  const internalEndpointsEnabled = nodeEnv !== ENVIRONMENTS.PRODUCTION;
  const swaggerEnabled = parseBoolean("SWAGGER_ENABLED", env.SWAGGER_ENABLED, true);

  // Object.freeze: nadie puede modificar la configuración mientras corre la app
  return Object.freeze({
    port,
    nodeEnv,
    mongodbUri: env.MONGODB_URI.trim(),
    logLevel,
    apiBaseUrl,
    internalEndpointsEnabled,
    swaggerEnabled
  });
};

// Se valida una sola vez, al importar este archivo (o sea, al arrancar la app).
// Si la configuración es inválida NO se lanza el error acá: se guarda en `configError`
// para que server.js lo registre con el logger como un error fatal y detenga el arranque.
// (El logger necesita este archivo para funcionar, por eso no puede usarse acá adentro.)
let loadedConfig;
let loadError = null;

try {
  loadedConfig = buildConfig(process.env);
} catch (error) {
  loadError = error;
}

export const config = loadedConfig; // undefined si la configuración es inválida
export const configError = loadError; // null si la configuración es válida

export default config;
