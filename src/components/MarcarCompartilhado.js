import React, { useId } from "react";
import { Flex, FormLabel, Select, Switch, Text, VStack } from "@chakra-ui/react";
import { useEspacos } from "../hooks/useEspacos";
import { usePlano } from "../auth/PlanoContext";
import { useCasalAtivo } from "../hooks/useCasalAtivo";
import { Button } from "@chakra-ui/react";
import { espacoPadraoId, normalizarEspacoId } from "../utils/compartilhado";

// Seletor pessoal/compartilhado dos formulários de registro.
// O valor é o `espacoId` do backend: null = pessoal, um id = espaço.
// - sem espaço: explica onde criar (Configurações > Finanças do casal);
// - um espaço: switch liga/desliga aquele espaço;
// - vários: select Pessoal + cada espaço pelo nome.
// Ao editar um registro cujo espaço não está mais na lista (ex.: saiu do
// espaço), o espacoId atual é preservado como opção para o PUT reenviá-lo
// sem mover o registro sem querer.
function MarcarCompartilhado({ espacoId, onChange, isDisabled = false }) {
  const id = useId();
  const { espacos, carregando, erro } = useEspacos();
  const { pro, irParaAssinatura } = usePlano();
  const { casalAtivo } = useCasalAtivo();
  const atual = normalizarEspacoId(espacoId);
  const compartilhado = atual !== null;
  const espacoAtual = espacos.find((e) => e.id === atual) || null;
  const orfao = compartilhado && !carregando && !espacoAtual;

  // Conta casal desligada: sem seletor e sem upsell do Pro. O espacoId
  // atual é preservado (registro compartilhado antigo não muda sozinho).
  if (!casalAtivo) return null;

  const descricao = compartilhado
    ? espacoAtual
      ? `Visível para quem está em "${espacoAtual.nome}".`
      : "Visível para quem compartilha este espaço com você."
    : "Só você vê este registro.";

  if (pro === false) {
    return (
      <Flex align="center" justify="space-between" gap={4} p={4}
        bg="rgba(124,92,255,0.08)" border="1px solid" borderColor="rgba(124,92,255,0.35)"
        borderRadius="xl" flexWrap="wrap">
        <VStack align="start" spacing={0} flex={1} minW="200px">
          <Text color="white" fontWeight="semibold">Compartilhar com o casal</Text>
          <Text color="whiteAlpha.700" fontSize="xs">
            Recurso do plano Pro. Este registro fica pessoal no plano grátis.
          </Text>
        </VStack>
        <Button size="sm" colorScheme="purple" onClick={() => irParaAssinatura("Finanças do casal")}>
          Assinar o Pro
        </Button>
      </Flex>
    );
  }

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
      flexWrap="wrap"
    >
      <VStack align="start" spacing={0} flex={1} minW="200px">
        <FormLabel htmlFor={id} color="white" fontWeight="semibold" mb={0} cursor="pointer">
          Compartilhar com o casal
        </FormLabel>
        <Text color="whiteAlpha.700" fontSize="xs">
          {carregando
            ? "Verificando seus espaços compartilhados..."
            : erro
              ? "Não consegui verificar seus espaços agora. O registro fica como está."
              : espacos.length === 0 && !compartilhado
                ? "Crie um espaço em Configurações > Finanças do casal para compartilhar."
                : descricao}
        </Text>
      </VStack>

      {espacos.length > 1 || orfao ? (
        <Select
          id={id}
          aria-label="Espaço do registro"
          value={atual === null ? "" : String(atual)}
          isDisabled={isDisabled || carregando}
          onChange={(e) => onChange(normalizarEspacoId(e.target.value))}
          color="white"
          bg="rgba(255,255,255,0.08)"
          borderColor="whiteAlpha.300"
          borderRadius="xl"
          w={{ base: "100%", md: "220px" }}
          sx={{ option: { color: "#111116" } }}
        >
          <option value="">Pessoal (só eu)</option>
          {orfao && <option value={String(atual)}>Espaço compartilhado atual</option>}
          {espacos.map((espaco) => (
            <option key={espaco.id} value={String(espaco.id)}>
              {espaco.nome}
            </option>
          ))}
        </Select>
      ) : (
        <Switch
          id={id}
          isChecked={compartilhado}
          isDisabled={isDisabled || carregando || espacos.length === 0}
          onChange={(e) =>
            onChange(e.target.checked ? espacoPadraoId(espacos) : null)
          }
          colorScheme="purple"
          size="lg"
          aria-label="Compartilhar com o casal"
        />
      )}
    </Flex>
  );
}

export default MarcarCompartilhado;
