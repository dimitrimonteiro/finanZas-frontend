// Destino depois do login/cadastro: volta para a página que a pessoa
// tentou abrir antes de ser mandada para /login (state.from do
// ProtectedRoutes), sem aceitar URLs externas nem as próprias telas de auth.
const ROTAS_AUTH = new Set(["/login", "/cadastro", "/esqueci-senha"]);

// Ao sair, a pessoa volta para a landing page (tela de venda), não
// para a tela de login.
export const DESTINO_POS_LOGOUT = "/";

export function destinoPosLogin(state) {
  const from = state?.from;
  const pathname = typeof from === "string" ? from : from?.pathname;
  if (!pathname || !pathname.startsWith("/") || pathname.startsWith("//")) return "/dashboard";
  if (ROTAS_AUTH.has(pathname) || pathname === "/" || pathname === "/home") return "/dashboard";
  const search = typeof from === "object" && from?.search ? from.search : "";
  return pathname + search;
}
