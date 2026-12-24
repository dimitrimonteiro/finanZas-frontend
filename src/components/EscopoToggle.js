import React, { useEffect } from "react";
import { Box, Button, HStack, Text } from "@chakra-ui/react";
import { ESCOPOS } from "../utils/compartilhado";
import { usePlano } from "../auth/PlanoContext";
import { useCasalAtivo } from "../hooks/useCasalAtivo";

// Seletor segmentado Pessoal / Compartilhado / Tudo, no preto/roxo do app.
function EscopoToggle({ escopo, onChange, mostrarDescricao = false }) {
  const { pro, irParaAssinatura } = usePlano();
  const { casalAtivo } = useCasalAtivo();
  const atual = ESCOPOS.find((e) => e.valor === escopo) || ESCOPOS[2];
  // Free: escopo compartilhado/tudo é Pro — volta para pessoal e, ao
  // tentar trocar, cai na tela de assinatura.
  useEffect(() => {
    if (pro === false && escopo !== "pessoal") onChange("pessoal");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pro]);
  // Conta casal desligada (uso solo): o seletor some por completo.
  if (!casalAtivo) return null;
  const trocar = (valor) => {
    if (pro === false && valor !== "pessoal") {
      irParaAssinatura("Finanças do casal");
      return;
    }
    onChange(valor);
  };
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
              onClick={() => trocar(opcao.valor)}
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
