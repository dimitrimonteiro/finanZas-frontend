export const WIDGETS = [
  { id: "lancamento", label: "Lançamento rápido", span: 12 },
  { id: "insights", label: "Insights", span: 12 },
  { id: "alertas", label: "Alertas de orçamento", span: 12 },
  { id: "entradas", label: "Total de Entradas", span: 3 },
  { id: "saidas", label: "Total de Saídas", span: 3 },
  { id: "saldo", label: "Saldo do Mês", span: 3 },
  { id: "taxa", label: "Taxa de Gastos", span: 3 },
  { id: "acoes", label: "Ações Rápidas", span: 12 },
  { id: "distribuicao", label: "Distribuição Financeira", span: 6 },
  { id: "evolucao", label: "Evolução Mensal", span: 6 },
  { id: "projecao", label: "Projeção dos próximos meses", span: 12 },
  { id: "transacoes", label: "Últimas Transações", span: 12 },
];
export const layoutPadrao = () => WIDGETS.map(w => ({ id: w.id, visible: true, size: "normal" }));
const SIZES = ["compact", "normal", "wide"];
export function normalizarLayout(raw) {
  let parsed = raw;
  if (typeof raw === "string") { try { parsed = JSON.parse(raw); } catch { parsed = null; } }
  if (!Array.isArray(parsed)) return layoutPadrao();
  const known = new Map(WIDGETS.map(w => [w.id, w]));
  const seen = new Set(); const result = [];
  for (const item of parsed) {
    if (!item || !known.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push({ id: item.id, visible: item.visible !== false, size: SIZES.includes(item.size) ? item.size : "normal" });
  }
  for (const w of WIDGETS) if (!seen.has(w.id)) result.push({ id: w.id, visible: true, size: "normal" });
  return result;
}
export function mover(layout, fromId, toId) {
  if (fromId === toId) return layout;
  const next = [...layout];
  const from = next.findIndex(i => i.id === fromId);
  const to = next.findIndex(i => i.id === toId);
  if (from < 0 || to < 0) return layout;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
export function spanDoWidget(id, size) {
  const base = WIDGETS.find(w => w.id === id)?.span || 12;
  if (size === "compact") return Math.max(3, base / 2);
  if (size === "wide") return Math.min(12, base * 2);
  return base;
}
