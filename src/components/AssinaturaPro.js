import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  Heading,
  Spinner,
  Text,
  VStack,
  useToast,
} from "@chakra-ui/react";
import { CheckIcon, CloseIcon, StarIcon } from "@chakra-ui/icons";
import { API_URL } from "../config";
import {
  COMPARATIVO,
  PERIODOS,
  extrairUrlCheckout,
  formatarDataAssinatura,
  normalizarAssinatura,
} from "../utils/planos";

// Tela de assinatura do Pro (R$ 9,90/mês ou R$ 79,90/ano), usada em
// Configurações e em /assinatura. Contrato com o backend:
//   GET  /api/assinatura            -> { plano, status, periodo, renovaEm }
//   POST /api/assinatura/checkout   { periodo: "mensal" | "anual" } -> { url }
//   POST /api/assinatura/cancelar   -> status atualizado
// Gating ativo: free tentando recurso Pro cai nesta tela.
export default function AssinaturaPro() {
  const toast = useToast();
  const [assinatura, setAssinatura] = useState(null); // null = carregando
  const [erroStatus, setErroStatus] = useState(false);
  const [periodo, setPeriodo] = useState(() => new URLSearchParams(window.location.search).get("plano") === "mensal" ? "mensal" : "anual");
  const [assinando, setAssinando] = useState(null); // período em checkout
  const [cancelando, setCancelando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_URL}/assinatura`);
      setAssinatura(normalizarAssinatura(data));
      setErroStatus(false);
    } catch (e) {
      // Backend sem assinatura ainda (404) ou fora do ar: mostra os
      // planos como Grátis sem travar a tela.
      setAssinatura(normalizarAssinatura(null));
      setErroStatus(true);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const assinar = async (periodoEscolhido) => {
    setAssinando(periodoEscolhido);
    try {
      const { data } = await axios.post(`${API_URL}/assinatura/checkout`, {
        periodo: periodoEscolhido,
      });
      const url = extrairUrlCheckout(data);
      if (!url) throw new Error("checkout sem URL");
      window.location.assign(url);
    } catch (e) {
      toast({
        title: "Não foi possível iniciar o checkout",
        description:
          e.response?.data?.erro || e.response?.data?.mensagem || e.response?.data?.message ||
          "Tente de novo em instantes. Nenhuma cobrança foi feita.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
      setAssinando(null);
    }
  };

  const cancelar = async () => {
    if (!window.confirm("Cancelar o Pro? Você mantém o acesso até o fim do período já pago ")) return;
    setCancelando(true);
    try {
      const { data } = await axios.post(`${API_URL}/assinatura/cancelar`);
      setAssinatura(
        data && typeof data === "object" && (data.plano || data.status)
          ? normalizarAssinatura(data)
          : { ...assinatura, cancelada: true, status: "cancelada" }
      );
      toast({
        title: "Assinatura cancelada",
        description: "O Pro continua ativo até o fim do período já pago.",
        status: "success",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
    } catch (e) {
      toast({
        title: "Não foi possível cancelar agora",
        description: e.response?.data?.erro || e.response?.data?.mensagem || e.response?.data?.message || "Tente de novo em instantes.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
    } finally {
      setCancelando(false);
    }
  };

  const renovaEm = assinatura ? formatarDataAssinatura(assinatura.renovaEm) : null;

  return (
    <VStack align="stretch" spacing={5}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
        <HStack>
          <StarIcon boxSize={6} aria-hidden="true" />
          <Heading size="md" color="white">Plano e assinatura</Heading>
        </HStack>
        {assinatura === null ? (
          <HStack color="whiteAlpha.700"><Spinner size="sm" /><Text fontSize="sm">Carregando plano…</Text></HStack>
        ) : assinatura.pro ? (
          <Badge colorScheme="purple" px={3} py={1} borderRadius="full">
            {assinatura.vitalicio
              ? "Pro vitalício"
              : `Pro ${assinatura.periodo ? PERIODOS[assinatura.periodo].rotulo.toLowerCase() : ""}${assinatura.cancelada ? " · cancelado" : " · ativo"}`}
          </Badge>
        ) : (
          <Badge bg="whiteAlpha.200" color="white" px={3} py={1} borderRadius="full">
            Plano Grátis
          </Badge>
        )}
      </Flex>

      {erroStatus && (
        <Alert status="info" borderRadius="xl" bg="rgba(255,255,255,0.08)" color="white">
          <AlertIcon />
          <Text fontSize="sm">
            Não conseguimos confirmar o status da sua assinatura agora. Seu uso
            atual continua liberado normalmente.
          </Text>
        </Alert>
      )}

      {assinatura?.pro ? (
        <VStack align="stretch" spacing={3}>
          <Text color="whiteAlpha.800" fontSize="sm">
            {assinatura.vitalicio
              ? "Você já tinha acesso antes do lançamento, então seu Pro é vitalício: gratuito para sempre, sem cobrança e sem renovação. Obrigado por estar desde o começo."
              : assinatura.cancelada
              ? `Seu Pro foi cancelado e continua ativo${renovaEm ? ` até ${renovaEm}` : " até o fim do período já pago"}. Depois disso você volta ao plano Grátis, sem perder seus dados.`
              : `Você é Pro${assinatura.periodo ? ` (${PERIODOS[assinatura.periodo].rotulo.toLowerCase()})` : ""}${renovaEm ? `, com renovação em ${renovaEm}` : ""}. Obrigado por apoiar o FinanZas.`}
          </Text>
          {!assinatura.cancelada && !assinatura.vitalicio && (
            <Button
              alignSelf="flex-start"
              size="sm"
              variant="outline"
              colorScheme="red"
              borderRadius="lg"
              onClick={cancelar}
              isLoading={cancelando}
              loadingText="Cancelando…"
            >
              Cancelar assinatura
            </Button>
          )}
        </VStack>
      ) : (
        <VStack align="stretch" spacing={4}>
          <Text color="whiteAlpha.800" fontSize="sm">
            O lançamento básico continua grátis. O Pro libera os recursos
            avançados:
          </Text>

          <HStack spacing={2} role="group" aria-label="Período do plano Pro">
            {Object.values(PERIODOS).map((p) => (
              <Button
                key={p.id}
                size="sm"
                borderRadius="full"
                aria-pressed={periodo === p.id}
                bg={periodo === p.id ? "#7c5cff" : "whiteAlpha.150"}
                color="white"
                _hover={{ bg: periodo === p.id ? "#6a4bef" : "whiteAlpha.250" }}
                onClick={() => setPeriodo(p.id)}
              >
                {p.rotulo}{p.id === "anual" ? " · economize 33%" : ""}
              </Button>
            ))}
          </HStack>

          <Flex direction={{ base: "column", md: "row" }} gap={4}>
            {Object.values(PERIODOS).map((p) => (
              <Box
                key={p.id}
                flex={1}
                p={5}
                borderRadius="2xl"
                border="1px solid"
                borderColor={periodo === p.id ? "#7c5cff" : "whiteAlpha.200"}
                bg="rgba(255,255,255,0.05)"
              >
                <Text color="whiteAlpha.700" fontSize="xs" fontWeight="bold" letterSpacing="wide">
                  PRO {p.rotulo.toUpperCase()}
                </Text>
                <HStack align="baseline" spacing={1} mt={2}>
                  <Text color="white" fontSize="3xl" fontWeight="black">{p.precoTexto}</Text>
                  <Text color="whiteAlpha.700">{p.sufixo}</Text>
                </HStack>
                <Text color="whiteAlpha.700" fontSize="sm" mb={4}>{p.detalhe}</Text>
                <Button
                  w="full"
                  borderRadius="xl"
                  bg="#7c5cff"
                  color="white"
                  _hover={{ bg: "#6a4bef" }}
                  onClick={() => assinar(p.id)}
                  isLoading={assinando === p.id}
                  isDisabled={assinando !== null}
                  loadingText="Abrindo checkout…"
                >
                  Assinar {p.rotulo.toLowerCase()} — {p.precoTexto}{p.sufixo}
                </Button>
              </Box>
            ))}
          </Flex>
          <Text color="whiteAlpha.600" fontSize="xs">
            Pagamento no checkout seguro do provedor. Cancele quando quiser,
            sem multa e sem perder seus dados.
          </Text>
        </VStack>
      )}

      <Divider borderColor="whiteAlpha.200" />

      <Box>
        <Heading size="sm" color="white" mb={3}>Grátis vs Pro</Heading>
        <VStack align="stretch" spacing={2}>
          <Flex justify="space-between" color="whiteAlpha.600" fontSize="xs" fontWeight="bold">
            <Text flex={1}>Recurso</Text>
            <Text w="64px" textAlign="center">Grátis</Text>
            <Text w="64px" textAlign="center">Pro</Text>
          </Flex>
          {COMPARATIVO.map((item) => (
            <Flex key={item.recurso} justify="space-between" align="center" fontSize="sm">
              <Text flex={1} color="whiteAlpha.850">{item.recurso}</Text>
              <Box w="64px" textAlign="center" aria-label={item.gratis ? "incluído no Grátis" : "não incluído no Grátis"}>
                {item.gratis
                  ? <CheckIcon color="green.300" aria-hidden="true" />
                  : <CloseIcon color="whiteAlpha.400" boxSize={3} aria-hidden="true" />}
              </Box>
              <Box w="64px" textAlign="center" aria-label={item.pro ? "incluído no Pro" : "não incluído no Pro"}>
                {item.pro
                  ? <CheckIcon color="purple.300" aria-hidden="true" />
                  : <CloseIcon color="whiteAlpha.400" boxSize={3} aria-hidden="true" />}
              </Box>
            </Flex>
          ))}
        </VStack>
      </Box>
    </VStack>
  );
}
