import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Image,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from "@chakra-ui/react";
import { Link as RouterLink, Navigate } from "react-router-dom";
import { MoonIcon, SunIcon } from "@chakra-ui/icons";
import { useAuth } from "../auth/AuthContext";
import { WHATSAPP_URL } from "../config";
import "./Landing.css";

// Landing page pública (rota "/"). Claims honestas: só o que o produto faz
// hoje — sem usuários, depoimentos ou preços inventados. O plano pago ainda
// não existe; a seção de planos diz isso explicitamente.
// Temas: claro (default) e escuro (página preta, como referência de mercado).
// Escolha persiste em localStorage; sem escolha, segue o sistema.
const PALETAS = {
  claro: {
    fundo: "#fafafa", superficie: "white", superficieSuave: "#fafafa",
    texto: "#17171c", suave: "#5b5b66", borda: "#e7e7ec",
    acento: "#6d4bd8", acentoHover: "#5d3fc4", header: "rgba(250,250,250,0.9)",
    bolhaUsuario: "#e7f6ec", trilho: "#ececf1", sombra: "0 24px 60px rgba(23,23,28,0.08)",
  },
  escuro: {
    fundo: "#070709", superficie: "#101014", superficieSuave: "#0b0b0f",
    texto: "#f5f5f7", suave: "#a7a7b3", borda: "#26262e",
    acento: "#8b6cff", acentoHover: "#7c5cff", header: "rgba(7,7,9,0.88)",
    bolhaUsuario: "#123324", trilho: "#26262e", sombra: "0 24px 60px rgba(0,0,0,0.55)",
  },
};
function temaInicial() {
  try {
    const salvo = window.localStorage.getItem("finanzas-tema");
    if (salvo === "escuro" || salvo === "claro") return salvo;
    if (document.documentElement.dataset.tema) return document.documentElement.dataset.tema;
  } catch (e) { /* sem storage: usa sistema */ }
  return typeof window !== "undefined" && window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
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

// Revela ao entrar na tela (uma vez), com atraso opcional p/ escalonar.
function Reveal({ children, atraso = 0, className = "", variante = "up" }) {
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
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={`lz-reveal lz-reveal-${variante} ${visivel ? "is-visible" : ""} ${className}`}
      style={{ transitionDelay: `${atraso}ms`, height: "100%" }}
    >
      {children}
    </div>
  );
}

const recursos = [
  {
    titulo: "Lançamento rápido em português",
    texto:
      "Escreva do seu jeito — “gastei 42,90 no mercado”, “recebi 2 mil e 500 de salário” — e o FinanZas entende valor, tipo e categoria. Se algo ficar ambíguo, ele pergunta em vez de adivinhar.",
  },
  {
    titulo: "WhatsApp como atalho",
    texto:
      "Vincule seu número e registre entradas e saídas pela conversa, sem abrir o app. O painel web continua sendo onde você vê tudo organizado.",
  },
  {
    titulo: "Dashboard que mostra o mês",
    texto:
      "Entradas, saídas, saldo, gasto por categoria e quanto ainda dá para gastar — sem planilha e sem gráfico confuso.",
  },
  {
    titulo: "Metas e recorrências",
    texto:
      "Crie objetivos, registre aportes e acompanhe o progresso. Contas que se repetem todo mês entram sozinhas no seu planejamento.",
  },
  {
    titulo: "Orçamentos com alerta",
    texto:
      "Defina um limite por categoria e veja, antes do fim do mês, se está dentro, perto ou acima do limite.",
  },
  {
    titulo: "Seus dados são seus",
    texto:
      "Exporte e importe tudo em CSV quando quiser. Sem conectar banco, sem senha bancária e sem movimentar seu dinheiro.",
  },
];

const passos = [
  {
    titulo: "Crie sua conta",
    texto: "Cadastro com e-mail ou Google, em menos de um minuto. Sem cartão de crédito.",
  },
  {
    titulo: "Registre em segundos",
    texto: "Pelo lançamento rápido no painel ou pela conversa no WhatsApp, em português natural.",
  },
  {
    titulo: "Veja para onde vai",
    texto: "Dashboard, metas e orçamentos mostram o mês inteiro em um só lugar.",
  },
];

