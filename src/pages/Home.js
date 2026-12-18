import React, { useState, useEffect, useCallback } from "react";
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
import { processarDadosMensais } from "../utils/mensal";
import { AddIcon, ArrowDownIcon, ArrowUpIcon, EmailIcon, MinusIcon, StarIcon, TimeIcon, TriangleUpIcon, WarningIcon } from "@chakra-ui/icons";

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

   const [alertasOrcamento, setAlertasOrcamento] = useState([]);

  const fetchDados = useCallback(async () => {
    if (!currentUser) return;
    setErroCarregar(false);
    try {
      const userId = currentUser.uid;

      // Gera as recorrências do mês antes de listar (elas viram lançamentos);
      // entradas/saídas depois vão em paralelo.
      await axios.post(`${API_URL}/recorrentes/gerar?userId=${userId}`);
      const [allEntradasResponse, allSaidasResponse] = await Promise.all([
        axios.get(`${API_URL}/entradas?userId=${userId}`),
        axios.get(`${API_URL}/saidas?userId=${userId}`),
      ]);
      
      const allEntradas = allEntradasResponse.data;
      const allSaidas = allSaidasResponse.data;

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
  }, [currentUser]);

  useEffect(() => {
    fetchDados();
  }, [fetchDados]);
  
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

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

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
        <Text color="whiteAlpha.700" fontSize={{ base: "md", md: "lg" }}>
          Aqui está o resumo das suas finanças
        </Text>
      </MotionBox>

      <Box mb={8}>
        <LancamentoRapido onLancamentoCriado={fetchDados} />
      </Box>

      <Box mb={8}>
        <InsightsResumo />
      </Box>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
                {alertasOrcamento.length > 0 && (
          <MotionBox variants={itemVariants} mb={8}>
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
        )}
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={6} mb={8} alignItems="stretch">
          <MotionBox variants={itemVariants} h="100%">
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

          <MotionBox variants={itemVariants} h="100%">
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

          <MotionBox variants={itemVariants} h="100%">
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

          <MotionBox variants={itemVariants} h="100%">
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
                    {percentualGasto.toFixed(0)}%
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
        </SimpleGrid>

        <MotionBox variants={itemVariants} mb={8}>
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

        <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
          <MotionBox variants={itemVariants}>
            <GlassCard>
              <VStack align="stretch" spacing={4}>
                <Heading size="md" color="white">Distribuição Financeira
                </Heading>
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
              </VStack>
            </GlassCard>
          </MotionBox>

          <MotionBox variants={itemVariants}>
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
                      <YAxis stroke="#fff" />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(45, 45, 45, 0.95)', 
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '12px',
                          backdropFilter: 'blur(10px)'
                        }}
                        labelStyle={{ color: '#fff' }}
                      />
                      <Area type="monotone" dataKey="entrada" stroke="#2fbf71" strokeWidth={3} fillOpacity={1} fill="url(#colorEntrada)" />
                      <Area type="monotone" dataKey="saida" stroke="#7c5cff" strokeWidth={3} fillOpacity={1} fill="url(#colorSaida)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              </VStack>
            </GlassCard>
          </MotionBox>
        </SimpleGrid>

        <MotionBox variants={itemVariants} mt={6}>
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
                              <Text fontSize="xs" color="whiteAlpha.700">
                                {formatDateBR(item.data)}
                              </Text>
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
      </motion.div>
    </Box>
  );
}

export default Dashboard;