import React, { useEffect, useRef, useState } from "react";
import { Link as RouterLink, Navigate } from "react-router-dom";
import { MoonIcon, SunIcon } from "@chakra-ui/icons";
import { useAuth } from "../auth/AuthContext";
import { WHATSAPP_URL } from "../config";
import "./Landing.css";

// Landing pública ("/"). Design: página preta, header pill flutuante,
// hero centralizado com phone mock, reveals contidos — inspirado em LPs
// modernas, conteúdo e código próprios. Sem barra de progresso de scroll
// e sem marquee (a referência não tem). Claims honestas: sem usuários,
// depoimentos ou preços inventados. Tema escuro é o padrão; toggle no
// header alterna claro/escuro e persiste a escolha.
function temaInicial() {
  try {
    const salvo = window.localStorage.getItem("finanzas-tema");
    if (salvo === "escuro" || salvo === "claro") return salvo;
  } catch (e) { /* sem storage */ }
  return "escuro";
}

// Header: some ao rolar para baixo e SÓ volta ao rolar para cima (ou no
// topo). Parar de rolar mantém o estado — nenhum timer/idle o traz de volta.
export function proximoEstadoHeader(oculto, y, ultimoY) {
  if (y <= 140) return { oculto: false, ultimoY: y };
  const delta = y - ultimoY;
  if (delta > 6) return { oculto: true, ultimoY: y };
  if (delta < -6) return { oculto: false, ultimoY: y };
  return { oculto, ultimoY };
}

function useMovimentoReduzido() {
  const [reduzido, setReduzido] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduzido(mq.matches);
    const ouvir = (e) => setReduzido(e.matches);
    if (mq.addEventListener) mq.addEventListener("change", ouvir);
    return () => mq.removeEventListener && mq.removeEventListener("change", ouvir);
  }, []);
  return reduzido;
}

function Reveal({ children, atraso = 0 }) {
  const ref = useRef(null);
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setVisivel(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`lz-reveal ${visivel ? "is-visible" : ""}`}
      style={{ transitionDelay: `${atraso}ms` }}
    >
      {children}
    </div>
  );
}

const icone = (d) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONES = {
  raio: "M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2z",
  chat: "M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z",
  grafico: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  alvo: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  escudo: "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z",
  cadeado: "M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5zM12 16v2",
  download: "M12 3v12m0 0 4-4m-4 4-4-4M4 21h16",
  olho: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  cartao: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4",
  importar: "M12 15V3m0 0 4 4m-4-4L8 7M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  grade: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
};

const conversa = [
  { de: "usuario", conteudo: "gastei 42,90 no mercado" },
  { de: "bot", conteudo: (<>Registrado ✓<br /><strong>− R$ 42,90</strong> · Alimentação · hoje</>) },
  { de: "usuario", conteudo: "recebi 2 mil e 500 de salário" },
  { de: "bot", conteudo: (<>Registrado ✓<br /><strong>+ R$ 2.500,00</strong> · Salário · hoje</>) },
  { de: "usuario", conteudo: "paguei a luz, 187" },
  { de: "bot", conteudo: (<>Registrado ✓<br /><strong>− R$ 187,00</strong> · Moradia · hoje</>) },
];
const SALDO_FINAL = 2270.1;

