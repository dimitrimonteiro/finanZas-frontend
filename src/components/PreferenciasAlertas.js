import React from "react";
import { Box, Flex, Switch, Text, VStack } from "@chakra-ui/react";
import { usePreferenciasAlertas } from "../hooks/usePreferenciasAlertas";
import { TIPOS_ALERTA } from "../utils/alertas";

// Liga/desliga cada tipo de alerta proativo. Usado nas Configurações e,
// em versão compacta, dentro do popover do sininho. A preferência fica no
// localStorage do usuário (ver utils/alertas).
function PreferenciasAlertas({ compacto = false }) {
  const { preferencias, alternarPreferencia } = usePreferenciasAlertas();

  return (
    <VStack align="stretch" spacing={compacto ? 2 : 3}>
      {TIPOS_ALERTA.map((tipo) => (
        <Flex key={tipo.id} justify="space-between" align="center" gap={3}>
          <Box>
            <Text color="white" fontSize="sm" fontWeight="semibold">
              {tipo.label}
            </Text>
            {!compacto && (
              <Text color="whiteAlpha.700" fontSize="xs">
                {tipo.descricao}
              </Text>
            )}
          </Box>
          <Switch
            colorScheme="purple"
            isChecked={preferencias[tipo.id]}
            onChange={(e) => alternarPreferencia(tipo.id, e.target.checked)}
            aria-label={tipo.label}
          />
        </Flex>
      ))}
    </VStack>
  );
}

export default PreferenciasAlertas;
