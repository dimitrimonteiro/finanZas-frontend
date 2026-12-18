const padrao =
  process.env.NODE_ENV === "production"
    ? "https://finanzas-backend-bw2f.onrender.com/api"
    : "http://localhost:8080/api";

export const API_URL = (process.env.REACT_APP_API_URL || padrao).replace(/\/$/, "");

// Número do bot no WhatsApp (somente dígitos, com DDI+DDD), ex.: 5511999999999.
// Sem a variável, os botões/atalhos de WhatsApp ficam ocultos em vez de
// apontarem para um número hardcoded no código.
export const WHATSAPP_NUMBER = (process.env.REACT_APP_WHATSAPP_NUMBER || "").replace(/\D/g, "");
export const WHATSAPP_URL = WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : null;
