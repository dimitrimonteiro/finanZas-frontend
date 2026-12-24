import {
  codigoValido,
  convitePendente,
  ehCompartilhado,
  emailValido,
  escopoValido,
  espacoPadraoId,
  filtrarPorEscopo,
  lerCasalAtivo,
  lerEscopo,
  mensagemErroCompartilhado,
  normalizarCodigo,
  normalizarConvite,
  normalizarEspaco,
  normalizarEspacoId,
  normalizarMembro,
  salvarCasalAtivo,
  salvarEscopo,
} from "./compartilhado";

const storageFake = () => {
  const mapa = new Map();
  return {
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, v),
  };
};

describe("escopo persistido", () => {
  it("padrão é tudo e valor inválido cai no padrão", () => {
    expect(escopoValido("compartilhado")).toBe("compartilhado");
    expect(escopoValido("banana")).toBe("tudo");
    expect(lerEscopo("u1", storageFake())).toBe("tudo");
  });

  it("salva e lê por usuário, sem vazar entre contas", () => {
    const storage = storageFake();
    salvarEscopo("u1", "pessoal", storage);
    expect(lerEscopo("u1", storage)).toBe("pessoal");
    expect(lerEscopo("u2", storage)).toBe("tudo");
  });
});

describe("espacoId (Long | null, sem boolean compartilhado)", () => {
  it("normaliza só inteiro positivo", () => {
    expect(normalizarEspacoId(7)).toBe(7);
    expect(normalizarEspacoId("7")).toBe(7);
    expect(normalizarEspacoId(null)).toBeNull();
    expect(normalizarEspacoId(undefined)).toBeNull();
    expect(normalizarEspacoId("")).toBeNull();
    expect(normalizarEspacoId(0)).toBeNull();
    expect(normalizarEspacoId(true)).toBeNull();
  });

  it("compartilhado é espacoId presente, não boolean", () => {
    expect(ehCompartilhado({ espacoId: 3 })).toBe(true);
    expect(ehCompartilhado({ espacoId: null })).toBe(false);
    expect(ehCompartilhado({ compartilhado: true })).toBe(false);
    expect(ehCompartilhado(null)).toBe(false);
  });

  it("espaço padrão do formulário é o primeiro, ou null sem espaço", () => {
    expect(espacoPadraoId([{ id: 5 }, { id: 9 }])).toBe(5);
    expect(espacoPadraoId([])).toBeNull();
    expect(espacoPadraoId(null)).toBeNull();
  });
});

describe("filtrarPorEscopo", () => {
  const itens = [
    { id: 1, userId: "eu", espacoId: null },
    { id: 2, userId: "eu", espacoId: 10 },
    { id: 3, userId: "par", espacoId: 10 },
    { id: 4, userId: "par", espacoId: null },
  ];

  it("pessoal é só meu e com espacoId null", () => {
    expect(filtrarPorEscopo(itens, "pessoal", "eu").map((i) => i.id)).toEqual([1]);
  });

  it("compartilhado junta os do espaço, meus e da outra pessoa", () => {
    expect(filtrarPorEscopo(itens, "compartilhado", "eu").map((i) => i.id)).toEqual([2, 3]);
  });

  it("tudo é pessoal meu + compartilhado, nunca pessoal alheio", () => {
    expect(filtrarPorEscopo(itens, "tudo", "eu").map((i) => i.id)).toEqual([1, 2, 3]);
    expect(filtrarPorEscopo(null, "tudo", "eu")).toEqual([]);
  });
});

describe("normalização dos DTOs reais", () => {
  it("EspacoResponse", () => {
    expect(
      normalizarEspaco({
        id: 7, nome: "Casal", donoUserId: "eu", papel: "DONO",
        dono: true, totalMembros: 2, criadoEm: "2026-12-22T10:00:00",
      })
    ).toEqual({
      id: 7, nome: "Casal", donoUserId: "eu", papel: "dono",
      dono: true, totalMembros: 2, criadoEm: "2026-12-22T10:00:00",
    });
    expect(normalizarEspaco({ nome: "sem id" })).toBeNull();
    expect(normalizarEspaco(null)).toBeNull();
  });

  it("MembroEspacoResponse com voce", () => {
    expect(
      normalizarMembro({ userId: "par", email: "par@x.com", nome: "Par", papel: "MEMBRO", voce: false })
    ).toMatchObject({ userId: "par", papel: "membro", voce: false });
  });

  it("ConviteEspacoResponse usa emailConvidado e status", () => {
    const convite = normalizarConvite({
      id: 3, espacoId: 7, espacoNome: "Casal", emailConvidado: "par@x.com",
      codigo: null, status: "PENDENTE", expiraEm: "2026-12-29T10:00:00",
    });
    expect(convite).toMatchObject({ id: 3, espacoId: 7, email: "par@x.com", codigo: null });
    expect(convitePendente(convite)).toBe(true);
    expect(convitePendente({ status: "REVOGADO" })).toBe(false);
    expect(convitePendente({ status: "EXPIRADO" })).toBe(false);
  });
});

describe("validações e erros", () => {
  it("email e código", () => {
    expect(emailValido("parceira@exemplo.com")).toBe(true);
    expect(emailValido("sem-arroba")).toBe(false);
    expect(normalizarCodigo(" abcd-efgh ")).toBe("ABCD-EFGH");
    expect(codigoValido("ab")).toBe(false);
    expect(codigoValido("abcd-efgh")).toBe(true);
  });

  it("erros usam a mensagem do backend quando ela vem", () => {
    expect(
      mensagemErroCompartilhado({ response: { status: 404, data: { erro: "Convite não encontrado. Confira o código." } } })
    ).toBe("Convite não encontrado. Confira o código.");
    expect(mensagemErroCompartilhado({ response: { status: 410 } })).toMatch(/expirou/);
    expect(mensagemErroCompartilhado({ response: { status: 409 } })).toMatch(/já faz parte/);
  });
});

describe("conta casal ligada/desligada", () => {
  it("padrão é ligada, inclusive sem nada salvo", () => {
    expect(lerCasalAtivo("u1", storageFake())).toBe(true);
  });

  it("desliga, persiste por usuário e religa", () => {
    const storage = storageFake();
    salvarCasalAtivo("u1", false, storage);
    expect(lerCasalAtivo("u1", storage)).toBe(false);
    expect(lerCasalAtivo("u2", storage)).toBe(true);
    salvarCasalAtivo("u1", true, storage);
    expect(lerCasalAtivo("u1", storage)).toBe(true);
  });
});
