import { processarDadosMensais } from "./mensal";

describe("processarDadosMensais", () => {
  const referencia = new Date(2026, 11, 15); // 15/dez/2026

  it("agrega os últimos 6 meses com nomes em pt-BR", () => {
    const dados = processarDadosMensais(
      [
        { data: "2026-12-05", valor: 1000 },
        { data: "2026-12-20", valor: "500.50" },
        { data: "2026-07-01", valor: 200 },
        { data: "2026-06-30", valor: 999 }, // fora da janela
      ],
      [{ data: "2026-11-10", valor: 300 }],
      6,
      referencia
    );
    expect(dados).toHaveLength(6);
    expect(dados[0].mes).toMatch(/jul/i);
    expect(dados[0].entrada).toBe(200);
    expect(dados[4].saida).toBe(300); // novembro
    expect(dados[5].mes).toMatch(/dez/i);
    expect(dados[5].entrada).toBeCloseTo(1500.5);
  });

  it("tolera listas vazias/nulas e valores inválidos", () => {
    const dados = processarDadosMensais(null, [{ data: "2026-12-01", valor: "abc" }], 6, referencia);
    expect(dados.every((d) => d.entrada === 0 && d.saida === 0)).toBe(true);
  });
});
