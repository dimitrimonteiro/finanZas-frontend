import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../auth/AuthContext";
import { usePreferenciasAlertas } from "./usePreferenciasAlertas";
import { filtrarAlertas, normalizarAlertas } from "../utils/alertas";
import { API_URL } from "../config";

// Alertas proativos calculados pelo backend (GET /api/alertas): fatura de
// cartão vencendo em até 7 dias, contas/saídas futuras próximas, orçamento
// em 80%/100% do mês e resumo dos últimos 7 dias. O uid vem do token no
// backend — nada de userId na query. O cliente só guarda, no localStorage,
// quais alertas já foram lidos e quais tipos estão ligados (preferências).
const INTERVALO_MIN_MS = 20000;

export function useNotificacoes() {
  const { currentUser } = useAuth();
  const { preferencias } = usePreferenciasAlertas();
  const [alertas, setAlertas] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(false);
  const [lidas, setLidas] = useState([]);
  const ultimoFetch = useRef(0);

  const storageKey = currentUser ? `finanzas_notif_lidas_${currentUser.uid}` : null;

  useEffect(() => {
    if (!storageKey) {
      setLidas([]);
      setAlertas(null);
      return;
    }
    try {
      setLidas(JSON.parse(localStorage.getItem(storageKey) || "[]"));
    } catch {
      setLidas([]);
    }
  }, [storageKey]);

  const persistir = (ids) => {
    const recorte = ids.slice(-200);
    setLidas(recorte);
    try {
      if (storageKey) localStorage.setItem(storageKey, JSON.stringify(recorte));
    } catch {
    }
  };

  const refresh = useCallback(
    async (forcar = false) => {
      if (!currentUser) return;
      const agora = Date.now();
      if (!forcar && agora - ultimoFetch.current < INTERVALO_MIN_MS) return;
      ultimoFetch.current = agora;

      setCarregando(true);
      try {
        const { data } = await axios.get(`${API_URL}/alertas`);
        setAlertas(normalizarAlertas(data));
        setErro(false);
      } catch (error) {
        // Mantém os alertas anteriores (se houver) e sinaliza o erro para
        // o sininho não mostrar "tudo certo" sem ter conseguido buscar.
        console.error("Erro ao buscar alertas:", error);
        setErro(true);
      } finally {
        setCarregando(false);
      }
    },
    [currentUser]
  );

  const notificacoes = useMemo(() => {
    if (!alertas) return [];
    return filtrarAlertas(alertas, preferencias).map((n) => ({
      ...n,
      lida: lidas.includes(n.id),
    }));
  }, [alertas, preferencias, lidas]);

  const naoLidas = notificacoes.filter((n) => !n.lida).length;

  const marcarComoLida = (id) => {
    if (!lidas.includes(id)) persistir([...lidas, id]);
  };

  const marcarTodasComoLidas = () => {
    const ids = notificacoes.map((n) => n.id);
    persistir([...new Set([...lidas, ...ids])]);
  };

  return {
    notificacoes,
    naoLidas,
    carregando: carregando && !alertas,
    erro: erro && !alertas,
    refresh,
    marcarComoLida,
    marcarTodasComoLidas,
  };
}