function ChatMock() {
  const reduzido = useMovimentoReduzido();
  const [passo, setPasso] = useState(0);
  const [saldo, setSaldo] = useState(0);

  useEffect(() => {
    if (reduzido) {
      setPasso(conversa.length);
      setSaldo(SALDO_FINAL);
      return undefined;
    }
    let timer;
    if (passo < conversa.length) {
      const proximaEhBot = conversa[passo].de === "bot";
      timer = setTimeout(() => setPasso((v) => v + 1), proximaEhBot ? 1150 : 750);
    } else {
      timer = setTimeout(() => { setPasso(0); setSaldo(0); }, 5200);
    }
    return () => clearTimeout(timer);
  }, [passo, reduzido]);

  useEffect(() => {
    if (reduzido || passo < conversa.length) return undefined;
    let raf;
    const inicio = performance.now();
    const animar = (agora) => {
      const t = Math.min((agora - inicio) / 1300, 1);
      setSaldo(SALDO_FINAL * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(animar);
    };
    raf = requestAnimationFrame(animar);
    return () => cancelAnimationFrame(raf);
  }, [passo, reduzido]);

  const digitando = !reduzido && passo < conversa.length && conversa[passo].de === "bot";
  const saldoTexto = saldo.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="lz-phone-screen" aria-label="Exemplo de conversa com o FinanZas no WhatsApp">
      <div className="lz-chat-head">
        <img src="/finanzas_icon.svg" alt="" />
        <div>
          <div className="lz-chat-name">FinanZas</div>
          <div className="lz-chat-status">{digitando ? "digitando…" : "registrando pelo WhatsApp"}</div>
        </div>
      </div>
      <div className="lz-chat-body">
        {conversa.map((msg, i) => (
          <div key={i} className={`lz-bubble-row ${msg.de === "usuario" ? "is-user" : ""}`}>
            <div className={`lz-bubble ${i < passo ? "is-visible" : ""}`} aria-hidden={i >= passo}>
              {msg.conteudo}
            </div>
          </div>
        ))}
        <div className={`lz-bubble lz-typing ${digitando ? "is-visible" : ""}`} aria-hidden="true">
          <span className="lz-typing-dot" /><span className="lz-typing-dot" /><span className="lz-typing-dot" />
        </div>
      </div>
      <div className="lz-balance">
        <div className="lz-balance-row">
          <span className="lz-balance-label">Saldo do mês</span>
          <span className="lz-balance-value" aria-label="Saldo do mês: R$ 2.270,10">
            <span aria-hidden="true">{saldoTexto}</span>
          </span>
        </div>
        <div className="lz-bar">
          <div className="lz-bar-fill" style={{ width: passo >= conversa.length ? "72%" : "0%" }} />
        </div>
        <div className="lz-balance-note">Dentro do orçamento de alimentação</div>
      </div>
    </div>
  );
}

const recursos = [
  { icone: "raio", titulo: "Lançamento rápido em português",
    texto: "Escreva do seu jeito — “gastei 42,90 no mercado”, “recebi 2 mil e 500 de salário” — e o FinanZas entende valor, tipo e categoria. Se algo ficar ambíguo, ele pergunta em vez de adivinhar." },
  { icone: "chat", titulo: "WhatsApp como atalho",
    texto: "Vincule seu número e registre entradas e saídas pela conversa, sem abrir o app. O painel web continua sendo onde você vê tudo organizado." },
  { icone: "grade", titulo: "Dashboard customizável",
    texto: "Arraste os widgets, escolha o tamanho de cada um e esconda o que você não usa — o layout fica salvo na sua conta. Entradas, saídas, saldo e gasto por categoria, do seu jeito." },
  { icone: "grafico", titulo: "Projeção dos próximos meses",
    texto: "Veja como ficam os próximos meses somando lançamentos já cadastrados, recorrências e parcelas. Sem surpresa no fim do mês — nem no seguinte." },
  { icone: "importar", titulo: "Importação OFX e PDF",
    texto: "Envie o extrato OFX ou o PDF da fatura, revise os lançamentos encontrados — duplicados já vêm desmarcados — e confirme. Sem senha bancária, sem conectar o banco." },
  { icone: "cartao", titulo: "Cartões e faturas",
    texto: "Fatura atual, próxima fatura, limite usado e disponível. Lance uma compra parcelada e as parcelas entram sozinhas na projeção." },
  { icone: "alvo", titulo: "Metas, recorrências e orçamentos",
    texto: "Crie objetivos, registre aportes, deixe contas mensais entrarem sozinhas e defina limites por categoria com alerta antes do fim do mês." },
  { icone: "download", titulo: "Relatórios sem esforço",
    texto: "Entradas vs saídas, distribuição de despesas, fixas vs variáveis e evolução mensal — com exportação em PDF quando precisar mostrar ou guardar." },
];

