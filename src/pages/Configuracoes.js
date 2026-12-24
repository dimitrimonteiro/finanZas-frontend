import React, { useState } from "react";
import {
  Box,
  Button,
  VStack,
  Text,
  useToast,
  Heading,
  Input,
  Alert,
  AlertIcon,
  HStack,
  Link,
  Avatar,
  Flex,
  SimpleGrid,
  Badge,
  Divider,
  Switch,
  FormLabel,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useAuth } from '../auth/AuthContext';
import axios from "axios";
import { hojeISO } from "../utils/dates";
import WhatsappVinculo from "../components/WhatsappVinculo";
import CompartilhadoCasal from "../components/CompartilhadoCasal";
import InformacoesConta from "../components/InformacoesConta";
import ImportarExtrato from "../components/ImportarExtrato";
import { ProGate } from "../components/ProGate";
import { useCasalAtivo } from "../hooks/useCasalAtivo";
import PreferenciasAlertas from "../components/PreferenciasAlertas";
import AssinaturaPro from "../components/AssinaturaPro";
import ExcluirConta from "../components/ExcluirConta";
import { API_URL, WHATSAPP_URL } from "../config";
import { ArrowUpIcon, AttachmentIcon, BellIcon, ChatIcon, DownloadIcon, InfoIcon, LockIcon } from "@chakra-ui/icons";
import {
  CSV_FORMATO_EXEMPLO,
  resumirImportacao,
  textoResumoImportacao,
  validarArquivoCsv,
} from "../utils/csv";

const MotionBox = motion(Box);

const GlassCard = ({ children, gradient, ...props }) => (
  <MotionBox
    bg="rgba(255, 255, 255, 0.05)"
    backdropFilter="blur(20px)"
    borderRadius="2xl"
    border="1px solid"
    borderColor="whiteAlpha.200"
    p={6}
    boxShadow="0 8px 32px 0 rgba(0, 0, 0, 0.37)"
    position="relative"
    overflow="hidden"
    whileHover={{ y: -5 }}
    transition={{ duration: 0.3 }}
    {...props}
  >
    {gradient && (
      <Box
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        bg="whiteAlpha.100"
        opacity={0.1}
        pointerEvents="none"
      />
    )}
    {children}
  </MotionBox>
);

