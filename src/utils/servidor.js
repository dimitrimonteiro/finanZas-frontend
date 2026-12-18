// Distingue "servidor acordando" (cold start do plano gratuito) de erro
// de verdade, e espera o backend voltar para repetir a requisição sozinho.
//
// Acordando: sem resposta (timeout/rede) ou 502/503/504 do proxy enquanto
// a instância sobe. Erro real: qualquer 4xx (validação, auth, não achou)
// e 500 da aplicação — nesses casos não adianta esperar.

export const TEMPO_MAXIMO_ESPERA_MS = 150000; // cold start já levou 122s

export function classificarErro(error) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "sem-conexao";
  }
  const status = error?.response?.status;
  if (status == null) return "acordando"; // timeout ou falha de rede
  if (status === 502 || status === 503 || status === 504) return "acordando";
  return "erro";
}

export const ehServidorAcordando = (error) =>
  classificarErro(error) === "acordando";

// Só repete sozinho o que é seguro repetir: leituras e escritas
// idempotentes. POST de criação não entra — se a primeira tentativa foi
// processada e só a resposta se perdeu, repetir duplicaria o lançamento.
// Exceção: gerar recorrências do mês, que é idempotente por desenho.
export function podeRepetir(config) {
  const metodo = (config?.method || "get").toLowerCase();
  if (["get", "head", "put", "delete"].includes(metodo)) return true;
  return metodo === "post" && /\/recorrentes\/gerar/.test(config?.url || "");
}

const dormirPadrao = (ms) => new Promise((r) => setTimeout(r, ms));

// Poll até o backend responder qualquer HTTP (401/404 também é "acordou").
// Retorna true se acordou dentro da janela, false se estourou o prazo.
export async function esperarServidor({
  sondar,
  prazoMs = TEMPO_MAXIMO_ESPERA_MS,
  intervaloMs = 4000,
  dormir = dormirPadrao,
  agora = Date.now,
  aoEsperar,
} = {}) {
  const inicio = agora();
  for (;;) {
    if (await sondar()) return true;
    const decorrido = agora() - inicio;
    if (decorrido >= prazoMs) return false;
    aoEsperar?.(decorrido);
    await dormir(Math.min(intervaloMs, prazoMs - decorrido));
  }
}

// --- Estado global do overlay "Acordando o servidor..." ---
// Várias requisições falham juntas no cold start; elas compartilham a
// mesma espera e o mesmo overlay (contador de referências).
let esperaEmAndamento = null;
let ouvintes = new Set();
let estado = { visivel: false, desde: null };

function emitir() {
  ouvintes.forEach((fn) => fn(estado));
}

export function assinarEstadoServidor(fn) {
  ouvintes.add(fn);
  fn(estado);
  return () => ouvintes.delete(fn);
}

export function aguardarServidorAcordar(sondar) {
  if (!esperaEmAndamento) {
    estado = { visivel: true, desde: Date.now() };
    emitir();
    esperaEmAndamento = esperarServidor({ sondar }).finally(() => {
      esperaEmAndamento = null;
      estado = { visivel: false, desde: null };
      emitir();
    });
  }
  return esperaEmAndamento;
}
