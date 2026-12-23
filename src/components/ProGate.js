import React from "react";
import { Badge, Box, Button, Heading, Text, VStack } from "@chakra-ui/react";
import { LockIcon } from "@chakra-ui/icons";
import { Navigate } from "react-router-dom";
import { usePlano } from "../auth/PlanoContext";

// Recurso Pro: usuário free vê o card bloqueado (e não dispara as chamadas
// do recurso); clicar leva para a tela de assinatura com a explicação.
// Enquanto o plano carrega (pro === null) o conteúdo aparece — o backend
// responde 403 se for free, então nada vaza.
export function ProGate({ recurso, children }) {
  const { pro, irParaAssinatura } = usePlano();
  if (pro !== false) return children;
  return (
    <Box
      p={6}
      borderRadius="2xl"
      border="1px solid"
      borderColor="rgba(124,92,255,0.35)"
      bg="rgba(124,92,255,0.08)"
      textAlign="center"
    >
      <VStack spacing={3}>
        <LockIcon boxSize={6} color="purple.300" aria-hidden="true" />
        <Heading size="md" color="white">
          {recurso} <Badge colorScheme="purple">Pro</Badge>
        </Heading>
        <Text color="whiteAlpha.800" fontSize="sm" maxW="420px">
          Esse recurso faz parte do FinanZas Pro (R$ 9,90/mês ou R$ 79,90/ano).
          O lançamento básico continua grátis.
        </Text>
        <Button colorScheme="purple" onClick={() => irParaAssinatura(recurso)}>
          Assinar o Pro
        </Button>
      </VStack>
    </Box>
  );
}

// Rota inteira Pro (ex.: /cartoes): free cai direto na assinatura.
export function RotaPro({ recurso, children }) {
  const { pro } = usePlano();
  if (pro === false) {
    return <Navigate to={`/assinatura?motivo=${encodeURIComponent(recurso)}`} replace />;
  }
  return children;
}
