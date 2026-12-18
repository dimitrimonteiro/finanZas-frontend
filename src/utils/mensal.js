import { parseLocalDate } from "./dates";

// Série dos últimos N meses (entradas x saídas) para os gráficos do
// dashboard e dos relatórios. Nomes de mês em pt-BR (jan, fev, ...)
// via Intl, sem depender de locale do date-fns.
const nomeMes = (data) =>
  new Intl.DateTimeFormat("pt-BR", { month: "short" })
    .format(data)
    .replace(/\.$/, "");

const chaveMes = (data) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;

export function processarDadosMensais(allEntradas, allSaidas, meses = 6, referencia = new Date()) {
  const chaves = [];
  const agregados = {};

  for (let i = meses - 1; i >= 0; i--) {
    const mesData = new Date(referencia.getFullYear(), referencia.getMonth() - i, 1);
    const mesChave = chaveMes(mesData);
    chaves.push(mesChave);
    agregados[mesChave] = { mes: nomeMes(mesData), entrada: 0, saida: 0 };
  }

  const somar = (registros, campo) => {
    (registros || []).forEach((r) => {
      const mesChave = chaveMes(parseLocalDate(r.data));
      if (agregados[mesChave]) agregados[mesChave][campo] += Number(r.valor) || 0;
    });
  };
  somar(allEntradas, "entrada");
  somar(allSaidas, "saida");

  return chaves.map((c) => agregados[c]);
}