const perguntas = [
  {
    q: "O FinanZas acessa minha conta bancária?",
    a: "Não. Você registra suas entradas e saídas manualmente ou pelo WhatsApp. O FinanZas não pede senha de banco, não conecta via Open Finance e não movimenta dinheiro.",
  },
  {
    q: "Preciso pagar para começar?",
    a: "Não. No lançamento, o FinanZas é gratuito e sem cartão. Se um plano pago surgir no futuro, ele será opcional e anunciado antes de qualquer cobrança.",
  },
  {
    q: "Como funciona o registro pelo WhatsApp?",
    a: "Depois de criar a conta, você vincula seu número nas configurações e passa a mandar mensagens como “paguei 120 de luz”. O bot confirma o registro e o lançamento aparece no painel.",
  },
  {
    q: "E se eu escrever um valor confuso?",
    a: "O FinanZas foi feito para não adivinhar com o seu dinheiro: valores ambíguos são recusados ou geram uma pergunta de confirmação, em vez de virarem um número errado no seu histórico.",
  },
  {
    q: "Posso sair e levar meus dados?",
    a: "Sim. A exportação em CSV está nas configurações e traz seu histórico completo, no espírito da LGPD: seus dados são seus.",
  },
];

function Bolha({ de, children, visivel = true, p }) {
  const usuario = de === "usuario";
  return (
    <Flex justify={usuario ? "flex-end" : "flex-start"} className={`lz-bubble ${visivel ? "is-visible" : ""}`} aria-hidden={!visivel}>
      <Box
        maxW="85%"
        bg={usuario ? p.bolhaUsuario : p.superficie}
        color={p.texto}
        border="1px solid"
        borderColor={p.borda}
        borderRadius="2xl"
        borderBottomRightRadius={usuario ? "sm" : "2xl"}
        borderBottomLeftRadius={usuario ? "2xl" : "sm"}
        px={4}
        py={3}
        fontSize="sm"
        lineHeight="1.5"
        boxShadow="0 1px 2px rgba(23,23,28,0.05)"
      >
        {children}
      </Box>
    </Flex>
  );
}

function Secao({ id, rotulo, titulo, children, p }) {
  return (
    <Box as="section" id={id} className="lz-anchor" py={{ base: 14, md: 20 }}>
      <Container maxW="6xl">
        <Reveal>
        <VStack align="flex-start" spacing={3} mb={10}>
          <Text
            fontSize="xs"
            fontWeight="bold"
            letterSpacing="widest"
            textTransform="uppercase"
            color={p.acento}
          >
            {rotulo}
          </Text>
          <Heading
            as="h2"
            fontSize={{ base: "3xl", md: "4xl" }}
            letterSpacing="tight"
            color={p.texto}
            maxW="2xl"
          >
            {titulo}
          </Heading>
        </VStack>
        </Reveal>
        {children}
      </Container>
    </Box>
  );
}

const conversa = [
  { de: "usuario", conteudo: "gastei 42,90 no mercado" },
  { de: "bot", conteudo: (<>Registrado ✓<br /><strong>− R$ 42,90</strong> · Alimentação · hoje</>) },
  { de: "usuario", conteudo: "recebi 2 mil e 500 de salário" },
  { de: "bot", conteudo: (<>Registrado ✓<br /><strong>+ R$ 2.500,00</strong> · Salário · hoje</>) },
  { de: "usuario", conteudo: "paguei a luz, 187" },
  { de: "bot", conteudo: (<>Registrado ✓<br /><strong>− R$ 187,00</strong> · Moradia · hoje</>) },
];
const SALDO_FINAL = 2270.1;

