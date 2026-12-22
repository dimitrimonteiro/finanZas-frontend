import React, { useState, useEffect, useCallback } from "react";
import {
  Box,
  Text,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  useToast,
  Button,
  Spinner,
  Heading,
  VStack,
  HStack,
  Badge,
  Flex,
} from "@chakra-ui/react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { motion } from "framer-motion";
import axios from "axios";
import { useAuth } from '../auth/AuthContext';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import 'jspdf-autotable';
import { parseLocalDate, hojeISO } from "../utils/dates";
import { PageSkeleton } from "../components/Skeletons";
import { API_URL } from "../config";
import { processarDadosMensais } from "../utils/mensal";
import { ArrowUpIcon, AttachmentIcon, StarIcon, TimeIcon } from "@chakra-ui/icons";
import ProjecaoMeses from "../components/ProjecaoMeses";
import EscopoToggle from "../components/EscopoToggle";
import { useEscopoCompartilhado } from "../hooks/useEscopoCompartilhado";
import { filtrarPorEscopo } from "../utils/compartilhado";
import { Select } from "@chakra-ui/react";

const MotionBox = motion(Box);

const formatCurrency = (value) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = dateString instanceof Date ? dateString : new Date(dateString + 'T00:00:00'); 
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(date);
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
    whileHover={{ y: -5 }}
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

