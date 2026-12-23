// Destino depois do login/cadastro: volta para a página que a pessoa
// tentou abrir antes de ser mandada para /login (state.from do
// ProtectedRoutes), sem aceitar URLs externas nem as próprias telas de auth.
const ROTAS_AUTH = new Set(["/login", "/cadastro", "/esqueci-senha"]);

// Ao sair, a pessoa volta para a landing page (tela de venda), não
// para a tela de login.
export const DESTINO_POS_LOGOUT = "/";

export function destinoPosLogin(state, search = "") {
  const next = new URLSearchParams(search).get("next");
  const from = state?.from || next;
  const pathname = (typeof from === "string" ? from : from?.pathname)?.split("?")[0];
  if (!pathname || !pathname.startsWith("/") || pathname.startsWith("//")) return "/dashboard";
  if (ROTAS_AUTH.has(pathname) || pathname === "/" || pathname === "/home") return "/dashboard";
  if (typeof from === "string") return from;
  return pathname + (from?.search || "");
}
