import React, { useId } from "react";
import { Flex, FormLabel, Switch, Text, VStack } from "@chakra-ui/react";

// Linha "compartilhar com o casal" dos formulários de lançamento.
function MarcarCompartilhado({ checked, onChange, isDisabled = false }) {
  const id = useId();
  return (
    <Flex
      align="center"
      justify="space-between"
      gap={4}
      p={4}
      bg="rgba(124,92,255,0.08)"
      border="1px solid"
      borderColor="rgba(124,92,255,0.35)"
      borderRadius="xl"
    >
      <VStack align="start" spacing={0}>
        <FormLabel htmlFor={id} color="white" fontWeight="semibold" mb={0} cursor="pointer">
          Compartilhar com o casal
        </FormLabel>
        <Text color="whiteAlpha.700" fontSize="xs">
          {checked
            ? "Visível para quem compartilha as finanças com você."
            : "Só você vê este lançamento."}
        </Text>
      </VStack>
      <Switch
        id={id}
        isChecked={!!checked}
        isDisabled={isDisabled}
        onChange={(e) => onChange(e.target.checked)}
        colorScheme="purple"
        size="lg"
        aria-label="Compartilhar com o casal"
      />
    </Flex>
  );
}

export default MarcarCompartilhado;