function Configuracoes() {
  const [isExporting, setIsExporting] = useState(false);
  const [exportandoCsv, setExportandoCsv] = useState(false);
  const [importandoCsv, setImportandoCsv] = useState(false);
  const [resultadoImportacao, setResultadoImportacao] = useState(null);
  const toast = useToast();

  const { currentUser } = useAuth();
  const { casalAtivo, alterarCasalAtivo } = useCasalAtivo();

  const alternarCasal = async (ativo) => {
    const sincronizado = await alterarCasalAtivo(ativo);
    toast({
      title: ativo ? "Conta casal ligada" : "Conta casal desligada",
      description: sincronizado
        ? ativo
          ? "O compartilhado voltou a aparecer no app."
          : "Pronto: nada de casal aparece no app. Seus dados ficam guardados."
        : "Salvo neste aparelho; não consegui sincronizar agora.",
      status: sincronizado ? "success" : "warning",
      duration: 4000,
      isClosable: true,
      position: "bottom-right",
    });
  };

  const handleExportData = async () => {
    if (!currentUser) return;

    setIsExporting(true);
    try {
      const userId = currentUser.uid;
      
      const entradasResponse = await axios.get(`${API_URL}/entradas?userId=${userId}`);
      const saidasResponse = await axios.get(`${API_URL}/saidas?userId=${userId}`);
      
      const dataToExport = {
        metaData: {
            app: "FinanZas Export",
            exportDate: new Date().toISOString(),
            userId: userId,
        },
        entradas: entradasResponse.data,
        saidas: saidasResponse.data,
      };

      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(dataToExport, null, 2)
      )}`;
      const link = document.createElement('a');
      link.href = jsonString;
      link.download = `finanzas_export_${hojeISO()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Exportação Concluída!",
        description: "Seus dados foram baixados em formato JSON.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });

    } catch (error) {
      console.error("Erro ao exportar dados:", error);
      toast({
        title: "Erro na Exportação",
        description: "Não foi possível buscar os dados do servidor. Verifique o backend.",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
    } finally {
      setIsExporting(false);
    }
  };

  // CSV é o formato de portabilidade (LGPD): exporta tudo e importa de
  // volta no mesmo formato. O download passa pelo axios para levar o
  // token de autenticação (link direto não levaria o header).
  const handleExportCsv = async () => {
    setExportandoCsv(true);
    try {
      const { data } = await axios.get(`${API_URL}/export/transacoes.csv`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `finanzas-transacoes-${hojeISO()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast({
        title: "CSV baixado!",
        description: "Suas entradas e saídas em planilha, prontas para abrir no Excel.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
    } catch (error) {
      console.error("Erro ao exportar CSV:", error);
      toast({
        title: "Erro ao exportar CSV",
        description: "Não foi possível baixar agora. Tente de novo em instantes.",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
    } finally {
      setExportandoCsv(false);
    }
  };

  const handleImportCsv = async (event) => {
    const arquivo = event.target.files?.[0];
    event.target.value = ""; // permite escolher o mesmo arquivo de novo
    const problema = validarArquivoCsv(arquivo);
    if (problema) {
      toast({ title: "Arquivo inválido", description: problema, status: "warning", duration: 4000, isClosable: true, position: "bottom-right" });
      return;
    }
    setImportandoCsv(true);
    setResultadoImportacao(null);
    try {
      const form = new FormData();
      form.append("file", arquivo);
      const { data } = await axios.post(`${API_URL}/import/transacoes`, form);
      const resumo = resumirImportacao(data);
      setResultadoImportacao(resumo);
      toast({
        title: resumo.importadas > 0 ? "Importação concluída" : "Nada foi importado",
        description: textoResumoImportacao(resumo),
        status: resumo.importadas > 0 ? "success" : "warning",
        duration: 6000,
        isClosable: true,
        position: "bottom-right",
      });
    } catch (error) {
      console.error("Erro ao importar CSV:", error);
      toast({
        title: "Erro ao importar",
        description:
          error.response?.data?.message ||
          "Confira se o arquivo segue o formato esperado e tente de novo.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
    } finally {
      setImportandoCsv(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <Box w="100%" maxW="1200px" mx="auto">
      <MotionBox
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        mb={8}
      >
        <VStack align="start" spacing={1}>
          <Heading
            fontSize={{ base: "3xl", md: "4xl" }}
            fontWeight="black"
            bgGradient="linear(to-r, #7c5cff, #7c5cff)"
            bgClip="text"
          >Configurações
          </Heading>
          <Text color="whiteAlpha.700" fontSize={{ base: "sm", md: "md" }}>
            Personalize sua experiência no FinanZas
          </Text>
        </VStack>
      </MotionBox>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        {currentUser && (
          <MotionBox variants={itemVariants} mb={6}>
            <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
              <Flex
                direction={{ base: "column", md: "row" }}
                align="center"
                gap={6}
              >
                <Avatar
                  size="2xl"
                  name={currentUser?.email}
                  bg="linear-gradient(135deg, #7c5cff 0%, #7c5cff 100%)"
                  border="4px solid"
                  borderColor="whiteAlpha.300"
                  boxShadow="0 8px 24px rgba(124, 92, 255, 0.4)"
                />
                <VStack align={{ base: "center", md: "start" }} spacing={2} flex={1}>
                  <Heading size="lg" color="white">
                    {currentUser?.displayName || currentUser?.email?.split('@')[0]}
                  </Heading>
                  <Text color="whiteAlpha.700" fontSize="md">
                    {currentUser?.email}
                  </Text>
                  <HStack spacing={2} mt={2}>
                    <Badge bgGradient="linear(to-r, #2fbf71, #2fbf71)" color="white" px={3} py={1} borderRadius="full">Conta Ativa
                    </Badge>
                  </HStack>
                </VStack>
              </Flex>
            </GlassCard>
          </MotionBox>
        )}

        {currentUser && (
          <MotionBox variants={itemVariants} mb={6}>
            <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
              <AssinaturaPro />
            </GlassCard>
          </MotionBox>
        )}

        {currentUser && (
          <MotionBox variants={itemVariants} mb={6}>
            <GlassCard gradient="linear(to-br, #25d366, #128c7e)">
              <WhatsappVinculo />
            </GlassCard>
          </MotionBox>
        )}

        {currentUser && (
          <MotionBox variants={itemVariants} mb={6}>
            <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
              <VStack align="stretch" spacing={4}>
                <Flex align="center" justify="space-between" gap={4} flexWrap="wrap">
                  <VStack align="start" spacing={0} flex={1} minW="220px">
                    <FormLabel htmlFor="conta-casal" color="white" fontWeight="semibold" mb={0} cursor="pointer">
                      Conta casal
                    </FormLabel>
                    <Text color="whiteAlpha.700" fontSize="sm">
                      {casalAtivo
                        ? "Compartilhe entradas, saídas e metas com outra pessoa."
                        : "Desligada: o app mostra só as suas finanças pessoais."}
                    </Text>
                  </VStack>
                  <Switch
                    id="conta-casal"
                    isChecked={casalAtivo}
                    onChange={(e) => alternarCasal(e.target.checked)}
                    colorScheme="purple"
                    size="lg"
                    aria-label="Conta casal"
                  />
                </Flex>
                {casalAtivo ? (
                  <ProGate recurso="Finanças do casal"><CompartilhadoCasal /></ProGate>
                ) : (
                  <Text color="whiteAlpha.600" fontSize="xs">
                    Usa o FinanZas sozinho? Deixe desligado. Nada é apagado:
                    se um dia quiser compartilhar, é só ligar de novo.
                  </Text>
                )}
              </VStack>
            </GlassCard>
          </MotionBox>
        )}

        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
            <InformacoesConta />
          </GlassCard>
        </MotionBox>

        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
            <VStack align="stretch" spacing={4}>
              <HStack>
                <BellIcon boxSize={6} aria-hidden="true" />
                <Heading size="md" color="white">
                  Alertas proativos
                </Heading>
              </HStack>
              <Text color="whiteAlpha.800" fontSize="sm">
                Escolha quais avisos aparecem no sininho. A preferência fica
                salva neste navegador.
              </Text>
              <ProGate recurso="Alertas proativos"><PreferenciasAlertas /></ProGate>
            </VStack>
          </GlassCard>
        </MotionBox>

        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
            <VStack align="stretch" spacing={4}>
              <HStack>
                <LockIcon boxSize={6} aria-hidden="true" />
                <Heading size="md" color="white">
                  Segurança e Privacidade
                </Heading>
              </HStack>

              <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl" textAlign="center">
                  <DownloadIcon boxSize={6} aria-hidden="true" />
                  <Text color="white" fontWeight="semibold" mb={1}>
                    Exportar Dados (JSON)
                  </Text>
                  <Text fontSize="xs" color="whiteAlpha.700" mb={3}>
                    Baixe suas entradas e saídas em JSON.
                  </Text>
                  <Button
                    size="sm"
                    colorScheme="gray"
                    borderRadius="lg"
                    w="full"
                    onClick={handleExportData}
                    isLoading={isExporting}
                    loadingText="Baixando..."
                  >
                    Baixar JSON
                  </Button>
                </Box>

                <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl" textAlign="center">
                  <AttachmentIcon boxSize={6} aria-hidden="true" />
                  <Text color="white" fontWeight="semibold" mb={1}>
                    Exportar Planilha (CSV)
                  </Text>
                  <Text fontSize="xs" color="whiteAlpha.700" mb={3}>
                    Todos os lançamentos em CSV, para Excel ou backup.
                  </Text>
                  <Button
                    size="sm"
                    colorScheme="gray"
                    borderRadius="lg"
                    w="full"
                    onClick={handleExportCsv}
                    isLoading={exportandoCsv}
                    loadingText="Baixando..."
                  >
                    Baixar CSV
                  </Button>
                </Box>

                <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl" textAlign="center">
                  <ArrowUpIcon boxSize={6} aria-hidden="true" />
                  <Text color="white" fontWeight="semibold" mb={1}>
                    Importar Planilha (CSV)
                  </Text>
                  <Text fontSize="xs" color="whiteAlpha.700" mb={3}>
                    Mesmo formato da exportação, até 2 MB. Linhas inválidas são ignoradas e listadas.
                  </Text>
                  <Button
                    as="label"
                    htmlFor="importar-csv"
                    size="sm"
                    colorScheme="gray"
                    variant="outline"
                    borderRadius="lg"
                    w="full"
                    cursor="pointer"
                    isLoading={importandoCsv}
                    loadingText="Importando..."
                  >
                    Escolher arquivo
                  </Button>
                  <Input
                    id="importar-csv"
                    type="file"
                    accept=".csv,text/csv"
                    display="none"
                    onChange={handleImportCsv}
                    aria-label="Arquivo CSV para importar"
                  />
                </Box>
              </SimpleGrid>

              <ProGate recurso="Importação OFX/PDF"><ImportarExtrato /></ProGate>
              <Text fontSize="xs" color="whiteAlpha.700">
                Formato do CSV (uma linha por lançamento):
              </Text>
              <Box
                as="pre"
                p={3}
                bg="rgba(0, 0, 0, 0.3)"
                borderRadius="lg"
                color="whiteAlpha.800"
                fontSize="xs"
                overflowX="auto"
              >
                {CSV_FORMATO_EXEMPLO}
              </Box>

              {resultadoImportacao && (
                <Alert
                  status={resultadoImportacao.ignoradas > 0 ? "warning" : "success"}
                  borderRadius="xl"
                  bg="rgba(255,255,255,0.08)"
                  color="white"
                  alignItems="flex-start"
                >
                  <AlertIcon />
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm" fontWeight="semibold">
                      {textoResumoImportacao(resultadoImportacao)}
                    </Text>
                    {resultadoImportacao.erros.slice(0, 10).map((e, i) => (
                      <Text key={i} fontSize="xs" color="whiteAlpha.800">
                        Linha {e.linha ?? "?"}: {e.motivo}
                      </Text>
                    ))}
                    {resultadoImportacao.erros.length > 10 && (
                      <Text fontSize="xs" color="whiteAlpha.800">
                        …e mais {resultadoImportacao.erros.length - 10} linha(s) com problema.
                      </Text>
                    )}
                  </VStack>
                </Alert>
              )}
            </VStack>
          </GlassCard>
        </MotionBox>

        {WHATSAPP_URL && (
        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
            <VStack align="stretch" spacing={4}>
              <HStack>
                <ChatIcon boxSize={6} aria-hidden="true" />
                <Heading size="md" color="white">
                  Fale com o bot no WhatsApp
                </Heading>
              </HStack>
              <Text color="whiteAlpha.800" fontSize="sm">
                Registre lançamentos e consulte seu resumo direto pelo WhatsApp.
                Se ainda não conectou seu número, gere o código de conexão acima.
              </Text>
              <Button
                as={Link}
                href={WHATSAPP_URL}
                target="_blank"
                size="lg"
                bg="rgba(255, 255, 255, 0.2)"
                color="white"
                _hover={{ bg: "rgba(255, 255, 255, 0.3)", transform: "translateY(-2px)" }}
                transition="all 0.3s"
                borderRadius="xl"
                leftIcon={<ChatIcon boxSize={5} aria-hidden="true" />}
              >
                Abrir WhatsApp
              </Button>
            </VStack>
          </GlassCard>
        </MotionBox>
        )}

        {currentUser && (
          <MotionBox variants={itemVariants} mb={6}>
            <GlassCard>
              <ExcluirConta />
            </GlassCard>
          </MotionBox>
        )}

        <MotionBox variants={itemVariants}>
          <GlassCard>
            <VStack align="stretch" spacing={4}>
              <HStack>
                <InfoIcon boxSize={6} aria-hidden="true" />
                <Heading size="md" color="white">
                  Sobre o FinanZas
                </Heading>
              </HStack>

              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4} textAlign="center">
                <Box>
                  <Text color="whiteAlpha.700" fontSize="xs" mb={1}>Plataforma</Text>
                  <Text color="white" fontWeight="bold">Web + WhatsApp</Text>
                </Box>
                <Box>
                  <Text color="whiteAlpha.700" fontSize="xs" mb={1}>Idioma</Text>
                  <Text color="white" fontWeight="bold">Português (BR)</Text>
                </Box>
                <Box>
                  <Text color="whiteAlpha.700" fontSize="xs" mb={1}>Moeda</Text>
                  <Text color="white" fontWeight="bold">Real (BRL)</Text>
                </Box>
                <Box>
                  <Text color="whiteAlpha.700" fontSize="xs" mb={1}>Conta</Text>
                  <Text color="white" fontWeight="bold">{currentUser?.email || "—"}</Text>
                </Box>
              </SimpleGrid>

              <Divider borderColor="whiteAlpha.300" />


              <Text textAlign="center" color="whiteAlpha.700" fontSize="xs" pt={2}>
                FinanZas — controle financeiro pessoal
              </Text>
            </VStack>
          </GlassCard>
        </MotionBox>
      </motion.div>
    </Box>
  );
}

export default Configuracoes;