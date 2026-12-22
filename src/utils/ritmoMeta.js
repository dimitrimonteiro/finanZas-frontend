import { parseLocalDate } from "./dates";

// Ritmo de economia de uma meta: quanto falta guardar e quanto isso
// significa por mês, por semana e por dia até a data limite.
// Se o salário mensal for conhecido, também devolve quanto o ritmo
// mensal representa dele — "R$ 800/mês" é abstrato, "20% do salário"
// a pessoa sente na hora se cabe no bolso.
//
// Retorna null quando não há ritmo para mostrar (meta atingida ou
// prazo vencido); nesses casos a tela já mostra o estado da meta.
export function calcularRitmoMeta(meta, salarioMensal, hoje = new Date()) {
  const objetivo = Number(meta?.valorObjetivo) || 0;
  const atual = Number(meta?.valorAtual) || 0;
  const falta = objetivo - atual;
  if (falta <= 0) return null;

  const limite = parseLocalDate(meta?.dataLimite);
  if (!limite || Number.isNaN(limite.getTime())) return null;

  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const diasRestantes = Math.ceil((limite - inicioHoje) / (1000 * 60 * 60 * 24));
  if (diasRestantes <= 0) return null;

  const porDia = falta / diasRestantes;
  const porSemana = porDia * 7;
  // Mês médio de 30,44 dias (365,25 / 12), para o ritmo mensal bater
  // com o diário em prazos curtos e longos.
  const porMes = porDia * (365.25 / 12);

  const salario = Number(salarioMensal) || 0;
  const percentualSalario = salario > 0 ? (porMes / salario) * 100 : null;

  return { falta, diasRestantes, porDia, porSemana, porMes, percentualSalario };
}

// Salário mensal do usuário a partir das recorrentes: soma das
// entradas recorrentes ativas marcadas como salário.
export function salarioMensalDasRecorrentes(recorrentes) {
  return (recorrentes || [])
    .filter((r) => r.ativa && r.salario && r.tipoTransacao === "entrada")
    .reduce((acc, r) => acc + (Number(r.valor) || 0), 0);
}
