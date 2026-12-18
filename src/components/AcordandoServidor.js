import React, { useEffect, useState } from "react";
import { Box, HStack, Progress, Spinner, Text, VStack } from "@chakra-ui/react";
import {
  assinarEstadoServidor,
  TEMPO_MAXIMO_ESPERA_MS,
} from "../utils/servidor";

// Overlay global enquanto o backend acorda do cold start. Não é erro:
// mostra o tempo decorrido e some sozinho quando o servidor responde —
// a requisição original é repetida automaticamente, sem novo clique.
export default function AcordandoServidor() {
  const [estado, setEstado] = useState({ visivel: false, desde: null });
  const [decorrido, setDecorrido] = useState(0);

  useEffect(() => assinarEstadoServidor(setEstado), []);

  useEffect(() => {
    if (!estado.visivel || !estado.desde) return undefined;
    setDecorrido(0);
    const t = setInterval(
      () => setDecorrido(Math.floor((Date.now() - estado.desde) / 1000)),
      500
    );
    return () => clearInterval(t);
  }, [estado]);

  if (!estado.visivel) return null;

  const progresso = Math.min(
    100,
    (decorrido * 1000 * 100) / TEMPO_MAXIMO_ESPERA_MS
  );

  return (
    <Box
      position="fixed"
      inset="0"
      zIndex={2000}
      bg="rgba(5, 5, 8, 0.72)"
      backdropFilter="blur(6px)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={4}
      role="status"
      aria-live="polite"
      aria-label="Acordando o servidor"
    >
      <VStack
        spacing={4}
        bg="#101014"
        border="1px solid"
        borderColor="whiteAlpha.200"
        borderRadius="2xl"
        px={8}
        py={7}
        maxW="420px"
        w="100%"
        textAlign="center"
      >
        <HStack spacing={3}>
          <Spinner color="green.300" thickness="3px" />
          <Text color="white" fontWeight="bold" fontSize="lg">
            Acordando o servidor...
          </Text>
        </HStack>
        <Text color="whiteAlpha.800" fontSize="sm">
          Isso não é um erro. No plano gratuito o servidor dorme quando fica
          sem uso e pode levar até cerca de 2 minutos para acordar na
          primeira visita. Fique nesta tela: assim que ele responder, seus
          dados carregam automaticamente.
        </Text>
        <Progress
          value={progresso}
          w="100%"
          size="sm"
          borderRadius="full"
          colorScheme="green"
          bg="whiteAlpha.200"
          aria-label="Progresso da espera"
        />
        <Text color="whiteAlpha.600" fontSize="xs">
          Esperando há {decorrido}s
        </Text>
      </VStack>
    </Box>
  );
}
