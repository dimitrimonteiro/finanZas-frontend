import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Flex,
  Heading,
  HStack,
  Select,
  Progress,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react";
import axios from "axios";
import { API_URL } from "../config";
import { formatCurrency, mensagemErroApi, normalizeInsights } from "../utils/insights";
import { categoriaDe } from "../utils/categoriasSaida";

const NOMES_MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const mesAtual = () => {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
};

const STATUS_ORCAMENTO = {
  ok: { label: "Dentro do limite", colorScheme: "green", bar: "green" },
  warning: { label: "Perto do limite", colorScheme: "yellow", bar: "yellow" },
  exceeded: { label: "Estourou", colorScheme: "red", bar: "red" },
};

const variacaoTexto = (pct, rotulo) => {
  if (pct === null || pct === undefined) return null;
  const sinal = pct > 0 ? "+" : "";
  return `${rotulo}: ${sinal}${pct.toFixed(1)}% vs. mês anterior`;
};

// Resumo do mês vindo de GET /insights/resumo: totais, gasto por categoria,
// uso dos orçamentos com alerta e quanto ainda dá para gastar.
function InsightsResumo({ escopo = "tudo" }) {
  const [mes, setMes] = useState(mesAtual());
  const [insights, setInsights] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const buscar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const { data } = await axios.get(`${API_URL}/insights/resumo`, {
        params: { mes, escopo },
      });
      setInsights(normalizeInsights(data));
    } catch (error) {
      console.error("Erro ao buscar insights:", error);
      setInsights(null);
      setErro(mensagemErroApi(error, "Os insights do mês"));
    } finally {
      setCarregando(false);
    }
  }, [mes, escopo]);

  useEffect(() => {
    buscar();
  }, [buscar]);

  const maiorCategoria = insights?.categorias?.[0]?.total || 0;

  return (
    <Box
      bg="rgba(255, 255, 255, 0.05)"
      backdropFilter="blur(20px)"
      borderRadius="2xl"
      border="1px solid"
      borderColor="whiteAlpha.200"
      p={6}
      boxShadow="0 8px 32px 0 rgba(0, 0, 0, 0.37)"
    >
      <VStack align="stretch" spacing={5}>
        <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
          <HStack><Heading size="md" color="white">Insights do mês</Heading>{mes > mesAtual() && <Badge colorScheme="purple" borderRadius="full">projetado</Badge>}</HStack>
          <HStack spacing={2}>
            <Select aria-label="Mês dos insights" value={Number(mes.slice(5, 7)) - 1} w="auto" color="white" bg="rgba(255,255,255,0.08)" borderColor="whiteAlpha.300"
              sx={{ option: { color: "#111116" } }}
              onChange={(e) => { const v = `${mes.slice(0, 4)}-${String(Number(e.target.value) + 1).padStart(2, "0")}`; setMes(v); }}>
              {NOMES_MESES.map((nome, i) => <option key={nome} value={i}>{nome}</option>)}
            </Select>
            <Select aria-label="Ano dos insights" value={mes.slice(0, 4)} w="auto" color="white" bg="rgba(255,255,255,0.08)" borderColor="whiteAlpha.300"
              sx={{ option: { color: "#111116" } }}
              onChange={(e) => { const v = `${e.target.value}-${mes.slice(5, 7)}`; setMes(v); }}>
              {Array.from({ length: 8 }, (_, i) => new Date().getFullYear() + 2 - i).map((ano) => <option key={ano} value={ano}>{ano}</option>)}
            </Select>
          </HStack>
        </Flex>

        {carregando ? (
          <HStack color="whiteAlpha.700">
            <Spinner size="sm" />
            <Text fontSize="sm">Carregando insights...</Text>
          </HStack>
        ) : erro ? (
          <Alert status="info" borderRadius="xl" bg="rgba(255,255,255,0.08)" color="white">
            <AlertIcon />
            {erro}
          </Alert>
        ) : !insights ? (
          <Text color="whiteAlpha.700" fontSize="sm">
            Sem dados de insights para este mês ainda.
          </Text>
        ) : (
          <>
            <SimpleGrid columns={{ base: 2, lg: 4 }} spacing={4}>
              <Box p={4} bg="rgba(255,255,255,0.05)" borderRadius="xl">
                <Text color="whiteAlpha.700" fontSize="xs">Entradas</Text>
                <Text color="green.300" fontWeight="black" fontSize="lg">
                  {formatCurrency(insights.totalEntradas)}
                </Text>
                <Text color="whiteAlpha.700" fontSize="xs">
                  {variacaoTexto(insights.comparativo.entradasPercentual, "Variação") || " "}
                </Text>
              </Box>
              <Box p={4} bg="rgba(255,255,255,0.05)" borderRadius="xl">
                <Text color="whiteAlpha.700" fontSize="xs">Saídas</Text>
                <Text color="whiteAlpha.800" fontWeight="black" fontSize="lg">
                  {formatCurrency(insights.totalSaidas)}
                </Text>
                <Text color="whiteAlpha.700" fontSize="xs">
                  {variacaoTexto(insights.comparativo.saidasPercentual, "Variação") || " "}
                </Text>
              </Box>
              <Box p={4} bg="rgba(255,255,255,0.05)" borderRadius="xl">
                <Text color="whiteAlpha.700" fontSize="xs">Saldo do mês</Text>
                <Text
                  color={insights.saldo >= 0 ? "white" : "red.300"}
                  fontWeight="black"
                  fontSize="lg"
                >
                  {formatCurrency(insights.saldo)}
                </Text>
              </Box>
              <Box p={4} bg="rgba(255,255,255,0.05)" borderRadius="xl">
                <Text color="whiteAlpha.700" fontSize="xs">Pode gastar</Text>
                <Text color="cyan.300" fontWeight="black" fontSize="lg">
                  {insights.podeGastar === null
                    ? "—"
                    : formatCurrency(insights.podeGastar)}
                </Text>
                <Text color="whiteAlpha.700" fontSize="xs">
                  {mes > mesAtual() ? "projeção do mês" : "sem estourar o mês"}
                </Text>
              </Box>
            </SimpleGrid>

            {insights.categorias.length > 0 && (
              <VStack align="stretch" spacing={3}>
                <Text color="white" fontWeight="semibold">
                  Gastos por categoria
                </Text>
                {insights.categorias.map((c) => {
                  const cfg = categoriaDe(c.categoria);
                  return (
                    <Box key={c.categoria}>
                      <Flex justify="space-between" mb={1} flexWrap="wrap" gap={2}>
                        <Text color="whiteAlpha.900" fontSize="sm">
                          {cfg.label}
                        </Text>
                        <Text color="whiteAlpha.700" fontSize="sm">
                          {formatCurrency(c.total)}
                          {c.percentual !== null
                            ? ` · ${c.percentual.toFixed(0)}%`
                            : ""}
                        </Text>
                      </Flex>
                      <Progress
                        aria-label={`Gasto em ${cfg.label}: ${formatCurrency(c.total)}`}
                        value={maiorCategoria > 0 ? (c.total / maiorCategoria) * 100 : 0}
                        size="sm"
                        borderRadius="full"
                        bg="whiteAlpha.200"
                        sx={{ "& > div": { background: cfg.gradient } }}
                      />
                    </Box>
                  );
                })}
              </VStack>
            )}

            {insights.orcamentos.length > 0 && (
              <VStack align="stretch" spacing={3}>
                <Text color="white" fontWeight="semibold">
                  Orçamentos
                </Text>
                {insights.orcamentos.map((o) => {
                  const cfg = categoriaDe(o.categoria);
                  const status = STATUS_ORCAMENTO[o.status] || STATUS_ORCAMENTO.ok;
                  return (
                    <Box key={o.categoria}>
                      <Flex justify="space-between" align="center" mb={1} flexWrap="wrap" gap={2}>
                        <HStack>
                          <Text color="whiteAlpha.900" fontSize="sm">
                            {cfg.label}
                          </Text>
                          <Badge colorScheme={status.colorScheme} borderRadius="full">
                            {status.label}
                          </Badge>
                        </HStack>
                        <Text color="whiteAlpha.700" fontSize="sm">
                          {formatCurrency(o.gasto)}
                          {o.limite !== null ? ` / ${formatCurrency(o.limite)}` : ""}
                          {o.percentual !== null ? ` (${o.percentual.toFixed(0)}%)` : ""}
                        </Text>
                      </Flex>
                      <Progress
                        aria-label={`Orçamento de ${cfg.label}: ${status.label}`}
                        value={Math.min(o.percentual ?? 0, 100)}
                        size="sm"
                        borderRadius="full"
                        colorScheme={status.bar}
                        bg="whiteAlpha.200"
                      />
                    </Box>
                  );
                })}
              </VStack>
            )}
          </>
        )}
      </VStack>
    </Box>
  );
}

export default InsightsResumo;
