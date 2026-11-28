import { expect } from "chai";
import Order from "../src/models/Order.js";
import { api } from "./helpers/request.js";
import { clearDatabase } from "./helpers/database.js";
import { createUser, createManyUsers, createOrder, createDelivery, createProduct } from "./helpers/fixtures.js";
import { expectSuccessResponse, expectErrorResponse, expectPaginatedResponse } from "./helpers/assertions.js";

// Cada listado (usuarios, pedidos, entregas y productos) devuelve una PÁGINA, no toda la colección.
describe("Paginación de listados", () => {
  beforeEach(clearDatabase);

  describe("GET /api/users", () => {
    it("200: por defecto devuelve la página 1 con 10 elementos y los datos de paginación", async () => {
      await createManyUsers(12);

      const res = await api().get("/api/users");

      expectPaginatedResponse(res, { page: 1, limit: 10, total: 12, totalPages: 2, hasNextPage: true, hasPrevPage: false });
      expect(res.body.payload).to.have.lengthOf(10);
    });

    it("200: ?page y ?limit devuelven cada página, sin repetir ni perder elementos", async () => {
      const allIds = await createManyUsers(5);

      const page1 = await api().get("/api/users").query({ page: 1, limit: 2 });
      const page2 = await api().get("/api/users").query({ page: 2, limit: 2 });
      const page3 = await api().get("/api/users").query({ page: 3, limit: 2 });

      expectPaginatedResponse(page1, { page: 1, limit: 2, total: 5, totalPages: 3, hasNextPage: true, hasPrevPage: false });
      expectPaginatedResponse(page2, { page: 2, limit: 2, total: 5, totalPages: 3, hasNextPage: true, hasPrevPage: true });
      expectPaginatedResponse(page3, { page: 3, limit: 2, total: 5, totalPages: 3, hasNextPage: false, hasPrevPage: true });
      expect([page1, page2, page3].map((res) => res.body.payload.length)).to.deep.equal([2, 2, 1]);

      const idsSeen = [page1, page2, page3].flatMap((res) => res.body.payload.map((user) => user._id));
      expect(new Set(idsSeen).size).to.equal(5); // ninguno repetido
      expect(idsSeen).to.have.members(allIds); // ninguno perdido
    });

    it("200: una página fuera de rango devuelve una lista vacía y el total correcto", async () => {
      await createManyUsers(3);

      const res = await api().get("/api/users").query({ page: 9, limit: 2 });

      expectPaginatedResponse(res, { page: 9, limit: 2, total: 3, totalPages: 2, hasNextPage: false, hasPrevPage: true });
      expect(res.body.payload).to.deep.equal([]);
    });

    it("200: sin usuarios devuelve lista vacía y 0 páginas", async () => {
      const res = await api().get("/api/users");

      expectPaginatedResponse(res, { page: 1, limit: 10, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false });
      expect(res.body.payload).to.deep.equal([]);
    });

    it("200: acepta el límite máximo (100)", async () => {
      await createManyUsers(3);

      const res = await api().get("/api/users").query({ limit: 100 });

      expectSuccessResponse(res, 200);
      expect(res.body.pagination.limit).to.equal(100);
      expect(res.body.payload).to.have.lengthOf(3);
    });

    // Cada caso inválido: qué se envía y qué campos se informan en details
    [
      { query: { page: "0" }, fields: ["page"] },
      { query: { page: "-1" }, fields: ["page"] },
      { query: { page: "abc" }, fields: ["page"] },
      { query: { page: "1.5" }, fields: ["page"] },
      { query: { limit: "0" }, fields: ["limit"] },
      { query: { limit: "101" }, fields: ["limit"] },
      { query: { limit: "abc" }, fields: ["limit"] },
      { query: { page: "0", limit: "500" }, fields: ["page", "limit"] }
    ].forEach(({ query, fields }) => {
      it(`400: INVALID_PAGINATION con ${JSON.stringify(query)}`, async () => {
        const res = await api().get("/api/users").query(query);

        expectErrorResponse(res, {
          status: 400,
          code: "INVALID_PAGINATION",
          message: "Los parámetros de paginación no son válidos"
        });
        expect(res.body.details.map((detail) => detail.field)).to.have.members(fields);
        res.body.details.forEach((detail) => expect(detail.message).to.be.a("string").and.not.equal(""));
      });
    });
  });

  describe("GET /api/orders", () => {
    it("200: el total y las páginas respetan el filtro ?status=", async () => {
      const user = await createUser();
      await Promise.all([
        createOrder(user._id),
        createOrder(user._id),
        createOrder(user._id),
        createOrder(user._id, { status: "delivered" }),
        createOrder(user._id, { status: "delivered" })
      ]);

      const res = await api().get("/api/orders").query({ status: "pending", limit: 2 });

      expectPaginatedResponse(res, { page: 1, limit: 2, total: 3, totalPages: 2, hasNextPage: true, hasPrevPage: false });
      expect(res.body.payload).to.have.lengthOf(2);
      res.body.payload.forEach((order) => expect(order.status).to.equal("pending"));
    });

    it("200: por defecto no devuelve más de 10 pedidos aunque haya más", async () => {
      const user = await createUser();
      await Order.insertMany(
        Array.from({ length: 11 }, () => ({
          user: user._id,
          items: [{ description: "Caja", quantity: 1, weight: 1 }],
          originAddress: "Origen 1",
          destinationAddress: "Destino 2"
        }))
      );

      const res = await api().get("/api/orders");

      expectPaginatedResponse(res, { page: 1, limit: 10, total: 11, totalPages: 2, hasNextPage: true, hasPrevPage: false });
      expect(res.body.payload).to.have.lengthOf(10);
    });

    it("400: INVALID_PAGINATION si page o limit son inválidos", async () => {
      const res = await api().get("/api/orders").query({ page: "0" });

      expectErrorResponse(res, { status: 400, code: "INVALID_PAGINATION" });
    });

    it("400: el estado inválido se informa antes que la paginación (INVALID_STATUS)", async () => {
      const res = await api().get("/api/orders").query({ status: "shipped", page: "0" });

      expectErrorResponse(res, { status: 400, code: "INVALID_STATUS" });
    });
  });

  describe("GET /api/deliveries", () => {
    it("200: devuelve la página pedida y los datos de paginación", async () => {
      await createDelivery();
      await createDelivery();
      await createDelivery();

      const page2 = await api().get("/api/deliveries").query({ page: 2, limit: 2 });

      expectPaginatedResponse(page2, { page: 2, limit: 2, total: 3, totalPages: 2, hasNextPage: false, hasPrevPage: true });
      expect(page2.body.payload).to.have.lengthOf(1);
      expect(page2.body.payload[0]).to.include.keys("_id", "order", "status", "scheduledDate", "receipts");
    });

    it("400: INVALID_PAGINATION si limit supera el máximo", async () => {
      const res = await api().get("/api/deliveries").query({ limit: "101" });

      expectErrorResponse(res, { status: 400, code: "INVALID_PAGINATION" });
    });
  });

  describe("GET /api/products", () => {
    it("200: solo cuenta y pagina los productos disponibles", async () => {
      await createProduct({ name: "Caja A" });
      await createProduct({ name: "Caja B" });
      await createProduct({ name: "Caja C" });
      await createProduct({ name: "Sin stock", stock: 0, status: "out_of_stock" });

      const res = await api().get("/api/products").query({ limit: 2 });

      expectPaginatedResponse(res, { page: 1, limit: 2, total: 3, totalPages: 2, hasNextPage: true, hasPrevPage: false });
      expect(res.body.payload).to.have.lengthOf(2);
      res.body.payload.forEach((product) => expect(product.status).to.equal("available"));
    });

    it("400: INVALID_PAGINATION si page no es un entero", async () => {
      const res = await api().get("/api/products").query({ page: "dos" });

      expectErrorResponse(res, { status: 400, code: "INVALID_PAGINATION" });
    });
  });
});
