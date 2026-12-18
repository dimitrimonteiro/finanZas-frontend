// Política de senha do FinanZas (espelha a do Firebase Auth):
// mínimo 10 caracteres, com maiúscula, minúscula e número.
export const REQUISITOS_SENHA = [
  { id: "tamanho", rotulo: "Pelo menos 10 caracteres", ok: (s) => s.length >= 10 },
  { id: "maiuscula", rotulo: "Uma letra maiúscula", ok: (s) => /[A-Z]/.test(s) },
  { id: "minuscula", rotulo: "Uma letra minúscula", ok: (s) => /[a-z]/.test(s) },
  { id: "numero", rotulo: "Um número", ok: (s) => /\d/.test(s) },
];
export const senhaValida = (s = "") => REQUISITOS_SENHA.every((r) => r.ok(s));
export const MENSAGEM_POLITICA_SENHA =
  "Use no mínimo 10 caracteres, com maiúscula, minúscula e número.";
