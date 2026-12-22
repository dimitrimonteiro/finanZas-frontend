import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import CompartilhadoCasal from "./CompartilhadoCasal";
import EscopoToggle from "./EscopoToggle";

jest.mock("axios", () => ({ get: jest.fn(), post: jest.fn(), delete: jest.fn() }));
jest.mock("../auth/AuthContext", () => ({
  useAuth: () => ({ currentUser: { uid: "eu", email: "eu@exemplo.com" } }),
}));


// Chakra não resolve no Jest deste projeto (mesmo padrão de Landing.test.js);
// mock mínimo que preserva semântica: botões, inputs, papéis ARIA e texto.
jest.mock("@chakra-ui/icons", () => ({
  CopyIcon: () => null,
  DeleteIcon: () => null,
  EmailIcon: () => null,
  LockIcon: () => null,
}));
jest.mock("@chakra-ui/react", () => {
  const React = require("react");
  const caixa = (tag) =>
    function Caixa({ children, ...props }) {
      const dom = {};
      Object.keys(props).forEach((k) => {
        if (k.startsWith("aria-") || k === "role" || k === "id") dom[k] = props[k];
      });
      return React.createElement(tag, dom, children);
    };
  return {
    Alert: caixa("div"),
    AlertIcon: () => null,
    Avatar: () => React.createElement("div", { "aria-hidden": "true" }),
    Badge: caixa("span"),
    Box: caixa("div"),
    Divider: () => React.createElement("hr"),
    Flex: caixa("div"),
    Heading: caixa("h2"),
    HStack: caixa("div"),
    Skeleton: caixa("div"),
    Text: caixa("span"),
    VStack: caixa("div"),
    Button: ({ children, onClick, isDisabled, isLoading, loadingText, role, ...props }) =>
      React.createElement(
        "button",
        {
          onClick,
          disabled: !!isDisabled || !!isLoading,
          role,
          "aria-checked": props["aria-checked"],
          "aria-label": props["aria-label"],
        },
        isLoading && loadingText ? loadingText : children
      ),
    Input: (props) =>
      React.createElement("input", {
        value: props.value,
        onChange: props.onChange,
        onKeyDown: props.onKeyDown,
        placeholder: props.placeholder,
        type: props.type || "text",
        "aria-label": props["aria-label"],
      }),
    useClipboard: () => ({ onCopy: jest.fn(), hasCopied: false, setValue: jest.fn() }),
    useToast: () => jest.fn(),
  };
});

const renderizar = (ui) => render(ui);

beforeEach(() => {
  jest.clearAllMocks();
  window.confirm = jest.fn(() => true);
});

it("sem grupo: convida por e-mail e mostra o código gerado", async () => {
  axios.get.mockResolvedValue({ data: { grupo: null, papel: null, membros: [], convitesPendentes: [] } });
  axios.post.mockResolvedValue({ data: { id: 1, email: "par@exemplo.com", codigo: "CASAL1" } });

  renderizar(<CompartilhadoCasal />);
  const campo = await screen.findByLabelText("E-mail da pessoa convidada");
  expect(screen.getByLabelText("Código de convite recebido")).toBeInTheDocument();

  await userEvent.type(campo, "par@exemplo.com");
  await userEvent.click(screen.getByRole("button", { name: /convidar por e-mail/i }));

  await waitFor(() => expect(screen.getByText("CASAL1")).toBeInTheDocument());
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringContaining("/compartilhado/convites"),
    { email: "par@exemplo.com" }
  );
});

it("aceita código de convite recebido", async () => {
  axios.get.mockResolvedValue({ data: { grupo: null, membros: [] } });
  axios.post.mockResolvedValue({
    data: {
      grupo: { id: 5 },
      papel: "MEMBRO",
      membros: [
        { usuarioId: "par", email: "par@exemplo.com", papel: "DONO" },
        { usuarioId: "eu", email: "eu@exemplo.com", papel: "MEMBRO" },
      ],
    },
  });

  renderizar(<CompartilhadoCasal />);
  await userEvent.type(await screen.findByLabelText("Código de convite recebido"), " casal1 ");
  await userEvent.click(screen.getByRole("button", { name: /aceitar convite/i }));

  await waitFor(() => expect(screen.getByText(/você é membro/i)).toBeInTheDocument());
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringContaining("/compartilhado/aceitar"),
    { codigo: "CASAL1" }
  );
  expect(screen.getByRole("button", { name: /sair do compartilhamento/i })).toBeInTheDocument();
});

it("dono vê membros com papel e pode remover", async () => {
  const comGrupo = {
    data: {
      grupo: { id: 5 },
      papel: "DONO",
      membros: [
        { usuarioId: "eu", email: "eu@exemplo.com", papel: "DONO" },
        { usuarioId: "par", email: "par@exemplo.com", papel: "MEMBRO" },
      ],
      convitesPendentes: [],
    },
  };
  axios.get
    .mockResolvedValueOnce(comGrupo)
    .mockResolvedValue({ data: { grupo: { id: 5 }, papel: "DONO", membros: [comGrupo.data.membros[0]] } });
  axios.delete.mockResolvedValue({ data: {} });

  renderizar(<CompartilhadoCasal />);
  expect(await screen.findByText("par@exemplo.com")).toBeInTheDocument();
  expect(screen.getByText("Dono")).toBeInTheDocument();
  expect(screen.getByText("Membro")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /remover/i }));
  await waitFor(() =>
    expect(axios.delete).toHaveBeenCalledWith(expect.stringContaining("/compartilhado/membros/par"))
  );
});

it("toggle de escopo marca o ativo e avisa a troca", async () => {
  const onChange = jest.fn();
  renderizar(<EscopoToggle escopo="pessoal" onChange={onChange} mostrarDescricao />);
  expect(screen.getByRole("radio", { name: "Pessoal" })).toHaveAttribute("aria-checked", "true");
  await userEvent.click(screen.getByRole("radio", { name: "Compartilhado" }));
  expect(onChange).toHaveBeenCalledWith("compartilhado");
});
