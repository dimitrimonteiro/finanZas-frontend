import React from "react";
import { Box, Button, HStack, Text } from "@chakra-ui/react";
import { ESCOPOS } from "../utils/compartilhado";

// Seletor segmentado Pessoal / Compartilhado / Tudo, no preto/roxo do app.
function EscopoToggle({ escopo, onChange, mostrarDescricao = false }) {
  const atual = ESCOPOS.find((e) => e.valor === escopo) || ESCOPOS[2];
  return (
    <Box>
      <HStack
        role="radiogroup"
        aria-label="Escopo dos lançamentos"
        spacing={1}
        p={1}
        bg="rgba(255,255,255,0.05)"
        border="1px solid"
        borderColor="whiteAlpha.200"
        borderRadius="full"
        w="fit-content"
        maxW="100%"
        flexWrap="wrap"
      >
        {ESCOPOS.map((opcao) => {
          const ativo = opcao.valor === atual.valor;
          return (
            <Button
              key={opcao.valor}
              role="radio"
              aria-checked={ativo}
              size="sm"
              borderRadius="full"
              px={4}
              bg={ativo ? "#7c5cff" : "transparent"}
              color={ativo ? "white" : "whiteAlpha.700"}
              fontWeight={ativo ? "bold" : "semibold"}
              _hover={{ bg: ativo ? "#7c5cff" : "whiteAlpha.200", color: "white" }}
              _focusVisible={{ boxShadow: "0 0 0 2px #7c5cff" }}
              onClick={() => onChange(opcao.valor)}
            >
              {opcao.rotulo}
            </Button>
          );
        })}
      </HStack>
      {mostrarDescricao && (
        <Text color="whiteAlpha.600" fontSize="xs" mt={2} aria-live="polite">
          {atual.descricao}
        </Text>
      )}
    </Box>
  );
}

export default EscopoToggle;
