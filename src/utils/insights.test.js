import { normalizeDraft, normalizeInsights } from "./insights";

describe("normalizeDraft", () => {
  it("lê o rascunho em PT-BR", () => {
    const draft = normalizeDraft({
      draft: {
        tipo: "saida",
        valor: 50,
        descricao: "Mercado",
        categoria: "alimentacao",
        data: "2026-12-15",
      },
    });
    expect(draft).toMatchObject({
      tipo: "saida",
      valor: 50,
      descricao: "Mercado",
      categoria: "alimentacao",
      data: "2026-12-15",
      salvo: false,
    });
  });

  it("aceita payload plano em inglês e marca como salvo quando há id", () => {
    const draft = normalizeDraft({
      id: 7,
      type: "income",
      amount: "300.50",
      description: "Freela",
      category: "freelance",
      date: "2026-12-10",
    });
    expect(draft.tipo).toBe("entrada");
    expect(draft.valor).toBe(300.5);
    expect(draft.salvo).toBe(true);
  });

  it("retorna null para payload inválido", () => {
    expect(normalizeDraft(null)).toBeNull();
    expect(normalizeDraft("gastei 50")).toBeNull();
  });
});

describe("normalizeInsights", () => {
  it("normaliza totais, categorias, orçamentos e pode-gastar", () => {
    const insights = normalizeInsights({
      mes: "2026-12",
      totalEntradas: 5000,
      totalSaidas: 3200,
      podeGastar: 900,
      categorias: [
        { categoria: "transporte", total: 400 },
        { categoria: "alimentacao", total: 1200 },
      ],
      orcamentos: [
        { categoria: "alimentacao", limite: 1000, gasto: 1200, status: "exceeded" },
        { categoria: "lazer", limite: 500, gasto: 450 },
        { categoria: "saude", limite: 300, gasto: 100, status: "ok" },
      ],
      comparativo: { entradasPercentual: 5, saidasPercentual: -10 },
    });

    expect(insights.saldo).toBe(1800);
    expect(insights.podeGastar).toBe(900);
    // ordena da maior para a menor e calcula a participação
    expect(insights.categorias[0].categoria).toBe("alimentacao");
    expect(insights.categorias[0].percentual).toBeCloseTo(75);
    expect(insights.orcamentos.map((o) => o.status)).toEqual([
      "exceeded",
      "warning",
      "ok",
    ]);
    expect(insights.comparativo.saidasPercentual).toBe(-10);
  });

  it("aceita categorias como objeto e campos em inglês", () => {
    const insights = normalizeInsights({
      totalIncome: 1000,
      totalExpenses: 250,
      safeToSpend: 750,
      categoryBreakdown: { alimentacao: 200, transporte: 50 },
    });
    expect(insights.saldo).toBe(750);
    expect(insights.podeGastar).toBe(750);
    expect(insights.categorias).toHaveLength(2);
  });

  it("retorna null para payload inválido", () => {
    expect(normalizeInsights(undefined)).toBeNull();
  });
});
