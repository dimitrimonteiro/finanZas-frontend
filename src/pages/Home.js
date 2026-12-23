import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Box,
  Flex,
  Text,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Button,
  VStack,
  HStack,
  Progress,
  Heading,
  Alert,
  AlertIcon,
  Badge,
  IconButton,
  useToast,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
} from "@chakra-ui/react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Area,
  AreaChart,
  Legend,
} from "recharts";
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from "axios";
import { useAuth } from '../auth/AuthContext';
import { parseLocalDate, formatDateBR } from '../utils/dates';
import { categoriaDe } from '../utils/categoriasSaida';
import { PageSkeleton } from '../components/Skeletons';
import { API_URL } from "../config";
import LancamentoRapido from "../components/LancamentoRapido";
import InsightsResumo from "../components/InsightsResumo";
import ProjecaoMeses from "../components/ProjecaoMeses";
import { processarDadosMensais } from "../utils/mensal";
import { AddIcon, ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, CloseIcon, DragHandleIcon, EditIcon, EmailIcon, MinusIcon, RepeatIcon, StarIcon, TimeIcon, TriangleUpIcon, ViewIcon, ViewOffIcon, WarningIcon } from "@chakra-ui/icons";
import { WIDGETS, layoutPadrao, mover, normalizarLayout, spanDoWidget } from "../utils/dashboardLayout";
import { PASSOS_ONBOARDING, chaveOnboarding, deveMostrarOnboarding } from "../utils/onboarding";
import EscopoToggle from "../components/EscopoToggle";
import { usePlano } from "../auth/PlanoContext";
import { useEscopoCompartilhado } from "../hooks/useEscopoCompartilhado";
import { autorDoLancamento, ehCompartilhado, filtrarPorEscopo } from "../utils/compartilhado";

const MotionBox = motion(Box);

const formatCurrency = (value) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const GlassCard = ({ children, gradient, ...props }) => (
  <MotionBox
    bg="rgba(255, 255, 255, 0.05)"
    backdropFilter="blur(20px)"
    borderRadius="2xl"
    border="1px solid"
    borderColor="whiteAlpha.200"
    p={6}
    boxShadow="0 8px 32px 0 rgba(0, 0, 0, 0.37)"
    position="relative"
    overflow="hidden"
    whileHover={{ y: -5, boxShadow: "0 12px 48px 0 rgba(0, 0, 0, 0.5)" }}
    transition={{ duration: 0.3 }}
    {...props}
  >
    {gradient && (
      <Box
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="whiteAlpha.100"
        opacity={0.1}
        pointerEvents="none"
      />
    )}
    {children}
  </MotionBox>
);

// aumentoBom=false para saídas: gastar mais que no mês passado é alerta,
// não comemoração (antes a seta de saídas em alta ficava verde).
const formatPercentual = (percentual, aumentoBom = true) => {
  if (percentual === 0 || !isFinite(percentual)) {
    return (
      <StatHelpText color="whiteAlpha.700" mb={0}>
        Sem alteração vs mês anterior
      </StatHelpText>
    );
  }
  const isIncrease = percentual >= 0;
  const arrow = isIncrease ? <StatArrow type="increase" /> : <StatArrow type="decrease" />;
  const bom = isIncrease === aumentoBom;
  const color = bom ? "green.300" : "red.300";
  const text = `${isIncrease ? '+' : ''}${Math.abs(percentual).toFixed(1)}% vs mês anterior`;
  
  return (
      <StatHelpText color={color} mb={0}>
        {arrow} {text}
      </StatHelpText>
  );
};

// Guia de primeiros passos: só no dashboard vazio e dispensável de vez
// (a dispensa fica no localStorage, por usuário).
function Onboarding({ onDispensar }) {
  return (
    <GlassCard mb={8} whileHover={{ y: 0 }}>
      <Flex justify="space-between" align="start" gap={3} flexWrap="wrap" mb={1}>
        <Heading size="md" color="white">Primeiros passos</Heading>
        <Button size="sm" variant="ghost" color="whiteAlpha.800" leftIcon={<CloseIcon boxSize={3} />}
          _hover={{ bg: "whiteAlpha.200" }} onClick={onDispensar}>
          Dispensar
        </Button>
      </Flex>
      <Text color="whiteAlpha.700" fontSize="sm" mb={5}>
        Seu dashboard ainda está vazio. Comece por onde preferir — este guia
        some sozinho quando houver lançamentos.
      </Text>
      <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing={4}>
        {PASSOS_ONBOARDING.map((passo, i) => (
          <VStack key={passo.titulo} align="start" spacing={2} p={4} bg="rgba(255,255,255,0.03)"
            border="1px solid" borderColor="whiteAlpha.100" borderRadius="xl" h="100%">
            <Flex w={7} h={7} borderRadius="full" bg="rgba(124,92,255,0.25)" color="white"
              align="center" justify="center" fontSize="sm" fontWeight="bold" aria-hidden="true">
              {i + 1}
            </Flex>
            <Text color="white" fontWeight="semibold">{passo.titulo}</Text>
            <Text color="whiteAlpha.700" fontSize="sm" flex={1}>{passo.texto}</Text>
            <HStack spacing={2} flexWrap="wrap">
              {passo.links.map((link) => (
                <Button key={link.rota} as={RouterLink} to={link.rota} size="sm" variant="outline"
                  color="white" borderColor="whiteAlpha.400" _hover={{ bg: "whiteAlpha.200" }}>
                  {link.rotulo}
                </Button>
              ))}
            </HStack>
          </VStack>
        ))}
      </SimpleGrid>
    </GlassCard>
  );
}

