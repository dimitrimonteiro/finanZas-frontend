import { gerarRelatorioMensalPdf, moeda, nomeMes, pct } from "./relatorioPdf";
jest.mock("jspdf", () => jest.fn());
jest.mock("jspdf-autotable", () => ({}));
it("formata valores do relatório", () => {
  expect(moeda(1234.5)).toMatch(/1\.234,50/);
  expect(pct(null)).toBe("—");
  expect(nomeMes("2026-12")).toMatch(/dezembro de 2026/i);
});
it("gera PDF com categorias metas cartões projeção e comparativo", () => {
  const doc = { setFillColor: jest.fn(), rect: jest.fn(), roundedRect: jest.fn(), setTextColor: jest.fn(), setFont: jest.fn(), setFontSize: jest.fn(), text: jest.fn(), addPage: jest.fn(), autoTable: jest.fn(function(){ this.lastAutoTable = { finalY: 100 }; }), lastAutoTable: { finalY: 100 }, getNumberOfPages: () => 1, setPage: jest.fn(), save: jest.fn() };
  gerarRelatorioMensalPdf({ mes: "2026-12", resumo: { totalEntradas: 5000, totalSaidas: 3000, saldo: 2000, podeGastar: 1000, gastosPorCategoria: [{ categoria: "moradia", total: 1500, percentual: 50 }], comparativoMesAnterior: { totalEntradas: 4500, totalSaidas: 3200, saldo: 1300, variacaoEntradasPercentual: 11.1, variacaoSaidasPercentual: -6.25, variacaoSaldo: 700 } }, metas: [{ nome: "Reserva", percentual: 40, atual: 4000, objetivo: 10000, aportesMes: 500 }], cartoes: [{ nome: "Nubank", faturaMes: 800, parcelasFuturas: 1600, quantidadeParcelasFuturas: 2, limiteDisponivel: 3400 }], projecao: { meses: [{ mes: "2027-01", totalEntradas: 5000, totalSaidas: 3500, saldoAcumulado: 3500 }] } }, doc);
  expect(doc.autoTable).toHaveBeenCalledTimes(4);
  expect(doc.save).toHaveBeenCalledWith("finanzas-relatorio-2026-12.pdf");
});
