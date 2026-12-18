import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Landing from "./Landing";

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
      const { as, href, to, src, alt, ...rest } = props;
      const domProps = {};
      Object.keys(rest).forEach((k) => {
        if (k.startsWith("aria-") || k === "id" || k === "role") domProps[k] = rest[k];
      });
      if (tag === "img") return React.createElement("img", { src, alt, ...domProps });
      if (as && as !== "a" && as !== "details" && as !== "summary" && as !== "section" && as !== "header" && as !== "footer" && as !== "main") {
        return React.createElement(Link, { to: to || href || "/", ...domProps }, children);
      }
      const element = as || tag;
      const extra = element === "a" ? { href } : {};
      return React.createElement(element, { ...extra, ...domProps }, children);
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

  it("é honesta sobre preço: grátis no lançamento, Pro em breve sem valor inventado", () => {
    renderLanding();
    expect(screen.getByText(/em breve/i)).toBeInTheDocument();
    expect(screen.queryByText(/R\$\s?\d+,\d{2}\/mês/i)).not.toBeInTheDocument();
    expect(screen.getByText(/acessa minha conta bancária/i)).toBeInTheDocument();
  });
});
