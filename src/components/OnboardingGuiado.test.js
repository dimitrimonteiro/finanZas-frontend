import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import axios from "axios";
import OnboardingGuiado from "./OnboardingGuiado";

jest.mock("axios", () => ({ post: jest.fn() }));
jest.mock("@chakra-ui/icons", () => ({
  CheckIcon: () => null, ChevronLeftIcon: () => null,
  ChevronRightIcon: () => null, CloseIcon: () => null,
}));
jest.mock("@chakra-ui/react", () => {
  const React = require("react");
  const caixa = (tag) => function Caixa({ children, onClick, ...rest }) {
    const { leftIcon, rightIcon, isLoading, colorScheme, variant, size, ...dom } = rest;
    Object.keys(dom).forEach((k) => { if (!/^(aria-|role|id|htmlFor)$/.test(k)) delete dom[k]; });
    return React.createElement(tag, { onClick, ...dom }, children);
  };
  const campo = (tag) => function Campo({ children, ...rest }) {
    const { bg, borderColor, color, _placeholder, _focus, maxW, ...dom } = rest;
    return React.createElement(tag, dom, children);
  };
  return {
    Badge: caixa("span"), Box: caixa("div"), Button: caixa("button"),
    Flex: caixa("div"), Heading: caixa("h2"), HStack: caixa("div"),
    Input: campo("input"), Progress: () => null, Select: campo("select"),
    SimpleGrid: caixa("div"), Text: caixa("p"), VStack: caixa("div"),
    useToast: () => jest.fn(),
  };
});


function montar(props = {}) {
  const onDispensar = jest.fn();
  const onDadosMudaram = jest.fn();
  const irParaAssinatura = jest.fn();
  render(
    <MemoryRouter>
      <OnboardingGuiado uid="u1" pro irParaAssinatura={irParaAssinatura}
        onDispensar={onDispensar} onDadosMudaram={onDadosMudaram} {...props} />
    </MemoryRouter>
  );
  return { onDispensar, onDadosMudaram, irParaAssinatura };
}

beforeEach(() => {
  localStorage.clear();
  axios.post.mockReset().mockResolvedValue({ data: {} });
});

it("salva salário, avança com progresso e permite pular", async () => {
  montar();
  expect(screen.getByText(/1 de 4/)).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Valor do salário"), "3.500,00");
  await userEvent.click(screen.getByRole("button", { name: /salvar e continuar/i }));

  await waitFor(() => expect(screen.getByText(/último gasto/i)).toBeInTheDocument());
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("/entradas?userId=u1"),
    expect.objectContaining({ descricao: "Salário", valor: 3500, categoria: "salario" }));
  expect(JSON.parse(localStorage.getItem("finanzas-onboarding-progresso-u1")))
    .toEqual({ passo: 1, feitos: ["salario"] });

  await userEvent.click(screen.getByRole("button", { name: /^pular$/i }));
  expect(await screen.findByText(/primeira meta/i)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /voltar/i }));
  expect(await screen.findByText(/último gasto/i)).toBeInTheDocument();
});

it("retoma do progresso salvo", async () => {
  localStorage.setItem("finanzas-onboarding-progresso-u1",
    JSON.stringify({ passo: 2, feitos: ["salario", "gasto"] }));
  montar();
  expect(screen.getByText(/3 de 4/)).toBeInTheDocument();
  expect(screen.getByText(/primeira meta/i)).toBeInTheDocument();
});

it("free no passo cartão/importação vê Pro e pode concluir", async () => {
  localStorage.setItem("finanzas-onboarding-progresso-u1",
    JSON.stringify({ passo: 3, feitos: [] }));
  const { onDispensar, irParaAssinatura } = montar({ pro: false });
  expect(screen.getByText(/recursos do Pro/i)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /assinar pro/i }));
  expect(irParaAssinatura).toHaveBeenCalledWith("Cartões");
  await userEvent.click(screen.getByRole("button", { name: /concluir sem isso/i }));
  expect(onDispensar).toHaveBeenCalled();
  expect(localStorage.getItem("finanzas-onboarding-progresso-u1")).toBeNull();
});

it("pro cria cartão no último passo e conclui", async () => {
  localStorage.setItem("finanzas-onboarding-progresso-u1",
    JSON.stringify({ passo: 3, feitos: ["salario"] }));
  const { onDispensar } = montar({ pro: true });
  await userEvent.type(screen.getByLabelText("Nome do cartão"), "Nubank");
  await userEvent.type(screen.getByLabelText("Limite do cartão"), "2.000,00");
  await userEvent.click(screen.getByRole("button", { name: /salvar e concluir/i }));
  await waitFor(() => expect(onDispensar).toHaveBeenCalled());
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("/cartoes"),
    expect.objectContaining({ nome: "Nubank", limite: 2000 }));
});
