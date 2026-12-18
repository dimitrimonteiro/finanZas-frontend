import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Flex,
  Heading,
  HStack,
  Input,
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
function InsightsResumo() {
  const [mes, setMes] = useState(mesAtual());
  const [insights, setInsights] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const buscar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const { data } = await axios.get(`${API_URL}/insights/resumo`, {
        params: { mes },
      });
      setInsights(normalizeInsights(data));
    } catch (error) {
      console.error("Erro ao buscar insights:", error);
      setInsights(null);
      setErro(mensagemErroApi(error, "Os insights do mês"));
    } finally {
      setCarregando(false);
    }
  }, [mes]);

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
          <Heading size="md" color="white">
            🔎 Insights do mês
          </Heading>
          <Input
            type="month"
            value={mes}
            max={mesAtual()}
            onChange={(e) => e.target.value && setMes(e.target.value)}
            w="auto"
            color="white"
            bg="rgba(255,255,255,0.08)"
            borderColor="whiteAlpha.300"
            sx={{ "::-webkit-calendar-picker-indicator": { filter: "invert(1)" } }}
            aria-label="Mês dos insights"
          />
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
                  sem estourar o mês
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
                          {cfg.icon} {cfg.label}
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
                            {cfg.icon} {cfg.label}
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
