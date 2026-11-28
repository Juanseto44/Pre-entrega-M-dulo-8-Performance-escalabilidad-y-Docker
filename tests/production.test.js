import express from "express";
import request from "supertest";
import { expect } from "chai";
import User from "../src/models/User.js";
import { createApiRouter } from "../src/routes/index.js";
import { buildSwaggerSpec } from "../src/docs/index.js";
import { notFoundHandler, errorHandler } from "../src/middlewares/error.middleware.js";
import { clearDatabase } from "./helpers/database.js";
import { expectErrorResponse } from "./helpers/assertions.js";

// Arma una app mínima con el router de la API, para probar el comportamiento de PRODUCCIÓN
// sin tener que arrancar el proceso con NODE_ENV=production.
const buildApp = (internalEndpointsEnabled) => {
  const app = express();
  app.use(express.json());
  app.use("/api", createApiRouter({ internalEndpointsEnabled }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
};

describe("Criterio de endpoints internos según el entorno", () => {
  beforeEach(clearDatabase);

  describe("producción (endpoints internos deshabilitados)", () => {
    const production = buildApp(false);

    it("404: GET /api/mocks/users no existe", async () => {
      const res = await request(production).get("/api/mocks/users").query({ qty: 2 });

      expectErrorResponse(res, {
        status: 404,
        code: "ROUTE_NOT_FOUND",
        message: "No se encontró la ruta GET /api/mocks/users?qty=2"
      });
    });

    it("404: POST /api/mocks/seed no existe y no escribe nada en la base", async () => {
      const res = await request(production).post("/api/mocks/seed").query({ type: "users", qty: 3 });

      expectErrorResponse(res, { status: 404, code: "ROUTE_NOT_FOUND" });
      expect(await User.countDocuments()).to.equal(0);
    });

    it("404: GET /api/logger/test no existe", async () => {
      const res = await request(production).get("/api/logger/test");

      expectErrorResponse(res, { status: 404, code: "ROUTE_NOT_FOUND" });
    });

    it("200: el health check y los endpoints de negocio siguen funcionando", async () => {
      const health = await request(production).get("/api/health");
      const users = await request(production).get("/api/users");

      expect(health.status).to.equal(200);
      expect(health.body.payload.status).to.equal("ok");
      expect(users.status).to.equal(200);
      expect(users.body.payload).to.deep.equal([]);
    });
  });

  describe("desarrollo y test (endpoints internos habilitados)", () => {
    const development = buildApp(true);

    it("200: GET /api/mocks/users genera datos simulados", async () => {
      const res = await request(development).get("/api/mocks/users").query({ qty: 2 });

      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(2);
    });

    it("200: GET /api/logger/test responde", async () => {
      const res = await request(development).get("/api/logger/test");

      expect(res.status).to.equal(200);
      expect(res.body.status).to.equal("success");
    });
  });

  describe("documentación Swagger según el entorno", () => {
    it("en producción no documenta Mocks ni Logger (ni sus tags) pero sí el resto", () => {
      const spec = buildSwaggerSpec({ internalEndpointsEnabled: false });

      const paths = Object.keys(spec.paths);
      expect(paths.some((path) => path.startsWith("/api/mocks"))).to.equal(false);
      expect(paths.some((path) => path.startsWith("/api/logger"))).to.equal(false);
      expect(spec.tags.map((tag) => tag.name)).to.not.include.members(["Mocks", "Logger"]);
      expect(spec.info.description).to.not.include("Mocks");
      expect(paths).to.include.members(["/api/health", "/api/users", "/api/orders", "/api/deliveries"]);
    });

    it("fuera de producción documenta Mocks y Logger", () => {
      const spec = buildSwaggerSpec({ internalEndpointsEnabled: true });

      expect(spec.paths).to.have.property("/api/mocks/seed");
      expect(spec.paths).to.have.property("/api/logger/test");
      expect(spec.tags.map((tag) => tag.name)).to.include.members(["Mocks", "Logger"]);
    });
  });
});
