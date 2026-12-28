import { calcularRitmoMeta, salarioMensalDasRecorrentes } from "./ritmoMeta";

describe("calcularRitmoMeta", () => {
  const hoje = new Date(2026, 11, 22); // 22/dez/2026

  it("divide o que falta por mês, semana e dia", () => {
    const ritmo = calcularRitmoMeta(
      { valorObjetivo: 6000, valorAtual: 1200, dataLimite: "2027-06-22" },
      4000,
      hoje
    );
    expect(ritmo.falta).toBe(4800);
    expect(ritmo.diasRestantes).toBe(182);
    expect(ritmo.porDia).toBeCloseTo(26.37, 2);
    expect(ritmo.porSemana).toBeCloseTo(184.62, 2);
    expect(ritmo.porMes).toBeCloseTo(802.75, 2);
    expect(ritmo.percentualSalario).toBeCloseTo(20.07, 2);
  });

  it("sem salário, não inventa percentual", () => {
    const ritmo = calcularRitmoMeta(
      { valorObjetivo: 1000, valorAtual: 0, dataLimite: "2027-01-22" },
      0,
      hoje
    );
    expect(ritmo.percentualSalario).toBeNull();
    expect(ritmo.porMes).toBeGreaterThan(0);
  });

  it("meta atingida não tem ritmo", () => {
    expect(
      calcularRitmoMeta({ valorObjetivo: 1000, valorAtual: 1000, dataLimite: "2027-06-22" }, 4000, hoje)
    ).toBeNull();
  });

  it("prazo vencido não tem ritmo", () => {
    expect(
      calcularRitmoMeta({ valorObjetivo: 1000, valorAtual: 100, dataLimite: "2026-12-01" }, 4000, hoje)
    ).toBeNull();
  });
});

describe("salarioMensalDasRecorrentes", () => {
  it("soma só entradas ativas marcadas como salário", () => {
    const salario = salarioMensalDasRecorrentes([
      { ativa: true, salario: true, tipoTransacao: "entrada", valor: 4000 },
      { ativa: true, salario: true, tipoTransacao: "entrada", valor: "500" },
      { ativa: false, salario: true, tipoTransacao: "entrada", valor: 9999 },
      { ativa: true, salario: false, tipoTransacao: "entrada", valor: 9999 },
      { ativa: true, salario: true, tipoTransacao: "saida", valor: 9999 },
    ]);
    expect(salario).toBe(4500);
  });
});

import { calcularStatusMeta } from "./ritmoMeta";

describe("calcularStatusMeta", () => {
  const hoje = new Date(2026, 11, 28); // 28/dez/2026

  it("marca atrasado quando o guardado está atrás do esperado", () => {
    const s = calcularStatusMeta(
      { valorObjetivo: 6000, valorAtual: 1200, criadoEm: "2026-10-22T10:00:00", dataLimite: "2027-06-22" },
      hoje
    );
    expect(s.esperadoPercentual).toBeCloseTo(27.6, 1);
    expect(s.status).toBe("atrasado");
    expect(s.dataProjetada.getFullYear()).toBe(2027);
    expect(s.mesesDiferenca).toBeGreaterThan(0);
  });

  it("marca adiantado quando o guardado passou do esperado", () => {
    const s = calcularStatusMeta(
      { valorObjetivo: 12000, valorAtual: 3400, criadoEm: "2026-09-28T10:00:00", dataLimite: "2027-12-22" },
      hoje
    );
    expect(s.status).toBe("adiantado");
    expect(s.mesesDiferenca).toBeLessThan(0);
  });

  it("sem criadoEm não inventa status", () => {
    expect(
      calcularStatusMeta({ valorObjetivo: 1000, valorAtual: 100, dataLimite: "2027-06-22" }, hoje)
    ).toBeNull();
  });
});
