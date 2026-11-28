import { config } from "../config/env.config.js";

// Información general de la documentación: nombre, versión, descripción, servidor y tags.

export const API_VERSION = "1.0.0";

// Tags de los endpoints internos (Mocks y Logger). No se documentan si están deshabilitados (producción).
export const INTERNAL_TAGS = ["Mocks", "Logger"];

// Si la configuración fuera inválida, server.js detiene el arranque antes de publicar la documentación
const SERVER_URL = config?.apiBaseUrl ?? "http://localhost:8080";

const TAGS = [
  { name: "Health", description: "Estado de la API (health check). No expone información sensible." },
  { name: "Users", description: "Gestión de usuarios y carga de sus documentos (DNI, licencia...). El rol `user` es cliente, `courier` es repartidor y `admin` es administrador." },
  { name: "Products", description: "Gestión de productos. El estado se calcula según el stock." },
  { name: "Orders", description: "Consulta y creación de pedidos. Cada pedido pertenece a un usuario y tiene uno o más items." },
  { name: "Deliveries", description: "Consulta de entregas y carga de comprobantes. Cada entrega pertenece a un pedido y, cuando salió, tiene un repartidor." },
  { name: "Mocks", description: "Herramienta de prueba: datos simulados (no se guardan) y carga de datos de prueba en MongoDB." },
  { name: "Logger", description: "Herramienta interna para validar el sistema de logs. NO es una funcionalidad de negocio." }
];

// Arma la información general. Si los endpoints internos están deshabilitados (producción),
// no se mencionan: la documentación solo describe lo que realmente existe.
export const buildOpenApiBase = ({ internalEndpointsEnabled }) => ({
  openapi: "3.0.3",
  info: {
    title: "ShipNow API",
    version: API_VERSION,
    description: [
      "API REST de **ShipNow** para gestionar usuarios (clientes, repartidores y administradores), productos, pedidos y entregas.",
      "",
      "**Propósito:** servir de base del proyecto de ShipNow, con arquitectura por capas, manejo centralizado de errores, logging y datos de prueba.",
      "",
      "- Las respuestas exitosas tienen la forma `{ \"status\": \"success\", \"payload\": ... }`" +
        (internalEndpointsEnabled ? " (los endpoints de **Mocks** responden directamente con los datos)." : "."),
      "- Los **listados** (usuarios, productos, pedidos y entregas) están paginados con `?page=` y `?limit=` y agregan un objeto `pagination` a la respuesta.",
      "- El body JSON no puede superar los 100 KB (si no, responde `413 PAYLOAD_TOO_LARGE`).",
      "- Todos los errores tienen la forma `{ \"status\": \"error\", \"code\", \"message\", \"details\" }`.",
      "- La API **no tiene autenticación**: no hay respuestas 401 ni 403.",
      ...(internalEndpointsEnabled
        ? ["- Los endpoints de **Mocks** y **Logger** son herramientas internas de prueba, no funcionalidades de negocio. No están disponibles en producción."]
        : [])
    ].join("\n")
  },
  servers: [{ url: SERVER_URL, description: "Servidor de la API" }],
  tags: internalEndpointsEnabled ? TAGS : TAGS.filter((tag) => !INTERNAL_TAGS.includes(tag.name))
});
