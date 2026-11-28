import { expect } from "chai";
import { api } from "./helpers/request.js";
import { expectErrorResponse } from "./helpers/assertions.js";

// Límites que protegen a la API de payloads enormes (los de archivos están en uploads.test.js)
describe("Límites de tamaño", () => {
  it("413: PAYLOAD_TOO_LARGE si el body JSON supera el máximo (100 KB)", async () => {
    const bigBody = { first_name: "a".repeat(150 * 1024), last_name: "Tester", email: "grande@test.com" };

    const res = await api().post("/api/users").send(bigBody);

    expectErrorResponse(res, {
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "El body de la petición es demasiado grande"
    });
  });

  it("no informa que usa Express (cabecera X-Powered-By desactivada)", async () => {
    const res = await api().get("/api/health");

    expect(res.headers).to.not.have.property("x-powered-by");
  });
});
