// Tradução dos códigos de erro do Firebase Auth para mensagens em PT-BR.
// Retorna null quando o erro não deve virar toast (ex.: usuário fechou o
// popup do Google de propósito — não é uma falha).

const MENSAGENS = {
  "auth/invalid-credential": "E-mail ou senha incorretos. Confira e tente de novo.",
  "auth/wrong-password": "E-mail ou senha incorretos. Confira e tente de novo.",
  "auth/user-not-found": "E-mail ou senha incorretos. Confira e tente de novo.",
  "auth/invalid-email": "E-mail inválido. Confira o endereço digitado.",
  "auth/email-already-in-use":
    "Este e-mail já tem conta. Faça login ou use “Esqueci minha senha”.",
  "auth/weak-password": "Senha fraca demais. Use no mínimo 10 caracteres, com maiúscula, minúscula e número.",
  "auth/too-many-requests":
    "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.",
  "auth/network-request-failed":
    "Sem conexão com o servidor de login. Verifique sua internet e tente de novo.",
  "auth/user-disabled": "Esta conta foi desativada. Fale com o suporte.",
  "auth/account-exists-with-different-credential":
    "Já existe uma conta com este e-mail usando outro método de login.",
  "auth/popup-blocked":
    "O navegador bloqueou a janela do Google. Permita popups para este site e tente de novo.",
  "auth/requires-recent-login":
    "Por segurança, faça login de novo para concluir esta alteração.",
};

const SILENCIOSOS = new Set([
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
]);

export function mensagemErroAuth(error, padrao = "Algo deu errado. Tente de novo em instantes.") {
  const codigo = error?.code;
  if (SILENCIOSOS.has(codigo)) return null;
  return MENSAGENS[codigo] || padrao;
}
