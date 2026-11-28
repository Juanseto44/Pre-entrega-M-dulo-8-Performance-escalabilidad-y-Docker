import { expect } from "chai";
import { config } from "../src/config/env.config.js";
import { api } from "./helpers/request.js";
import { expectSuccessResponse, expectErrorResponse } from "./helpers/assertions.js";

describe("Health check — /api/health", () => {
  describe("GET /api/health", () => {
    it("200: informa el estado de la API, el entorno, el uptime y la fecha actual", async () => {
      const before = Date.now();

      const res = await api().get("/api/health");

      expectSuccessResponse(res, 200);
      expect(res.body.payload).to.have.all.keys("status", "environment", "uptime", "timestamp");
      expect(res.body.payload.status).to.equal("ok");
      // Los tests corren con NODE_ENV=test
      expect(res.body.payload.environment).to.equal("test");
      expect(res.body.payload.uptime).to.be.a("number");
      expect(Number.isInteger(res.body.payload.uptime)).to.equal(true);
      expect(res.body.payload.uptime).to.be.at.least(0);
      // timestamp en formato ISO y de "ahora"
      expect(new Date(res.body.payload.timestamp).toISOString()).to.equal(res.body.payload.timestamp);
      expect(Date.parse(res.body.payload.timestamp)).to.be.within(before - 1000, Date.now() + 1000);
    });

    it("200: no expone información sensible (URI de la base, claves ni rutas del servidor)", async () => {
      const res = await api().get("/api/health");

      const body = JSON.stringify(res.body).toLowerCase();
      expect(body).to.not.include(config.mongodbUri.toLowerCase());
      expect(body).to.not.include("mongodb");
      expect(body).to.not.include("password");
      expect(body).to.not.include("secret");
      expect(body).to.not.include("uploads");
      expect(body).to.not.include("home");
    });

    it("200: no necesita base de datos ni parámetros (responde siempre lo mismo en estructura)", async () => {
      const first = await api().get("/api/health").query({ cualquier: "cosa" });
      const second = await api().get("/api/health");

      expect(Object.keys(first.body.payload)).to.deep.equal(Object.keys(second.body.payload));
    });

    it("404: ROUTE_NOT_FOUND si se usa un método que la ruta no tiene (POST)", async () => {
      const res = await api().post("/api/health");

      expectErrorResponse(res, {
        status: 404,
        code: "ROUTE_NOT_FOUND",
        message: "No se encontró la ruta POST /api/health"
      });
    });
  });
});
