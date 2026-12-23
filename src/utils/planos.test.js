import {
  COMPARATIVO,
  PERIODOS,
  extrairUrlCheckout,
  formatarDataAssinatura,
  normalizarAssinatura,
} from "./planos";

describe("preços do Pro", () => {
  it("mensal R$ 9,90 e anual R$ 79,90", () => {
    expect(PERIODOS.mensal.precoTexto).toBe("R$ 9,90");
    expect(PERIODOS.mensal.sufixo).toBe("/mês");
    expect(PERIODOS.anual.precoTexto).toBe("R$ 79,90");
    expect(PERIODOS.anual.sufixo).toBe("/ano");
    expect(PERIODOS.anual.preco).toBeLessThan(PERIODOS.mensal.preco * 12);
  });

  it("comparativo: lançamento básico no grátis, avançados só no Pro", () => {
    const basico = COMPARATIVO.find((c) => /lançamento básico/i.test(c.recurso));
    expect(basico).toEqual(expect.objectContaining({ gratis: true, pro: true }));
    ["dashboard customizável", "casal", "alertas", "OFX/PDF", "projeção", "cartões", "relatório mensal"].forEach(
      (termo) => {
        const item = COMPARATIVO.find((c) => c.recurso.toLowerCase().includes(termo.toLowerCase()));
        expect(item).toEqual(expect.objectContaining({ gratis: false, pro: true }));
      }
    );
  });
});

describe("normalizarAssinatura", () => {
  it("sem dados ou plano grátis vira grátis", () => {
    expect(normalizarAssinatura(null).pro).toBe(false);
    expect(normalizarAssinatura({ plano: "gratis" }).plano).toBe("gratis");
    expect(normalizarAssinatura({}).pro).toBe(false);
  });

  it("pro ativa com período e renovação", () => {
    const a = normalizarAssinatura({
      plano: "pro", status: "ativa", periodo: "anual", proximoVencimento: "2027-12-22",
    });
    expect(a).toEqual(expect.objectContaining({ pro: true, periodo: "anual", cancelada: false }));
    expect(a.renovaEm).toBe("2027-12-22");
  });

  it("pro cancelada continua pro até o fim do período", () => {
    const a = normalizarAssinatura({ plano: "pro", status: "cancelada", periodo: "mensal" });
    expect(a.pro).toBe(true);
    expect(a.cancelada).toBe(true);
  });

  it("status inadimplente/expirado não conta como pro", () => {
    expect(normalizarAssinatura({ plano: "pro", status: "expirada" }).pro).toBe(false);
  });
});

describe("extrairUrlCheckout", () => {
  it("aceita url/checkoutUrl/initPoint e rejeita resto", () => {
    expect(extrairUrlCheckout({ url: "https://pay.exemplo/x" })).toBe("https://pay.exemplo/x");
    expect(extrairUrlCheckout({ checkoutUrl: "https://pay.exemplo/y" })).toBe("https://pay.exemplo/y");
    expect(extrairUrlCheckout({ initPoint: "https://pay.exemplo/z" })).toBe("https://pay.exemplo/z");
    expect(extrairUrlCheckout({ url: "javascript:alert(1)" })).toBeNull();
    expect(extrairUrlCheckout(null)).toBeNull();
  });
});

describe("formatarDataAssinatura", () => {
  it("formata ISO e tolera inválido", () => {
    expect(formatarDataAssinatura("2027-01-22T12:00:00")).toBe("22/01/2027");
    expect(formatarDataAssinatura("lixo")).toBeNull();
    expect(formatarDataAssinatura(null)).toBeNull();
  });
});

describe("gating efetivo", () => {
  it("allowlist/proLiberado conta como pro mesmo sem assinatura paga", () => {
    expect(normalizarAssinatura({ plano: "GRATIS", planoEfetivo: "PRO", proLiberado: true }).pro).toBe(true);
    expect(normalizarAssinatura({ plano: "GRATIS", planoEfetivo: "GRATIS", proLiberado: false }).pro).toBe(false);
  });
});

describe("pro vitalício", () => {
  it("vitalicio é pro para sempre, sem período/renovação/cancelamento", () => {
    const a = normalizarAssinatura({ plano: "PRO", planoEfetivo: "PRO", vitalicio: true, periodo: "MENSAL", fimPeriodoAtual: "2027-02-01" });
    expect(a).toEqual(expect.objectContaining({ pro: true, vitalicio: true, periodo: null, renovaEm: null, cancelada: false }));
  });
});
