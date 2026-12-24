import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { API_URL } from "../config";
import { useAuth } from "../auth/AuthContext";
import {
  EVENTO_CASAL,
  lerCasalAtivo,
  salvarCasalAtivo,
} from "../utils/compartilhado";

// Conta casal ligada/desligada, persistida no backend por usuário
// (GET/PUT /preferencias/casal) com cache local e sincronização entre
// telas/abas. Vários componentes usam o hook na mesma tela, então a
// consulta inicial é compartilhada por um cache de módulo.
let cacheUid = null;
let cacheConsulta = null;

function consultarBackend(uid) {
  if (cacheUid !== uid || !cacheConsulta) {
    cacheUid = uid;
    cacheConsulta = Promise.resolve()
      .then(() => axios.get(`${API_URL}/preferencias/casal`))
      .then(({ data }) => (typeof data?.ativo === "boolean" ? data.ativo : null))
      .catch(() => null);
  }
  return cacheConsulta;
}

export function useCasalAtivo() {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid;
  const [casalAtivo, setCasalAtivo] = useState(() => lerCasalAtivo(uid));

  useEffect(() => {
    setCasalAtivo(lerCasalAtivo(uid));
    if (!uid) return undefined;
    let vivo = true;
    consultarBackend(uid).then((ativo) => {
      if (vivo && ativo !== null) {
        setCasalAtivo(salvarCasalAtivo(uid, ativo));
      }
    });
    return () => {
      vivo = false;
    };
  }, [uid]);

  useEffect(() => {
    const aoMudar = (event) => {
      const detalhe = event.detail || {};
      if (!detalhe.uid || detalhe.uid === uid) {
        setCasalAtivo(detalhe.ativo !== false);
      }
    };
    const aoMudarStorage = () => setCasalAtivo(lerCasalAtivo(uid));
    window.addEventListener(EVENTO_CASAL, aoMudar);
    window.addEventListener("storage", aoMudarStorage);
    return () => {
      window.removeEventListener(EVENTO_CASAL, aoMudar);
      window.removeEventListener("storage", aoMudarStorage);
    };
  }, [uid]);

  // Aplica na hora (cache local + evento) e persiste no backend.
  // Retorna true se sincronizou; false = ficou só neste aparelho.
  const alterarCasalAtivo = useCallback(
    async (ativo) => {
      const valor = salvarCasalAtivo(uid, ativo);
      setCasalAtivo(valor);
      cacheUid = uid;
      cacheConsulta = Promise.resolve(valor);
      window.dispatchEvent(
        new CustomEvent(EVENTO_CASAL, { detail: { uid, ativo: valor } })
      );
      try {
        await axios.put(`${API_URL}/preferencias/casal`, { ativo: valor });
        return true;
      } catch (e) {
        console.error("Conta casal salva localmente; backend indisponível", e);
        return false;
      }
    },
    [uid]
  );

  return { casalAtivo, alterarCasalAtivo };
}

export default useCasalAtivo;