function DemonstracaoChat({ p }) {
  const reduzido = useMovimentoReduzido();
  // passo = quantas mensagens já apareceram; entre usuário e bot há "digitando"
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
      timer = setTimeout(() => {
        setPasso(0);
        setSaldo(0);
      }, 5200);
    }
    return () => clearTimeout(timer);
  }, [passo, reduzido]);

  useEffect(() => {
    if (reduzido || passo < conversa.length) return undefined;
    let raf;
    const inicio = performance.now();
    const duracao = 1300;
    const animar = (agora) => {
      const t = Math.min((agora - inicio) / duracao, 1);
      setSaldo(SALDO_FINAL * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(animar);
    };
    raf = requestAnimationFrame(animar);
    return () => cancelAnimationFrame(raf);
  }, [passo, reduzido]);

  const digitando = !reduzido && passo < conversa.length && conversa[passo].de === "bot";
  const saldoTexto = saldo.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  return (
    <Box
      bg={p.superficie}
      border="1px solid"
      borderColor={p.borda}
      borderRadius="3xl"
      p={{ base: 5, md: 7 }}
      boxShadow={p.sombra}
      aria-label="Exemplo de conversa com o FinanZas no WhatsApp"
    >
      <HStack spacing={3} pb={5} borderBottom="1px solid" borderColor={p.borda}>
        <Image src="/finanzas_icon.svg" alt="" boxSize="40px" />
        <Box>
          <Text fontWeight="bold" lineHeight="1.2">FinanZas</Text>
          <Text fontSize="sm" color={p.suave}>
            {digitando ? "digitando…" : "registrando pelo WhatsApp"}
          </Text>
        </Box>
      </HStack>
      {/* Altura reservada: mensagens já estão no DOM, só a opacidade muda */}
      <VStack align="stretch" spacing={3} py={5} position="relative">
        {conversa.map((msg, i) => (
          <Bolha key={i} de={msg.de} visivel={i < passo} p={p}>
            {msg.conteudo}
          </Bolha>
        ))}
        <Flex
          justify="flex-start"
          className={`lz-bubble ${digitando ? "is-visible" : ""}`}
          aria-hidden="true"
          position="absolute"
          bottom={5}
          left={0}
        >
          <HStack
            spacing={1.5}
            bg={p.superficie}
            border="1px solid"
            borderColor={p.borda}
            borderRadius="2xl"
            borderBottomLeftRadius="sm"
            px={4}
            py={3.5}
          >
            <span className="lz-typing-dot" />
            <span className="lz-typing-dot" />
            <span className="lz-typing-dot" />
          </HStack>
        </Flex>
      </VStack>
      <Box bg={p.superficieSuave} border="1px solid" borderColor={p.borda} borderRadius="2xl" p={5}>
        <Flex justify="space-between" align="baseline">
          <Text color={p.suave} fontSize="sm">Saldo do mês</Text>
          <Text
            fontWeight="extrabold"
            fontSize="2xl"
            letterSpacing="tight"
            sx={{ fontVariantNumeric: "tabular-nums" }}
            aria-label="Saldo do mês: R$ 2.270,10"
          >
            <span aria-hidden="true">{saldoTexto}</span>
          </Text>
        </Flex>
        <Box mt={4} h="8px" bg={p.trilho} borderRadius="full" overflow="hidden">
          <Box
            className="lz-progress"
            h="100%"
            w={passo >= conversa.length ? "72%" : "0%"}
            bg={p.acento}
            borderRadius="full"
          />
        </Box>
        <Text mt={2} fontSize="sm" color={p.suave}>
          Dentro do orçamento de alimentação
        </Text>
      </Box>
    </Box>
  );
}