const splits = [
  { rotulo: "Registre", titulo: "Fale do seu jeito. Ele entende.",
    texto: "Nada de formulário com vinte campos. Uma frase em português vira lançamento com valor, categoria e data — no painel ou pelo WhatsApp. Tem extrato? Importe o OFX ou o PDF da fatura e revise antes de salvar. Valor confuso? O FinanZas pergunta em vez de chutar com o seu dinheiro.",
    linhas: [["Mercado", "Alimentação", "− R$ 42,90", false],
             ["Salário", "Receita", "+ R$ 2.500,00", true],
             ["Conta de luz", "Moradia", "− R$ 187,00", false]],
    flutuante: ["Registrado em segundos", "sem abrir planilha"] },
  { rotulo: "Acompanhe", titulo: "O mês inteiro, em um olhar.",
    texto: "Saldo, entradas, saídas e gasto por categoria em um dashboard que você monta do seu jeito: arraste, redimensione e esconda widgets. A projeção mostra os próximos meses, e os orçamentos dizem se você está dentro, perto ou acima do limite — antes de o mês acabar.",
    linhas: [["Alimentação", "orçamento R$ 900", "R$ 648", false],
             ["Transporte", "orçamento R$ 400", "R$ 212", false],
             ["Lazer", "orçamento R$ 300", "R$ 96", false]],
    flutuante: ["72% do orçamento", "de alimentação usado"] },
  { rotulo: "Planeje", titulo: "Metas que saem do papel.",
    texto: "Reserva de emergência, viagem, um objetivo qualquer: crie a meta, registre aportes e veja o progresso. Recorrências cuidam das contas que se repetem todo mês.",
    linhas: [["Reserva de emergência", "meta R$ 10.000", "R$ 4.250", true],
             ["Viagem", "meta R$ 3.500", "R$ 1.180", true],
             ["Aluguel (recorrente)", "todo dia 10", "− R$ 1.600,00", false]],
    flutuante: ["42% da reserva", "continue assim"] },
];

const seguranca = [
  { icone: "escudo", titulo: "Nunca mexe no seu dinheiro",
    texto: "O FinanZas só organiza o que você registra. Não movimenta valores, não faz pagamentos e não acessa suas contas." },
  { icone: "cadeado", titulo: "Sem senha bancária",
    texto: "Nenhuma credencial de banco é pedida, vista ou guardada. Sem conexão via Open Finance." },
  { icone: "olho", titulo: "Conta protegida",
    texto: "Login com e-mail e senha ou Google, com verificação de identidade e sessões protegidas." },
  { icone: "download", titulo: "Seus dados são seus",
    texto: "Importe extrato OFX ou PDF quando quiser e exporte tudo em CSV, no espírito da LGPD. Sair não custa seu histórico." },
];

const perguntas = [
  { q: "O FinanZas acessa minha conta bancária?",
    a: "Não. Você registra suas entradas e saídas manualmente, pelo WhatsApp ou importando um arquivo OFX/PDF que você mesmo envia. O FinanZas não pede senha de banco, não conecta via Open Finance e não movimenta dinheiro." },
  { q: "Preciso pagar para começar?",
    a: "Não. No lançamento, o FinanZas é gratuito e sem cartão. O plano Pro está em breve, ainda sem preço definido — e qualquer cobrança futura será opcional e anunciada antes." },
  { q: "Como importo meu extrato ou fatura?",
    a: "Nas configurações, envie o arquivo OFX do seu banco ou o PDF da fatura/extrato. O FinanZas lista os lançamentos encontrados, já desmarca os duplicados e só salva o que você revisar e confirmar. Nenhuma senha bancária é pedida." },
  { q: "Como funciona o registro pelo WhatsApp?",
    a: "Depois de criar a conta, você vincula seu número nas configurações e passa a mandar mensagens como “paguei 120 de luz”. O bot confirma o registro e o lançamento aparece no painel." },
  { q: "E se eu escrever um valor confuso?",
    a: "O FinanZas foi feito para não adivinhar com o seu dinheiro: valores ambíguos são recusados ou geram uma pergunta de confirmação, em vez de virarem um número errado no seu histórico." },
  { q: "Posso sair e levar meus dados?",
    a: "Sim. A exportação em CSV está nas configurações e traz seu histórico completo, no espírito da LGPD: seus dados são seus." },
];

