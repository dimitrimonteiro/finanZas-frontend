import {
  filtrarAlertas,
  lerPreferencias,
  normalizarAlertas,
  normalizarPreferencias,
  preferenciasPadrao,
  salvarPreferencias,
} from "./alertas";

const storageFake = () => {
  const dados = {};
  return {
    getItem: (k) => (k in dados ? dados[k] : null),
    setItem: (k, v) => {
      dados[k] = v;
    },
    dados,
  };
};

test("padrão liga todos os tipos", () => {
  expect(preferenciasPadrao()).toEqual({
    FATURA_CARTAO: true,
    CONTA_FUTURA: true,
    ORCAMENTO: true,
    RESUMO_SEMANAL: true,
  });
});

test("normaliza preferências completando faltantes e descartando desconhecidas", () => {
  expect(normalizarPreferencias({ ORCAMENTO: false, OUTRO: false })).toEqual({
    FATURA_CARTAO: true,
    CONTA_FUTURA: true,
    ORCAMENTO: false,
    RESUMO_SEMANAL: true,
  });
  expect(normalizarPreferencias("json quebrado")).toEqual(preferenciasPadrao());
  expect(normalizarPreferencias(null)).toEqual(preferenciasPadrao());
});

test("salva e lê preferências por usuário", () => {
  const storage = storageFake();
  salvarPreferencias("user-1", { ...preferenciasPadrao(), RESUMO_SEMANAL: false }, storage);
  expect(lerPreferencias("user-1", storage).RESUMO_SEMANAL).toBe(false);
  // Outro usuário no mesmo navegador não herda as preferências.
  expect(lerPreferencias("user-2", storage).RESUMO_SEMANAL).toBe(true);
  expect(lerPreferencias(null, storage)).toEqual(preferenciasPadrao());
});

test("normaliza payload do backend para o sininho", () => {
  const alertas = normalizarAlertas({
    dataReferencia: "2026-12-22",
    alertas: [
      {
        id: "fatura:3:2026-12-25",
        tipo: "FATURA_CARTAO",
        gravidade: "warning",
        titulo: "Fatura do cartão Nubank vence em 3 dias",
        mensagem: "A fatura de R$ 450,50 vence em 25/12 (faltam 3 dias).",
        valor: 450.5,
        data: "2026-12-25",
        diasRestantes: 3,
        percentual: null,
        rota: "/cartoes",
      },
      { semId: true },
    ],
  });
  expect(alertas).toHaveLength(1);
  expect(alertas[0].tipoAlerta).toBe("FATURA_CARTAO");
  expect(alertas[0].tipo).toBe("warning");
  expect(alertas[0].rota).toBe("/cartoes");
  expect(normalizarAlertas(null)).toEqual([]);
});

test("filtra tipos desligados e mantém tipos desconhecidos", () => {
  const alertas = [
    { id: "1", tipoAlerta: "ORCAMENTO" },
    { id: "2", tipoAlerta: "FATURA_CARTAO" },
    { id: "3", tipoAlerta: "TIPO_NOVO" },
  ];
  const prefs = { ...preferenciasPadrao(), ORCAMENTO: false };
  expect(filtrarAlertas(alertas, prefs).map((a) => a.id)).toEqual(["2", "3"]);
});
