// Alertas proativos (GET /api/alertas): tipos, preferências por usuário no
// localStorage e normalização do payload do backend para o sininho.
// As preferências são só do cliente — desligar um tipo esconde os alertas
// daquele tipo (e o badge), sem apagar o estado de "lido".

export const TIPOS_ALERTA = [
  {
    id: "FATURA_CARTAO",
    label: "Fatura de cartão vencendo",
    descricao: "Avisa quando a fatura de um cartão vence nos próximos 7 dias.",
  },
  {
    id: "CONTA_FUTURA",
    label: "Contas e saídas próximas",
    descricao: "Avisa das saídas futuras dos próximos 7 dias.",
  },
  {
    id: "ORCAMENTO",
    label: "Orçamento perto do limite",
    descricao: "Avisa ao atingir 80% e 100% do orçamento do mês.",
  },
  {
    id: "RESUMO_SEMANAL",
    label: "Resumo semanal",
    descricao: "Entradas e saídas dos últimos 7 dias, uma vez por dia.",
  },
];

// Evento disparado ao mudar as preferências, para o sininho (montado duas
// vezes no layout: desktop e mobile) e a tela de Configurações ficarem em
// sincronia sem recarregar a página.
export const EVENTO_PREFERENCIAS_ALERTAS = "finanzas:alertas-preferencias";

export const preferenciasPadrao = () =>
  Object.fromEntries(TIPOS_ALERTA.map((t) => [t.id, true]));

export const chavePreferencias = (uid) =>
  uid ? `finanzas_alertas_prefs_${uid}` : null;

// Aceita o objeto salvo (ou o JSON cru) e completa tipos faltantes com o
// padrão ligado; tipos desconhecidos são descartados.
export function normalizarPreferencias(salvo) {
  let objeto = salvo;
  if (typeof salvo === "string") {
    try {
      objeto = JSON.parse(salvo);
    } catch {
      objeto = null;
    }
  }
  const prefs = preferenciasPadrao();
  if (objeto && typeof objeto === "object") {
    TIPOS_ALERTA.forEach(({ id }) => {
      if (typeof objeto[id] === "boolean") prefs[id] = objeto[id];
    });
  }
  return prefs;
}

export function lerPreferencias(uid, storage = window.localStorage) {
  const chave = chavePreferencias(uid);
  if (!chave) return preferenciasPadrao();
  try {
    return normalizarPreferencias(storage.getItem(chave));
  } catch {
    return preferenciasPadrao();
  }
}

export function salvarPreferencias(uid, prefs, storage = window.localStorage) {
  const normalizadas = normalizarPreferencias(prefs);
  const chave = chavePreferencias(uid);
  if (chave) {
    try {
      storage.setItem(chave, JSON.stringify(normalizadas));
    } catch {
      // localStorage indisponível (modo privado etc.): vale só na sessão.
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(EVENTO_PREFERENCIAS_ALERTAS, { detail: { uid } })
    );
  }
  return normalizadas;
}

// Backend: { id, tipo, gravidade, titulo, mensagem, valor, data,
// diasRestantes, percentual, rota }. O sininho usa `tipo` como gravidade
// (danger/warning/info), então o tipo do alerta vai em `tipoAlerta`.
export function normalizarAlerta(alerta) {
  if (!alerta || !alerta.id) return null;
  return {
    id: alerta.id,
    tipoAlerta: alerta.tipo,
    tipo: ["danger", "warning", "info", "success"].includes(alerta.gravidade)
      ? alerta.gravidade
      : "info",
    titulo: alerta.titulo || "Alerta",
    mensagem: alerta.mensagem || "",
    valor: alerta.valor ?? null,
    data: alerta.data ?? null,
    diasRestantes: alerta.diasRestantes ?? null,
    percentual: alerta.percentual ?? null,
    rota: alerta.rota || null,
  };
}

export function normalizarAlertas(payload) {
  const lista = Array.isArray(payload) ? payload : payload?.alertas;
  if (!Array.isArray(lista)) return [];
  return lista.map(normalizarAlerta).filter(Boolean);
}

// Tipos desconhecidos (backend mais novo que o frontend) passam: melhor
// mostrar um alerta novo do que escondê-lo por falta de preferência.
export function filtrarAlertas(alertas, prefs) {
  const normalizadas = normalizarPreferencias(prefs);
  return alertas.filter(
    (a) => !(a.tipoAlerta in normalizadas) || normalizadas[a.tipoAlerta]
  );
}
