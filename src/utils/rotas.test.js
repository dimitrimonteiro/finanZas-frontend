import { destinoPosLogin } from "./rotas";

describe("destinoPosLogin", () => {
  it("volta para a página protegida tentada antes do login", () => {
    expect(destinoPosLogin({ from: { pathname: "/saidas" } })).toBe("/saidas");
    expect(destinoPosLogin({ from: { pathname: "/metas", search: "?mes=12" } })).toBe("/metas?mes=12");
  });

  it("alias /home cai no dashboard", () => {
    expect(destinoPosLogin({ from: { pathname: "/home" } })).toBe("/dashboard");
  });

  it("sem origem ou origem inválida cai no dashboard", () => {
    expect(destinoPosLogin(undefined)).toBe("/dashboard");
    expect(destinoPosLogin({ from: { pathname: "/login" } })).toBe("/dashboard");
    expect(destinoPosLogin({ from: { pathname: "//evil.example" } })).toBe("/dashboard");
    expect(destinoPosLogin({ from: { pathname: "https://evil.example" } })).toBe("/dashboard");
  });
});
