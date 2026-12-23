import React from "react";
import { Box, Heading, Text, VStack } from "@chakra-ui/react";
import { motion } from "framer-motion";
import AssinaturaPro from "../components/AssinaturaPro";
import { useSearchParams } from "react-router-dom";
import { Alert, AlertIcon } from "@chakra-ui/react";

const MotionBox = motion(Box);

// Página /assinatura: mesmo conteúdo da seção de Configurações,
// acessível direto pelo menu (Assinar Pro).
export default function Assinatura() {
  const [params] = useSearchParams();
  const motivo = params.get("motivo");
  return (
    <Box w="100%" maxW="900px" mx="auto">
      <VStack align="start" spacing={1} mb={8}>
        <Heading
          fontSize={{ base: "3xl", md: "4xl" }}
          fontWeight="black"
          bgGradient="linear(to-r, #7c5cff, #7c5cff)"
          bgClip="text"
        >
          Assinatura
        </Heading>
        <Text color="whiteAlpha.700" fontSize={{ base: "sm", md: "md" }}>
          FinanZas Pro por R$ 9,90/mês ou R$ 79,90/ano. O lançamento básico
          continua grátis.
        </Text>
      </VStack>
      {motivo && (
        <Alert status="info" borderRadius="xl" mb={6} bg="rgba(124,92,255,0.15)" color="white">
          <AlertIcon color="purple.300" />
          <Text fontSize="sm">
            <strong>{motivo}</strong> é um recurso do plano Pro. Assine abaixo
            para liberar — o lançamento básico continua grátis.
          </Text>
        </Alert>
      )}
      <MotionBox
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        bg="rgba(255, 255, 255, 0.05)"
        backdropFilter="blur(20px)"
        borderRadius="2xl"
        border="1px solid"
        borderColor="whiteAlpha.200"
        p={6}
        boxShadow="0 8px 32px 0 rgba(0, 0, 0, 0.37)"
      >
        <AssinaturaPro />
      </MotionBox>
    </Box>
  );
}
