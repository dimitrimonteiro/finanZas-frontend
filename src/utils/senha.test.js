import { senhaValida, REQUISITOS_SENHA } from "./senha";
test("aceita senha dentro da política", () => {
  expect(senhaValida("Finanzas2026")).toBe(true);
});
test("rejeita curta, sem maiúscula, sem minúscula e sem número", () => {
  expect(senhaValida("Fin2026")).toBe(false);
  expect(senhaValida("finanzas2026")).toBe(false);
  expect(senhaValida("FINANZAS2026")).toBe(false);
  expect(senhaValida("FinanzasSenha")).toBe(false);
});
test("requisitos individuais", () => {
  const ok = Object.fromEntries(REQUISITOS_SENHA.map((r) => [r.id, r.ok("abc")]));
  expect(ok).toEqual({ tamanho: false, maiuscula: false, minuscula: true, numero: false });
});
