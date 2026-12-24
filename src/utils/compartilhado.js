// Finanças compartilhadas (casal): contrato real do backend e helpers puros.
//
// Contrato (base = API_URL, autenticação Bearer do Firebase como no resto):
//   GET    /espacos                          -> [EspacoResponse]
//          EspacoResponse = { id, nome, donoUserId, papel: "DONO"|"MEMBRO",
//                             dono: boolean, totalMembros, criadoEm }
//   POST   /espacos { nome }                 -> 201 EspacoResponse (quem cria é DONO)
//   GET    /espacos/{id}/membros             -> [{ userId, email, nome, papel, voce, entrouEm }]
//   DELETE /espacos/{id}/membros/{userId}    -> 204 (só o DONO remove outra pessoa)
//   POST   /espacos/{id}/sair                -> 204 (MEMBRO sai; DONO sozinho apaga o
//                                               espaço e os registros voltam a pessoais;
//                                               DONO com membros passa a posse ao mais antigo)
//   POST   /espacos/{id}/convites { email? } -> 201 ConviteEspacoResponse (só o DONO;
//                                               `codigo` só vem nesta resposta)
//   GET    /espacos/{id}/convites            -> [ConviteEspacoResponse] (só o DONO, sem codigo)
//   DELETE /espacos/{id}/convites/{conviteId}-> 204 (revoga)
//          ConviteEspacoResponse = { id, espacoId, espacoNome, emailConvidado,
//                                    codigo|null, status, expiraEm, criadoEm }
//   GET    /espacos/convites/pendentes       -> convites endereçados ao meu e-mail (sem codigo)
//   POST   /espacos/convites/aceitar { codigo } | { conviteId } -> EspacoResponse
//          (exatamente um dos dois; conviteId só para convite do meu e-mail)
//
// Registros (entradas, saídas, metas): NÃO existe boolean `compartilhado`.
// Cada registro traz `espacoId: Long | null` — null = pessoal, um id =
// pertence àquele espaço compartilhado. POST/PUT aceitam `espacoId` no
// corpo; no PUT ele precisa ser reenviado (null move para pessoal).
// POST /lancamentos/rapido aceita `espacoId` junto de text/confirm.
//
// Listas aceitam ?escopo=pessoal|compartilhado|tudo (padrão tudo):
//   pessoal       = meus registros com espacoId null
//   compartilhado = registros dos espaços de que sou membro
//   tudo          = pessoal + compartilhado
// Vale para GET /entradas, /saidas, /metas, /insights/resumo e
// /insights/projecao.

export const ESCOPOS = [
  { valor: "pessoal", rotulo: "Pessoal", descricao: "Só os seus registros pessoais" },
  { valor: "compartilhado", rotulo: "Compartilhado", descricao: "Registros do espaço compartilhado, seus e da outra pessoa" },
  { valor: "tudo", rotulo: "Tudo", descricao: "Pessoal e compartilhado juntos" },
];

export const ESCOPO_PADRAO = "tudo";

// Conta casal ligada/desligada: quem usa sozinho desliga e some tudo que
// é compartilhado da interface. Padrão ligado (comportamento histórico);
// a escolha persiste no backend (GET/PUT /preferencias/casal) com cache
// local para a tela já abrir no estado certo.
export const EVENTO_CASAL = "finanzas-casal-ativo";

export const chaveCasalAtivo = (uid) =>
  `finanzas-casal-ativo-${uid || "anonimo"}`;

export function lerCasalAtivo(uid, storage) {
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    return store?.getItem(chaveCasalAtivo(uid)) !== "0";
  } catch (e) {
    return true;
  }
}

export function salvarCasalAtivo(uid, ativo, storage) {
  const valor = ativo !== false;
  try {
    const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
    store?.setItem(chaveCasalAtivo(uid), valor ? "1" : "0");
  } catch (e) {
    // Sem storage a escolha vale só nesta sessão.
  }
  return valor;
}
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

