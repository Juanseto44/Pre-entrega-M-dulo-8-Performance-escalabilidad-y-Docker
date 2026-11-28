import { expect } from "chai";
import { buildConfig } from "../src/config/env.config.js";

// buildConfig recibe un objeto con las variables de entorno y devuelve la configuración validada.
// Si falta algo crítico, lanza un error claro: server.js lo registra como fatal y la app NO arranca.
describe("Configuración por entorno (variables de entorno)", () => {
  const validEnv = { PORT: "8080", MONGODB_URI: "mongodb://localhost:27017/shipnow_test", NODE_ENV: "production" };

  describe("variables críticas", () => {
    it("falla indicando TODAS las variables obligatorias que faltan", () => {
      expect(() => buildConfig({ NODE_ENV: "production" })).to.throw(
        "Faltan variables de entorno obligatorias: PORT, MONGODB_URI"
      );
    });

    it("trata una variable vacía o con solo espacios como faltante", () => {
      expect(() => buildConfig({ ...validEnv, PORT: "", MONGODB_URI: "   " })).to.throw(
        "Faltan variables de entorno obligatorias: PORT, MONGODB_URI"
      );
    });

    it("falla si no se define NODE_ENV", () => {
      const { NODE_ENV, ...withoutNodeEnv } = validEnv;
      expect(() => buildConfig(withoutNodeEnv)).to.throw("Faltan variables de entorno obligatorias: NODE_ENV");
    });

    it("el mensaje de error orienta sobre cómo corregirlo", () => {
      expect(() => buildConfig({})).to.throw(".env.example");
    });

    ["abc", "0", "70000", "80.5", "-1"].forEach((port) => {
      it(`falla si PORT no es un puerto válido (${port})`, () => {
        expect(() => buildConfig({ ...validEnv, PORT: port })).to.throw("PORT debe ser un número de puerto válido");
      });
    });

    it("falla si NODE_ENV no es development, production o test", () => {
      expect(() => buildConfig({ ...validEnv, NODE_ENV: "staging" })).to.throw("NODE_ENV debe ser una de");
    });
  });

  describe("variables opcionales", () => {
    it("usa valores por defecto si no se definen", () => {
      const config = buildConfig(validEnv);

      expect(config.port).to.equal(8080);
      expect(config.nodeEnv).to.equal("production");
      expect(config.mongodbUri).to.equal(validEnv.MONGODB_URI);
      expect(config.logLevel).to.equal(undefined); // el logger usa el nivel de cada entorno
      expect(config.apiBaseUrl).to.equal("http://localhost:8080");
      expect(config.swaggerEnabled).to.equal(true);
    });

    it("LOG_LEVEL: acepta un nivel válido y rechaza uno inexistente", () => {
      expect(buildConfig({ ...validEnv, LOG_LEVEL: "warning" }).logLevel).to.equal("warning");
      expect(() => buildConfig({ ...validEnv, LOG_LEVEL: "verbose" })).to.throw("LOG_LEVEL debe ser una de");
    });

    it("API_BASE_URL: acepta una URL http(s) (sin barra final) y rechaza otras", () => {
      expect(buildConfig({ ...validEnv, API_BASE_URL: "https://api.shipnow.com/" }).apiBaseUrl).to.equal(
        "https://api.shipnow.com"
      );
      expect(() => buildConfig({ ...validEnv, API_BASE_URL: "no-es-una-url" })).to.throw("API_BASE_URL debe ser una URL válida");
      expect(() => buildConfig({ ...validEnv, API_BASE_URL: "ftp://servidor.com" })).to.throw(
        "API_BASE_URL debe ser una URL válida"
      );
    });

    it("SWAGGER_ENABLED: acepta true/false y rechaza cualquier otro valor", () => {
      expect(buildConfig({ ...validEnv, SWAGGER_ENABLED: "false" }).swaggerEnabled).to.equal(false);
      expect(buildConfig({ ...validEnv, SWAGGER_ENABLED: "TRUE" }).swaggerEnabled).to.equal(true);
      expect(() => buildConfig({ ...validEnv, SWAGGER_ENABLED: "si" })).to.throw('SWAGGER_ENABLED debe ser "true" o "false"');
    });
  });

  describe("criterio sobre los endpoints internos (mocks y logger test)", () => {
    it("están habilitados en development y test", () => {
      expect(buildConfig({ ...validEnv, NODE_ENV: "development" }).internalEndpointsEnabled).to.equal(true);
      expect(buildConfig({ ...validEnv, NODE_ENV: "test" }).internalEndpointsEnabled).to.equal(true);
    });

    it("están deshabilitados en production", () => {
      expect(buildConfig({ ...validEnv, NODE_ENV: "production" }).internalEndpointsEnabled).to.equal(false);
    });

    it("Swagger sigue habilitado por defecto en production (se puede apagar con SWAGGER_ENABLED=false)", () => {
      expect(buildConfig(validEnv).swaggerEnabled).to.equal(true);
    });
  });

  it("la configuración no se puede modificar mientras corre la app (está congelada)", () => {
    const config = buildConfig(validEnv);

    expect(Object.isFrozen(config)).to.equal(true);
  });
});
