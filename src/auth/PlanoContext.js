import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config";
import { normalizarAssinatura } from "../utils/planos";
import { useAuth } from "./AuthContext";

// Plano efetivo do usuário (GET /api/assinatura). `pro === null` enquanto
// carrega ou se a consulta falhar: nesse caso não bloqueamos a interface
// (o backend continua sendo a autoridade e responde 403 para free).
const PlanoContext = createContext({ pro: null, carregando: true, irParaAssinatura: () => {} });

export const usePlano = () => useContext(PlanoContext);

export function PlanoProvider({ children }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [pro, setPro] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setPro(null);
      setCarregando(false);
      return undefined;
    }
    let vivo = true;
    setCarregando(true);
    axios
      .get(`${API_URL}/assinatura`)
      .then(({ data }) => {
        if (vivo) setPro(normalizarAssinatura(data).pro);
      })
      .catch(() => {
        if (vivo) setPro(null);
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, [currentUser]);

  const irParaAssinatura = useCallback(
    (recurso) => {
      const motivo = recurso ? `?motivo=${encodeURIComponent(recurso)}` : "";
      navigate(`/assinatura${motivo}`);
    },
    [navigate]
  );

  return (
    <PlanoContext.Provider value={{ pro, carregando, irParaAssinatura }}>
      {children}
    </PlanoContext.Provider>
  );
}
