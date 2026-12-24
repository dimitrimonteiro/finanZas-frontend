import React from "react";
import { render, screen } from "@testing-library/react";
import EscopoToggle from "./EscopoToggle";
import { usePlano } from "../auth/PlanoContext";
import { useCasalAtivo } from "../hooks/useCasalAtivo";

jest.mock("../auth/PlanoContext", () => ({ usePlano: jest.fn() }));
jest.mock("../hooks/useCasalAtivo", () => ({ useCasalAtivo: jest.fn() }));
jest.mock("@chakra-ui/react", () => {
  const React = require("react");
  const caixa = (tag) =>
    function Caixa({ children, onClick }) {
      return React.createElement(tag, { onClick }, children);
    };
  return { Box: caixa("div"), Button: caixa("button"), HStack: caixa("div"), Text: caixa("p") };
});

beforeEach(() => {
  usePlano.mockReturnValue({ pro: true, irParaAssinatura: jest.fn() });
});

it("conta casal desligada: seletor some por completo", () => {
  useCasalAtivo.mockReturnValue({ casalAtivo: false });
  const { container } = render(<EscopoToggle escopo="pessoal" onChange={jest.fn()} />);
  expect(container).toBeEmptyDOMElement();
  expect(screen.queryByText("Compartilhado")).not.toBeInTheDocument();
});

it("conta casal ligada: seletor aparece", () => {
  useCasalAtivo.mockReturnValue({ casalAtivo: true });
  render(<EscopoToggle escopo="tudo" onChange={jest.fn()} />);
  expect(screen.getByText("Pessoal")).toBeInTheDocument();
  expect(screen.getByText("Compartilhado")).toBeInTheDocument();
  expect(screen.getByText("Tudo")).toBeInTheDocument();
});
