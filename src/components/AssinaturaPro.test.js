import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import AssinaturaPro from "./AssinaturaPro";

jest.mock("axios", () => ({ get: jest.fn(), post: jest.fn() }));

// Chakra não resolve no Jest deste projeto (mesmo padrão dos demais testes).
jest.mock("@chakra-ui/icons", () => ({
  CheckIcon: () => null,
  CloseIcon: () => null,
  StarIcon: () => null,
}));
jest.mock("@chakra-ui/react", () => {
  const React = require("react");
  const caixa = (tag) =>
    function Caixa({ children, ...props }) {
      const dom = {};
      Object.keys(props).forEach((k) => {
        if (k.startsWith("aria-") || k === "role") dom[k] = props[k];
      });
      return React.createElement(tag, dom, children);
    };
  return {
    Alert: caixa("div"),
    AlertIcon: () => null,
    Badge: caixa("span"),
    Box: caixa("div"),
    Divider: () => React.createElement("hr"),
    Flex: caixa("div"),
    HStack: caixa("div"),
    Heading: caixa("h2"),
    Spinner: () => null,
    Text: caixa("span"),
    VStack: caixa("div"),
    Button: ({ children, onClick, isDisabled, isLoading, loadingText, ...props }) =>
      React.createElement(
        "button",
        { onClick, disabled: !!isDisabled || !!isLoading, "aria-pressed": props["aria-pressed"] },
        isLoading && loadingText ? loadingText : children
      ),
    useToast: () => jest.fn(),
  };
});

beforeEach(() => {
  jest.clearAllMocks();
  window.confirm = jest.fn(() => true);
});

it("grátis: mostra status, preços reais, comparativo e assina mensal via checkout", async () => {
  axios.get.mockResolvedValue({ data: { plano: "gratis", status: null } });
  axios.post.mockResolvedValue({ data: { url: "https://pay.exemplo/checkout" } });
  const assign = jest.fn();
  Object.defineProperty(window, "location", {
    value: { assign }, writable: true, configurable: true,
  });

  render(<AssinaturaPro />);

  expect(await screen.findByText(/plano grátis/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /assinar mensal — R\$ 9,90\/mês/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /assinar anual — R\$ 79,90\/ano/i })).toBeInTheDocument();
  expect(screen.getAllByText(/lançamento básico/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/dashboard customizável/i)).toBeInTheDocument();
  expect(screen.getByText(/importação OFX\/PDF/i)).toBeInTheDocument();
  expect(screen.getByText(/lançamento básico continua grátis/i)).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /assinar mensal/i }));
  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringMatching(/\/assinatura\/checkout$/),
      { periodo: "mensal" }
    )
  );
  await waitFor(() => expect(assign).toHaveBeenCalledWith("https://pay.exemplo/checkout"));
});

it("assina anual com periodo anual", async () => {
  axios.get.mockResolvedValue({ data: { plano: "gratis" } });
  axios.post.mockResolvedValue({ data: { checkoutUrl: "https://pay.exemplo/anual" } });
  window.location.assign = jest.fn();

  render(<AssinaturaPro />);
  await userEvent.click(await screen.findByRole("button", { name: /assinar anual/i }));
  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(expect.any(String), { periodo: "anual" })
  );
});

it("pro ativo: mostra status/renovação e cancela", async () => {
  axios.get.mockResolvedValue({
    data: { plano: "pro", status: "ativa", periodo: "mensal", renovaEm: "2027-01-22T12:00:00" },
  });
  axios.post.mockResolvedValue({
    data: { plano: "pro", status: "cancelada", periodo: "mensal", renovaEm: "2027-01-22T12:00:00" },
  });

  render(<AssinaturaPro />);

  expect(await screen.findByText(/pro mensal · ativo/i)).toBeInTheDocument();
  expect(screen.getByText(/renovação em 22\/01\/2027/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /assinar/i })).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /cancelar assinatura/i }));
  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(expect.stringMatching(/\/assinatura\/cancelar$/))
  );
  expect(await screen.findByText(/pro mensal · cancelado/i)).toBeInTheDocument();
});

it("backend sem assinatura (erro no GET): não trava, mostra planos", async () => {
  axios.get.mockRejectedValue(new Error("404"));
  render(<AssinaturaPro />);
  expect(await screen.findByText(/não conseguimos confirmar o status/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /assinar anual/i })).toBeInTheDocument();
});

it("pro vitalício: mostra para sempre, sem assinar nem cancelar", async () => {
  axios.get.mockResolvedValue({ data: { plano: "PRO", planoEfetivo: "PRO", vitalicio: true, proLiberado: true } });
  render(<AssinaturaPro />);
  expect(await screen.findByText(/pro vitalício/i)).toBeInTheDocument();
  expect(screen.getByText(/gratuito para sempre, sem cobrança/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /assinar|cancelar/i })).not.toBeInTheDocument();
});
