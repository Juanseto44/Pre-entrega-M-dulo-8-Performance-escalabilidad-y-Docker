import { PAGINATION } from "../constants/index.js";
import { InvalidPaginationError } from "../errors/index.js";

// Funciones para paginar los listados: en vez de devolver TODA la colección,
// se devuelve una "página" de resultados (ej: ?page=2&limit=10 = del 11 al 20).

// Un entero positivo escrito solo con dígitos ("3"), sin decimales, signos ni letras
const isPositiveInteger = (value) => /^\d+$/.test(value) && Number(value) >= 1;

// Lee page y limit de la query (?page=2&limit=10), les pone valores por defecto y los valida.
// Si algo está mal lanza un error con el detalle de cada parámetro inválido.
export const parsePagination = (query = {}) => {
  const { page = String(PAGINATION.DEFAULT_PAGE), limit = String(PAGINATION.DEFAULT_LIMIT) } = query;
  const details = [];

  // Si el parámetro se repite (?page=1&page=2) Express lo entrega como lista: se rechaza
  if (typeof page !== "string" || !isPositiveInteger(page)) {
    details.push({ field: "page", message: "page debe ser un número entero mayor o igual a 1" });
  }
  if (typeof limit !== "string" || !isPositiveInteger(limit) || Number(limit) > PAGINATION.MAX_LIMIT) {
    details.push({ field: "limit", message: `limit debe ser un número entero entre 1 y ${PAGINATION.MAX_LIMIT}` });
  }

  if (details.length > 0) {
    throw new InvalidPaginationError(details);
  }

  return { page: Number(page), limit: Number(limit) };
};

// Cuántos documentos hay que saltear para llegar a la página pedida
export const getSkip = ({ page, limit }) => (page - 1) * limit;

// Datos que se devuelven junto al listado para que el cliente sepa dónde está
export const buildPaginationMeta = ({ page, limit, total }) => {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total, // cantidad total de resultados (con los filtros aplicados)
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
};
