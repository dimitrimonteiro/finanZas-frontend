import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import {
  EVENTO_PREFERENCIAS_ALERTAS,
  lerPreferencias,
  preferenciasPadrao,
  salvarPreferencias,
} from "../utils/alertas";

// Preferências de alertas do usuário logado (localStorage, por uid).
// Todas as instâncias (sininho desktop/mobile, Configurações) escutam o
// evento de mudança e relêem, então ligar/desligar num lugar reflete no
// badge na hora.
export function usePreferenciasAlertas() {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid || null;
  const [preferencias, setPreferencias] = useState(preferenciasPadrao);

  useEffect(() => {
    setPreferencias(lerPreferencias(uid));
  }, [uid]);

  useEffect(() => {
    const aoMudar = (event) => {
      if (!event.detail?.uid || event.detail.uid === uid) {
        setPreferencias(lerPreferencias(uid));
      }
    };
    window.addEventListener(EVENTO_PREFERENCIAS_ALERTAS, aoMudar);
    return () => window.removeEventListener(EVENTO_PREFERENCIAS_ALERTAS, aoMudar);
  }, [uid]);

  const alternarPreferencia = useCallback(
    (tipo, ligado) => {
      setPreferencias(salvarPreferencias(uid, { ...preferencias, [tipo]: ligado }));
    },
    [uid, preferencias]
  );

  return { preferencias, alternarPreferencia };
}
