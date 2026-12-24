import { useCallback, useEffect, useState } from "react";
import {
  EVENTO_ESCOPO,
  escopoValido,
  lerEscopo,
  salvarEscopo,
} from "../utils/compartilhado";

import { useCasalAtivo } from "./useCasalAtivo";

// Escopo pessoal/compartilhado/tudo persistido por usuário e sincronizado
// entre dashboard e relatórios (mesma aba via evento, outras abas via
// evento "storage").
export function useEscopoCompartilhado(uid) {
  const { casalAtivo } = useCasalAtivo();
  const [escopo, setEscopo] = useState(() => lerEscopo(uid));

  useEffect(() => {
    setEscopo(lerEscopo(uid));
  }, [uid]);

  useEffect(() => {
    const aoMudar = (event) => {
      const detalhe = event.detail || {};
      if (!detalhe.uid || detalhe.uid === uid) {
        setEscopo(escopoValido(detalhe.escopo));
      }
    };
    const aoMudarStorage = () => setEscopo(lerEscopo(uid));
    window.addEventListener(EVENTO_ESCOPO, aoMudar);
    window.addEventListener("storage", aoMudarStorage);
    return () => {
      window.removeEventListener(EVENTO_ESCOPO, aoMudar);
      window.removeEventListener("storage", aoMudarStorage);
    };
  }, [uid]);

  const alterar = useCallback(
    (novo) => {
      const valor = salvarEscopo(uid, novo);
      setEscopo(valor);
      window.dispatchEvent(
        new CustomEvent(EVENTO_ESCOPO, { detail: { uid, escopo: valor } })
      );
    },
    [uid]
  );

  // Conta casal desligada: só o pessoal aparece, sem apagar a escolha
  // salva — religar volta ao escopo que estava.
  return [casalAtivo ? escopo : "pessoal", alterar];
}

export default useEscopoCompartilhado;