function Relatorios() {
  const [carregando, setCarregando] = useState(true);
  const [allEntradas, setAllEntradas] = useState([]);
  const [allSaidas, setAllSaidas] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mesSelecionado, setMesSelecionado] = useState(() => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; });
  const toast = useToast();
  const { currentUser } = useAuth();
  const [escopo, setEscopo] = useEscopoCompartilhado(currentUser?.uid);
  
  const [dadosMesAnterior, setDadosMesAnterior] = useState({
      entradas: 0,
      saidas: 0,
  });

  const fetchDadosRelatorios = useCallback(async () => {
    if (!currentUser) return;
    try {
      const userId = currentUser.uid;
      
      const entradasResponse = await axios.get(`${API_URL}/entradas?userId=${userId}&escopo=${escopo}`);
      const saidasResponse = await axios.get(`${API_URL}/saidas?userId=${userId}&escopo=${escopo}`);
      
      const fetchedEntradas = filtrarPorEscopo(entradasResponse.data, escopo, userId);
      const fetchedSaidas = filtrarPorEscopo(saidasResponse.data, escopo, userId);

      setAllEntradas(fetchedEntradas);
      setAllSaidas(fetchedSaidas);
      setCarregando(false);

      const currentDate = new Date();
      const currentMonth = currentDate.getMonth();
      
      

      const mesAnteriorData = new Date(currentDate.getFullYear(), currentMonth - 1, 1);
      const mesAnterior = mesAnteriorData.getMonth();
      const anoMesAnterior = mesAnteriorData.getFullYear();
      
      const totalEntradasMesAnterior = fetchedEntradas
        .filter(e => {
          const dataEntrada = parseLocalDate(e.data);
          return dataEntrada.getMonth() === mesAnterior && dataEntrada.getFullYear() === anoMesAnterior;
        })
        .reduce((acc, e) => acc + Number(e.valor), 0);
        
      const totalSaidasMesAnterior = fetchedSaidas
        .filter(s => {
          const dataSaida = parseLocalDate(s.data);
          return dataSaida.getMonth() === mesAnterior && dataSaida.getFullYear() === anoMesAnterior;
        })
        .reduce((acc, s) => acc + Number(s.valor), 0);

      setDadosMesAnterior({
          entradas: totalEntradasMesAnterior,
          saidas: totalSaidasMesAnterior,
      });

    } catch (error) {
      console.error("Erro ao buscar dados dos relatórios:", error);
      setCarregando(false);
      toast({
        title: "Erro ao carregar dados",
        description: "Não foi possível conectar ao servidor.",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "bottom-right",
      });
    }
  }, [currentUser, toast, escopo]);

  useEffect(() => {
    fetchDadosRelatorios();
  }, [fetchDadosRelatorios]);

  const [anoSel, mesSel] = mesSelecionado.split("-").map(Number);
  const currentMonth = mesSel - 1;
  const currentYear = anoSel;
  
  const entradasMesAtual = allEntradas.filter(e => {
    const dataEntrada = parseLocalDate(e.data);
    return dataEntrada.getMonth() === currentMonth && dataEntrada.getFullYear() === currentYear;
  });
  
  const saidasMesAtual = allSaidas.filter(s => {
    const dataSaida = parseLocalDate(s.data);
    return dataSaida.getMonth() === currentMonth && dataSaida.getFullYear() === currentYear;
  });

  const totalEntradas = entradasMesAtual.reduce((acc, e) => acc + Number(e.valor), 0);
  const totalSaidas = saidasMesAtual.reduce((acc, s) => acc + Number(s.valor), 0);
  const saldo = totalEntradas - totalSaidas;
  const totalAportes = saidasMesAtual.filter(s => s.metaId).reduce((acc, s) => acc + Number(s.valor), 0);
  const taxaEconomia = totalEntradas > 0 ? (((saldo + totalAportes) / totalEntradas) * 100) : 0;

  const percentualEntradas = dadosMesAnterior.entradas > 0 ? (((totalEntradas - dadosMesAnterior.entradas) / dadosMesAnterior.entradas) * 100) : 0;
  const percentualSaidas = dadosMesAnterior.saidas > 0 ? (((totalSaidas - dadosMesAnterior.saidas) / dadosMesAnterior.saidas) * 100) : 0;

  const formatPercentual = (percentual) => {
    if (percentual === 0) {
      return (
        <StatHelpText color="whiteAlpha.700" mb={0}>
          Sem alteração vs mês anterior
        </StatHelpText>
      );
    }
    const isIncrease = percentual >= 0;
    const arrow = isIncrease ? <StatArrow type="increase" /> : <StatArrow type="decrease" />;
    const color = isIncrease ? "green.300" : "red.300";
    const text = `${isIncrease ? '+' : ''}${Math.abs(percentual).toFixed(1)}% vs mês anterior`;
    
    return (
        <StatHelpText color={color} mb={0}>
          {arrow} {text}
        </StatHelpText>
    );
  };
  
  const dataBarras = [
    { name: "Entradas", valor: totalEntradas, fill: "#2fbf71" },
    { name: "Saídas", valor: totalSaidas, fill: "#7c5cff" },
  ];

  const fixas = saidasMesAtual.filter((s) => s.tipo === "fixa").reduce((acc, s) => acc + Number(s.valor), 0);
  const variaveis = saidasMesAtual.filter((s) => s.tipo === "variável").reduce((acc, s) => acc + Number(s.valor), 0);
  
  const dataPizza = [
    { name: "Fixas", value: fixas, color: "#7c5cff" },
    { name: "Variáveis", value: variaveis, color: "#7c5cff" },
  ].filter(d => d.value > 0);
  
  const dataFixasVariaveis = [
    { name: "Fixas", valor: fixas, fill: "#7c5cff" },
    { name: "Variáveis", valor: variaveis, fill: "#7c5cff" },
  ];

  const dadosMensais = processarDadosMensais(allEntradas, allSaidas);

  const handleExportPDF = () => {
    setIsGenerating(true);
    const input = document.getElementById('relatorio-content'); 
    
    html2canvas(input, {
        scale: 2, 
        useCORS: true, 
        backgroundColor: '#191919', 
    }).then((canvas) => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4'); 
        const imgWidth = 210; 
        const imgHeight = canvas.height * imgWidth / canvas.width;
        
        pdf.setFillColor(25, 25, 25); 
        pdf.rect(0, 0, 210, 297, 'F'); 
        pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
        
        pdf.addPage();
        pdf.setFillColor(25, 25, 25); 
        pdf.rect(0, 0, 210, 297, 'F'); 

        pdf.setFontSize(22);
        pdf.setTextColor(255, 255, 255);
        pdf.text("Detalhes Completos - FinanZas", 14, 20);

        const entradasRows = allEntradas.map(e => ({
            data: formatDate(e.data),
            descricao: e.descricao || '',
            valor: formatCurrency(e.valor),
            salario: e.categoria === 'salario' || e.salario ? 'Sim' : 'Não',
        }));

        pdf.autoTable({
            startY: 35,
            head: [['Data', 'Descrição', 'Valor', 'Salário']],
            body: entradasRows.map(row => Object.values(row)),
            theme: 'striped',
            headStyles: { fillColor: [56, 239, 125], textColor: 255 }, 
            styles: { fontSize: 10, cellPadding: 2, textColor: 255, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [45, 45, 45] }, 
            bodyStyles: { fillColor: [60, 60, 60] }, 
            margin: { top: 10, left: 10, right: 10 },
            didDrawPage: (data) => {
                pdf.setFontSize(14);
                pdf.text("Entradas", 14, 30);
            }
        });
        
        let startY = pdf.lastAutoTable.finalY;

        const saidasRows = allSaidas.map(s => ({
            data: formatDate(s.data),
            descricao: s.descricao || '',
            valor: formatCurrency(s.valor),
            tipo: s.tipo ? s.tipo.charAt(0).toUpperCase() + s.tipo.slice(1) : '',
        }));

        pdf.autoTable({
            startY: startY + 20,
            head: [['Data', 'Descrição', 'Valor', 'Tipo']],
            body: saidasRows.map(row => Object.values(row)),
            theme: 'striped',
            headStyles: { fillColor: [255, 106, 0], textColor: 255 }, 
            styles: { fontSize: 10, cellPadding: 2, textColor: 255, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [45, 45, 45] }, 
            bodyStyles: { fillColor: [60, 60, 60] }, 
            margin: { top: 10, left: 10, right: 10 },
            didDrawPage: (data) => {
                pdf.setFontSize(14);
                pdf.text("Saídas", 14, startY + 15);
            }
        });

        pdf.save(`relatorio_finanzas_${hojeISO()}.pdf`);
        setIsGenerating(false);
        toast({
            title: "Relatório gerado!",
            description: "Download concluído com sucesso.",
            status: "success",
            duration: 5000,
            isClosable: true,
            position: "bottom-right",
        });
    }).catch(error => {
        console.error("Erro ao gerar PDF:", error);
        setIsGenerating(false);
        toast({
            title: "Erro na exportação",
            description: "Não foi possível gerar o PDF.",
            status: "error",
            duration: 5000,
            isClosable: true,
            position: "bottom-right",
        });
    });
  };

  if (carregando) {
    return <PageSkeleton cards={4} charts={2} />;
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <Box w="100%" maxW="1400px" mx="auto">
      <MotionBox
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        mb={8}
      >
        <Flex justify="space-between" align="center" mb={6} flexWrap="wrap" gap={4}>
          <VStack align="start" spacing={1}>
            <Heading
              fontSize={{ base: "3xl", md: "4xl" }}
              fontWeight="black"
              bgGradient="linear(to-r, #7c5cff, #7c5cff)"
              bgClip="text"
            >
              Relatórios e Análises
            </Heading>
            <Text color="whiteAlpha.700" fontSize={{ base: "sm", md: "md" }}>
              {escopo === "pessoal"
                ? "Insights só dos seus lançamentos pessoais"
                : escopo === "compartilhado"
                  ? "Insights dos lançamentos compartilhados do casal"
                  : "Insights completos das suas finanças"}
            </Text>
            <EscopoToggle escopo={escopo} onChange={setEscopo} />
          </VStack>

          <HStack spacing={2}>
            <Select aria-label="Mês do relatório" value={currentMonth} w="auto" color="white" bg="rgba(255,255,255,0.08)" borderColor="whiteAlpha.300" sx={{option:{color:"#111116"}}}
              onChange={(e)=>setMesSelecionado(`${currentYear}-${String(Number(e.target.value)+1).padStart(2,"0")}`)}>
              {["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"].map((n,i)=><option key={n} value={i}>{n}</option>)}
            </Select>
            <Select aria-label="Ano do relatório" value={currentYear} w="auto" color="white" bg="rgba(255,255,255,0.08)" borderColor="whiteAlpha.300" sx={{option:{color:"#111116"}}}
              onChange={(e)=>setMesSelecionado(`${e.target.value}-${String(currentMonth+1).padStart(2,"0")}`)}>
              {Array.from({length:8},(_,i)=>new Date().getFullYear()+2-i).map((ano)=><option key={ano} value={ano}>{ano}</option>)}
            </Select>
          </HStack>
          <Button
            onClick={handleExportPDF}
            isLoading={isGenerating}
            loadingText="Gerando PDF"
            size="lg"
            bgGradient="linear(to-r, #7c5cff, #7c5cff)"
            color="white"
            _hover={{ 
              bgGradient: "linear(to-r, #7c5cff, #7c5cff)",
              transform: "translateY(-2px)",
              boxShadow: "0 8px 24px rgba(79, 172, 254, 0.4)"
            }}
            transition="all 0.3s"
            borderRadius="xl"
            leftIcon={isGenerating ? <Spinner size="sm" /> : <AttachmentIcon boxSize={5} aria-hidden="true" />}
          >
            Exportar PDF
          </Button>
        </Flex>
      </MotionBox>

      <Box id="relatorio-content">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6} mb={8}>
            <MotionBox variants={itemVariants}>
              <GlassCard gradient="linear(to-br, #2fbf71, #2fbf71)">
                <Stat>
                  <StatLabel color="whiteAlpha.800" fontSize="sm">Total de Entradas</StatLabel>
                  <StatNumber fontSize="3xl" color="white">{formatCurrency(totalEntradas)}</StatNumber>
                  {formatPercentual(percentualEntradas)}
                </Stat>
              </GlassCard>
            </MotionBox>

            <MotionBox variants={itemVariants}>
              <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
                <Stat>
                  <StatLabel color="whiteAlpha.800" fontSize="sm">Total de Saídas</StatLabel>
                  <StatNumber fontSize="3xl" color="white">{formatCurrency(totalSaidas)}</StatNumber>
{formatPercentual(percentualSaidas)}
                </Stat>
              </GlassCard>
            </MotionBox>

            <MotionBox variants={itemVariants}>
              <GlassCard gradient={saldo >= 0 ? "linear(to-br, #7c5cff, #7c5cff)" : "linear(to-br, #7c5cff, #7c5cff)"}>
                <Stat>
                  <StatLabel color="whiteAlpha.800" fontSize="sm">Saldo Atual</StatLabel>
                  <StatNumber fontSize="3xl" color="white">{formatCurrency(saldo)}</StatNumber>
                  <StatHelpText color={saldo >= 0 ? "purple.300" : "red.300"} mb={0}>
                    {saldo >= 0 ? "Saldo positivo" : "Saldo negativo"}
                  </StatHelpText>
                </Stat>
              </GlassCard>
            </MotionBox>

            <MotionBox variants={itemVariants}>
              <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
                <Stat>
                  <StatLabel color="whiteAlpha.800" fontSize="sm">Taxa de Economia</StatLabel>
                  <StatNumber fontSize="3xl" color="white">{taxaEconomia.toFixed(1)}%</StatNumber>
                  <StatHelpText color="whiteAlpha.800" mb={0}>
                    {taxaEconomia >= 20 ? "Excelente!" : taxaEconomia >= 10 ? "Bom trabalho" : "Pode melhorar"}
                  </StatHelpText>
                </Stat>
              </GlassCard>
            </MotionBox>
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6} mb={8}>
            <MotionBox variants={itemVariants}>
              <GlassCard>
                <VStack align="stretch" spacing={4}>
                  <HStack justify="space-between">
                    <Heading size="md" color="white">Entradas vs Saídas</Heading>
                    <Badge bgGradient="linear(to-r, #7c5cff, #7c5cff)" color="white" px={3} py={1} borderRadius="full">
                      Comparativo
                    </Badge>
                  </HStack>
                  <Box h="300px">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dataBarras}>
                        <XAxis dataKey="name" stroke="#fff" />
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
                        <Bar dataKey="valor" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </VStack>
              </GlassCard>
            </MotionBox>

            <MotionBox variants={itemVariants}>
              <GlassCard>
                <VStack align="stretch" spacing={4}>
                  <HStack justify="space-between">
                    <Heading size="md" color="white">Distribuição de Despesas</Heading>
                    <Badge bgGradient="linear(to-r, #7c5cff, #7c5cff)" color="white" px={3} py={1} borderRadius="full">
                      Análise
                    </Badge>
                  </HStack>
                  <Box h="300px">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dataPizza}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                        >
                          {dataPizza.map((entry, index) => (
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
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                </VStack>
              </GlassCard>
            </MotionBox>
          </SimpleGrid>

          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6} mb={8}>
            <MotionBox variants={itemVariants}>
              <GlassCard>
                <VStack align="stretch" spacing={4}>
                  <HStack justify="space-between">
                    <Heading size="md" color="white">Fixas vs Variáveis</Heading>
                    <Badge bgGradient="linear(to-r, #7c5cff, #7c5cff)" color="white" px={3} py={1} borderRadius="full">
                      Breakdown
                    </Badge>
                  </HStack>
                  <Box h="300px">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dataFixasVariaveis}>
                        <XAxis dataKey="name" stroke="#fff" />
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
                        <Bar dataKey="valor" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                  <SimpleGrid columns={2} spacing={4}>
                    <HStack>
                      <Box w={4} h={4} bg="#7c5cff" borderRadius="sm" />
                      <VStack align="start" spacing={0}>
                        <Text fontSize="xs" color="whiteAlpha.700">Fixas</Text>
                        <Text fontSize="md" color="white" fontWeight="bold">
                          {formatCurrency(fixas)}
                        </Text>
                      </VStack>
                    </HStack>
                    <HStack>
                      <Box w={4} h={4} bg="#7c5cff" borderRadius="sm" />
                      <VStack align="start" spacing={0}>
                        <Text fontSize="xs" color="whiteAlpha.700">Variáveis</Text>
                        <Text fontSize="md" color="white" fontWeight="bold">
                          {formatCurrency(variaveis)}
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
                  <HStack justify="space-between">
                    <Heading size="md" color="white">Evolução Mensal</Heading>
                    <Badge bgGradient="linear(to-r, #2fbf71, #2fbf71)" color="white" px={3} py={1} borderRadius="full">
                      Tendência
                    </Badge>
                  </HStack>
                  <Box h="357px">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dadosMensais}>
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

          <MotionBox variants={itemVariants} mb={8}><GlassCard><ProjecaoMeses escopo={escopo} /></GlassCard></MotionBox>
          <MotionBox variants={itemVariants}>
            <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
              <VStack align="stretch" spacing={4}>
                <Heading size="md" color="white">Insights Financeiros</Heading>
                <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
                  <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl">
                    <StarIcon boxSize={6} aria-hidden="true" />
                    <Text color="white" fontWeight="bold" mb={1}>Meta de Economia</Text>
                    <Text color="whiteAlpha.700" fontSize="sm">
                      {taxaEconomia >= 20 ? "Você está economizando muito bem!" : "Tente economizar 20% da sua renda"}
                    </Text>
                  </Box>

                  <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl">
                    <TimeIcon boxSize={6} aria-hidden="true" />
                    <Text color="white" fontWeight="bold" mb={1}>Despesas Fixas</Text>
                    <Text color="whiteAlpha.700" fontSize="sm">
                      {fixas > totalSaidas * 0.5 ? "Suas despesas fixas são altas" : "Despesas fixas controladas"}
                    </Text>
                  </Box>

                  <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl">
                    <ArrowUpIcon boxSize={6} aria-hidden="true" />
                    <Text color="white" fontWeight="bold" mb={1}>Saldo Disponível</Text>
                    <Text color="whiteAlpha.700" fontSize="sm">
                      {saldo >= totalEntradas * 0.3 ? "Excelente reserva!" : "Tente aumentar sua reserva"}
                    </Text>
                  </Box>
                </SimpleGrid>
              </VStack>
            </GlassCard>
          </MotionBox>
        </motion.div>
      </Box>
    </Box>
  );
}

export default Relatorios;