import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProGate } from "./ProGate";
import { usePlano } from "../auth/PlanoContext";

jest.mock("../auth/PlanoContext", () => ({ usePlano: jest.fn() }));
jest.mock("@chakra-ui/icons", () => ({ LockIcon: () => null }));
jest.mock("@chakra-ui/react", () => {
  const React = require("react");
  const caixa = (tag) =>
    function Caixa({ children, onClick }) {
      return React.createElement(tag, { onClick }, children);
    };
  return {
    Badge: caixa("span"),
    Box: caixa("div"),
    Button: caixa("button"),
    Heading: caixa("h2"),
    Text: caixa("p"),
    VStack: caixa("div"),
  };
});

it("free vê card bloqueado e clica para assinatura com motivo", async () => {
  const irParaAssinatura = jest.fn();
  usePlano.mockReturnValue({ pro: false, irParaAssinatura });
  render(
    <ProGate recurso="Cartões">
      <p>conteúdo pro</p>
    </ProGate>
  );
  expect(screen.queryByText("conteúdo pro")).not.toBeInTheDocument();
  expect(screen.getByText(/faz parte do FinanZas Pro/i)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /assinar o pro/i }));
  expect(irParaAssinatura).toHaveBeenCalledWith("Cartões");
});

it("pro vê o conteúdo", () => {
  usePlano.mockReturnValue({ pro: true, irParaAssinatura: jest.fn() });
  render(
    <ProGate recurso="Cartões">
      <p>conteúdo pro</p>
    </ProGate>
  );
  expect(screen.getByText("conteúdo pro")).toBeInTheDocument();
});