function Secao({ id, rotulo, titulo, sub, children }) {
  return (
    <section id={id} className="lz-section lz-anchor">
      <div className="lz-wrap">
        <Reveal>
          <div className="lz-eyebrow">{rotulo}</div>
          <h2>{titulo}</h2>
          {sub && <p className="lz-section-sub">{sub}</p>}
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export default function Landing() {
  const { currentUser } = useAuth();
  const [tema, setTema] = useState(temaInicial);
  const [headerOculto, setHeaderOculto] = useState(false);
  const [periodo, setPeriodo] = useState("mensal");
  const [faqAberta, setFaqAberta] = useState(0);
  const reduzido = useMovimentoReduzido();
  const escuro = tema === "escuro";
  const parallaxRef = useRef(null);

  const alternarTema = () => {
    const proximo = escuro ? "claro" : "escuro";
    setTema(proximo);
    try { window.localStorage.setItem("finanzas-tema", proximo); } catch (e) {}
    document.documentElement.dataset.tema = proximo;
  };

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.body.style.background = escuro ? "#050505" : "#fafafa";
    return () => { document.body.style.background = ""; };
  }, [tema, escuro]);

  useEffect(() => {
    document.documentElement.classList.add("lz-smooth");
    let ultimoY = window.scrollY;
    let raf = null;
    const aoRolar = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const y = window.scrollY;
        setHeaderOculto((oculto) => {
          const proximo = proximoEstadoHeader(oculto, y, ultimoY);
          ultimoY = proximo.ultimoY;
          return proximo.oculto;
        });
        if (parallaxRef.current && !reduzido) {
          const limitado = Math.min(y, 700);
          parallaxRef.current.style.transform = `translateY(${limitado * -0.05}px)`;
        }
      });
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      document.documentElement.classList.remove("lz-smooth");
      window.removeEventListener("scroll", aoRolar);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduzido]);

  if (currentUser) return <Navigate to="/dashboard" replace />;

  return (
    <div className="lz" data-tema={tema}>
      <header className={`lz-header ${headerOculto ? "is-hidden" : ""}`}>
        <RouterLink to="/" className="lz-brand" aria-label="FinanZas — início">
          <img src="/finanzas_icon.svg" alt="" />
          <span>FinanZas</span>
        </RouterLink>
        <nav className="lz-nav" aria-label="Navegação principal">
          <a className="lz-navlink" href="#recursos">Recursos</a>
          <a className="lz-navlink" href="#como-funciona">Como funciona</a>
          <a className="lz-navlink" href="#planos">Planos</a>
          <a className="lz-navlink" href="#faq">Dúvidas</a>
          <button
            type="button"
            className="lz-theme-btn"
            onClick={alternarTema}
            aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
            aria-pressed={escuro}
            title={escuro ? "Tema claro" : "Tema escuro"}
          >
            {escuro ? <SunIcon /> : <MoonIcon />}
          </button>
          <RouterLink to="/login" className="lz-navlink">Entrar</RouterLink>
          <RouterLink to="/cadastro" className="lz-header-cta">Começar grátis</RouterLink>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="lz-hero">
          <div className="lz-wrap">
            <h1 className="lz-hero-item" style={{ animationDelay: ".05s" }}>
              Seu dinheiro, registrado em <span className="lz-accent-word">segundos.</span>
            </h1>
            <p className="lz-hero-sub lz-hero-item" style={{ animationDelay: ".18s" }}>
              Controle financeiro pessoal sem planilha: lance gastos e ganhos
              escrevendo em português — no painel ou pelo WhatsApp — e veja o
              mês inteiro com clareza.
            </p>
            <div className="lz-hero-cta lz-hero-item" style={{ animationDelay: ".31s" }}>
              <RouterLink to="/cadastro" className="lz-btn">Criar conta grátis</RouterLink>
              {WHATSAPP_URL ? (
                <a className="lz-btn lz-btn-outline" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                  Conhecer no WhatsApp
                </a>
              ) : (
                <a className="lz-btn lz-btn-outline" href="#como-funciona">Ver como funciona</a>
              )}
            </div>
            <div className="lz-hero-trust lz-hero-item" style={{ animationDelay: ".44s" }}>
              <span>Sem conectar banco</span>
              <span>Sem cartão de crédito</span>
              <span>Exporte seus dados</span>
            </div>

            <div className="lz-phone-stage lz-hero-item" style={{ animationDelay: ".55s" }}>
              <div className="lz-chip lz-chip-b" aria-hidden="true">+ R$ 2.500,00 salário</div>
              <div className="lz-chip lz-chip-a" aria-hidden="true">Meta: 42% concluída</div>
              <div className="lz-float-card lz-float-left" aria-hidden="true">
                <div className="lz-float-label">Saldo do mês</div>
                <div className="lz-float-value">R$ 2.270,10</div>
                <div className="lz-float-note">dentro do orçamento</div>
              </div>
              <div className="lz-float-card lz-float-right" aria-hidden="true">
                <div className="lz-float-label">Pode gastar ainda</div>
                <div className="lz-float-value">R$ 486,00</div>
                <div className="lz-float-note">em alimentação</div>
              </div>
              <div ref={parallaxRef}>
                <div className="lz-phone"><ChatMock /></div>
              </div>
            </div>

            <div className="lz-trust">
              {[
                ["Segundos", "para registrar um lançamento, em português"],
                ["100%", "dos seus dados exportáveis em CSV"],
                ["R$ 0", "para começar no lançamento, sem cartão"],
              ].map(([valor, rotulo], i) => (
                <Reveal key={rotulo} atraso={i * 110}>
                  <div className="lz-trust-value">{valor}</div>
                  <div className="lz-trust-label">{rotulo}</div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Recursos 2x2 */}
        <Secao id="recursos" rotulo="Recursos" titulo="Tudo que você precisa. Nada que atrapalhe.">
          <div className="lz-grid-2">
            {recursos.map((r, i) => (
              <Reveal key={r.titulo} atraso={(i % 2) * 110}>
                <article className="lz-feature">
                  <div className="lz-icon-tile">{icone(ICONES[r.icone])}</div>
                  <h3>{r.titulo}</h3>
                  <p>{r.texto}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </Secao>

        {/* Splits alternados */}
        <section id="como-funciona" className="lz-anchor" style={{ padding: "0 0 clamp(40px,6vw,80px)" }}>
          <div className="lz-wrap">
            <Reveal>
              <div className="lz-eyebrow">Como funciona</div>
              <h2 style={{ fontSize: "clamp(34px,4.6vw,52px)", lineHeight: 1.1, fontWeight: 650, letterSpacing: "-.03em", textAlign: "center", maxWidth: 760, margin: "18px auto 0" }}>
                Registre, acompanhe, planeje.
              </h2>
            </Reveal>
            {splits.map((s, i) => (
              <div key={s.titulo} className={`lz-split ${i % 2 ? "is-reversed" : ""}`}>
                <Reveal>
                  <div className="lz-split-text">
                    <div className="lz-eyebrow" style={{ textAlign: "left" }}>{s.rotulo}</div>
                    <h3 style={{ fontSize: "clamp(28px,3.6vw,40px)", marginTop: 14 }}>{s.titulo}</h3>
                    <p style={{ fontSize: 17.5 }}>{s.texto}</p>
                  </div>
                </Reveal>
                <Reveal atraso={130}>
                  <div className="lz-split-visual">
                    <div className="lz-ui-card" aria-hidden="true">
                      {s.linhas.map(([nome, detalhe, valor, positivo]) => (
                        <div className="lz-ui-row" key={nome}>
                          <span>{nome} <span className="lz-ui-muted">· {detalhe}</span></span>
                          <span className={positivo ? "lz-ui-pos" : "lz-ui-neg"}>{valor}</span>
                        </div>
                      ))}
                    </div>
                    <div className="lz-glass-overlap" aria-hidden="true">
                      <div className="lz-float-value" style={{ fontSize: 19 }}>{s.flutuante[0]}</div>
                      <div className="lz-float-label">{s.flutuante[1]}</div>
                    </div>
                  </div>
                </Reveal>
              </div>
            ))}
          </div>
        </section>

        {/* Segurança */}
        <Secao id="seguranca" rotulo="Segurança e privacidade"
          titulo="O FinanZas nunca mexe no seu dinheiro."
          sub="Ele só organiza o que você registra — e você pode exportar ou apagar seus dados quando quiser.">
          <div className="lz-security-list">
            {seguranca.map((s, i) => (
              <Reveal key={s.titulo} atraso={i * 90}>
                <article className="lz-security-card">
                  <div className="lz-icon-tile">{icone(ICONES[s.icone])}</div>
                  <div><h3>{s.titulo}</h3><p>{s.texto}</p></div>
                </article>
              </Reveal>
            ))}
          </div>
        </Secao>

        {/* Planos */}
        <Secao id="planos" rotulo="Planos" titulo="Comece grátis. Sem letra miúda.">
          <div className="lz-segmented-wrap">
            <div className="lz-segmented" role="group" aria-label="Período do plano">
              <button type="button" className={periodo === "mensal" ? "is-active" : ""}
                aria-pressed={periodo === "mensal"} onClick={() => setPeriodo("mensal")}>Mensal</button>
              <button type="button" className={periodo === "anual" ? "is-active" : ""}
                aria-pressed={periodo === "anual"} onClick={() => setPeriodo("anual")}>Anual</button>
            </div>
          </div>
          <div className="lz-pricing">
            <Reveal>
              <article className="lz-plan">
                <div className="lz-plan-name">Essencial</div>
                <div className="lz-plan-price">Grátis</div>
                <div className="lz-plan-per">para conhecer</div>
                <ul>
                  <li>Lançamento rápido em português</li>
                  <li>Dashboard do mês</li>
                  <li>Importação OFX/PDF e exportação em CSV</li>
                </ul>
                <RouterLink to="/cadastro" className="lz-btn lz-btn-outline">Criar conta</RouterLink>
              </article>
            </Reveal>
            <Reveal atraso={120}>
              <article className="lz-plan is-highlight">
                <div className="lz-plan-badge">Lançamento</div>
                <div className="lz-plan-name">Completo</div>
                <div className="lz-plan-price">Grátis</div>
                <div className="lz-plan-per">{periodo === "mensal" ? "neste momento, sem cartão" : "neste momento, sem cartão"}</div>
                <ul>
                  <li>Tudo do Essencial</li>
                  <li>Cartões, faturas e parcelas</li>
                  <li>Projeção dos próximos meses</li>
                  <li>Metas, recorrências e orçamentos</li>
                  <li>Registro pelo WhatsApp e relatórios</li>
                </ul>
                <RouterLink to="/cadastro" className="lz-btn">Criar conta grátis</RouterLink>
              </article>
            </Reveal>
            <Reveal atraso={240}>
              <article className="lz-plan">
                <div className="lz-plan-name">Pro</div>
                <div className="lz-plan-price">Em breve</div>
                <div className="lz-plan-per">preço ainda será definido</div>
                <ul>
                  <li>Dashboard customizável: arraste, redimensione e esconda widgets</li>
                  <li>Recursos avançados em preparação</li>
                  <li>Sem cobrança sem aviso e sem escolha</li>
                </ul>
                <RouterLink to="/cadastro" className="lz-btn lz-btn-outline">Entrar pelo cadastro</RouterLink>
              </article>
            </Reveal>
          </div>
        </Secao>

        {/* FAQ */}
        <Secao id="faq" rotulo="Dúvidas frequentes" titulo="Perguntas de quem está chegando.">
          <div className="lz-faq-list">
            {perguntas.map((item, i) => {
              const aberta = faqAberta === i;
              return (
                <Reveal key={item.q} atraso={i * 70}>
                  <div className={`lz-faq-item ${aberta ? "is-open" : ""}`}>
                    <button type="button" className="lz-faq-q" aria-expanded={aberta}
                      onClick={() => setFaqAberta(aberta ? -1 : i)}>
                      {item.q}
                      <svg className="lz-faq-chevron" width="22" height="22" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>
                    <div className="lz-faq-a"><div className="lz-faq-a-inner"><p>{item.a}</p></div></div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </Secao>

        {/* CTA final */}
        <section className="lz-section lz-final">
          <div className="lz-wrap">
            <Reveal><img src="/finanzas_icon.svg" alt="" /></Reveal>
            <Reveal atraso={100}>
              <h2>Pronto para saber para onde seu dinheiro vai?</h2>
              <p className="lz-section-sub">
                Crie sua conta gratuita e faça o primeiro lançamento em
                segundos — escrevendo do seu jeito.
              </p>
            </Reveal>
            <Reveal atraso={200}>
              <div className="lz-hero-cta">
                <RouterLink to="/cadastro" className="lz-btn">Começar agora</RouterLink>
              </div>
              <div><span className="lz-trust-pill">Grátis para começar · sem conectar banco · sem cartão</span></div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="lz-footer">
        <div className="lz-wrap">
          <div className="lz-footer-grid">
            <div>
              <RouterLink to="/" className="lz-brand" aria-label="FinanZas — início">
                <img src="/finanzas_icon.svg" alt="" /><span>FinanZas</span>
              </RouterLink>
              <p className="lz-footer-tag">Controle financeiro pessoal, em português, sem planilha.</p>
              <div className="lz-social">
                <a href="https://www.instagram.com/usefinanzas" target="_blank" rel="noopener noreferrer" aria-label="Instagram do FinanZas"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none"/></svg></a>
                {WHATSAPP_URL && (
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">WA</a>
                )}
              </div>
            </div>
            <div className="lz-footer-col">
              <h4>Produto</h4>
              <a href="#recursos">Recursos</a>
              <a href="#como-funciona">Como funciona</a>
              <a href="#planos">Planos</a>
            </div>
            <div className="lz-footer-col">
              <h4>Conta</h4>
              <RouterLink to="/login">Entrar</RouterLink>
              <RouterLink to="/cadastro">Criar conta</RouterLink>
            </div>
            <div className="lz-footer-col">
              <h4>Confiança</h4>
              <a href="#seguranca">Segurança</a>
              <a href="#faq">Dúvidas frequentes</a>
            </div>
          </div>
          <p className="lz-fineprint">
            O FinanZas é uma ferramenta de organização financeira pessoal. Ele
            não acessa contas bancárias, não movimenta dinheiro e não presta
            recomendação de investimento. Valores exibidos nesta página são
            exemplos ilustrativos.
          </p>
        </div>
      </footer>
    </div>
  );
}
