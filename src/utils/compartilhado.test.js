import {
  codigoValido,
  emailValido,
  escopoValido,
  filtrarPorEscopo,
  lerEscopo,
  mensagemErroCompartilhado,
  normalizarCodigo,
  normalizarEstadoCompartilhado,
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

describe("filtrarPorEscopo", () => {
  const itens = [
    { id: 1, userId: "eu", compartilhado: false },
    { id: 2, userId: "eu", compartilhado: true },
    { id: 3, userId: "par", compartilhado: true },
    { id: 4, userId: "par", compartilhado: false },
  ];

  it("pessoal é só meu e não compartilhado", () => {
    expect(filtrarPorEscopo(itens, "pessoal", "eu").map((i) => i.id)).toEqual([1]);
  });

  it("compartilhado junta os marcados dos dois", () => {
    expect(filtrarPorEscopo(itens, "compartilhado", "eu").map((i) => i.id)).toEqual([2, 3]);
  });

  it("tudo não filtra e entrada inválida vira lista vazia", () => {
    expect(filtrarPorEscopo(itens, "tudo", "eu")).toHaveLength(4);
    expect(filtrarPorEscopo(null, "tudo", "eu")).toEqual([]);
  });
});

describe("normalizarEstadoCompartilhado", () => {
  it("sem grupo", () => {
    expect(normalizarEstadoCompartilhado({ grupo: null, membros: [] })).toEqual({
      grupo: null,
      papel: null,
      membros: [],
      convites: [],
    });
    expect(normalizarEstadoCompartilhado(null).grupo).toBeNull();
  });

  it("contrato principal", () => {
    const estado = normalizarEstadoCompartilhado({
      grupo: { id: 7, nome: "Casal" },
      papel: "DONO",
      membros: [
        { usuarioId: "eu", email: "eu@x.com", nome: "Eu", papel: "DONO" },
        { usuarioId: "par", email: "par@x.com", papel: "MEMBRO" },
      ],
      convitesPendentes: [{ id: 1, email: "a@b.com", codigo: "ABC123" }],
    });
    expect(estado.grupo).toEqual({ id: "7", nome: "Casal" });
    expect(estado.papel).toBe("dono");
    expect(estado.membros.map((m) => m.papel)).toEqual(["dono", "membro"]);
    expect(estado.convites[0].codigo).toBe("ABC123");
  });

  it("tolera sinônimos (userId, role, OWNER, convites)", () => {
    const estado = normalizarEstadoCompartilhado({
      id: 3,
      role: "MEMBER",
      membros: [{ userId: "eu", email: "eu@x.com", role: "MEMBER" }],
      convites: [{ id: 9, code: "XYZ9" }],
    });
    expect(estado.papel).toBe("membro");
    expect(estado.membros[0].usuarioId).toBe("eu");
    expect(estado.convites[0].codigo).toBe("XYZ9");
  });
});

describe("validações e erros", () => {
  it("email e código", () => {
    expect(emailValido("parceira@exemplo.com")).toBe(true);
    expect(emailValido("sem-arroba")).toBe(false);
    expect(normalizarCodigo(" ab c1 ")).toBe("ABC1");
    expect(codigoValido("ab")).toBe(false);
    expect(codigoValido("abcd")).toBe(true);
  });

  it("404 explica indisponibilidade sem culpar o usuário", () => {
    expect(mensagemErroCompartilhado({ response: { status: 404 } })).toMatch(/ainda não está disponível/);
    expect(
      mensagemErroCompartilhado({ response: { status: 400, data: { message: "Código expirado" } } })
    ).toBe("Código expirado");
  });
});
