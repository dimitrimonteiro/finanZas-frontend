import React, { useState } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  Input,
  Text,
  VStack,
  useToast,
} from "@chakra-ui/react";
import axios from "axios";
import { API_URL } from "../config";
import { formatCurrency, mensagemErroApi, normalizeDraft } from "../utils/insights";
import { categoriaDe } from "../utils/categoriasSaida";
import { formatDateBR } from "../utils/dates";
import MarcarCompartilhado from "./MarcarCompartilhado";

// Lançamento rápido em linguagem natural: o usuário digita
// "gastei 50 no mercado", o backend devolve um rascunho interpretado
// (confirm=false) e só persiste depois da confirmação (confirm=true).
function LancamentoRapido({ onLancamentoCriado }) {
  const [texto, setTexto] = useState("");
  const [rascunho, setRascunho] = useState(null);
  const [interpretando, setInterpretando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [compartilhado, setCompartilhado] = useState(false);
  const toast = useToast();

  const interpretar = async () => {
    const text = texto.trim();
    if (!text) return;
    setInterpretando(true);
    setRascunho(null);
    try {
      const { data } = await axios.post(`${API_URL}/lancamentos/rapido`, {
        text,
        confirm: false,
      });
      const draft = normalizeDraft(data);
      if (!draft || draft.valor === null) {
        toast({
          title: "Não consegui entender",
          description: "Tente algo como “gastei 50 no mercado” ou “recebi 300 de freela”.",
          status: "warning",
          duration: 4000,
          isClosable: true,
          position: "bottom-right",
        });
        return;
      }
      setRascunho(draft);
    } catch (error) {
      console.error("Erro no lançamento rápido:", error);
      toast({
        title: "Lançamento rápido indisponível",
        description: mensagemErroApi(error, "O lançamento rápido"),
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
    } finally {
      setInterpretando(false);
    }
  };

  const confirmar = async () => {
    setConfirmando(true);
    try {
      await axios.post(`${API_URL}/lancamentos/rapido`, {
        text: texto.trim(),
        confirm: true,
        compartilhado,
      });
      toast({
        title: "Lançamento registrado!",
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "bottom-right",
      });
      setTexto("");
      setRascunho(null);
      setCompartilhado(false);
      if (onLancamentoCriado) onLancamentoCriado();
    } catch (error) {
      console.error("Erro ao confirmar lançamento rápido:", error);
      toast({
        title: "Não consegui registrar",
        description: mensagemErroApi(error, "O lançamento rápido"),
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
    } finally {
      setConfirmando(false);
    }
  };

  const cfg = rascunho?.categoria ? categoriaDe(rascunho.categoria) : null;
  const ehEntrada = rascunho?.tipo === "entrada";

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
      <VStack align="stretch" spacing={4}>
        <VStack align="start" spacing={1}>
          <Heading size="md" color="white">Lançamento rápido
          </Heading>
          <Text color="whiteAlpha.700" fontSize="sm">
            Digite como você falaria: “gastei 50 no mercado”, “paguei 120 de luz
            ontem”, “recebi 300 de freela”.
          </Text>
        </VStack>

        <Flex gap={3} flexDirection={{ base: "column", md: "row" }}>
          <Input
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              setRascunho(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") interpretar();
            }}
            placeholder="gastei 50 no mercado"
            maxLength={200}
            color="white"
            bg="rgba(255,255,255,0.08)"
            borderColor="whiteAlpha.300"
            _placeholder={{ color: "whiteAlpha.500" }}
            _focus={{ borderColor: "#7c5cff", boxShadow: "0 0 0 1px #7c5cff" }}
            aria-label="Descreva o lançamento"
          />
          <Button
            onClick={interpretar}
            isLoading={interpretando}
            loadingText="Interpretando..."
            isDisabled={!texto.trim()}
            bgGradient="linear(to-r, #7c5cff, #7c5cff)"
            color="white"
            _hover={{ opacity: 0.9 }}
            borderRadius="xl"
            px={8}
            flexShrink={0}
          >
            Interpretar
          </Button>
        </Flex>

        {rascunho && (
          <Box p={4} bg="rgba(255,255,255,0.08)" borderRadius="xl" role="status" aria-live="polite">
            <VStack align="stretch" spacing={3}>
              <HStack justify="space-between" flexWrap="wrap" gap={2}>
                <Text color="white" fontWeight="semibold">
                  {ehEntrada ? "Entrada" : "Saída"} ·{" "}
                  {rascunho.descricao || "Sem descrição"}
                </Text>
                <Text
                  color={ehEntrada ? "green.300" : "orange.300"}
                  fontWeight="black"
                  fontSize="lg"
                >
                  {ehEntrada ? "+" : "-"}
                  {formatCurrency(rascunho.valor)}
                </Text>
              </HStack>
              <Text color="whiteAlpha.700" fontSize="sm">
                {cfg ? cfg.label : "Sem categoria"}
                {rascunho.data ? ` · ${formatDateBR(rascunho.data)}` : ""}
              </Text>
              <MarcarCompartilhado checked={compartilhado} onChange={setCompartilhado} />
              <HStack spacing={3}>
                <Button
                  onClick={confirmar}
                  isLoading={confirmando}
                  loadingText="Registrando..."
                  colorScheme="green"
                  borderRadius="xl"
                  flex={1}
                >
                  Confirmar lançamento
                </Button>
                <Button
                  onClick={() => setRascunho(null)}
                  variant="ghost"
                  color="whiteAlpha.800"
                  _hover={{ bg: "whiteAlpha.200" }}
                  borderRadius="xl"
                >
                  Cancelar
                </Button>
              </HStack>
            </VStack>
          </Box>
        )}
      </VStack>
    </Box>
  );
}

export default LancamentoRapido;
