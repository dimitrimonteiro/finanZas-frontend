// Helpers da portabilidade CSV (GET /export/transacoes.csv e
// POST /import/transacoes). O formato é o mesmo nos dois sentidos:
// tipo,descricao,categoria,valor,data — uma linha por lançamento.

export const CSV_MAX_BYTES = 2 * 1024 * 1024; // mesmo limite do backend
export const CSV_FORMATO_EXEMPLO =
  "tipo,descricao,categoria,valor,data\nsaida,Mercado,alimentacao,250.00,2026-12-01";

// Valida o arquivo escolhido antes do upload. Retorna a mensagem de erro
// em PT-BR ou null quando o arquivo pode ser enviado.
export function validarArquivoCsv(arquivo) {
  if (!arquivo) return "Selecione um arquivo CSV para importar.";
  const nome = (arquivo.name || "").toLowerCase();
  const tipoOk =
    nome.endsWith(".csv") ||
    arquivo.type === "text/csv" ||
    arquivo.type === "application/vnd.ms-excel";
  if (!tipoOk) return "O arquivo precisa ser um CSV (.csv).";
  if (arquivo.size === 0) return "O arquivo está vazio.";
  if (arquivo.size > CSV_MAX_BYTES) return "Arquivo maior que 2 MB. Divida em partes menores.";
  return null;
}

// Normaliza a resposta do POST /import/transacoes:
// { importadas, ignoradas, erros: [{ linha, motivo }] }
export function resumirImportacao(data) {
  const errosBrutos = Array.isArray(data?.erros) ? data.erros : [];
  const erros = errosBrutos.map((e) => ({
    linha: e?.linha ?? e?.line ?? null,
    motivo: e?.motivo || e?.message || e?.erro || "Linha inválida",
  }));
  const importadas = Number(data?.importadas) || 0;
  const ignoradas = Number(data?.ignoradas) || erros.length;
  return { importadas, ignoradas, erros };
}

export function textoResumoImportacao({ importadas, ignoradas }) {
  const imp =
    importadas === 1 ? "1 lançamento importado" : `${importadas} lançamentos importados`;
  if (!ignoradas) return `${imp}.`;
  const ign = ignoradas === 1 ? "1 linha ignorada" : `${ignoradas} linhas ignoradas`;
  return `${imp}; ${ign} (veja os motivos abaixo).`;
}
