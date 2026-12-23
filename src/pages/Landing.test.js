import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Landing, { proximoEstadoHeader } from "./Landing";

jest.mock("@chakra-ui/icons", () => ({
  MoonIcon: () => null,
  SunIcon: () => null,
}));

jest.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ currentUser: null }),
}));

// Chakra não resolve no Jest deste projeto (testes existentes evitam a lib);
// mock mínimo que preserva semântica (links, headings, texto) para a landing.
jest.mock("@chakra-ui/react", () => {
  const React = require("react");
  const { Link } = require("react-router-dom");
  const passthrough = (tag) =>
    function Mock({ children, ...props }) {
      const { as, href, to, src, alt, onClick, ...rest } = props;
      const domProps = {};
      Object.keys(rest).forEach((k) => {
        if (k.startsWith("aria-") || k === "id" || k === "role" || k === "title") domProps[k] = rest[k];
      });
      if (tag === "img") return React.createElement("img", { src, alt, ...domProps });
      if (as && as !== "a" && as !== "details" && as !== "summary" && as !== "section" && as !== "header" && as !== "footer" && as !== "main") {
        return React.createElement(Link, { to: to || href || "/", ...domProps }, children);
      }
      const element = as || tag;
      const extra = element === "a" ? { href } : {};
      return React.createElement(element, { ...extra, ...domProps, onClick }, children);
    };
  return {
    Box: passthrough("div"),
    Button: passthrough("button"),
    Container: passthrough("div"),
    Flex: passthrough("div"),
    Heading: ({ as = "h2", children }) => React.createElement(as, null, children),
    HStack: passthrough("div"),
    Image: passthrough("img"),
    SimpleGrid: passthrough("div"),
    Stack: passthrough("div"),
    Text: passthrough("p"),
    VStack: passthrough("div"),
  };
});

function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>
  );
}

describe("header no scroll", () => {
  it("some ao rolar para baixo, só volta ao rolar para cima ou no topo", () => {
    // descendo: some
    let e = proximoEstadoHeader(false, 500, 300);
    expect(e.oculto).toBe(true);
    // parou de rolar (mesmo y / variação mínima): continua sumido
    e = proximoEstadoHeader(e.oculto, 502, e.ultimoY);
    expect(e.oculto).toBe(true);
    e = proximoEstadoHeader(e.oculto, 500, e.ultimoY);
    expect(e.oculto).toBe(true);
    // rolou para cima: volta
    e = proximoEstadoHeader(e.oculto, 420, e.ultimoY);
    expect(e.oculto).toBe(false);
    // no topo: sempre visível
    expect(proximoEstadoHeader(true, 40, 420).oculto).toBe(false);
  });
});

describe("Landing page pública", () => {
  it("mostra a proposta de valor e CTA para cadastro", () => {
    renderLanding();
    expect(
      screen.getByRole("heading", { name: /registrado em segundos/i })
    ).toBeInTheDocument();
    const ctas = screen.getAllByRole("link", { name: /começar grátis|criar conta grátis/i });
    expect(ctas.length).toBeGreaterThan(0);
    ctas.forEach((cta) => expect(cta).toHaveAttribute("href", "/cadastro"));
    screen.getAllByRole("link", { name: /^entrar$/i }).forEach((l) =>
      expect(l).toHaveAttribute("href", "/login")
    );
  });

  it("demonstra o lançamento rápido com exemplos reais do parser", () => {
    renderLanding();
    expect(screen.getAllByText(/gastei 42,90 no mercado/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/recebi 2 mil e 500 de salário/i).length).toBeGreaterThan(0);
  });

  it("alterna tema escuro/claro e persiste a escolha", () => {
    window.localStorage.clear();
    renderLanding();
    const botao = screen.getByRole("button", { name: /usar tema (escuro|claro)/i });
    const antes = botao.getAttribute("aria-label");
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-label")).not.toBe(antes);
    expect(["escuro", "claro"]).toContain(window.localStorage.getItem("finanzas-tema"));
  });

  it("preços reais do Pro com toggle mensal/anual e grátis básico", () => {
    renderLanding();
    // mensal por padrão
    expect(screen.getAllByText(/R\$ 9,90/).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /assinar pro — R\$ 9,90\/mês/i })).toHaveAttribute("href", "/cadastro?next=%2Fassinatura%3Fplano%3Dmensal");
    expect(screen.queryByText(/em breve/i)).not.toBeInTheDocument();
    // toggle para anual
    fireEvent.click(screen.getByRole("button", { name: /anual/i }));
    expect(screen.getByRole("link", { name: /assinar pro — R\$ 79,90\/ano/i })).toHaveAttribute("href", "/cadastro?next=%2Fassinatura%3Fplano%3Danual");
    expect(screen.getByText(/equivale a R\$ 6,66\/mês/i)).toBeInTheDocument();
    // comparativo grátis vs pro
    expect(screen.getByText(/lançamento básico de entradas e saídas/i)).toBeInTheDocument();
    expect(screen.getAllByText(/modo casal/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/alertas proativos/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/lançamento básico é gratuito|lançamento básico é grátis/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/acessa minha conta bancária/i)).toBeInTheDocument();
  });

  it("anuncia dashboard customizável, projeção, importação OFX/PDF e cartões", () => {
    renderLanding();
    expect(screen.getByRole("heading", { name: /dashboard customizável/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /projeção dos próximos meses/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /importação OFX e PDF/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /cartões e faturas/i })).toBeInTheDocument();
    expect(screen.getAllByText(/dashboard customizável/i).length).toBeGreaterThan(1);
  });
});
