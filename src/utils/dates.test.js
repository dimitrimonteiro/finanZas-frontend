import { diasAte, formatDateBR, parseLocalDate, toISODateLocal } from "./dates";

describe("dates", () => {
  it("parseLocalDate não desloca o dia por fuso", () => {
    const d = parseLocalDate("2026-12-15");
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(11);
    expect(d.getDate()).toBe(15);
  });

  it("toISODateLocal e formatDateBR formatam com zero à esquerda", () => {
    expect(toISODateLocal(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(formatDateBR("2026-01-05")).toBe("05/01/2026");
    expect(formatDateBR("")).toBe("");
  });

  it("diasAte conta dias corridos até a data alvo", () => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    expect(diasAte(toISODateLocal(amanha))).toBe(1);
    expect(diasAte("")).toBeNull();
  });
});
