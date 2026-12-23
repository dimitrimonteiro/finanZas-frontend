import jsPDF from "jspdf";
import "jspdf-autotable";

export const moeda = (v) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(v || 0));
export const pct = (v) => v == null ? "—" : `${Number(v).toFixed(1).replace(".", ",")}%`;
export const nomeMes = (mes) => {
  const [ano, m] = String(mes || "").split("-").map(Number);
  if (!ano || !m) return "Relatório mensal";
  return new Date(ano, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
};

const ROXO = [124, 92, 255], PRETO = [17, 17, 22], CINZA = [110, 110, 125], FUNDO = [247, 247, 250], VERDE = [31, 157, 99], VERMELHO = [214, 69, 69];

export function gerarRelatorioMensalPdf(dados, doc = new jsPDF("p", "mm", "a4")) {
  const r = dados.resumo || {}, comp = r.comparativoMesAnterior || {};
  let y = 0;
  const novaPaginaSePreciso = (altura = 35) => { if (y + altura > 278) { doc.addPage(); y = 18; } };
  const titulo = (texto) => { novaPaginaSePreciso(18); doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...PRETO); doc.text(texto, 16, y); y += 7; };
  const tabela = (head, body) => {
    doc.autoTable({ startY: y, head: [head], body: body.length ? body : [["Sem dados no período"]], theme: "plain",
      headStyles: { fillColor: FUNDO, textColor: CINZA, fontSize: 8, fontStyle: "bold" },
      bodyStyles: { textColor: PRETO, fontSize: 9, cellPadding: 2.2 },
      alternateRowStyles: { fillColor: [252, 252, 255] }, margin: { left: 16, right: 16 } });
    y = doc.lastAutoTable.finalY + 10;
  };

  doc.setFillColor(...PRETO); doc.rect(0, 0, 210, 48, "F");
  doc.setFillColor(...ROXO); doc.roundedRect(16, 13, 12, 12, 3, 3, "F");
  doc.setTextColor(255,255,255); doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text("Z", 19.2, 21.5);
  doc.setFontSize(20); doc.text("FinanZas", 32, 22);
  doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(205,205,220);
  doc.text(`Relatório mensal · ${nomeMes(dados.mes)}`, 16, 38);
  y = 60;

  const cards = [["Entradas", moeda(r.totalEntradas), VERDE], ["Saídas", moeda(r.totalSaidas), VERMELHO], ["Saldo", moeda(r.saldo), ROXO], ["Pode gastar", moeda(r.podeGastar), PRETO]];
  cards.forEach(([label, valor, cor], i) => {
    const x = 16 + i * 45;
    doc.setFillColor(...FUNDO); doc.roundedRect(x, y, 42, 24, 3, 3, "F");
    doc.setFontSize(8); doc.setTextColor(...CINZA); doc.text(label.toUpperCase(), x + 4, y + 8);
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(...cor); doc.text(valor, x + 4, y + 18);
    doc.setFont("helvetica", "normal");
  });
  y += 36;

  titulo("Comparativo com o mês anterior");
  tabela(["", "Mês anterior", "Este mês", "Variação"], [
    ["Entradas", moeda(comp.totalEntradas), moeda(r.totalEntradas), pct(comp.variacaoEntradasPercentual)],
    ["Saídas", moeda(comp.totalSaidas), moeda(r.totalSaidas), pct(comp.variacaoSaidasPercentual)],
    ["Saldo", moeda(comp.saldo), moeda(r.saldo), moeda(comp.variacaoSaldo)],
  ]);

  titulo("Para onde foi o dinheiro");
  const cats = (r.gastosPorCategoria || []).slice(0, 8);
  if (!cats.length) { doc.setFontSize(9); doc.setTextColor(...CINZA); doc.text("Nenhuma saída registrada neste mês.", 16, y); y += 12; }
  cats.forEach((c) => {
    novaPaginaSePreciso(12);
    doc.setFontSize(9); doc.setTextColor(...PRETO); doc.text(String(c.categoria || "outros"), 16, y);
    doc.text(`${moeda(c.total)} · ${pct(c.percentual)}`, 194, y, { align: "right" });
    doc.setFillColor(232,232,240); doc.roundedRect(16, y + 2, 178, 2.4, 1.2, 1.2, "F");
    doc.setFillColor(...ROXO); doc.roundedRect(16, y + 2, Math.max(2, 178 * Math.min(100, Number(c.percentual || 0)) / 100), 2.4, 1.2, 1.2, "F");
    y += 10;
  });
  y += 4;

  titulo("Metas");
  tabela(["Meta", "Progresso", "Guardado", "Aportes no mês"], (dados.metas || []).map((m) => [m.nome, pct(m.percentual), `${moeda(m.atual)} de ${moeda(m.objetivo)}`, moeda(m.aportesMes)]));

  titulo("Cartões");
  tabela(["Cartão", "Fatura do mês", "Parcelas futuras", "Limite disponível"], (dados.cartoes || []).map((c) => [c.nome, moeda(c.faturaMes), `${moeda(c.parcelasFuturas)} (${c.quantidadeParcelasFuturas || 0})`, moeda(c.limiteDisponivel)]));

  titulo("Projeção dos próximos meses");
  tabela(["Mês", "Entradas", "Saídas", "Saldo acumulado"], (dados.projecao?.meses || []).map((m) => [nomeMes(m.mes), moeda(m.totalEntradas), moeda(m.totalSaidas), moeda(m.saldoAcumulado)]));

  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i); doc.setFontSize(8); doc.setTextColor(...CINZA);
    doc.text("FinanZas · seu dinheiro, sob controle", 16, 290);
    doc.text(`${i}/${paginas}`, 194, 290, { align: "right" });
  }
  doc.save(`finanzas-relatorio-${dados.mes || "mensal"}.pdf`);
  return doc;
}
