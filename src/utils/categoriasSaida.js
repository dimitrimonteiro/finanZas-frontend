export const categoriasSaida = {
  moradia: { icon: "🏠", label: "Moradia", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  alimentacao: { icon: "🍽️", label: "Alimentação", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  transporte: { icon: "🚗", label: "Transporte", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  lazer: { icon: "🎮", label: "Lazer", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  saude: { icon: "💊", label: "Saúde", gradient: "linear(to-r, #2fbf71, #2fbf71)" },
  educacao: { icon: "📚", label: "Educação", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  assinaturas: { icon: "📺", label: "Assinaturas", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
  outros: { icon: "💸", label: "Outros", gradient: "linear(to-r, #7c5cff, #7c5cff)" },
};

const categoriaMetas = { icon: "🎯", label: "Metas", gradient: "linear(to-r, #7c5cff, #7c5cff)" };

export const categoriaDe = (key) =>
  key === "metas" ? categoriaMetas : categoriasSaida[key] || categoriasSaida.outros;