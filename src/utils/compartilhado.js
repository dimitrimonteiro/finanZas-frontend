// Compartilhamento em casal: contrato assumido com o backend e helpers puros.
//
// Contrato (base = API_URL, autenticação Bearer do Firebase como no resto):
//   GET    /compartilhado
//          -> { grupo: { id, nome } | null, papel: "DONO" | "MEMBRO" | null,
//               membros: [{ usuarioId, email, nome, papel }],
//               convitesPendentes: [{ id, email, codigo, expiraEm }] }
//          Sem grupo: grupo=null, papel=null, membros=[], convitesPendentes=[].
//   POST   /compartilhado/convites   { email? }
//          Cria o grupo se ainda não existir (quem convida vira DONO) e gera
//          um convite. Com email, o convite é endereçado àquela pessoa; sem
//          email, é um código solto para compartilhar como quiser.
//          -> { id, codigo, email, expiraEm }
//   POST   /compartilhado/aceitar    { codigo }  -> mesmo formato do GET
//   DELETE /compartilhado/membros/{usuarioId}    (só o DONO remove)
//   POST   /compartilhado/sair                   (MEMBRO sai; DONO encerra)
//   DELETE /compartilhado/convites/{id}          (cancela convite pendente)
//
// Lançamentos:
//   GET /entradas|/saidas?userId=..&escopo=pessoal|compartilhado|tudo
//       pessoal       = meus lançamentos NÃO marcados como compartilhados
//       compartilhado = lançamentos marcados compartilhados do grupo
//                       (meus e da outra pessoa)
//       tudo          = pessoal + compartilhado
//   Cada item traz `compartilhado: boolean`, `userId` do autor e,
//   quando possível, `autorEmail` para exibir quem lançou.
//   POST/PUT /entradas|/saidas aceitam `compartilhado: boolean` no corpo,
//   assim como POST /lancamentos/rapido (confirm=true).
//
// A normalização abaixo tolera variações prováveis de nome de campo
// (userId/uid, role, OWNER/MEMBER, convites/pendentes...) para a UI não
// quebrar se o backend fechar o contrato com um sinônimo.

export const ESCOPOS = [
  { valor: "pessoal", rotulo: "Pessoal", descricao: "Só os seus lançamentos não compartilhados" },
  { valor: "compartilhado", rotulo: "Compartilhado", descricao: "Lançamentos do casal, seus e da outra pessoa" },
  { valor: "tudo", rotulo: "Tudo", descricao: "Pessoal e compartilhado juntos" },
];

export const ESCOPO_PADRAO = "tudo";
export const EVENTO_ESCOPO = "finanzas-escopo-compartilhado";

export const escopoValido = (valor) =>
  ESCOPOS.some((e) => e.valor === valor) ? valor : ESCOPO_PADRAO;

export const chaveEscopo = (uid) =>
  `finanzas-escopo-${uid || "anonimo"}`;

export function lerEscopo(uid, storage) {
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    return escopoValido(store?.getItem(chaveEscopo(uid)));
  } catch (e) {
    return ESCOPO_PADRAO;
  }
}

export function salvarEscopo(uid, escopo, storage) {
  const valor = escopoValido(escopo);
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    store?.setItem(chaveEscopo(uid), valor);
  } catch (e) {
    // Sem storage a escolha vale só nesta sessão.
  }
  return valor;
}

const texto = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function normalizarPapel(papel) {
  const p = String(papel || "").toUpperCase();
  if (["DONO", "OWNER", "PROPRIETARIO", "PROPRIETÁRIO", "ADMIN"].includes(p)) return "dono";
  if (["MEMBRO", "MEMBER", "CONVIDADO"].includes(p)) return "membro";
  return null;
}