function Dashboard() {
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState(false);
  const [entradas, setEntradas] = useState([]);
  const [saidas, setSaidas] = useState([]);
  const [dadosMesAtual, setDadosMesAtual] = useState({
    entradas: 0,
    saidas: 0,
  });
  const [dadosMesAnterior, setDadosMesAnterior] = useState({
    entradas: 0,
    saidas: 0,
  });
  const { currentUser } = useAuth();
  const [escopo, setEscopo] = useEscopoCompartilhado(currentUser?.uid);
  const { pro, irParaAssinatura } = usePlano();

   const [alertasOrcamento, setAlertasOrcamento] = useState([]);
  const [onboardingDispensado, setOnboardingDispensado] = useState(false);
  const [layout, setLayout] = useState(layoutPadrao);
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(null);
  const [salvandoLayout, setSalvandoLayout] = useState(false);
  const [confirmandoRestaurar, setConfirmandoRestaurar] = useState(false);
  const [previewPadrao, setPreviewPadrao] = useState(false);
  const cancelarRestaurarRef = useRef(null);
  const [arrasto, setArrasto] = useState(null); // {id,left,top,width,height,dx,dy,soltando}
  const arrastoRef = useRef(null);
  const cloneRef = useRef(null);
  const placeholderRef = useRef(null);
  const widgetRefs = useRef({});
  const ultimoAlvoRef = useRef(null);
  const pendenteRef = useRef(null);
  const toast = useToast();
  const insightsWidget = useMemo(() => <InsightsResumo key="insights" escopo={escopo} />, [escopo]);
  const layoutAtual = editando && rascunho ? rascunho : layout;

  const fetchDados = useCallback(async () => {
    if (!currentUser) return;
    setErroCarregar(false);
    try {
      const userId = currentUser.uid;

      // Gera as recorrências do mês antes de listar (elas viram lançamentos);
      // entradas/saídas depois vão em paralelo.
      await axios.post(`${API_URL}/recorrentes/gerar?userId=${userId}`);
      const [allEntradasResponse, allSaidasResponse] = await Promise.all([
        axios.get(`${API_URL}/entradas?userId=${userId}&escopo=${escopo}`),
        axios.get(`${API_URL}/saidas?userId=${userId}&escopo=${escopo}`),
      ]);
      
      const allEntradas = filtrarPorEscopo(allEntradasResponse.data, escopo, userId);
      const allSaidas = filtrarPorEscopo(allSaidasResponse.data, escopo, userId);

      const currentDate = new Date();
      const currentMonth = currentDate.getMonth();
      const currentYear = currentDate.getFullYear();
      
      const entradasMesAtual = allEntradas.filter(e => {
        const dataEntrada = parseLocalDate(e.data);
        return dataEntrada.getMonth() === currentMonth && dataEntrada.getFullYear() === currentYear;
      });
      
      const saidasMesAtual = allSaidas.filter(s => {
        const dataSaida = parseLocalDate(s.data);
        return dataSaida.getMonth() === currentMonth && dataSaida.getFullYear() === currentYear;
      });
      
      const totalEntradasMesAtual = entradasMesAtual.reduce((acc, e) => acc + Number(e.valor), 0);
      const totalSaidasMesAtual = saidasMesAtual.reduce((acc, s) => acc + Number(s.valor), 0);
      
      setDadosMesAtual({
          entradas: totalEntradasMesAtual,
          saidas: totalSaidasMesAtual,
      });

      const mesAnteriorData = new Date(currentDate.getFullYear(), currentMonth - 1, 1);
      const mesAnterior = mesAnteriorData.getMonth();
      const anoMesAnterior = mesAnteriorData.getFullYear();
      
      const totalEntradasMesAnterior = allEntradas
        .filter(e => {
          const dataEntrada = parseLocalDate(e.data);
          return dataEntrada.getMonth() === mesAnterior && dataEntrada.getFullYear() === anoMesAnterior;
        })
        .reduce((acc, e) => acc + Number(e.valor), 0);
        
      const totalSaidasMesAnterior = allSaidas
        .filter(s => {
          const dataSaida = parseLocalDate(s.data);
          return dataSaida.getMonth() === mesAnterior && dataSaida.getFullYear() === anoMesAnterior;
        })
        .reduce((acc, s) => acc + Number(s.valor), 0);

      setDadosMesAnterior({
          entradas: totalEntradasMesAnterior,
          saidas: totalSaidasMesAnterior,
      });
      
      setEntradas(allEntradas);
            setSaidas(allSaidas);
      setCarregando(false);

      try {
        const orcamentosResponse = await axios.get(`${API_URL}/orcamentos?userId=${userId}`);
        const gastoPorCategoria = {};
        saidasMesAtual.forEach((s) => {
          const cat = s.categoria || "outros";
          gastoPorCategoria[cat] = (gastoPorCategoria[cat] || 0) + Number(s.valor);
        });
        const alertas = orcamentosResponse.data
          .map((o) => {
            const gasto = gastoPorCategoria[o.categoria] || 0;
            const limite = Number(o.limite);
            return { categoria: o.categoria, gasto, limite, pct: limite > 0 ? (gasto / limite) * 100 : 0 };
          })
          .filter((a) => a.pct >= 80)
          .sort((a, b) => b.pct - a.pct);
        setAlertasOrcamento(alertas);
      } catch (e) {
        console.error("Erro ao buscar orçamentos:", e);
      }

    } catch (error) {
      // Sem isto o dashboard abria zerado e a pessoa achava que perdeu o
      // dinheiro; melhor mostrar o erro com botão de tentar de novo.
      console.error("Erro ao buscar dados do dashboard:", error);
      setErroCarregar(true);
      setCarregando(false);
    }
  }, [currentUser, escopo]);

  useEffect(() => {
    fetchDados();
  }, [fetchDados]);

  useEffect(() => {
    if (!arrasto) return undefined;
    const mover = (ev) => { const t = ev.touches?.[0] || ev.changedTouches?.[0] || ev; moverArrasto({ clientX: t.clientX, clientY: t.clientY, preventDefault: () => ev.preventDefault?.() }); };
    const soltar = (ev) => { ev.preventDefault?.(); soltarArrasto(); };
    window.addEventListener("pointermove", mover, { passive: false });
    window.addEventListener("touchmove", mover, { passive: false });
    window.addEventListener("pointerup", soltar); window.addEventListener("pointercancel", soltar);
    window.addEventListener("touchend", soltar, { passive: false }); window.addEventListener("touchcancel", soltar);
    document.body.style.overscrollBehavior = "none";
    return () => { window.removeEventListener("pointermove", mover); window.removeEventListener("touchmove", mover); window.removeEventListener("pointerup", soltar); window.removeEventListener("pointercancel", soltar); window.removeEventListener("touchend", soltar); window.removeEventListener("touchcancel", soltar); document.body.style.overscrollBehavior = ""; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrasto?.id]);

  useEffect(() => {
    if (!currentUser) return;
    try {
      setOnboardingDispensado(localStorage.getItem(chaveOnboarding(currentUser.uid)) === "1");
    } catch (e) { /* sem storage: o guia só some quando houver dados */ }
  }, [currentUser]);

  const dispensarOnboarding = () => {
    setOnboardingDispensado(true);
    try {
      if (currentUser) localStorage.setItem(chaveOnboarding(currentUser.uid), "1");
    } catch (e) { /* sem storage: dispensa vale só nesta sessão */ }
  };

  useEffect(() => {
    if (!currentUser) return;
    const chave = `finanzas-dashboard-layout-${currentUser.uid}`;
    const local = localStorage.getItem(chave);
    if (local) setLayout(normalizarLayout(local));
    axios.get(`${API_URL}/preferencias/dashboard`)
      .then(({ data }) => {
        if (data?.layoutJson) {
          const remoto = normalizarLayout(data.layoutJson);
          setLayout(remoto);
          localStorage.setItem(chave, JSON.stringify(remoto));
        }
      })
      .catch(() => {});
  }, [currentUser]);

  const salvarLayout = async () => {
    const novo = rascunho || layout;
    setSalvandoLayout(true);
    setLayout(novo);
    if (currentUser) localStorage.setItem(`finanzas-dashboard-layout-${currentUser.uid}`, JSON.stringify(novo));
    let sincronizado = true;
    try { await axios.put(`${API_URL}/preferencias/dashboard`, { layoutJson: JSON.stringify(novo) }); } catch (e) { sincronizado = false; console.error("Layout salvo localmente; backend indisponível", e); }
    setSalvandoLayout(false);
    setEditando(false);
    setRascunho(null);
    setPreviewPadrao(false);
    toast(sincronizado
      ? { title: "Dashboard salvo", description: "Seu layout foi atualizado.", status: "success", duration: 3000, isClosable: true, position: "bottom-right" }
      : { title: "Layout salvo neste aparelho", description: "Não consegui sincronizar agora; ele fica guardado aqui.", status: "warning", duration: 4000, isClosable: true, position: "bottom-right" });
  };
  const atualizarRascunho = (fn) => setRascunho((atual) => fn(atual || layout));

  // Drag estilo iPhone: clone segue o pointer, original vira placeholder e os
  // demais widgets animam (FLIP via framer-motion `layout`) abrindo espaço.
  const iniciarArrasto = (e, id) => {
    if (!editando || e.button > 0) return;
    if (e.target.closest("button") && !e.target.closest("[data-drag-handle]")) return;
    const el = widgetRefs.current[id];
    if (!el) return;
    const mobile = window.innerWidth < 768;
    if (mobile && !e.target.closest("[data-drag-handle]")) return;
    const ativar = () => {
      const rect = el.getBoundingClientRect();
      const dados = { id, mobile, left: rect.left, top: rect.top, width: rect.width, height: rect.height, html: mobile ? null : el.innerHTML,
        inicioX: e.clientX, inicioY: e.clientY, dx: 0, dy: 0, soltando: false };
      arrastoRef.current = dados;
      ultimoAlvoRef.current = null;
      setArrasto(dados);
      if (navigator.vibrate) navigator.vibrate(10);
    };
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch (_) {}
    e.preventDefault(); ativar();
  };
  const moverArrasto = (e) => {
    const pendente = pendenteRef.current;
    if (pendente && Math.hypot(e.clientX - pendente.x, e.clientY - pendente.y) > 12) {
      clearTimeout(pendente.timer); pendenteRef.current = null; return; // era scroll
    }
    const dados = arrastoRef.current;
    if (!dados || dados.soltando) return;
    e.preventDefault();
    dados.dx = e.clientX - dados.inicioX;
    dados.dy = e.clientY - dados.inicioY;
    if (dados.mobile) {
      const el = widgetRefs.current[dados.id];
      if (el) el.style.transform = `translateY(${dados.dy}px) scale(1.02)`;
    } else if (cloneRef.current) {
      cloneRef.current.style.transform = `translate(${dados.dx}px, ${dados.dy}px) scale(1.03) rotate(0.6deg)`;
    }
    // Auto-scroll perto das bordas, como na tela inicial do iPhone.
    const margem = 72;
    if (e.clientY < margem) window.scrollBy(0, -Math.min(12, (margem - e.clientY) / 4));
    else if (e.clientY > window.innerHeight - margem) window.scrollBy(0, Math.min(12, (e.clientY - (window.innerHeight - margem)) / 4));
    // Alvo: widget sob o pointer; só troca ao cruzar o centro dele (sem tremer).
    const ordem = (rascunho || layout).map((i) => i.id);
    const meuIndice = ordem.indexOf(dados.id);
    for (const [alvoId, el] of Object.entries(widgetRefs.current)) {
      if (!el || alvoId === dados.id) continue;
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue;
      const alvoIndice = ordem.indexOf(alvoId);
      const mesmaLinha = Math.abs((r.top + r.height / 2) - (dados.top + dados.dy + dados.height / 2)) < r.height / 2;
      const cruzou = mesmaLinha
        ? (meuIndice < alvoIndice ? e.clientX > r.left + r.width / 2 : e.clientX < r.left + r.width / 2)
        : (meuIndice < alvoIndice ? e.clientY > r.top + r.height / 2 : e.clientY < r.top + r.height / 2);
      if (cruzou && ultimoAlvoRef.current !== alvoId) {
        ultimoAlvoRef.current = alvoId;
        atualizarRascunho((atual) => mover(atual, dados.id, alvoId));
      }
      break;
    }
  };
  const soltarArrasto = () => {
    if (pendenteRef.current) { clearTimeout(pendenteRef.current.timer); pendenteRef.current = null; }
    const dados = arrastoRef.current;
    if (!dados || dados.soltando) return;
    dados.soltando = true;
    if (dados.mobile) {
      const el = widgetRefs.current[dados.id];
      const destino = placeholderRef.current?.getBoundingClientRect();
      if (el && destino) {
        el.style.transition = "transform 0.18s ease-out";
        el.style.transform = `translateY(${destino.top - dados.top}px) scale(1)`;
      }
      setTimeout(() => { arrastoRef.current = null; setArrasto(null); }, 190);
      return;
    }
    // Anima o clone até o placeholder e só então fixa no grid.
    const destino = widgetRefs.current[dados.id]?.getBoundingClientRect();
    if (cloneRef.current && destino) {
      cloneRef.current.style.transition = "transform 0.22s cubic-bezier(0.2, 0.9, 0.25, 1.15)";
      cloneRef.current.style.transform = `translate(${destino.left - dados.left}px, ${destino.top - dados.top}px) scale(1) rotate(0deg)`;
    }
    setTimeout(() => { arrastoRef.current = null; setArrasto(null); }, 230);
  };
  
  const totalEntradas = dadosMesAtual.entradas;
  const totalSaidas = dadosMesAtual.saidas;
  const saldo = totalEntradas - totalSaidas;
  const percentualGasto = totalEntradas > 0 ? (totalSaidas / totalEntradas) * 100 : 0;
  
  const percentualEntradas = dadosMesAnterior.entradas > 0 ? (((totalEntradas - dadosMesAnterior.entradas) / dadosMesAnterior.entradas) * 100) : 0;
  const percentualSaidas = dadosMesAnterior.saidas > 0 ? (((totalSaidas - dadosMesAnterior.saidas) / dadosMesAnterior.saidas) * 100) : 0;


  const dadosGrafico = [
    { name: "Entradas", value: totalEntradas, color: "#2fbf71" },
    { name: "Saídas", value: totalSaidas, color: "#7c5cff" },
  ];

  const dadosLinha = processarDadosMensais(entradas, saidas);
  if (carregando) {
    return <PageSkeleton cards={4} charts={2} />;
  }

  if (erroCarregar) {
    return (
      <Box w="100%" maxW="700px" mx="auto">
        <Alert
          status="error"
          borderRadius="2xl"
          bg="rgba(254, 178, 178, 0.12)"
          color="white"
          flexDirection="column"
          alignItems="center"
          textAlign="center"
          py={8}
          gap={3}
        >
          <AlertIcon boxSize="36px" mr={0} />
          <Heading size="md">Não consegui carregar suas finanças</Heading>
          <Text color="whiteAlpha.800">
            Esperamos o servidor acordar e ele não respondeu. Seus dados
            estão salvos — tente de novo em instantes.
          </Text>
          <Button
            colorScheme="purple"
            borderRadius="xl"
            onClick={() => { setCarregando(true); fetchDados(); }}
          >
            Tentar de novo
          </Button>
        </Alert>
      </Box>
    );
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };


  const widgets = {
    lancamento: <LancamentoRapido onLancamentoCriado={fetchDados} />,
    insights: insightsWidget,
    projecao: (<GlassCard><ProjecaoMeses compacto escopo={escopo} /></GlassCard>),
    alertas: alertasOrcamento.length > 0 ? (<>          <MotionBox variants={itemVariants} mb={8}>
            <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
              <VStack align="stretch" spacing={3}>
                <HStack justify="space-between">
                  <Heading size="md" color="white">Alertas de Orçamento</Heading>
                  <Button as={RouterLink} to="/orcamentos" size="sm" variant="ghost" color="whiteAlpha.800" _hover={{ bg: 'whiteAlpha.200' }}>
                    Ver orçamentos →
                  </Button>
                </HStack>
                {alertasOrcamento.map((a) => {
                  const cfg = categoriaDe(a.categoria);
                  const estourou = a.pct >= 100;
                  return (
                    <Flex key={a.categoria} justify="space-between" align="center" p={3} bg="rgba(255,255,255,0.05)" borderRadius="xl" flexWrap="wrap" gap={2}>
                      <Text color="white" fontWeight="semibold">{cfg.label}</Text>
                      <Text color={estourou ? "red.300" : "yellow.300"} fontWeight="bold" fontSize="sm">
                        {estourou ? "Estourou" : "Perto do limite"} · {formatCurrency(a.gasto)} / {formatCurrency(a.limite)} ({a.pct.toFixed(0)}%)
                      </Text>
                    </Flex>
                  );
                })}
              </VStack>
            </GlassCard>
          </MotionBox>
</>) : (
      <GlassCard h="100%"><Text color="whiteAlpha.700">Nenhum alerta de orçamento no momento.</Text></GlassCard>
    ),
    entradas: (<>          <MotionBox variants={itemVariants} h="100%">
            <GlassCard h="100%" gradient="linear(to-br, #2fbf71, #2fbf71)">
              <VStack align="start" spacing={3} h="100%">
                <HStack justify="space-between" w="100%">
                  <ArrowUpIcon boxSize={8} aria-hidden="true" />
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    bg="rgba(255,255,255,0.1)"
                    px={2}
                    py={1}
                    borderRadius="md"
                  >
                    Este mês
                  </Text>
                </HStack>
                <Stat mt="auto" w="100%">
                  <StatLabel color="whiteAlpha.800" fontSize="sm">
                    Total de Entradas
                  </StatLabel>
                  <StatNumber fontSize={{ base: "2xl", md: "3xl" }} color="white" fontWeight="black">
                    {formatCurrency(totalEntradas)}
                  </StatNumber>
                  {formatPercentual(percentualEntradas)}
                </Stat>
              </VStack>
            </GlassCard>
          </MotionBox>

</>),
    saidas: (<>          <MotionBox variants={itemVariants} h="100%">
            <GlassCard h="100%" gradient="linear(to-br, #7c5cff, #7c5cff)">
              <VStack align="start" spacing={3} h="100%">
                <HStack justify="space-between" w="100%">
                  <ArrowDownIcon boxSize={8} aria-hidden="true" />
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    bg="rgba(255,255,255,0.1)"
                    px={2}
                    py={1}
                    borderRadius="md"
                  >
                    Este mês
                  </Text>
                </HStack>
                <Stat mt="auto" w="100%">
                  <StatLabel color="whiteAlpha.800" fontSize="sm">
                    Total de Saídas
                  </StatLabel>
                  <StatNumber fontSize={{ base: "2xl", md: "3xl" }} color="white" fontWeight="black">
                    {formatCurrency(totalSaidas)}
                  </StatNumber>
{formatPercentual(percentualSaidas, false)}
                </Stat>
              </VStack>
            </GlassCard>
          </MotionBox>

</>),
    saldo: (<>          <MotionBox variants={itemVariants} h="100%">
            <GlassCard h="100%" gradient={saldo >= 0 ? "linear(to-br, #7c5cff, #7c5cff)" : "linear(to-br, #7c5cff, #7c5cff)"}>
              <VStack align="start" spacing={3} h="100%">
                <HStack justify="space-between" w="100%">
                  {saldo >= 0 ? <StarIcon boxSize={8} aria-hidden="true" /> : <WarningIcon boxSize={8} aria-hidden="true" />}
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    bg="rgba(255,255,255,0.1)"
                    px={2}
                    py={1}
                    borderRadius="md"
                  >
                    Este mês
                  </Text>
                </HStack>
                <Stat mt="auto" w="100%">
                  <StatLabel color="whiteAlpha.800" fontSize="sm">
                    Saldo do Mês
                  </StatLabel>
                  <StatNumber fontSize={{ base: "2xl", md: "3xl" }} color="white" fontWeight="black">
                    {formatCurrency(saldo)}
                  </StatNumber>
                  <StatHelpText color={saldo >= 0 ? "green.300" : "red.300"} mb={0}>
                    {saldo >= 0 ? "Sobrou neste mês" : "Gastou mais do que entrou"}
                  </StatHelpText>
                </Stat>
              </VStack>
            </GlassCard>
          </MotionBox>

</>),
    taxa: (<>          <MotionBox variants={itemVariants} h="100%">
            <GlassCard h="100%" gradient="linear(to-br, #7c5cff, #7c5cff)">
              <VStack align="start" spacing={3} h="100%">
                <HStack justify="space-between" w="100%">
                  <TimeIcon boxSize={8} aria-hidden="true" />
                  <Text
                    fontSize="xs"
                    color="whiteAlpha.700"
                    bg="rgba(255,255,255,0.1)"
                    px={2}
                    py={1}
                    borderRadius="md"
                  >
                    Este mês
                  </Text>
                </HStack>
                <Stat mt="auto" w="100%">
                  <StatLabel color="whiteAlpha.800" fontSize="sm">
                    Taxa de Gastos
                  </StatLabel>
                  <StatNumber fontSize={{ base: "2xl", md: "3xl" }} color="white" fontWeight="black">
                    {percentualGasto.toFixed(1)}%
                  </StatNumber>
                  <Progress
                    value={percentualGasto}
                    size="sm"
                    colorScheme={percentualGasto > 80 ? "red" : percentualGasto > 60 ? "yellow" : "green"}
                    borderRadius="full"
                    mt={2}
                  />
                </Stat>
              </VStack>
            </GlassCard>
          </MotionBox>
</>),
    acoes: (<>        <MotionBox variants={itemVariants} mb={8}>
          <GlassCard>
            <VStack spacing={4} align="stretch">
              <HStack justify="space-between">
                <Heading size="md" color="white">Ações Rápidas
                </Heading>
              </HStack>
              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>
                <Button
                  as={RouterLink}
                  to="/entradas"
                  size="lg"
                  bgGradient="linear(to-r, #2fbf71, #2fbf71)"
                  color="white"
                  _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                  transition="all 0.3s"
                  borderRadius="xl"
                  leftIcon={<AddIcon boxSize={5} aria-hidden="true" />}
                >
                  Nova Entrada
                </Button>
                <Button
                  as={RouterLink}
                  to="/saidas"
                  size="lg"
                  bgGradient="linear(to-r, #7c5cff, #7c5cff)"
                  color="white"
                  _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                  transition="all 0.3s"
                  borderRadius="xl"
                  leftIcon={<MinusIcon boxSize={5} aria-hidden="true" />}
                >
                  Nova Saída
                </Button>
                <Button
                  as={RouterLink}
                  to="/metas"
                  size="lg"
                  bgGradient="linear(to-r, #7c5cff, #7c5cff)"
                  color="white"
                  _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                  transition="all 0.3s"
                  borderRadius="xl"
                  leftIcon={<StarIcon boxSize={5} aria-hidden="true" />}
                >
                  Metas
                </Button>
                <Button
                  as={RouterLink}
                  to="/relatorios"
                  size="lg"
                  bgGradient="linear(to-r, #7c5cff, #7c5cff)"
                  color="white"
                  _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                  transition="all 0.3s"
                  borderRadius="xl"
                  leftIcon={<TriangleUpIcon boxSize={5} aria-hidden="true" />}
                >
                  Relatórios
                </Button>
              </SimpleGrid>
            </VStack>
          </GlassCard>
        </MotionBox>
</>),
    distribuicao: (<>          <MotionBox variants={itemVariants}>
            <GlassCard>
              <VStack align="stretch" spacing={4}>
                <Heading size="md" color="white">Distribuição Financeira
                </Heading>
                {totalEntradas + totalSaidas === 0 ? (
                  <VStack py={10} spacing={3} textAlign="center">
                    <Text color="white" fontWeight="semibold">Sem movimentação neste mês</Text>
                    <Text color="whiteAlpha.700" fontSize="sm">Registre uma entrada ou saída e a distribuição aparece aqui.</Text>
                  </VStack>
                ) : (<>
                <Box h={{ base: "250px", md: "300px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dadosGrafico}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {dadosGrafico.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(45, 45, 45, 0.95)', 
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '12px',
                          backdropFilter: 'blur(10px)'
                        }}
                        labelStyle={{ color: '#fff' }}
                        formatter={(value, name) => [formatCurrency(value), name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
                <SimpleGrid columns={2} spacing={4}>
                  <HStack>
                    <Box w={4} h={4} bg="#2fbf71" borderRadius="sm" />
                    <VStack align="start" spacing={0}>
                      <Text fontSize="xs" color="whiteAlpha.700">Entradas</Text>
                      <Text fontSize="md" color="white" fontWeight="bold">
                        {formatCurrency(totalEntradas)}
                      </Text>
                    </VStack>
                  </HStack>
                  <HStack>
                    <Box w={4} h={4} bg="#7c5cff" borderRadius="sm" />
                    <VStack align="start" spacing={0}>
                      <Text fontSize="xs" color="whiteAlpha.700">Saídas</Text>
                      <Text fontSize="md" color="white" fontWeight="bold">
                        {formatCurrency(totalSaidas)}
                      </Text>
                    </VStack>
                  </HStack>
                </SimpleGrid>
                </>)}
              </VStack>
            </GlassCard>
          </MotionBox>

</>),
    evolucao: (<>          <MotionBox variants={itemVariants}>
            <GlassCard>
              <VStack align="stretch" spacing={4}>
                <Heading size="md" color="white">Evolução Mensal
                </Heading>
                <Box h={{ base: "250px", md: "355px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dadosLinha}>
                      <defs>
                        <linearGradient id="colorEntrada" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2fbf71" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#2fbf71" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorSaida" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#7c5cff" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#7c5cff" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="mes" stroke="#fff" />
                      <YAxis stroke="#fff" tickFormatter={(v) => `R$ ${Number(v).toLocaleString("pt-BR")}`} width={72} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(45, 45, 45, 0.95)', 
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '12px',
                          backdropFilter: 'blur(10px)'
                        }}
                        labelStyle={{ color: '#fff' }}
                        formatter={(value, name) => [formatCurrency(value), name]}
                      />
                      <Legend />
                      <Area name="Entradas" type="monotone" dataKey="entrada" stroke="#2fbf71" strokeWidth={3} fillOpacity={1} fill="url(#colorEntrada)" />
                      <Area name="Saídas" type="monotone" dataKey="saida" stroke="#7c5cff" strokeWidth={3} fillOpacity={1} fill="url(#colorSaida)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              </VStack>
            </GlassCard>
          </MotionBox>
</>),
    transacoes: (<>        <MotionBox variants={itemVariants} mt={6}>
          <GlassCard>
            <VStack align="stretch" spacing={4}>
              <HStack justify="space-between">
                <Heading size="md" color="white">Últimas Transações
                </Heading>
                <Button
                  size="sm"
                  variant="ghost"
                  color="whiteAlpha.700"
                  _hover={{ bg: 'whiteAlpha.200' }}
                  as={RouterLink}
                  to="/relatorios"
                >
                  Ver todas →
                </Button>
              </HStack>

              <VStack spacing={3} align="stretch">
                {[...entradas, ...saidas]
                  .sort((a, b) => parseLocalDate(b.data) - parseLocalDate(a.data))
                  .slice(0, 5)
                  .map((item, index) => {
                    const isEntrada = entradas.includes(item);
                    return (
                      <MotionBox
                        key={index}
                        whileHover={{ x: 5 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Flex
                          justify="space-between"
                          align="center"
                          p={4}
                          bg="rgba(255,255,255,0.03)"
                          borderRadius="xl"
                          border="1px solid"
                          borderColor="whiteAlpha.100"
                          _hover={{ bg: 'rgba(255,255,255,0.05)' }}
                        >
                          <HStack spacing={3}>
                            <Box
                              w={10}
                              h={10}
                              bgGradient={isEntrada ? "linear(to-br, #2fbf71, #2fbf71)" : "linear(to-br, #7c5cff, #7c5cff)"}
                              borderRadius="xl"
                              display="flex"
                              alignItems="center"
                              justifyContent="center"
                              fontSize="xl"
                            >
                              {isEntrada ? <ArrowUpIcon aria-hidden="true" /> : <ArrowDownIcon aria-hidden="true" />}
                            </Box>
                            <VStack align="start" spacing={0}>
                              <Text color="white" fontWeight="semibold">
                                {item.descricao || 'Sem descrição'}
                              </Text>
                              <HStack spacing={2} flexWrap="wrap">
                                <Text fontSize="xs" color="whiteAlpha.700">
                                  {formatDateBR(item.data)}
                                </Text>
                                {ehCompartilhado(item) && (
                                  <Badge bg="#7c5cff" color="white" px={2} py={0.5} borderRadius="md" fontSize="xs">
                                    Compartilhado{autorDoLancamento(item) && item.userId !== currentUser?.uid ? ` · ${autorDoLancamento(item)}` : ""}
                                  </Badge>
                                )}
                              </HStack>
                            </VStack>
                          </HStack>
                          <Text
                            fontSize="lg"
                            fontWeight="bold"
                            color={isEntrada ? "#2fbf71" : "#7c5cff"}
                          >
                            {isEntrada ? '+' : '-'} {formatCurrency(item.valor)}
                          </Text>
                        </Flex>
                      </MotionBox>
                    );
                  })}

                {[...entradas, ...saidas].length === 0 && (
                  <VStack py={8} spacing={4}>
                    <EmailIcon boxSize={8} aria-hidden="true" />
                    <Text color="whiteAlpha.700" textAlign="center">
                      Nenhuma transação ainda.
                      <br />
                      Comece adicionando uma entrada ou saída!
                    </Text>
                    <HStack spacing={4}>
                      <Button
                        as={RouterLink}
                        to="/entradas"
                        colorScheme="green"
                        size="sm"
                      >
                        + Entrada
                      </Button>
                      <Button
                        as={RouterLink}
                        to="/saidas"
                        colorScheme="red"
                        size="sm"
                      >
                        + Saída
                      </Button>
                    </HStack>
                  </VStack>
                )}
              </VStack>
            </VStack>
          </GlassCard>
        </MotionBox>
</>),
  };
  const labelWidget = (id) => WIDGETS.find((w) => w.id === id)?.label || id;

  return (
    <Box w="100%" maxW="1400px" mx="auto">
      <MotionBox
        mb={8}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Heading
          fontSize={{ base: "3xl", md: "5xl" }}
          fontWeight="black"
          bgGradient="linear(to-r, #7c5cff, #7c5cff, #7c5cff)"
          bgClip="text"
          mb={2}
        >
          Olá, {currentUser?.displayName || currentUser?.email?.split('@')[0]}!
        </Heading>
        <Flex justify="space-between" align="center" gap={3} flexWrap="wrap">
          <VStack align="start" spacing={3}>
            <Text color="whiteAlpha.700" fontSize={{ base: "md", md: "lg" }}>
              {escopo === "pessoal"
                ? "Resumo pessoal, só seu"
                : escopo === "compartilhado"
                  ? "Resumo compartilhado do casal"
                  : "Aqui está o resumo das suas finanças"}
            </Text>
            <EscopoToggle escopo={escopo} onChange={setEscopo} />
          </VStack>
          {!editando && (
            <Button size="sm" variant="outline" color="white" borderColor="whiteAlpha.400" leftIcon={<EditIcon />} onClick={() => { if (pro === false) { irParaAssinatura("Dashboard customizável"); return; } setRascunho(layout); setPreviewPadrao(false); setEditando(true); }}>
              Personalizar{pro === false && <Badge ml={2} colorScheme="purple">Pro</Badge>}
            </Button>
          )}
        </Flex>
      </MotionBox>

      {!editando && escopo !== "compartilhado" && deveMostrarOnboarding({ entradas, saidas, dispensado: onboardingDispensado }) && (
        <Onboarding onDispensar={dispensarOnboarding} />
      )}

      {editando && (
        <Flex position={{base:"relative",md:"sticky"}} top={{md:3}} zIndex={30} mb={6} p={3} gap={2} flexWrap="wrap" align="center" justify="space-between" bg="#14141c" backdropFilter="blur(16px)" border="1px solid" borderColor="whiteAlpha.300" borderRadius="2xl" boxShadow="xl">
          <Text color="white" fontWeight="semibold" fontSize="sm">{previewPadrao ? "Preview do padrão — clique em Salvar para aplicar, ou Cancelar para manter o seu" : "Editando dashboard — arraste pelo ícone, o preview atualiza ao vivo"}</Text>
          <HStack spacing={2} flexWrap="wrap">
            <Button size="sm" variant="ghost" color="white" leftIcon={<RepeatIcon />} onClick={() => setConfirmandoRestaurar(true)}>Restaurar padrão</Button>
            <Button size="sm" variant="outline" color="white" leftIcon={<CloseIcon />} onClick={() => { setEditando(false); setRascunho(null); setPreviewPadrao(false); }}>Cancelar</Button>
            <Button size="sm" colorScheme="purple" leftIcon={<CheckIcon />} isLoading={salvandoLayout} onClick={salvarLayout}>Salvar</Button>
          </HStack>
        </Flex>
      )}

      <Box display="grid" gridTemplateColumns={{ base: "repeat(1, minmax(0,1fr))", md: "repeat(12, minmax(0,1fr))" }} gap={6} alignItems="stretch" gridAutoFlow={{ base: "row", md: "dense" }}>
        {layoutAtual.filter((item) => item.visible || editando).map((item, index) => (
          <React.Fragment key={item.id}>
          {arrasto?.mobile && arrasto.id === item.id && (
            <Box ref={placeholderRef} h={`${arrasto.height}px`} borderRadius="2xl" border="2px dashed" borderColor="purple.300" bg="rgba(124,92,255,0.10)" />
          )}
          <MotionBox
            key={item.id}
            ref={(el) => { widgetRefs.current[item.id] = el; }}
            data-widget-id={item.id}
            layout={!(arrasto?.mobile) && (!arrasto || arrasto.id !== item.id)}
            transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.9 }}
            gridColumn={{ base: "span 1", md: `span ${spanDoWidget(item.id, item.size)}` }}
            position={arrasto?.mobile && arrasto.id === item.id ? "fixed" : "relative"}
            left={arrasto?.mobile && arrasto.id === item.id ? `${arrasto.left}px` : undefined}
            top={arrasto?.mobile && arrasto.id === item.id ? `${arrasto.top}px` : undefined}
            width={arrasto?.mobile && arrasto.id === item.id ? `${arrasto.width}px` : undefined}
            zIndex={arrasto?.mobile && arrasto.id === item.id ? 1000 : undefined}
            boxShadow={arrasto?.mobile && arrasto.id === item.id ? "0 24px 60px rgba(0,0,0,0.55)" : undefined}
            touchAction={editando ? { base: "pan-y", md: "none" } : "auto"}
            userSelect={editando ? "none" : "auto"}
            cursor={editando ? "grab" : "auto"}
            onPointerDown={(e) => iniciarArrasto(e, item.id)}
            onPointerMove={moverArrasto}
            onPointerUp={soltarArrasto}
            onPointerCancel={soltarArrasto}
          >
          {arrasto?.id === item.id && !arrasto.mobile ? (
            <Box h={`${arrasto.height}px`} borderRadius="2xl" border="2px dashed" borderColor="purple.300" bg="rgba(124,92,255,0.10)" />
          ) : (<>

            {editando && (
              <Flex mb={2} gap={1} px={2} py={1} align="center" justify="space-between" bg="rgba(15,15,22,0.9)" borderRadius="full" border="1px solid" borderColor="whiteAlpha.300">
                <Text color="white" fontSize="xs" fontWeight="semibold" noOfLines={1} pl={2}>{labelWidget(item.id)}{item.visible ? "" : " · oculto"}</Text>
                <Flex gap={1} align="center">
                <IconButton data-drag-handle="true" aria-label={`Arrastar ${labelWidget(item.id)}`} title="Arrastar" icon={<DragHandleIcon />} size="xs" variant="ghost" color="white" cursor="grab" touchAction="none" />
                <IconButton aria-label={`Mover ${labelWidget(item.id)} para cima`} icon={<ChevronUpIcon />} size="xs" variant="ghost" color="white" isDisabled={index === 0}
                  onClick={() => atualizarRascunho((atual) => mover(atual, item.id, atual[Math.max(0, atual.findIndex((i) => i.id === item.id) - 1)].id))} />
                <IconButton aria-label={`Mover ${labelWidget(item.id)} para baixo`} icon={<ChevronDownIcon />} size="xs" variant="ghost" color="white"
                  onClick={() => atualizarRascunho((atual) => mover(atual, item.id, atual[Math.min(atual.length - 1, atual.findIndex((i) => i.id === item.id) + 1)].id))} />
                <Button size="xs" variant="ghost" color="white" aria-label={`Tamanho de ${labelWidget(item.id)}`}
                  onClick={() => atualizarRascunho((atual) => atual.map((i) => i.id === item.id ? { ...i, size: i.size === "compact" ? "normal" : i.size === "normal" ? "wide" : "compact" } : i))}>
                  {item.size === "compact" ? "P" : item.size === "normal" ? "M" : "G"}
                </Button>
                <IconButton aria-label={`${item.visible ? "Esconder" : "Mostrar"} ${labelWidget(item.id)}`} icon={item.visible ? <ViewOffIcon /> : <ViewIcon />} size="xs" variant="ghost" color="white"
                  onClick={() => atualizarRascunho((atual) => atual.map((i) => i.id === item.id ? { ...i, visible: !i.visible } : i))} />
                </Flex>
              </Flex>
            )}
            {editando && !item.visible ? (
              <Flex h="100%" minH="96px" align="center" justify="center" direction="column" gap={1} p={6} borderRadius="2xl" border="1px dashed" borderColor="whiteAlpha.400" bg="whiteAlpha.50" textAlign="center">
                <ViewOffIcon color="whiteAlpha.700" boxSize={5} aria-hidden="true" />
                <Text color="white" fontWeight="semibold">{labelWidget(item.id)}</Text>
                <Text color="whiteAlpha.700" fontSize="sm">Oculto no dashboard — toque no olho acima para mostrar de novo.</Text>
              </Flex>
            ) : (
              <Box h="100%" pointerEvents={editando ? "none" : "auto"}
                sx={editando && arrasto?.id !== item.id ? { animation: "finanzasWiggle 0.28s ease-in-out infinite alternate", "@keyframes finanzasWiggle": { from: { transform: "rotate(-0.35deg)" }, to: { transform: "rotate(0.35deg)" } } } : undefined}>
                {widgets[item.id]}
              </Box>
            )}
          </>)}
          </MotionBox>
          </React.Fragment>
        ))}
      </Box>
{arrasto && !arrasto.mobile && (
        <Box ref={cloneRef} position="fixed" left={`${arrasto.left}px`} top={`${arrasto.top}px`}
          w={`${arrasto.width}px`} h={`${arrasto.height}px`} zIndex={1000} pointerEvents="none"
          borderRadius="2xl" boxShadow="0 24px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(124,92,255,0.45)"
          style={{ transform: `translate(${arrasto.dx}px, ${arrasto.dy}px) scale(1.03) rotate(0.6deg)`, willChange: "transform" }}>
          <Box h="100%" overflow="hidden" borderRadius="2xl" bg="#101018" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arrasto.html }} />
        </Box>
      )}
      <AlertDialog isOpen={confirmandoRestaurar} leastDestructiveRef={cancelarRestaurarRef} onClose={() => setConfirmandoRestaurar(false)} isCentered>
        <AlertDialogOverlay backdropFilter="blur(10px)">
          <AlertDialogContent bg="#14141c" border="1px solid" borderColor="whiteAlpha.300" borderRadius="2xl" mx={4}>
            <AlertDialogHeader color="white" fontSize="lg" fontWeight="bold">Restaurar o layout padrão?</AlertDialogHeader>
            <AlertDialogBody color="whiteAlpha.800">
              Você vai ver uma prévia do layout original. Nada muda de verdade até clicar em <b>Salvar</b> — se clicar em Cancelar, seu layout atual continua como está.
            </AlertDialogBody>
            <AlertDialogFooter gap={2}>
              <Button ref={cancelarRestaurarRef} variant="ghost" color="white" onClick={() => setConfirmandoRestaurar(false)}>Voltar</Button>
              <Button colorScheme="purple" onClick={() => { setRascunho(layoutPadrao()); setPreviewPadrao(true); setConfirmandoRestaurar(false); }}>Ver prévia do padrão</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}


export default Dashboard;