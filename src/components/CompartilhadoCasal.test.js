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
    Select: (props) =>
      React.createElement(
        "select",
        { value: props.value, onChange: props.onChange, "aria-label": props["aria-label"] },
        props.children
      ),
    useClipboard: () => ({ onCopy: jest.fn(), hasCopied: false, setValue: jest.fn() }),
    useToast: () => jest.fn(),
  };
});

const ESPACO_DONO = {
  id: 7, nome: "Casal", donoUserId: "eu", papel: "DONO", dono: true, totalMembros: 2,
};
const MEMBROS = [
  { userId: "eu", email: "eu@exemplo.com", nome: "Eu", papel: "DONO", voce: true },
  { userId: "par", email: "par@exemplo.com", nome: "Par", papel: "MEMBRO", voce: false },
];

// Roteia os GETs pelo caminho, como o backend real.
function mockGets({ espacos = [], pendentes = [], membros = MEMBROS, convites = [] }) {
  axios.get.mockImplementation((url) => {
    if (url.endsWith("/espacos/convites/pendentes")) return Promise.resolve({ data: pendentes });
    if (/\/espacos\/\d+\/membros$/.test(url)) return Promise.resolve({ data: membros });
    if (/\/espacos\/\d+\/convites$/.test(url)) return Promise.resolve({ data: convites });
    if (url.endsWith("/espacos")) return Promise.resolve({ data: espacos });
    return Promise.reject(new Error(`GET inesperado: ${url}`));
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  window.confirm = jest.fn(() => true);
});

it("sem espaço: cria com POST /espacos { nome } e depois convida", async () => {
  mockGets({ espacos: [] });
  axios.post.mockResolvedValue({ data: ESPACO_DONO });

  render(<CompartilhadoCasal />);
  await userEvent.type(
    await screen.findByLabelText("Nome do espaço compartilhado"),
    "Casal"
  );
  expect(screen.getByLabelText("Código de convite recebido")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /criar espaço/i }));
  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringMatching(/\/espacos$/),
      { nome: "Casal" }
    )
  );
});

it("dono convida por e-mail e mostra o código só da criação", async () => {
  mockGets({ espacos: [ESPACO_DONO], convites: [] });
  axios.post.mockResolvedValue({
    data: {
      id: 3, espacoId: 7, espacoNome: "Casal",
      emailConvidado: "outra@exemplo.com", codigo: "ABCD-EFGH",
      status: "PENDENTE", expiraEm: "2026-12-29T10:00:00",
    },
  });

  render(<CompartilhadoCasal />);
  const campo = await screen.findByLabelText("E-mail da pessoa convidada");
  expect(await screen.findByText("par@exemplo.com")).toBeInTheDocument();
  expect(screen.getByText("Você é dono")).toBeInTheDocument();

  await userEvent.type(campo, "outra@exemplo.com");
  await userEvent.click(screen.getByRole("button", { name: /convidar por e-mail/i }));

  await waitFor(() => expect(screen.getByText("ABCD-EFGH")).toBeInTheDocument());
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringContaining("/espacos/7/convites"),
    { email: "outra@exemplo.com" }
  );
  expect(axios.get).toHaveBeenCalledWith(expect.stringContaining("/espacos/7/membros"));
  expect(axios.get).toHaveBeenCalledWith(expect.stringContaining("/espacos/7/convites"));
});

it("aceita código recebido com POST /espacos/convites/aceitar { codigo }", async () => {
  mockGets({ espacos: [] });
  axios.post.mockResolvedValue({
    data: { ...ESPACO_DONO, donoUserId: "par", papel: "MEMBRO", dono: false },
  });

  render(<CompartilhadoCasal />);
  await userEvent.type(await screen.findByLabelText("Código de convite recebido"), " abcd-efgh ");
  await userEvent.click(screen.getByRole("button", { name: /aceitar convite/i }));

  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/espacos/convites/aceitar"),
      { codigo: "ABCD-EFGH" }
    )
  );
});

it("convite pendente para o meu e-mail aceita por conviteId", async () => {
  mockGets({
    espacos: [],
    pendentes: [{
      id: 11, espacoId: 7, espacoNome: "Casal", emailConvidado: "eu@exemplo.com",
      codigo: null, status: "PENDENTE", expiraEm: "2026-12-29T10:00:00",
    }],
  });
  axios.post.mockResolvedValue({
    data: { ...ESPACO_DONO, donoUserId: "par", papel: "MEMBRO", dono: false },
  });

  render(<CompartilhadoCasal />);
  expect(await screen.findByText(/convites para você/i)).toBeInTheDocument();
  // Primeiro botão é o do convite pendente; o segundo é o do código colado.
  await userEvent.click(screen.getAllByRole("button", { name: /aceitar convite/i })[0]);

  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining("/espacos/convites/aceitar"),
      { conviteId: 11 }
    )
  );
});

it("dono remove membro e revoga convite pendente", async () => {
  mockGets({
    espacos: [ESPACO_DONO],
    convites: [{
      id: 3, espacoId: 7, espacoNome: "Casal", emailConvidado: "outra@exemplo.com",
      codigo: null, status: "PENDENTE", expiraEm: "2026-12-29T10:00:00",
    }],
  });
  axios.delete.mockResolvedValue({ data: {} });

  render(<CompartilhadoCasal />);
  expect(await screen.findByText("par@exemplo.com")).toBeInTheDocument();
  expect(screen.getByText("Dono")).toBeInTheDocument();
  expect(screen.getByText("Membro")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: /remover/i }));
  await waitFor(() =>
    expect(axios.delete).toHaveBeenCalledWith(
      expect.stringContaining("/espacos/7/membros/par")
    )
  );

  await waitFor(() =>
    expect(screen.getByRole("button", { name: /cancelar/i })).not.toBeDisabled()
  );
  await userEvent.click(screen.getByRole("button", { name: /cancelar/i }));
  await waitFor(() =>
    expect(axios.delete).toHaveBeenCalledWith(
      expect.stringContaining("/espacos/7/convites/3")
    )
  );
});

it("membro sai com POST /espacos/{id}/sair e não lista convites", async () => {
  mockGets({
    espacos: [{ ...ESPACO_DONO, donoUserId: "par", papel: "MEMBRO", dono: false }],
  });
  axios.post.mockResolvedValue({ data: {} });

  render(<CompartilhadoCasal />);
  expect(await screen.findByText("Você é membro")).toBeInTheDocument();
  expect(screen.queryByLabelText("E-mail da pessoa convidada")).not.toBeInTheDocument();
  expect(axios.get).not.toHaveBeenCalledWith(expect.stringContaining("/espacos/7/convites"));

  await userEvent.click(screen.getByRole("button", { name: /sair do espaço/i }));
  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith(expect.stringContaining("/espacos/7/sair"))
  );
});

it("toggle de escopo marca o ativo e avisa a troca", async () => {
  const onChange = jest.fn();
  render(<EscopoToggle escopo="pessoal" onChange={onChange} mostrarDescricao />);
  expect(screen.getByRole("radio", { name: "Pessoal" })).toHaveAttribute("aria-checked", "true");
  await userEvent.click(screen.getByRole("radio", { name: "Compartilhado" }));
  expect(onChange).toHaveBeenCalledWith("compartilhado");
});