export function normalizarMembro(membro) {
  if (!membro || typeof membro !== "object") return null;
  const usuarioId =
    texto(membro.usuarioId) || texto(membro.userId) || texto(membro.uid) ||
    (membro.id != null ? String(membro.id) : null);
  const email = texto(membro.email);
  if (!usuarioId && !email) return null;
  return {
    usuarioId,
    email,
    nome: texto(membro.nome) || texto(membro.name) || texto(membro.displayName),
    papel: normalizarPapel(membro.papel || membro.role),
  };
}

export function normalizarConvite(convite) {
  if (!convite || typeof convite !== "object") return null;
  const codigo = texto(convite.codigo) || texto(convite.code);
  if (!codigo && convite.id == null) return null;
  return {
    id: convite.id != null ? String(convite.id) : null,
    email: texto(convite.email),
    codigo,
    expiraEm: texto(convite.expiraEm) || texto(convite.expiresAt) || null,
  };
}

// Aceita { grupo, papel, membros, convitesPendentes }, o grupo "achatado"
// ({ id, membros, ... }) e respostas vazias/204.
export function normalizarEstadoCompartilhado(data) {
  const vazio = { grupo: null, papel: null, membros: [], convites: [] };
  if (!data || typeof data !== "object") return vazio;

  const grupoBruto =
    data.grupo && typeof data.grupo === "object"
      ? data.grupo
      : Array.isArray(data.membros) && data.membros.length > 0
        ? data
        : null;
  const membros = (grupoBruto?.membros || data.membros || [])
    .map(normalizarMembro)
    .filter(Boolean);
  const convites = (data.convitesPendentes || data.convites || data.pendentes || [])
    .map(normalizarConvite)
    .filter(Boolean);

  if (!grupoBruto && membros.length === 0) {
    return { ...vazio, convites };
  }
  return {
    grupo: {
      id: grupoBruto?.id != null ? String(grupoBruto.id) : null,
      nome: texto(grupoBruto?.nome) || texto(grupoBruto?.name),
    },
    papel: normalizarPapel(data.papel || data.role || grupoBruto?.papel || grupoBruto?.role),
    membros,
    convites,
  };
}

export const ehCompartilhado = (item) =>
  !!item &&
  (item.compartilhado === true ||
    item.compartilhado === "true" ||
    item.escopo === "compartilhado");

export const autorDoLancamento = (item) =>
  texto(item?.autorEmail) || texto(item?.donoEmail) ||
  texto(item?.criadoPorEmail) || texto(item?.emailUsuario);

// Filtro no cliente como rede de segurança: mesmo que o backend ignore o
// parâmetro `escopo` (ou devolva tudo), a tela mostra só o escopo escolhido.
export function filtrarPorEscopo(itens, escopo, uid) {
  const lista = Array.isArray(itens) ? itens : [];
  const valor = escopoValido(escopo);
  if (valor === "tudo") return lista;
  if (valor === "compartilhado") return lista.filter(ehCompartilhado);
  return lista.filter(
    (item) => !ehCompartilhado(item) && (!uid || !item.userId || item.userId === uid)
  );
}

export const emailValido = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());

export const normalizarCodigo = (codigo) =>
  String(codigo || "").trim().toUpperCase().replace(/\s+/g, "");

export const codigoValido = (codigo) => normalizarCodigo(codigo).length >= 4;

export function mensagemErroCompartilhado(error, fallback) {
  const status = error?.response?.status;
  const mensagem = texto(error?.response?.data?.message) || texto(error?.response?.data?.erro);
  if (status === 404) {
    return "O compartilhamento ainda não está disponível no servidor. Tente de novo em instantes.";
  }
  if (status === 409) {
    return mensagem || "Você já faz parte de um compartilhamento.";
  }
  if (status === 400 || status === 422) {
    return mensagem || "Confira os dados e tente de novo.";
  }
  if (status === 403) {
    return mensagem || "Você não tem permissão para fazer isso neste compartilhamento.";
  }
  return mensagem || fallback || "Não foi possível concluir agora. Tente de novo.";
}
