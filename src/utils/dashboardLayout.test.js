import { layoutPadrao, mover, normalizarLayout, spanDoWidget } from "./dashboardLayout";
test("layout padrao tem todos widgets visiveis", () => {
  expect(layoutPadrao()).toHaveLength(11);
  expect(layoutPadrao().every(w => w.visible)).toBe(true);
});
test("normaliza removendo desconhecidos e completando faltantes", () => {
  const l = normalizarLayout(JSON.stringify([{ id: "saldo", visible: false, size: "wide" }, { id: "x" }, { id: "saldo" }]));
  expect(l[0]).toEqual({ id: "saldo", visible: false, size: "wide" });
  expect(l).toHaveLength(11);
});
test("move widget", () => {
  expect(mover(layoutPadrao(), "saldo", "lancamento")[0].id).toBe("saldo");
});
test("span por tamanho", () => {
  expect(spanDoWidget("saldo", "wide")).toBe(6);
  expect(spanDoWidget("distribuicao", "compact")).toBe(3);
});
