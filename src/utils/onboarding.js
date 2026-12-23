// Onboarding guiado do usuário novo: salário -> primeiro gasto -> meta ->
// cartão/importação, um passo por vez, com progresso e opção de pular.
// Aparece no dashboard vazio e continua até concluir ou dispensar (o
// progresso fica no localStorage, por usuário, então criar o salário no
// passo 1 não faz o guia sumir no meio do caminho).
export const PASSOS_GUIADOS = [
  {
    id: "salario",
    titulo: "Quanto você recebe por mês?",
    texto: "Seu salário (ou renda principal). É a base para saber quanto pode gastar sem estourar o mês.",
  },
  {
    id: "gasto",
    titulo: "Qual foi seu último gasto?",
    texto: "Um gasto recente, do jeito que lembrar. O dashboard já ganha vida com ele.",
  },
  {
    id: "meta",
    titulo: "Crie sua primeira meta",
    texto: "Reserva de emergência, viagem ou outro objetivo: defina o valor e acompanhe os aportes.",
  },
  {
    id: "cartao-importacao",
    titulo: "Cartão ou extrato?",
    texto: "Adicione um cartão para acompanhar fatura e parcelas, ou importe seu extrato OFX/PDF de uma vez.",
    pro: true,
  },
];

export function chaveOnboarding(uid) {
  return `finanzas-onboarding-dispensado-${uid || "anonimo"}`;
}

export function chaveProgressoOnboarding(uid) {
  return `finanzas-onboarding-progresso-${uid || "anonimo"}`;
}

// Progresso salvo: { passo: índice atual, feitos: [ids concluídos] }.
// Qualquer coisa fora do formato volta para o começo, sem quebrar a tela.
export function normalizarProgresso(bruto) {
  let dados = bruto;
  if (typeof bruto === "string") {
    try { dados = JSON.parse(bruto); } catch (e) { dados = null; }
  }
  if (!dados || typeof dados !== "object") return { passo: 0, feitos: [] };
  const ids = PASSOS_GUIADOS.map((p) => p.id);
  const passo = Math.min(Math.max(Number(dados.passo) || 0, 0), PASSOS_GUIADOS.length - 1);
  const feitos = Array.isArray(dados.feitos) ? dados.feitos.filter((id) => ids.includes(id)) : [];
  return { passo, feitos: [...new Set(feitos)] };
}

export function deveMostrarOnboarding({ entradas, saidas, dispensado, iniciado }) {
  if (dispensado) return false;
  if (iniciado) return true;
  return (entradas?.length || 0) === 0 && (saidas?.length || 0) === 0;
}

// "1.234,56" / "1234.56" / "2500" -> número; inválido ou <= 0 -> null.
export function parseValorOnboarding(bruto) {
  if (bruto === null || bruto === undefined) return null;
  const texto = String(bruto).trim().replace(/[R$\s]/g, "");
  if (!texto) return null;
  const normalizado = texto.includes(",")
    ? texto.replace(/\./g, "").replace(",", ".")
    : texto;
  const valor = Number(normalizado);
  return Number.isFinite(valor) && valor > 0 ? Math.round(valor * 100) / 100 : null;
}
