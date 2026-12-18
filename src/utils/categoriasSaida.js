import { ArrowDownIcon, ArrowForwardIcon, AttachmentIcon, ChatIcon, CheckCircleIcon, StarIcon, ViewIcon } from "@chakra-ui/icons";

export const categoriasSaida = {
  moradia: { icon: ViewIcon, label: "Moradia", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  alimentacao: { icon: ChatIcon, label: "Alimentação", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  transporte: { icon: ArrowForwardIcon, label: "Transporte", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  lazer: { icon: StarIcon, label: "Lazer", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  saude: { icon: CheckCircleIcon, label: "Saúde", gradient: "linear(to-r, #2fbf71, #2fbf71)" },
  educacao: { icon: AttachmentIcon, label: "Educação", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  assinaturas: { icon: ViewIcon, label: "Assinaturas", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  outros: { icon: ArrowDownIcon, label: "Outros", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
};

const categoriaMetas = { icon: StarIcon, label: "Metas", gradient: "linear(to-r, #7c5cff, #7c5cff)" };

export const categoriaDe = (key) =>
  key === "metas" ? categoriaMetas : categoriasSaida[key] || categoriasSaida.outros;