export default function Landing() {
  const { currentUser } = useAuth();
  const [rolou, setRolou] = useState(false);
  const [tema, setTema] = useState(temaInicial);
  const reduzido = useMovimentoReduzido();
  const progressoRef = useRef(null);
  const parallaxRef = useRef(null);
  const p = PALETAS[tema];
  const escuro = tema === "escuro";

  const alternarTema = () => {
    const proximo = escuro ? "claro" : "escuro";
    setTema(proximo);
    try { window.localStorage.setItem("finanzas-tema", proximo); } catch (e) {}
    document.documentElement.dataset.tema = proximo;
  };

  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.body.style.background = p.fundo;
    return () => { document.body.style.background = ""; };
  }, [tema, p.fundo]);

  useEffect(() => {
    document.documentElement.classList.add("lz-smooth");
    let raf = null;
    const aoRolar = () => {
      setRolou(window.scrollY > 8);
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (progressoRef.current) {
          progressoRef.current.style.transform =
            `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
        }
        if (parallaxRef.current && !reduzido) {
          // Parallax contido do hero: chat sobe mais devagar que o texto.
          const y = Math.min(window.scrollY, 700);
          parallaxRef.current.style.transform = `translateY(${y * -0.06}px)`;
        }
      });
    };
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      document.documentElement.classList.remove("lz-smooth");
      window.removeEventListener("scroll", aoRolar);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduzido]);
  if (currentUser) return <Navigate to="/dashboard" replace />;

  return (
    <Box bg={p.fundo} color={p.texto} w="100%" className="lz-tema" data-tema={tema}>
      {/* Cabeçalho */}
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex={10}
        bg={p.header}
        backdropFilter="blur(12px)"
        borderBottom="1px solid"
        borderColor={p.borda}
        className={`lz-header ${rolou ? "is-scrolled" : ""}`}
      >
        <div ref={progressoRef} className="lz-progresso-scroll" aria-hidden="true" />
        <Container maxW="6xl">
          <Flex h="72px" align="center" justify="space-between" gap={4}>
            <HStack spacing={3} as={RouterLink} to="/" aria-label="FinanZas — início">
              <Image src="/finanzas_icon.svg" alt="" boxSize="36px" />
              <Text fontSize="xl" fontWeight="extrabold" letterSpacing="tight">
                FinanZas
              </Text>
            </HStack>
            <HStack spacing={{ base: 2, md: 6 }}>
              <Button
                as="a"
                href="#recursos"
                variant="ghost"
                color={p.suave}
                display={{ base: "none", md: "inline-flex" }}
              >
                Recursos
              </Button>
              <Button
                as="a"
                href="#planos"
                variant="ghost"
                color={p.suave}
                display={{ base: "none", md: "inline-flex" }}
              >
                Planos
              </Button>
              <Button
                onClick={alternarTema}
                variant="ghost"
                color={p.texto}
                borderRadius="full"
                aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
                aria-pressed={escuro}
                title={escuro ? "Tema claro" : "Tema escuro"}
                px={3}
              >
                {escuro ? <SunIcon /> : <MoonIcon />}
              </Button>
              <Button as={RouterLink} to="/login" variant="ghost" color={p.texto}>
                Entrar
              </Button>
              <Button
                as={RouterLink}
                to="/cadastro"
                bg={p.acento}
                color="white"
                className="lz-cta"
                _hover={{ bg: p.acentoHover }}
                borderRadius="full"
                px={6}
              >
                Começar grátis
              </Button>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Hero */}
      <Box position="relative" overflow="hidden">
        <div className="lz-blob" style={{ width: 420, height: 420, top: -160, right: -80, background: "rgba(124,92,255,0.16)" }} aria-hidden="true" />
        <div className="lz-blob" style={{ width: 340, height: 340, bottom: -140, left: -100, background: "rgba(18,183,106,0.12)", animationDelay: "-6s" }} aria-hidden="true" />
      <Container maxW="6xl" as="main" position="relative">
        <SimpleGrid
          columns={{ base: 1, lg: 2 }}
          spacing={{ base: 12, lg: 16 }}
          alignItems="center"
          py={{ base: 14, md: 24 }}
        >
          <VStack align="flex-start" spacing={6}>
            <Image
              className="lz-hero-item lz-logo-float"
              style={{ animationDelay: "0.05s" }}
              src="/finanzas_logo.svg"
              alt="FinanZas"
              w={{ base: "180px", md: "220px" }}
            />
            <Heading
              className="lz-hero-item"
              style={{ animationDelay: "0.18s" }}
              as="h1"
              fontSize={{ base: "4xl", md: "6xl" }}
              lineHeight="1.05"
              letterSpacing="tight"
            >
              Seu dinheiro, registrado em <span className="lz-gradient-text">segundos.</span>
            </Heading>
            <Text className="lz-hero-item" style={{ animationDelay: "0.32s" }} fontSize={{ base: "lg", md: "xl" }} color={p.suave} lineHeight="1.6">
              Controle financeiro pessoal sem planilha: lance gastos e ganhos
              escrevendo em português — no painel ou pelo WhatsApp — e veja o
              mês inteiro com clareza.
            </Text>
            <Stack className="lz-hero-item" style={{ animationDelay: "0.46s" }} direction={{ base: "column", sm: "row" }} spacing={3} w={{ base: "100%", sm: "auto" }}>
              <Button
                as={RouterLink}
                to="/cadastro"
                size="lg"
                bg={p.acento}
                color="white"
                className="lz-cta"
                _hover={{ bg: p.acentoHover }}
                borderRadius="full"
                px={8}
              >
                Criar conta grátis
              </Button>
              {WHATSAPP_URL ? (
                <Button
                  as="a"
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="lg"
                  variant="outline"
                  borderColor={p.borda}
                  color={p.texto}
                  bg={p.superficie}
                  borderRadius="full"
                  px={8}
                >
                  Conhecer no WhatsApp
                </Button>
              ) : (
                <Button
                  as="a"
                  href="#como-funciona"
                  size="lg"
                  variant="outline"
                  borderColor={p.borda}
                  color={p.texto}
                  bg={p.superficie}
                  borderRadius="full"
                  px={8}
                >
                  Ver como funciona
                </Button>
              )}
            </Stack>
            <HStack className="lz-hero-item" style={{ animationDelay: "0.6s" }} spacing={5} flexWrap="wrap" color={p.suave} fontSize="sm">
              <Text>✓ Sem conectar banco</Text>
              <Text>✓ Sem cartão de crédito</Text>
              <Text>✓ Exporte seus dados</Text>
            </HStack>
          </VStack>

          <div className="lz-hero-chat"><div ref={parallaxRef} className="lz-parallax">
            <DemonstracaoChat p={p} />
          </div></div>
        </SimpleGrid>
      </Container>
      </Box>

      {/* Faixa em movimento: frases do produto, loop contínuo */}
      <Box borderTop="1px solid" borderBottom="1px solid" borderColor={p.borda} bg={p.superficie} overflow="hidden" py={4} aria-hidden="true">
        <div className="lz-marquee">
          {[0, 1].map((copia) => (
            <HStack key={copia} spacing={10} pr={10} flexShrink={0}>
              {["Lançamento em português", "Pelo WhatsApp", "Metas e orçamentos", "Sem conectar banco", "Exporte em CSV", "Grátis para começar"].map((frase) => (
                <Text key={frase} fontWeight="bold" letterSpacing="tight" color={p.suave} whiteSpace="nowrap">
                  {frase} <span style={{ color: p.acento }}>•</span>
                </Text>
              ))}
            </HStack>
          ))}
        </div>
      </Box>

      {/* Recursos */}
      <Box bg={p.superficie} borderTop="1px solid" borderBottom="1px solid" borderColor={p.borda}>
        <Secao p={p} id="recursos" rotulo="Recursos" titulo="Tudo que você precisa. Nada que atrapalhe.">
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={5}>
            {recursos.map((r, i) => (
              <Reveal key={r.titulo} atraso={i * 90} variante={i % 3 === 0 ? "left" : i % 3 === 1 ? "up" : "right"}>
              <Box
                className="lz-card"
                h="100%"
                border="1px solid"
                borderColor={p.borda}
                borderRadius="2xl"
                p={7}
                bg={p.superficieSuave}
              >
                <Heading as="h3" fontSize="lg" letterSpacing="tight" mb={3}>
                  {r.titulo}
                </Heading>
                <Text color={p.suave} lineHeight="1.65">
                  {r.texto}
                </Text>
              </Box>
              </Reveal>
            ))}
          </SimpleGrid>
        </Secao>
      </Box>

      {/* Como funciona */}
      <Secao p={p} id="como-funciona" rotulo="Como funciona" titulo="Três passos e o mês fica claro.">
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5}>
          {passos.map((passo, i) => (
            <Reveal key={passo.titulo} atraso={i * 120} variante="scale">
            <Box className="lz-card" h="100%" p={7} borderRadius="2xl" bg={p.superficie} border="1px solid" borderColor={p.borda}>
              <Text
                fontSize="sm"
                fontWeight="extrabold"
                color={p.acento}
                mb={4}
                aria-hidden="true"
              >
                0{i + 1}
              </Text>
              <Heading as="h3" fontSize="lg" letterSpacing="tight" mb={3}>
                {passo.titulo}
              </Heading>
              <Text color={p.suave} lineHeight="1.65">
                {passo.texto}
              </Text>
            </Box>
            </Reveal>
          ))}
        </SimpleGrid>
      </Secao>

      {/* Segurança */}
      <Box bg={escuro ? "#101014" : "#17171c"} color="white" borderTop="1px solid" borderBottom="1px solid" borderColor={p.borda}>
        <Container maxW="6xl" py={{ base: 14, md: 20 }}>
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={10} alignItems="center">
            <VStack align="flex-start" spacing={4}>
              <Text fontSize="xs" fontWeight="bold" letterSpacing="widest" textTransform="uppercase" color="#b9a5ff">
                Segurança e privacidade
              </Text>
              <Heading as="h2" fontSize={{ base: "3xl", md: "4xl" }} letterSpacing="tight">
                O FinanZas nunca mexe no seu dinheiro.
              </Heading>
              <Text color="#c9c9d1" lineHeight="1.7" fontSize="lg">
                Ele só organiza o que você registra. Sem senha bancária, sem
                conexão com o seu banco e sem transações — e você pode
                exportar ou apagar seus dados quando quiser.
              </Text>
            </VStack>
            <VStack align="stretch" spacing={4}>
              {[
                ["Sem acesso ao banco", "Nenhuma credencial bancária é pedida, vista ou guardada."],
                ["Conta protegida", "Login com e-mail e senha ou Google, com verificação de identidade."],
                ["Dados exportáveis", "CSV completo nas configurações, a qualquer momento."],
              ].map(([t, d], i) => (
                <Reveal key={t} atraso={i * 110}>
                <Box className="lz-card" border="1px solid" borderColor="#2c2c33" borderRadius="2xl" p={6}>
                  <Text fontWeight="bold" mb={1}>{t}</Text>
                  <Text color="#c9c9d1" lineHeight="1.6">{d}</Text>
                </Box>
                </Reveal>
              ))}
            </VStack>
          </SimpleGrid>
        </Container>
      </Box>

      {/* Planos */}
      <Secao p={p} id="planos" rotulo="Planos" titulo="Comece grátis. Sem letra miúda.">
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={5} maxW="4xl">
          <Reveal><Box className="lz-card" h="100%" bg={p.superficie} border="2px solid" borderColor={p.acento} borderRadius="3xl" p={8}>
            <Text fontWeight="bold" color={p.acento} fontSize="sm" textTransform="uppercase" letterSpacing="widest">
              Lançamento
            </Text>
            <HStack align="baseline" spacing={2} mt={4}>
              <Text fontSize="5xl" fontWeight="extrabold" letterSpacing="tight">Grátis</Text>
              <Text color={p.suave}>para começar</Text>
            </HStack>
            <VStack align="flex-start" spacing={3} mt={6} color={p.suave}>
              <Text>✓ Lançamento rápido em português</Text>
              <Text>✓ Dashboard, metas e orçamentos</Text>
              <Text>✓ Recorrências e relatórios</Text>
              <Text>✓ Exportação e importação em CSV</Text>
              <Text>✓ Registro pelo WhatsApp</Text>
            </VStack>
            <Button
              as={RouterLink}
              to="/cadastro"
              mt={8}
              w="100%"
              size="lg"
              bg={p.acento}
              color="white"
              className="lz-cta"
              _hover={{ bg: p.acentoHover }}
              borderRadius="full"
            >
              Criar conta grátis
            </Button>
          </Box></Reveal>
          <Reveal atraso={140}><Box className="lz-card" h="100%" bg={p.superficie} border="1px solid" borderColor={p.borda} borderRadius="3xl" p={8}>
            <Text fontWeight="bold" color={p.suave} fontSize="sm" textTransform="uppercase" letterSpacing="widest">
              Pro
            </Text>
            <HStack align="baseline" spacing={2} mt={4}>
              <Text fontSize="5xl" fontWeight="extrabold" letterSpacing="tight">Em breve</Text>
            </HStack>
            <Text color={p.suave} lineHeight="1.65" mt={6}>
              Estamos preparando recursos avançados para quem quer ir além.
              O preço ainda será definido — e quem entrar agora não será
              cobrado por nada sem aviso e sem escolha.
            </Text>
            <Button
              as={RouterLink}
              to="/cadastro"
              mt={8}
              w="100%"
              size="lg"
              variant="outline"
              borderColor={p.borda}
              color={p.texto}
              borderRadius="full"
            >
              Entrar na lista pelo cadastro
            </Button>
          </Box></Reveal>
        </SimpleGrid>
      </Secao>

      {/* FAQ */}
      <Box bg={p.superficie} borderTop="1px solid" borderColor={p.borda}>
        <Secao p={p} id="faq" rotulo="Dúvidas frequentes" titulo="Perguntas de quem está chegando.">
          <VStack align="stretch" spacing={3} maxW="3xl">
            {perguntas.map((item, i) => (
              <Reveal key={item.q} atraso={i * 70}>
              <Box
                as="details"
                className="lz-faq"
                border="1px solid"
                borderColor={p.borda}
                borderRadius="2xl"
                px={6}
                py={5}
                bg={p.superficieSuave}
              >
                <Box as="summary" fontWeight="bold" cursor="pointer" fontSize="lg">
                  {item.q}
                  <span className="lz-faq-chevron" aria-hidden="true">▾</span>
                </Box>
                <Text className="lz-faq-body" color={p.suave} lineHeight="1.7" mt={3}>
                  {item.a}
                </Text>
              </Box>
              </Reveal>
            ))}
          </VStack>
        </Secao>
      </Box>

      {/* CTA final + rodapé */}
      <Container maxW="6xl" py={{ base: 16, md: 24 }} textAlign="center">
        <VStack spacing={6}>
          <Reveal><Image className="lz-logo-float" src="/finanzas_icon.svg" alt="" boxSize="64px" /></Reveal>
          <Reveal atraso={100}><Heading as="h2" fontSize={{ base: "3xl", md: "5xl" }} letterSpacing="tight" maxW="2xl">
            Pronto para saber para onde seu dinheiro vai?
          </Heading></Reveal>
          <Text color={p.suave} fontSize="lg" maxW="xl" lineHeight="1.65">
            Crie sua conta gratuita e faça o primeiro lançamento em segundos —
            escrevendo do seu jeito.
          </Text>
          <Button
            as={RouterLink}
            to="/cadastro"
            size="lg"
            bg={p.acento}
            color="white"
            _hover={{ bg: p.acentoHover }}
            borderRadius="full"
            px={10}
          >
            Começar agora
          </Button>
        </VStack>
      </Container>

      <Box as="footer" borderTop="1px solid" borderColor={p.borda} bg={p.superficie}>
        <Container maxW="6xl" py={8}>
          <Flex justify="space-between" align="center" flexWrap="wrap" gap={4}>
            <HStack spacing={3}>
              <Image src="/finanzas_icon.svg" alt="" boxSize="28px" />
              <Text fontWeight="bold">FinanZas</Text>
              <Text color={p.suave} fontSize="sm">
                Controle financeiro pessoal, em português.
              </Text>
            </HStack>
            <HStack spacing={6} fontSize="sm">
              <Button as={RouterLink} to="/login" variant="link" color={p.suave}>
                Entrar
              </Button>
              <Button as={RouterLink} to="/cadastro" variant="link" color={p.suave}>
                Criar conta
              </Button>
            </HStack>
          </Flex>
        </Container>
      </Box>
    </Box>
  );
}
