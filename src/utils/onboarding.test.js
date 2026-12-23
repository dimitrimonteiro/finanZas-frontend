import {
  PASSOS_GUIADOS, chaveOnboarding, chaveProgressoOnboarding,
  normalizarProgresso, deveMostrarOnboarding, parseValorOnboarding,
} from "./onboarding";

describe("onboarding guiado", () => {
  it("passos na ordem salário, gasto, meta, cartão/importação (Pro)", () => {
    expect(PASSOS_GUIADOS.map((p) => p.id)).toEqual(["salario", "gasto", "meta", "cartao-importacao"]);
    expect(PASSOS_GUIADOS[3].pro).toBe(true);
  });

  it("aparece no dashboard vazio, continua se iniciado, some dispensado", () => {
    expect(deveMostrarOnboarding({ entradas: [], saidas: [], dispensado: false })).toBe(true);
    expect(deveMostrarOnboarding({ entradas: [{ id: 1 }], saidas: [], dispensado: false })).toBe(false);
    // salário criado no passo 1 não esconde o guia no meio do caminho
    expect(deveMostrarOnboarding({ entradas: [{ id: 1 }], saidas: [], dispensado: false, iniciado: true })).toBe(true);
    expect(deveMostrarOnboarding({ entradas: [], saidas: [], dispensado: true, iniciado: true })).toBe(false);
  });

  it("progresso normaliza lixo e limita o passo", () => {
    expect(normalizarProgresso(null)).toEqual({ passo: 0, feitos: [] });
    expect(normalizarProgresso("quebrado")).toEqual({ passo: 0, feitos: [] });
    expect(normalizarProgresso('{"passo":99,"feitos":["salario","x","salario"]}'))
      .toEqual({ passo: 3, feitos: ["salario"] });
    expect(normalizarProgresso({ passo: -2, feitos: "salario" })).toEqual({ passo: 0, feitos: [] });
  });

  it("chaves por usuário", () => {
    expect(chaveOnboarding("abc")).toBe("finanzas-onboarding-dispensado-abc");
    expect(chaveProgressoOnboarding("abc")).toBe("finanzas-onboarding-progresso-abc");
    expect(chaveProgressoOnboarding()).toBe("finanzas-onboarding-progresso-anonimo");
  });

  it("parse de valor em formato brasileiro", () => {
    expect(parseValorOnboarding("3.500,00")).toBe(3500);
    expect(parseValorOnboarding("R$ 180,50")).toBe(180.5);
    expect(parseValorOnboarding("2500")).toBe(2500);
    expect(parseValorOnboarding("")).toBeNull();
    expect(parseValorOnboarding("abc")).toBeNull();
    expect(parseValorOnboarding("0")).toBeNull();
    expect(parseValorOnboarding("-10")).toBeNull();
  });
});
