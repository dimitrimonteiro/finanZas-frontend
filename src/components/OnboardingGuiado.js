import React, { useEffect, useState } from "react";
import {
  Badge, Box, Button, Flex, Heading, HStack, Input, Progress, Select,
  SimpleGrid, Text, VStack, useToast,
} from "@chakra-ui/react";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "@chakra-ui/icons";
import { Link as RouterLink } from "react-router-dom";
import axios from "axios";
import { API_URL } from "../config";
import { hojeISO } from "../utils/dates";
import { categoriasSaida } from "../utils/categoriasSaida";
import {
  PASSOS_GUIADOS, chaveProgressoOnboarding, normalizarProgresso, parseValorOnboarding,
} from "../utils/onboarding";

const inputProps = {
  bg: "whiteAlpha.50", borderColor: "whiteAlpha.300", color: "white",
  _placeholder: { color: "whiteAlpha.500" },
  _focus: { borderColor: "#7c5cff", boxShadow: "0 0 0 1px #7c5cff" },
};

function dataLimitePadrao() {
  const d = new Date();
  d.setMonth(d.getMonth() + 6);
  return d.toISOString().slice(0, 10);
}

// Guia passo a passo do usuário novo, inline no dashboard: salário ->
// gasto -> meta -> cartão/importação. Cada passo salva de verdade na API,
// dá para pular e voltar, e o progresso sobrevive a recarregar a página.
export default function OnboardingGuiado({ uid, pro, irParaAssinatura, onDispensar, onDadosMudaram }) {
  const toast = useToast();
  const [progresso, setProgresso] = useState(() => {
    try { return normalizarProgresso(localStorage.getItem(chaveProgressoOnboarding(uid))); }
    catch (e) { return { passo: 0, feitos: [] }; }
  });
  const [salvando, setSalvando] = useState(false);
  const [salario, setSalario] = useState("");
  const [gasto, setGasto] = useState({ descricao: "", valor: "", categoria: "alimentacao" });
  const [meta, setMeta] = useState({ nome: "", valor: "", dataLimite: dataLimitePadrao() });
  const [cartao, setCartao] = useState({ nome: "", limite: "", diaFechamento: 3, diaVencimento: 10 });
  const [modoFinal, setModoFinal] = useState("cartao");

  const passo = progresso.passo;
  const atual = PASSOS_GUIADOS[passo];
  const ultimo = passo === PASSOS_GUIADOS.length - 1;

  useEffect(() => {
    try { localStorage.setItem(chaveProgressoOnboarding(uid), JSON.stringify(progresso)); }
    catch (e) { /* sem storage: progresso vale só nesta sessão */ }
  }, [progresso, uid]);

  const avancar = (feitoId) => {
    setProgresso((p) => ({
      passo: Math.min(p.passo + 1, PASSOS_GUIADOS.length - 1),
      feitos: feitoId ? [...new Set([...p.feitos, feitoId])] : p.feitos,
    }));
  };

  const concluir = () => {
    try { localStorage.removeItem(chaveProgressoOnboarding(uid)); } catch (e) { /* idem */ }
    onDispensar();
    if (onDadosMudaram) onDadosMudaram();
  };

  const erro = (e, fallback) => {
    const msg = e?.response?.data?.erro || e?.response?.data?.message || fallback;
    toast({ title: msg, status: "error", duration: 4000, isClosable: true });
  };

  const salvar = async () => {
    setSalvando(true);
    try {
      if (atual.id === "salario") {
        const valor = parseValorOnboarding(salario);
        if (!valor) { toast({ title: "Informe um valor válido", status: "warning" }); return; }
        await axios.post(`${API_URL}/entradas?userId=${uid}`, {
          descricao: "Salário", valor, data: hojeISO(), categoria: "salario", userId: uid, espacoId: null,
        });
      } else if (atual.id === "gasto") {
        const valor = parseValorOnboarding(gasto.valor);
        if (!gasto.descricao.trim() || !valor) {
          toast({ title: "Informe descrição e valor do gasto", status: "warning" }); return;
        }
        await axios.post(`${API_URL}/saidas?userId=${uid}`, {
          descricao: gasto.descricao.trim(), valor, data: hojeISO(),
          tipo: "variável", categoria: gasto.categoria, userId: uid, espacoId: null,
        });
      } else if (atual.id === "meta") {
        const valor = parseValorOnboarding(meta.valor);
        if (!meta.nome.trim() || !valor || !meta.dataLimite) {
          toast({ title: "Informe nome, valor e data da meta", status: "warning" }); return;
        }
        await axios.post(`${API_URL}/metas?userId=${uid}`, {
          nomeMeta: meta.nome.trim(), valorObjetivo: valor, valorAtual: 0,
          dataLimite: meta.dataLimite, categoria: "outros", userId: uid, espacoId: null,
        });
      } else if (atual.id === "cartao-importacao") {
        if (modoFinal === "importacao") return; // botão próprio leva para Configurações
        const limite = parseValorOnboarding(cartao.limite);
        if (!cartao.nome.trim() || !limite) {
          toast({ title: "Informe nome e limite do cartão", status: "warning" }); return;
        }
        await axios.post(`${API_URL}/cartoes`, {
          nome: cartao.nome.trim(), limite,
          diaFechamento: Number(cartao.diaFechamento) || 3,
          diaVencimento: Number(cartao.diaVencimento) || 10,
        });
      }
      if (onDadosMudaram) onDadosMudaram();
      if (ultimo) {
        toast({ title: "Tudo pronto! Seu dashboard já está vivo.", status: "success", duration: 4000 });
        concluir();
      } else {
        avancar(atual.id);
      }
    } catch (e) {
      erro(e, "Não consegui salvar agora. Tente de novo ou pule este passo.");
    } finally {
      setSalvando(false);
    }
  };

  const pular = () => {
    if (ultimo) concluir();
    else avancar(null);
  };

  return (
    <Box mb={8} bg="rgba(255,255,255,0.05)" backdropFilter="blur(20px)" borderRadius="2xl"
      border="1px solid" borderColor="whiteAlpha.200" p={{ base: 5, md: 6 }}
      boxShadow="0 8px 32px 0 rgba(0,0,0,0.37)">
      <Flex justify="space-between" align="start" gap={3} mb={4}>
        <Box>
          <Text color="whiteAlpha.600" fontSize="xs" fontWeight="semibold" letterSpacing="wide" textTransform="uppercase">
            Primeiros passos · {passo + 1} de {PASSOS_GUIADOS.length}
          </Text>
          <Heading size="md" color="white" mt={1}>
            {atual.titulo}
            {atual.pro && pro === false && <Badge ml={2} colorScheme="purple" verticalAlign="middle">Pro</Badge>}
          </Heading>
          <Text color="whiteAlpha.700" fontSize="sm" mt={1}>{atual.texto}</Text>
        </Box>
        <Button size="sm" variant="ghost" color="whiteAlpha.800" flexShrink={0}
          leftIcon={<CloseIcon boxSize={3} />} _hover={{ bg: "whiteAlpha.200" }} onClick={concluir}>
          Dispensar
        </Button>
      </Flex>

      <Progress value={((passo + (progresso.feitos.includes(atual.id) ? 1 : 0)) / PASSOS_GUIADOS.length) * 100}
        size="sm" borderRadius="full" bg="whiteAlpha.200" colorScheme="purple" mb={3}
        aria-label={`Progresso do guia: passo ${passo + 1} de ${PASSOS_GUIADOS.length}`} />
      <HStack spacing={2} mb={5} flexWrap="wrap" aria-hidden="true">
        {PASSOS_GUIADOS.map((p, i) => (
          <HStack key={p.id} spacing={1} opacity={i === passo ? 1 : 0.55}>
            <Flex w={5} h={5} borderRadius="full" align="center" justify="center" fontSize="xs" fontWeight="bold"
              bg={progresso.feitos.includes(p.id) ? "#7c5cff" : "rgba(124,92,255,0.25)"} color="white">
              {progresso.feitos.includes(p.id) ? <CheckIcon boxSize={2.5} /> : i + 1}
            </Flex>
            <Text color="white" fontSize="xs" display={{ base: i === passo ? "block" : "none", md: "block" }}>
              {["Salário", "Gasto", "Meta", "Cartão/extrato"][i]}
            </Text>
          </HStack>
        ))}
      </HStack>

      {atual.id === "salario" && (
        <Input {...inputProps} aria-label="Valor do salário" placeholder="Ex.: 3.500,00" inputMode="decimal"
          maxW={{ base: "100%", md: "320px" }} value={salario} onChange={(e) => setSalario(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && salvar()} />
      )}

      {atual.id === "gasto" && (
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3} maxW="720px">
          <Input {...inputProps} aria-label="Descrição do gasto" placeholder="Ex.: mercado"
            value={gasto.descricao} onChange={(e) => setGasto({ ...gasto, descricao: e.target.value })} />
          <Input {...inputProps} aria-label="Valor do gasto" placeholder="Ex.: 180,00" inputMode="decimal"
            value={gasto.valor} onChange={(e) => setGasto({ ...gasto, valor: e.target.value })} />
          <Select {...inputProps} aria-label="Categoria do gasto" value={gasto.categoria}
            onChange={(e) => setGasto({ ...gasto, categoria: e.target.value })}>
            {Object.entries(categoriasSaida).map(([key, cfg]) => (
              <option key={key} value={key} style={{ color: "#111" }}>{cfg.label}</option>
            ))}
          </Select>
        </SimpleGrid>
      )}

      {atual.id === "meta" && (
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3} maxW="720px">
          <Input {...inputProps} aria-label="Nome da meta" placeholder="Ex.: reserva de emergência"
            value={meta.nome} onChange={(e) => setMeta({ ...meta, nome: e.target.value })} />
          <Input {...inputProps} aria-label="Valor objetivo da meta" placeholder="Ex.: 5.000,00" inputMode="decimal"
            value={meta.valor} onChange={(e) => setMeta({ ...meta, valor: e.target.value })} />
          <Input {...inputProps} aria-label="Data limite da meta" type="date"
            value={meta.dataLimite} onChange={(e) => setMeta({ ...meta, dataLimite: e.target.value })} />
        </SimpleGrid>
      )}

      {atual.id === "cartao-importacao" && pro === false && (
        <VStack align="start" spacing={3}>
          <Text color="whiteAlpha.800" fontSize="sm">
            Cartões e importação de extrato são recursos do Pro. Você pode assinar agora ou concluir o guia e decidir depois.
          </Text>
          <HStack spacing={2} flexWrap="wrap">
            <Button size="sm" colorScheme="purple" onClick={() => irParaAssinatura("Cartões")}>Assinar Pro</Button>
            <Button size="sm" variant="outline" color="white" borderColor="whiteAlpha.400"
              _hover={{ bg: "whiteAlpha.200" }} onClick={concluir}>Concluir sem isso</Button>
          </HStack>
        </VStack>
      )}

      {atual.id === "cartao-importacao" && pro !== false && (
        <VStack align="stretch" spacing={4}>
          <HStack spacing={2} role="tablist" aria-label="Cartão ou importação">
            {[["cartao", "Adicionar cartão"], ["importacao", "Importar extrato"]].map(([modo, rotulo]) => (
              <Button key={modo} size="sm" role="tab" aria-selected={modoFinal === modo}
                variant={modoFinal === modo ? "solid" : "outline"}
                colorScheme={modoFinal === modo ? "purple" : undefined}
                color="white" borderColor="whiteAlpha.400"
                _hover={{ bg: modoFinal === modo ? undefined : "whiteAlpha.200" }}
                onClick={() => setModoFinal(modo)}>
                {rotulo}
              </Button>
            ))}
          </HStack>
          {modoFinal === "cartao" ? (
            <SimpleGrid columns={{ base: 1, md: 4 }} spacing={3} maxW="860px">
              <Input {...inputProps} aria-label="Nome do cartão" placeholder="Nome (ex.: Nubank)"
                value={cartao.nome} onChange={(e) => setCartao({ ...cartao, nome: e.target.value })} />
              <Input {...inputProps} aria-label="Limite do cartão" placeholder="Limite (R$)" inputMode="decimal"
                value={cartao.limite} onChange={(e) => setCartao({ ...cartao, limite: e.target.value })} />
              <Box>
                <Text as="label" htmlFor="onb-fechamento" display="block" fontSize="sm" color="whiteAlpha.700" mb={1}>Dia de fechamento</Text>
                <Input {...inputProps} id="onb-fechamento" type="number" min="1" max="28"
                  value={cartao.diaFechamento} onChange={(e) => setCartao({ ...cartao, diaFechamento: e.target.value })} />
              </Box>
              <Box>
                <Text as="label" htmlFor="onb-vencimento" display="block" fontSize="sm" color="whiteAlpha.700" mb={1}>Dia de vencimento</Text>
                <Input {...inputProps} id="onb-vencimento" type="number" min="1" max="28"
                  value={cartao.diaVencimento} onChange={(e) => setCartao({ ...cartao, diaVencimento: e.target.value })} />
              </Box>
            </SimpleGrid>
          ) : (
            <Box>
              <Text color="whiteAlpha.800" fontSize="sm" mb={3}>
                Traga um arquivo OFX ou o PDF da fatura/extrato e revise os lançamentos antes de salvar.
              </Text>
              <Button size="sm" colorScheme="purple" as={RouterLink} to="/configuracoes" onClick={concluir}>
                Importar OFX/PDF
              </Button>
            </Box>
          )}
        </VStack>
      )}

      <Flex mt={6} gap={2} flexWrap="wrap" align="center">
        {passo > 0 && (
          <Button size="sm" variant="ghost" color="white" leftIcon={<ChevronLeftIcon />}
            _hover={{ bg: "whiteAlpha.200" }}
            onClick={() => setProgresso((p) => ({ ...p, passo: Math.max(p.passo - 1, 0) }))}>
            Voltar
          </Button>
        )}
        <Box flex={1} />
        {!(atual.pro && pro === false) && (
          <>
            <Button size="sm" variant="ghost" color="whiteAlpha.800" _hover={{ bg: "whiteAlpha.200" }} onClick={pular}>
              {ultimo ? "Pular e concluir" : "Pular"}
            </Button>
            {!(ultimo && modoFinal === "importacao" && pro !== false) && (
              <Button size="sm" colorScheme="purple" rightIcon={ultimo ? <CheckIcon /> : <ChevronRightIcon />}
                isLoading={salvando} onClick={salvar}>
                {ultimo ? "Salvar e concluir" : "Salvar e continuar"}
              </Button>
            )}
          </>
        )}
      </Flex>
    </Box>
  );
}
