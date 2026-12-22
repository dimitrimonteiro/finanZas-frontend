import { PASSOS_ONBOARDING, chaveOnboarding, deveMostrarOnboarding } from "./onboarding";

describe("onboarding do dashboard vazio", () => {
  it("só aparece sem entradas e sem saídas, e não depois de dispensado", () => {
    expect(deveMostrarOnboarding({ entradas: [], saidas: [], dispensado: false })).toBe(true);
    expect(deveMostrarOnboarding({ entradas: [{ id: 1 }], saidas: [], dispensado: false })).toBe(false);
    expect(deveMostrarOnboarding({ entradas: [], saidas: [{ id: 1 }], dispensado: false })).toBe(false);
    expect(deveMostrarOnboarding({ entradas: [], saidas: [], dispensado: true })).toBe(false);
  });

  it("passos levam para importar, lançar, cartão e meta", () => {
    const rotas = PASSOS_ONBOARDING.flatMap((p) => p.links.map((l) => l.rota));
    expect(rotas).toEqual(["/configuracoes", "/entradas", "/saidas", "/cartoes", "/metas"]);
    expect(PASSOS_ONBOARDING[0].titulo).toMatch(/extrato/i);
    expect(PASSOS_ONBOARDING[0].links[0].rotulo).toMatch(/OFX\/PDF/);
  });

  it("dispensa é guardada por usuário", () => {
    expect(chaveOnboarding("abc")).toBe("finanzas-onboarding-dispensado-abc");
    expect(chaveOnboarding()).toBe("finanzas-onboarding-dispensado-anonimo");
  });
});
