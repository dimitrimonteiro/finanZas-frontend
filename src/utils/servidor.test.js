import {
  classificarErro,
  ehServidorAcordando,
  esperarServidor,
  podeRepetir,
} from "./servidor";

describe("classificarErro", () => {
  it("timeout/sem resposta é servidor acordando", () => {
    expect(classificarErro({ code: "ECONNABORTED" })).toBe("acordando");
    expect(classificarErro(new Error("Network Error"))).toBe("acordando");
  });

  it("502/503/504 do proxy é servidor acordando", () => {
    [502, 503, 504].forEach((status) =>
      expect(classificarErro({ response: { status } })).toBe("acordando")
    );
  });

  it("4xx e 500 são erro de verdade", () => {
    [400, 401, 403, 404, 422, 500].forEach((status) => {
      expect(classificarErro({ response: { status } })).toBe("erro");
      expect(ehServidorAcordando({ response: { status } })).toBe(false);
    });
  });
});

describe("podeRepetir", () => {
  it("repete leituras e escritas idempotentes", () => {
    expect(podeRepetir({ method: "get", url: "/api/entradas" })).toBe(true);
    expect(podeRepetir({ method: "put", url: "/api/metas/1" })).toBe(true);
    expect(podeRepetir({ method: "delete", url: "/api/metas/1" })).toBe(true);
  });

  it("não repete POST de criação (risco de duplicar)", () => {
    expect(podeRepetir({ method: "post", url: "/api/entradas" })).toBe(false);
  });

  it("repete gerar recorrências (idempotente)", () => {
    expect(
      podeRepetir({ method: "post", url: "/api/recorrentes/gerar?userId=1" })
    ).toBe(true);
  });
});

describe("esperarServidor", () => {
  const relogioFalso = () => {
    let t = 0;
    return {
      agora: () => t,
      dormir: async (ms) => {
        t += ms;
      },
    };
  };

  it("retorna true quando o servidor acorda dentro da janela", async () => {
    const { agora, dormir } = relogioFalso();
    let sondagens = 0;
    const acordou = await esperarServidor({
      sondar: async () => ++sondagens >= 3,
      prazoMs: 150000,
      intervaloMs: 4000,
      dormir,
      agora,
    });
    expect(acordou).toBe(true);
    expect(sondagens).toBe(3);
  });

  it("retorna false quando a janela estoura", async () => {
    const { agora, dormir } = relogioFalso();
    const acordou = await esperarServidor({
      sondar: async () => false,
      prazoMs: 10000,
      intervaloMs: 4000,
      dormir,
      agora,
    });
    expect(acordou).toBe(false);
  });
});
