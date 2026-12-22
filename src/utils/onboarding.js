// Primeiros passos do usuário novo: aparece só no dashboard vazio
// (sem entradas nem saídas) e some de vez quando a pessoa dispensa.
export const PASSOS_ONBOARDING = [
  {
    titulo: "Importe seu extrato",
    texto: "Traga um arquivo OFX ou o PDF da fatura/extrato e revise os lançamentos antes de salvar.",
    links: [{ rotulo: "Importar OFX/PDF", rota: "/configuracoes" }],
  },
  {
    titulo: "Cadastre entrada e saída",
    texto: "Prefere começar na mão? Registre seu salário e um gasto para o dashboard ganhar vida.",
    links: [
      { rotulo: "Nova entrada", rota: "/entradas" },
      { rotulo: "Nova saída", rota: "/saidas" },
    ],
  },
  {
    titulo: "Adicione um cartão",
    texto: "Acompanhe fatura, limite e parcelas — elas entram sozinhas na projeção dos próximos meses.",
    links: [{ rotulo: "Cadastrar cartão", rota: "/cartoes" }],
  },
  {
    titulo: "Crie uma meta",
    texto: "Reserva de emergência, viagem ou outro objetivo: defina o valor e acompanhe os aportes.",
    links: [{ rotulo: "Criar meta", rota: "/metas" }],
  },
];

export function chaveOnboarding(uid) {
  return `finanzas-onboarding-dispensado-${uid || "anonimo"}`;
}

export function deveMostrarOnboarding({ entradas, saidas, dispensado }) {
  if (dispensado) return false;
  return (entradas?.length || 0) === 0 && (saidas?.length || 0) === 0;
}
