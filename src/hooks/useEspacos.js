import { useEffect, useState } from "react";
import axios from "axios";
import { API_URL } from "../config";
import { normalizarEspacos } from "../utils/compartilhado";

// Espaços compartilhados de que o usuário é membro (GET /api/espacos).
// Usado pelos formulários para montar o seletor pessoal/compartilhado:
// sem espaço, o registro só pode ser pessoal (espacoId null).
export function useEspacos() {
  const [espacos, setEspacos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    axios
      .get(`${API_URL}/espacos`)
      .then(({ data }) => {
        if (vivo) setEspacos(normalizarEspacos(data));
      })
      .catch((error) => {
        console.error("Erro ao buscar espaços compartilhados:", error);
        if (vivo) setErro(true);
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  return { espacos, carregando, erro };
}

export default useEspacos;
