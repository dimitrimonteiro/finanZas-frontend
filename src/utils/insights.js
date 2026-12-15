// Normalização das respostas de lançamento rápido e insights.
//
// O contrato com o backend é:
//   POST /lancamentos/rapido { text, confirm } -> rascunho (confirm=false)
//                                                 ou lançamento salvo (confirm=true)
//   GET  /insights/resumo?mes=YYYY-MM          -> totais, categorias,
//                                                 comparativo mensal, uso de
//                                                 orçamento e "pode gastar"
//
// Os nomes de campo aceitos abaixo cobrem as variações plausíveis do payload
// (PT-BR e EN) para a UI não quebrar se o backend nomear um campo de outro
// jeito; valores ausentes viram null/[] e a tela mostra só o que veio.

export const formatCurrency = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    Number(value) || 0
  );

const num = (...values) => {
  for (const v of values) {
    if (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))) {
      return Number(v);
    }
  }
  return null;
};

const str = (...values) => {
  for (const v of values) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
};

const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    // { alimentacao: 120, transporte: 45 } ou { alimentacao: { total: 120 } }
    return Object.entries(value).map(([categoria, v]) =>
      v && typeof v === "object" ? { categoria, ...v } : { categoria, total: v }
    );
  }
  return [];
};

export function normalizeDraft(data) {
  if (!data || typeof data !== "object") return null;
  const d = data.draft || data.rascunho || data.lancamento || data.transacao || data;
  const tipoBruto = str(d.tipo, d.type, d.kind);
  const tipo = tipoBruto
    ? /entrada|income|receita/i.test(tipoBruto)
      ? "entrada"
      : "saida"
    : null;
  return {
    id: d.id ?? data.id ?? null,
    tipo,
    valor: num(d.valor, d.amount, d.value, d.total),
    descricao: str(d.descricao, d.description, d.nome, d.texto),
    categoria: str(d.categoria, d.category),
    data: str(d.data, d.date),
    // true quando o backend já persistiu (resposta do confirm=true)
    salvo: Boolean(
      data.salvo ?? data.persisted ?? data.confirmado ?? d.salvo ?? d.persisted ?? d.id
    ),
  };
}

export function normalizeInsights(data) {
  if (!data || typeof data !== "object") return null;
  const totais = data.totais || data.totals || data;
  const totalEntradas = num(
    totais.totalEntradas, totais.entradas, totais.totalIncome, totais.income
  );
  const totalSaidas = num(
    totais.totalSaidas, totais.saidas, totais.totalExpenses, totais.expenses
  );
  const saldo = num(totais.saldo, totais.balance) ??
    (totalEntradas !== null && totalSaidas !== null ? totalEntradas - totalSaidas : null);

  const categorias = asArray(
    data.categorias || data.categoryBreakdown || data.breakdown ||
      data.porCategoria || data.gastosPorCategoria
  )
    .map((c) => ({
      categoria: str(c.categoria, c.category, c.nome, c.name) || "outros",
      total: num(c.total, c.valor, c.amount, c.value, c.gasto) ?? 0,
      percentual: num(c.percentual, c.percent, c.percentage, c.participacao),
    }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const somaCategorias = categorias.reduce((acc, c) => acc + c.total, 0);
  categorias.forEach((c) => {
    if (c.percentual === null && somaCategorias > 0) {
      c.percentual = (c.total / somaCategorias) * 100;
    }
  });

  const orcamentos = asArray(
    data.orcamentos || data.budgets || data.budgetUsage || data.usoOrcamento
  ).map((o) => {
    const limite = num(o.limite, o.limit, o.orcamento);
    const gasto = num(o.gasto, o.used, o.total, o.valor) ?? 0;
    const percentual = num(o.percentual, o.percent, o.percentage, o.uso) ??
      (limite > 0 ? (gasto / limite) * 100 : null);
    const statusBruto = str(o.status, o.situacao, o.nivel);
    const status = statusBruto
      ? /exceed|estour|acima|vermelho/i.test(statusBruto)
        ? "exceeded"
        : /warn|atenc|perto|amarelo/i.test(statusBruto)
          ? "warning"
          : "ok"
      : percentual !== null && percentual >= 100
        ? "exceeded"
        : percentual !== null && percentual >= 80
          ? "warning"
          : "ok";
    return {
      categoria: str(o.categoria, o.category, o.nome, o.name) || "outros",
      limite,
      gasto,
      percentual,
      status,
    };
  });

  const comp = data.comparativo || data.mesAnterior || data.monthOverMonth || data.mom || {};
  const comparativo = {
    entradasPercentual: num(
      comp.entradasPercentual, comp.variacaoEntradas, comp.incomeChangePercent,
      comp.entradas?.percentual, comp.entradas?.variacao
    ),
    saidasPercentual: num(
      comp.saidasPercentual, comp.variacaoSaidas, comp.expensesChangePercent,
      comp.saidas?.percentual, comp.saidas?.variacao
    ),
  };

  return {
    mes: str(data.mes, data.month),
    totalEntradas,
    totalSaidas,
    saldo,
    podeGastar: num(
      data.podeGastar, data.safeToSpend, data.quantoPossoGastar,
      data.disponivel, totais.podeGastar, totais.safeToSpend
    ),
    categorias,
    orcamentos,
    comparativo,
  };
}

// Mensagem amigável para quando o recurso ainda não existe no servidor
// (ex.: frontend publicado antes do backend) ou a API está fora do ar.
export function mensagemErroApi(error, recurso) {
  const status = error?.response?.status;
  if (status === 404) {
    return `${recurso} ainda não está disponível no servidor. Tente de novo mais tarde.`;
  }
  if (status === 400) {
    return (
      error.response?.data?.mensagem ||
      error.response?.data?.message ||
      "Não consegui entender. Tente algo como “gastei 50 no mercado”."
    );
  }
  return "Não consegui falar com o servidor agora. Tente novamente em instantes.";
}
