// Planos do FinanZas — fonte única de preços e do comparativo.
// Grátis: lançamento básico. Pro: recursos avançados (gating ativo).
// Pro: R$ 9,90/mês ou R$ 79,90/ano (equivale a ~R$ 6,66/mês).

export const PRECO_PRO_MENSAL = 9.9;
export const PRECO_PRO_ANUAL = 79.9;

export const PERIODOS = {
  mensal: {
    id: "mensal",
    rotulo: "Mensal",
    preco: PRECO_PRO_MENSAL,
    precoTexto: "R$ 9,90",
    sufixo: "/mês",
    detalhe: "cobrado todo mês, cancele quando quiser",
  },
  anual: {
    id: "anual",
    rotulo: "Anual",
    preco: PRECO_PRO_ANUAL,
    precoTexto: "R$ 79,90",
    sufixo: "/ano",
    detalhe: "equivale a R$ 6,66/mês — economize 33%",
  },
};

// Comparativo Grátis vs Pro exibido na landing e na tela de assinatura.
export const COMPARATIVO = [
  { recurso: "Lançamento básico de entradas e saídas", gratis: true, pro: true },
  { recurso: "Dashboard customizável (arrastar, redimensionar e esconder widgets)", gratis: false, pro: true },
  { recurso: "Modo casal / espaço compartilhado", gratis: false, pro: true },
  { recurso: "Alertas proativos (fatura, orçamento, recorrências)", gratis: false, pro: true },
  { recurso: "Importação OFX/PDF de extrato e fatura", gratis: false, pro: true },
  { recurso: "Projeção dos próximos meses", gratis: false, pro: true },
  { recurso: "Cartões, faturas e parcelas", gratis: false, pro: true },
  { recurso: "Relatório mensal em PDF", gratis: false, pro: true },
];

const STATUS_PRO_ATIVO = ["ativa", "ativo", "active", "trialing", "em_dia", "paga", "paid"];

// Normaliza a resposta de GET /api/assinatura tolerando variações de
// nome de campo do backend. Sem resposta válida, assume Grátis.
export function normalizarAssinatura(dados) {
  if (!dados || typeof dados !== "object") {
    return { plano: "gratis", pro: false, vitalicio: false, status: null, periodo: null, renovaEm: null, cancelada: false };
  }
  const planoBruto = String(
    dados.planoEfetivo || dados.plano || dados.plan || dados.tipo || ""
  ).toLowerCase();
  const status = dados.status ? String(dados.status).toLowerCase() : null;
  const cancelada =
    status === "cancelada" || status === "cancelado" || status === "canceled" ||
    status === "cancelled" || dados.cancelada === true || dados.cancelAtPeriodEnd === true;
  const vitalicio =
    dados.vitalicio === true || dados.vitalício === true || dados.lifetime === true;
  const pro =
    vitalicio ||
    dados.proLiberado === true ||
    (planoBruto === "pro" &&
      (status === null || STATUS_PRO_ATIVO.includes(status) || cancelada));
  const periodoBruto = String(dados.periodo || dados.period || dados.ciclo || "").toLowerCase();
  const periodo =
    periodoBruto.startsWith("anual") || periodoBruto === "annual" || periodoBruto === "yearly"
      ? "anual"
      : periodoBruto.startsWith("mensal") || periodoBruto === "monthly"
        ? "mensal"
        : null;
  const renovaEm =
    dados.renovaEm || dados.proximoVencimento || dados.proximaCobranca ||
    dados.expiraEm || dados.validoAte || dados.currentPeriodEnd || dados.fimPeriodoAtual || null;
  return {
    plano: pro ? "pro" : "gratis",
    pro,
    vitalicio,
    status: vitalicio ? "ativa" : status,
    periodo: vitalicio ? null : periodo,
    renovaEm: vitalicio ? null : renovaEm,
    cancelada: vitalicio ? false : cancelada,
  };
}

// Extrai a URL de checkout da resposta de POST /api/assinatura/checkout.
export function extrairUrlCheckout(dados) {
  if (!dados || typeof dados !== "object") return null;
  const url = dados.url || dados.checkoutUrl || dados.initPoint || dados.init_point || dados.link;
  return typeof url === "string" && /^https?:\/\//.test(url) ? url : null;
}

export function formatarDataAssinatura(iso) {
  if (!iso) return null;
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return null;
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}
