import { resumirImportacao, textoResumoImportacao, validarArquivoCsv } from "./csv";

const arquivo = (name, size, type = "") => ({ name, size, type });

describe("validarArquivoCsv", () => {
  it("aceita .csv dentro do limite", () => {
    expect(validarArquivoCsv(arquivo("extrato.csv", 1024))).toBeNull();
    expect(validarArquivoCsv(arquivo("EXTRATO.CSV", 1024))).toBeNull();
  });

  it("rejeita ausência, extensão errada, vazio e acima de 2 MB", () => {
    expect(validarArquivoCsv(null)).toMatch(/Selecione/);
    expect(validarArquivoCsv(arquivo("extrato.xlsx", 1024))).toMatch(/\.csv/);
    expect(validarArquivoCsv(arquivo("extrato.csv", 0))).toMatch(/vazio/);
    expect(validarArquivoCsv(arquivo("extrato.csv", 3 * 1024 * 1024))).toMatch(/2 MB/);
  });
});

describe("resumirImportacao", () => {
  it("normaliza a resposta do backend com erros por linha", () => {
    const r = resumirImportacao({
      importadas: 10,
      ignoradas: 2,
      erros: [
        { linha: 3, motivo: "valor inválido" },
        { linha: 7, motivo: "data inválida" },
      ],
    });
    expect(r.importadas).toBe(10);
    expect(r.ignoradas).toBe(2);
    expect(r.erros[0]).toEqual({ linha: 3, motivo: "valor inválido" });
  });

  it("tolera resposta vazia ou parcial", () => {
    expect(resumirImportacao(null)).toEqual({ importadas: 0, ignoradas: 0, erros: [] });
    expect(resumirImportacao({ importadas: 5 }).ignoradas).toBe(0);
  });
});

describe("textoResumoImportacao", () => {
  it("pluraliza em PT-BR", () => {
    expect(textoResumoImportacao({ importadas: 1, ignoradas: 0 })).toBe(
      "1 lançamento importado."
    );
    expect(textoResumoImportacao({ importadas: 3, ignoradas: 1 })).toMatch(
      /3 lançamentos importados; 1 linha ignorada/
    );
  });
});
