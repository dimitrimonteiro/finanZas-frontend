import React from "react";
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  HStack,
  Image,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from "@chakra-ui/react";
import { Link as RouterLink, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { WHATSAPP_URL } from "../config";

// Landing page pública (rota "/"). Claims honestas: só o que o produto faz
// hoje — sem usuários, depoimentos ou preços inventados. O plano pago ainda
// não existe; a seção de planos diz isso explicitamente.
const ACENTO = "#6d4bd8"; // violeta da logo, escurecido p/ contraste AA no branco
const TEXTO = "#17171c";
const SUAVE = "#5b5b66";
const BORDA = "#e7e7ec";

const recursos = [
  {
    titulo: "Lançamento rápido em português",
    texto:
      "Escreva do seu jeito — “gastei 42,90 no mercado”, “recebi 2 mil e 500 de salário” — e o FinanZas entende valor, tipo e categoria. Se algo ficar ambíguo, ele pergunta em vez de adivinhar.",
  },
  {
    titulo: "WhatsApp como atalho",
    texto:
      "Vincule seu número e registre entradas e saídas pela conversa, sem abrir o app. O painel web continua sendo onde você vê tudo organizado.",
  },
  {
    titulo: "Dashboard que mostra o mês",
    texto:
      "Entradas, saídas, saldo, gasto por categoria e quanto ainda dá para gastar — sem planilha e sem gráfico confuso.",
  },
  {
    titulo: "Metas e recorrências",
    texto:
      "Crie objetivos, registre aportes e acompanhe o progresso. Contas que se repetem todo mês entram sozinhas no seu planejamento.",
  },
  {
    titulo: "Orçamentos com alerta",
    texto:
      "Defina um limite por categoria e veja, antes do fim do mês, se está dentro, perto ou acima do limite.",
  },
  {
    titulo: "Seus dados são seus",
    texto:
      "Exporte e importe tudo em CSV quando quiser. Sem conectar banco, sem senha bancária e sem movimentar seu dinheiro.",
  },
];

const passos = [
  {
    titulo: "Crie sua conta",
    texto: "Cadastro com e-mail ou Google, em menos de um minuto. Sem cartão de crédito.",
  },
  {
    titulo: "Registre em segundos",
    texto: "Pelo lançamento rápido no painel ou pela conversa no WhatsApp, em português natural.",
  },
  {
    titulo: "Veja para onde vai",
    texto: "Dashboard, metas e orçamentos mostram o mês inteiro em um só lugar.",
  },
];

const perguntas = [
  {
    q: "O FinanZas acessa minha conta bancária?",
    a: "Não. Você registra suas entradas e saídas manualmente ou pelo WhatsApp. O FinanZas não pede senha de banco, não conecta via Open Finance e não movimenta dinheiro.",
  },
  {
    q: "Preciso pagar para começar?",
    a: "Não. No lançamento, o FinanZas é gratuito e sem cartão. Se um plano pago surgir no futuro, ele será opcional e anunciado antes de qualquer cobrança.",
  },
  {
    q: "Como funciona o registro pelo WhatsApp?",
    a: "Depois de criar a conta, você vincula seu número nas configurações e passa a mandar mensagens como “paguei 120 de luz”. O bot confirma o registro e o lançamento aparece no painel.",
  },
  {
    q: "E se eu escrever um valor confuso?",
    a: "O FinanZas foi feito para não adivinhar com o seu dinheiro: valores ambíguos são recusados ou geram uma pergunta de confirmação, em vez de virarem um número errado no seu histórico.",
  },
  {
    q: "Posso sair e levar meus dados?",
    a: "Sim. A exportação em CSV está nas configurações e traz seu histórico completo, no espírito da LGPD: seus dados são seus.",
  },
];

function Bolha({ de, children }) {
  const usuario = de === "usuario";
  return (
    <Flex justify={usuario ? "flex-end" : "flex-start"}>
      <Box
        maxW="85%"
        bg={usuario ? "#e7f6ec" : "white"}
        color={TEXTO}
        border="1px solid"
        borderColor={BORDA}
        borderRadius="2xl"
        borderBottomRightRadius={usuario ? "sm" : "2xl"}
        borderBottomLeftRadius={usuario ? "2xl" : "sm"}
        px={4}
        py={3}
        fontSize="sm"
        lineHeight="1.5"
        boxShadow="0 1px 2px rgba(23,23,28,0.05)"
      >
        {children}
      </Box>
    </Flex>
  );
}

function Secao({ id, rotulo, titulo, children }) {
  return (
    <Box as="section" id={id} py={{ base: 14, md: 20 }}>
      <Container maxW="6xl">
        <VStack align="flex-start" spacing={3} mb={10}>
          <Text
            fontSize="xs"
            fontWeight="bold"
            letterSpacing="widest"
            textTransform="uppercase"
            color={ACENTO}
          >
            {rotulo}
          </Text>
          <Heading
            as="h2"
            fontSize={{ base: "3xl", md: "4xl" }}
            letterSpacing="tight"
            color={TEXTO}
            maxW="2xl"
          >
            {titulo}
          </Heading>
        </VStack>
        {children}
      </Container>
    </Box>
  );
}

export default function Landing() {
  const { currentUser } = useAuth();
  if (currentUser) return <Navigate to="/dashboard" replace />;

  return (
    <Box bg="#fafafa" color={TEXTO} w="100%">
      {/* Cabeçalho */}
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex={10}
        bg="rgba(250,250,250,0.9)"
        backdropFilter="blur(12px)"
        borderBottom="1px solid"
        borderColor={BORDA}
      >
        <Container maxW="6xl">
          <Flex h="72px" align="center" justify="space-between" gap={4}>
            <HStack spacing={3} as={RouterLink} to="/" aria-label="FinanZas — início">
              <Image src="/finanzas_icon.svg" alt="" boxSize="36px" />
              <Text fontSize="xl" fontWeight="extrabold" letterSpacing="tight">
                FinanZas
              </Text>
            </HStack>
            <HStack spacing={{ base: 2, md: 6 }}>
              <Button
                as="a"
                href="#recursos"
                variant="ghost"
                color={SUAVE}
                display={{ base: "none", md: "inline-flex" }}
              >
                Recursos
              </Button>
              <Button
                as="a"
                href="#planos"
                variant="ghost"
                color={SUAVE}
                display={{ base: "none", md: "inline-flex" }}
              >
                Planos
              </Button>
              <Button as={RouterLink} to="/login" variant="ghost" color={TEXTO}>
                Entrar
              </Button>
              <Button
                as={RouterLink}
                to="/cadastro"
                bg={ACENTO}
                color="white"
                _hover={{ bg: "#5d3fc4" }}
                borderRadius="full"
                px={6}
              >
                Começar grátis
              </Button>
            </HStack>
          </Flex>
        </Container>
      </Box>

      {/* Hero */}
      <Container maxW="6xl" as="main">
        <SimpleGrid
          columns={{ base: 1, lg: 2 }}
          spacing={{ base: 12, lg: 16 }}
          alignItems="center"
          py={{ base: 14, md: 24 }}
        >
          <VStack align="flex-start" spacing={6}>
            <Image
              src="/finanzas_logo.svg"
              alt="FinanZas"
              w={{ base: "180px", md: "220px" }}
            />
            <Heading
              as="h1"
              fontSize={{ base: "4xl", md: "6xl" }}
              lineHeight="1.05"
              letterSpacing="tight"
            >
              Seu dinheiro, registrado em segundos.
            </Heading>
            <Text fontSize={{ base: "lg", md: "xl" }} color={SUAVE} lineHeight="1.6">
              Controle financeiro pessoal sem planilha: lance gastos e ganhos
              escrevendo em português — no painel ou pelo WhatsApp — e veja o
              mês inteiro com clareza.
            </Text>
            <Stack direction={{ base: "column", sm: "row" }} spacing={3} w={{ base: "100%", sm: "auto" }}>
              <Button
                as={RouterLink}
                to="/cadastro"
                size="lg"
                bg={ACENTO}
                color="white"
                _hover={{ bg: "#5d3fc4" }}
                borderRadius="full"
                px={8}
              >
                Criar conta grátis
              </Button>
              {WHATSAPP_URL ? (
                <Button
                  as="a"
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  size="lg"
                  variant="outline"
                  borderColor={BORDA}
                  color={TEXTO}
                  bg="white"
                  borderRadius="full"
                  px={8}
                >
                  Conhecer no WhatsApp
                </Button>
              ) : (
                <Button
                  as="a"
                  href="#como-funciona"
                  size="lg"
                  variant="outline"
                  borderColor={BORDA}
                  color={TEXTO}
                  bg="white"
                  borderRadius="full"
                  px={8}
                >
                  Ver como funciona
                </Button>
              )}
            </Stack>
            <HStack spacing={5} flexWrap="wrap" color={SUAVE} fontSize="sm">
              <Text>✓ Sem conectar banco</Text>
              <Text>✓ Sem cartão de crédito</Text>
              <Text>✓ Exporte seus dados</Text>
            </HStack>
          </VStack>

          {/* Demonstração da conversa */}
          <Box
            bg="white"
            border="1px solid"
            borderColor={BORDA}
            borderRadius="3xl"
            p={{ base: 5, md: 7 }}
            boxShadow="0 24px 60px rgba(23,23,28,0.08)"
            aria-label="Exemplo de conversa com o FinanZas no WhatsApp"
          >
            <HStack spacing={3} pb={5} borderBottom="1px solid" borderColor={BORDA}>
              <Image src="/finanzas_icon.svg" alt="" boxSize="40px" />
              <Box>
                <Text fontWeight="bold" lineHeight="1.2">FinanZas</Text>
                <Text fontSize="sm" color={SUAVE}>registrando pelo WhatsApp</Text>
              </Box>
            </HStack>
            <VStack align="stretch" spacing={3} py={5}>
              <Bolha de="usuario">gastei 42,90 no mercado</Bolha>
              <Bolha de="bot">
                Registrado ✓<br />
                <strong>− R$ 42,90</strong> · Alimentação · hoje
              </Bolha>
              <Bolha de="usuario">recebi 2 mil e 500 de salário</Bolha>
              <Bolha de="bot">
                Registrado ✓<br />
                <strong>+ R$ 2.500,00</strong> · Salário · hoje
              </Bolha>
              <Bolha de="usuario">paguei a luz, 187</Bolha>
              <Bolha de="bot">
                Registrado ✓<br />
                <strong>− R$ 187,00</strong> · Moradia · hoje
              </Bolha>
            </VStack>
            <Box bg="#fafafa" border="1px solid" borderColor={BORDA} borderRadius="2xl" p={5}>
              <Flex justify="space-between" align="baseline">
                <Text color={SUAVE} fontSize="sm">Saldo do mês</Text>
                <Text fontWeight="extrabold" fontSize="2xl" letterSpacing="tight">
                  R$ 2.270,10
                </Text>
              </Flex>
              <Box mt={4} h="8px" bg="#ececf1" borderRadius="full" overflow="hidden">
                <Box h="100%" w="72%" bg={ACENTO} borderRadius="full" />
              </Box>
              <Text mt={2} fontSize="sm" color={SUAVE}>
                Dentro do orçamento de alimentação
              </Text>
            </Box>
          </Box>
        </SimpleGrid>
      </Container>

      {/* Recursos */}
      <Box bg="white" borderTop="1px solid" borderBottom="1px solid" borderColor={BORDA}>
        <Secao id="recursos" rotulo="Recursos" titulo="Tudo que você precisa. Nada que atrapalhe.">
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={5}>
            {recursos.map((r) => (
              <Box
                key={r.titulo}
                border="1px solid"
                borderColor={BORDA}
                borderRadius="2xl"
                p={7}
                bg="#fafafa"
              >
                <Heading as="h3" fontSize="lg" letterSpacing="tight" mb={3}>
                  {r.titulo}
                </Heading>
                <Text color={SUAVE} lineHeight="1.65">
                  {r.texto}
                </Text>
              </Box>
            ))}
          </SimpleGrid>
        </Secao>
      </Box>

      {/* Como funciona */}
      <Secao id="como-funciona" rotulo="Como funciona" titulo="Três passos e o mês fica claro.">
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5}>
          {passos.map((p, i) => (
            <Box key={p.titulo} p={7} borderRadius="2xl" bg="white" border="1px solid" borderColor={BORDA}>
              <Text
                fontSize="sm"
                fontWeight="extrabold"
                color={ACENTO}
                mb={4}
                aria-hidden="true"
              >
                0{i + 1}
              </Text>
              <Heading as="h3" fontSize="lg" letterSpacing="tight" mb={3}>
                {p.titulo}
              </Heading>
              <Text color={SUAVE} lineHeight="1.65">
                {p.texto}
              </Text>
            </Box>
          ))}
        </SimpleGrid>
      </Secao>

      {/* Segurança */}
      <Box bg={TEXTO} color="white">
        <Container maxW="6xl" py={{ base: 14, md: 20 }}>
          <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={10} alignItems="center">
            <VStack align="flex-start" spacing={4}>
              <Text fontSize="xs" fontWeight="bold" letterSpacing="widest" textTransform="uppercase" color="#b9a5ff">
                Segurança e privacidade
              </Text>
              <Heading as="h2" fontSize={{ base: "3xl", md: "4xl" }} letterSpacing="tight">
                O FinanZas nunca mexe no seu dinheiro.
              </Heading>
              <Text color="#c9c9d1" lineHeight="1.7" fontSize="lg">
                Ele só organiza o que você registra. Sem senha bancária, sem
                conexão com o seu banco e sem transações — e você pode
                exportar ou apagar seus dados quando quiser.
              </Text>
            </VStack>
            <VStack align="stretch" spacing={4}>
              {[
                ["Sem acesso ao banco", "Nenhuma credencial bancária é pedida, vista ou guardada."],
                ["Conta protegida", "Login com e-mail e senha ou Google, com verificação de identidade."],
                ["Dados exportáveis", "CSV completo nas configurações, a qualquer momento."],
              ].map(([t, d]) => (
                <Box key={t} border="1px solid" borderColor="#2c2c33" borderRadius="2xl" p={6}>
                  <Text fontWeight="bold" mb={1}>{t}</Text>
                  <Text color="#c9c9d1" lineHeight="1.6">{d}</Text>
                </Box>
              ))}
            </VStack>
          </SimpleGrid>
        </Container>
      </Box>

      {/* Planos */}
      <Secao id="planos" rotulo="Planos" titulo="Comece grátis. Sem letra miúda.">
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={5} maxW="4xl">
          <Box bg="white" border="2px solid" borderColor={ACENTO} borderRadius="3xl" p={8}>
            <Text fontWeight="bold" color={ACENTO} fontSize="sm" textTransform="uppercase" letterSpacing="widest">
              Lançamento
            </Text>
            <HStack align="baseline" spacing={2} mt={4}>
              <Text fontSize="5xl" fontWeight="extrabold" letterSpacing="tight">Grátis</Text>
              <Text color={SUAVE}>para começar</Text>
            </HStack>
            <VStack align="flex-start" spacing={3} mt={6} color={SUAVE}>
              <Text>✓ Lançamento rápido em português</Text>
              <Text>✓ Dashboard, metas e orçamentos</Text>
              <Text>✓ Recorrências e relatórios</Text>
              <Text>✓ Exportação e importação em CSV</Text>
              <Text>✓ Registro pelo WhatsApp</Text>
            </VStack>
            <Button
              as={RouterLink}
              to="/cadastro"
              mt={8}
              w="100%"
              size="lg"
              bg={ACENTO}
              color="white"
              _hover={{ bg: "#5d3fc4" }}
              borderRadius="full"
            >
              Criar conta grátis
            </Button>
          </Box>
          <Box bg="white" border="1px solid" borderColor={BORDA} borderRadius="3xl" p={8}>
            <Text fontWeight="bold" color={SUAVE} fontSize="sm" textTransform="uppercase" letterSpacing="widest">
              Pro
            </Text>
            <HStack align="baseline" spacing={2} mt={4}>
              <Text fontSize="5xl" fontWeight="extrabold" letterSpacing="tight">Em breve</Text>
            </HStack>
            <Text color={SUAVE} lineHeight="1.65" mt={6}>
              Estamos preparando recursos avançados para quem quer ir além.
              O preço ainda será definido — e quem entrar agora não será
              cobrado por nada sem aviso e sem escolha.
            </Text>
            <Button
              as={RouterLink}
              to="/cadastro"
              mt={8}
              w="100%"
              size="lg"
              variant="outline"
              borderColor={BORDA}
              color={TEXTO}
              borderRadius="full"
            >
              Entrar na lista pelo cadastro
            </Button>
          </Box>
        </SimpleGrid>
      </Secao>

      {/* FAQ */}
      <Box bg="white" borderTop="1px solid" borderColor={BORDA}>
        <Secao id="faq" rotulo="Dúvidas frequentes" titulo="Perguntas de quem está chegando.">
          <VStack align="stretch" spacing={3} maxW="3xl">
            {perguntas.map((item) => (
              <Box
                as="details"
                key={item.q}
                border="1px solid"
                borderColor={BORDA}
                borderRadius="2xl"
                px={6}
                py={5}
                bg="#fafafa"
              >
                <Box as="summary" fontWeight="bold" cursor="pointer" fontSize="lg">
                  {item.q}
                </Box>
                <Text color={SUAVE} lineHeight="1.7" mt={3}>
                  {item.a}
                </Text>
              </Box>
            ))}
          </VStack>
        </Secao>
      </Box>

      {/* CTA final + rodapé */}
      <Container maxW="6xl" py={{ base: 16, md: 24 }} textAlign="center">
        <VStack spacing={6}>
          <Image src="/finanzas_icon.svg" alt="" boxSize="64px" />
          <Heading as="h2" fontSize={{ base: "3xl", md: "5xl" }} letterSpacing="tight" maxW="2xl">
            Pronto para saber para onde seu dinheiro vai?
          </Heading>
          <Text color={SUAVE} fontSize="lg" maxW="xl" lineHeight="1.65">
            Crie sua conta gratuita e faça o primeiro lançamento em segundos —
            escrevendo do seu jeito.
          </Text>
          <Button
            as={RouterLink}
            to="/cadastro"
            size="lg"
            bg={ACENTO}
            color="white"
            _hover={{ bg: "#5d3fc4" }}
            borderRadius="full"
            px={10}
          >
            Começar agora
          </Button>
        </VStack>
      </Container>

      <Box as="footer" borderTop="1px solid" borderColor={BORDA} bg="white">
        <Container maxW="6xl" py={8}>
          <Flex justify="space-between" align="center" flexWrap="wrap" gap={4}>
            <HStack spacing={3}>
              <Image src="/finanzas_icon.svg" alt="" boxSize="28px" />
              <Text fontWeight="bold">FinanZas</Text>
              <Text color={SUAVE} fontSize="sm">
                Controle financeiro pessoal, em português.
              </Text>
            </HStack>
            <HStack spacing={6} fontSize="sm">
              <Button as={RouterLink} to="/login" variant="link" color={SUAVE}>
                Entrar
              </Button>
              <Button as={RouterLink} to="/cadastro" variant="link" color={SUAVE}>
                Criar conta
              </Button>
            </HStack>
          </Flex>
        </Container>
      </Box>
    </Box>
  );
}