// espacoId é Long no backend: só inteiro positivo vale; o resto é pessoal.
export function normalizarEspacoId(valor) {
  if (typeof valor !== "number" && typeof valor !== "string") return null;
  if (valor === "") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export const espacoIdDoItem = (item) => normalizarEspacoId(item?.espacoId);

export const ehCompartilhado = (item) => espacoIdDoItem(item) !== null;

// O backend não devolve e-mail do autor no registro, só o userId.
export const autorDoLancamento = (item) =>
  texto(item?.autorEmail) || texto(item?.donoEmail) ||
  texto(item?.criadoPorEmail) || texto(item?.emailUsuario);

export function normalizarPapel(papel) {
  const p = String(papel || "").toUpperCase();
  if (p === "DONO") return "dono";
  if (p === "MEMBRO") return "membro";
  return null;
}

export function normalizarEspaco(espaco) {
  if (!espaco || typeof espaco !== "object") return null;
  const id = normalizarEspacoId(espaco.id);
  if (id === null) return null;
  const papel = normalizarPapel(espaco.papel) || (espaco.dono ? "dono" : "membro");
  return {
    id,
    nome: texto(espaco.nome) || "Espaço compartilhado",
    donoUserId: texto(espaco.donoUserId),
    papel,
    dono: papel === "dono",
    totalMembros: Number.isFinite(Number(espaco.totalMembros)) ? Number(espaco.totalMembros) : null,
    criadoEm: texto(espaco.criadoEm),
  };
}

export const normalizarEspacos = (data) =>
  (Array.isArray(data) ? data : []).map(normalizarEspaco).filter(Boolean);

export function normalizarMembro(membro) {
  if (!membro || typeof membro !== "object") return null;
  const userId = texto(membro.userId);
  const email = texto(membro.email);
  if (!userId && !email) return null;
  return {
    userId,
    email,
    nome: texto(membro.nome),
    papel: normalizarPapel(membro.papel),
    voce: membro.voce === true,
    entrouEm: texto(membro.entrouEm),
  };
}

export const normalizarMembros = (data) =>
  (Array.isArray(data) ? data : []).map(normalizarMembro).filter(Boolean);

export function normalizarConvite(convite) {
  if (!convite || typeof convite !== "object") return null;
  const id = normalizarEspacoId(convite.id);
  const codigo = texto(convite.codigo);
  if (id === null && !codigo) return null;
  return {
    id,
    espacoId: normalizarEspacoId(convite.espacoId),
    espacoNome: texto(convite.espacoNome),
    email: texto(convite.emailConvidado) || texto(convite.email),
    codigo,
    status: texto(convite.status),
    expiraEm: texto(convite.expiraEm),
    criadoEm: texto(convite.criadoEm),
  };
}

export const normalizarConvites = (data) =>
  (Array.isArray(data) ? data : []).map(normalizarConvite).filter(Boolean);

export const convitePendente = (convite) =>
  !convite?.status || convite.status === "PENDENTE";

// Espaço padrão de um formulário: o primeiro da lista (o caso comum é um
// só, o do casal). Sem espaço, null = pessoal.
export function espacoPadraoId(espacos) {
  const lista = Array.isArray(espacos) ? espacos : [];
  return lista.length > 0 ? lista[0].id : null;
}

// Filtro no cliente como rede de segurança: mesmo que o backend ignore o
// parâmetro `escopo`, a tela mostra só o escopo escolhido. Registro pessoal
// de outra pessoa nunca aparece, nem em "tudo".
export function filtrarPorEscopo(itens, escopo, uid) {
  const lista = Array.isArray(itens) ? itens : [];
  const valor = escopoValido(escopo);
  const meuPessoal = (item) =>
    !ehCompartilhado(item) && (!uid || !item.userId || item.userId === uid);
  if (valor === "compartilhado") return lista.filter(ehCompartilhado);
  if (valor === "pessoal") return lista.filter(meuPessoal);
  return lista.filter((item) => ehCompartilhado(item) || meuPessoal(item));
}

export const emailValido = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());

// Código do backend: 8 caracteres com hífen no meio (ex.: ABCD-EFGH).
// Aceita colado com espaços/caixa baixa; o backend normaliza do lado dele.
export const normalizarCodigo = (codigo) =>
  String(codigo || "").trim().toUpperCase().replace(/\s+/g, "");

export const codigoValido = (codigo) =>
  normalizarCodigo(codigo).replace(/[^A-Z0-9]/g, "").length >= 4;

export function mensagemErroCompartilhado(error, fallback) {
  const status = error?.response?.status;
  const dados = error?.response?.data;
  const mensagem =
    texto(dados?.message) || texto(dados?.erro) || texto(dados?.error);
  if (status === 404) {
    return mensagem || "Espaço ou convite não encontrado. Confira o código e tente de novo.";
  }
  if (status === 409) {
    return mensagem || "Você já faz parte deste espaço.";
  }
  if (status === 410) {
    return mensagem || "Este convite expirou. Peça um novo código.";
  }
  if (status === 400 || status === 422) {
    return mensagem || "Confira os dados e tente de novo.";
  }
  if (status === 403) {
    return mensagem || "Você não tem permissão para fazer isso neste espaço.";
  }
  return mensagem || fallback || "Não foi possível concluir agora. Tente de novo.";
}
