import { mensagemErroAuth } from "./authErrors";
import { destinoPosLogin, DESTINO_POS_LOGOUT } from "./rotas";

describe("mensagemErroAuth", () => {
  it("traduz credencial inválida sem revelar se o e-mail existe", () => {
    const msg = mensagemErroAuth({ code: "auth/invalid-credential" });
    expect(msg).toMatch(/E-mail ou senha incorretos/);
    expect(mensagemErroAuth({ code: "auth/user-not-found" })).toBe(msg);
  });

  it("explica limite de tentativas e falha de rede", () => {
    expect(mensagemErroAuth({ code: "auth/too-many-requests" })).toMatch(/Muitas tentativas/);
    expect(mensagemErroAuth({ code: "auth/network-request-failed" })).toMatch(/Sem conexão/);
  });

  it("fica em silêncio quando a pessoa fecha o popup do Google", () => {
    expect(mensagemErroAuth({ code: "auth/popup-closed-by-user" })).toBeNull();
  });

  it("usa a mensagem padrão para código desconhecido ou erro sem código", () => {
    expect(mensagemErroAuth({ code: "auth/xyz" }, "Ops")).toBe("Ops");
    expect(mensagemErroAuth(new Error("boom"), "Ops")).toBe("Ops");
    expect(mensagemErroAuth(null, "Ops")).toBe("Ops");
  });
});

describe("destinoPosLogin", () => {
  it("volta para a página tentada antes do login", () => {
    expect(destinoPosLogin({ from: { pathname: "/metas" } })).toBe("/metas");
    expect(destinoPosLogin({ from: { pathname: "/entradas", search: "?mes=2026-12" } })).toBe(
      "/entradas?mes=2026-12"
    );
    expect(destinoPosLogin({ from: "/saidas" })).toBe("/saidas");
  });

  it("cai no dashboard sem state, com rota de auth ou URL externa", () => {
    expect(destinoPosLogin(undefined)).toBe("/dashboard");
    expect(destinoPosLogin({ from: { pathname: "/login" } })).toBe("/dashboard");
    expect(destinoPosLogin({ from: "https://exemplo.com" })).toBe("/dashboard");
    expect(destinoPosLogin({ from: "//exemplo.com" })).toBe("/dashboard");
    expect(destinoPosLogin({ from: { pathname: "/" } })).toBe("/dashboard");
  });
});

describe("DESTINO_POS_LOGOUT", () => {
  it("ao sair, volta para a landing page, não para o login", () => {
    expect(DESTINO_POS_LOGOUT).toBe("/");
  });
});
