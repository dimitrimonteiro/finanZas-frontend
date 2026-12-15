import React, { useState } from "react";
import {
  Box,
  Button,
  VStack,
  Text,
  useToast,
  Heading,
  Switch,
  useColorMode,
  HStack,
  Link,
  Avatar,
  Flex,
  SimpleGrid,
  Badge,
  Divider,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { useAuth } from '../auth/AuthContext';
import axios from "axios";
import { hojeISO } from "../utils/dates";
import WhatsappVinculo from "../components/WhatsappVinculo";
import InformacoesConta from "../components/InformacoesConta";
import { API_URL, WHATSAPP_URL } from "../config";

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
        bgGradient={gradient}
        opacity={0.1}
        pointerEvents="none"
      />
    )}
    {children}
  </MotionBox>
);

function Configuracoes() {
  const [isExporting, setIsExporting] = useState(false);
  const toast = useToast();
  const { colorMode, toggleColorMode } = useColorMode();
  
  const { currentUser } = useAuth();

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
        title: "📥 Exportação Concluída!",
        description: "Seus dados foram baixados em formato JSON.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "top-right",
      });

    } catch (error) {
      console.error("Erro ao exportar dados:", error);
      toast({
        title: "❌ Erro na Exportação",
        description: "Não foi possível buscar os dados do servidor. Verifique o backend.",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleToggleColorMode = () => {
    toggleColorMode();
    toast({
      title: `🎨 Modo ${colorMode === 'light' ? 'Escuro' : 'Claro'} ativado`,
      status: "info",
      duration: 2000,
      isClosable: true,
      position: "top-right",
    });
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
            bgGradient="linear(to-r, #a8edea, #fed6e3)"
            bgClip="text"
          >
            ⚙️ Configurações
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
            <GlassCard gradient="linear(to-br, #667eea, #764ba2)">
              <Flex
                direction={{ base: "column", md: "row" }}
                align="center"
                gap={6}
              >
                <Avatar
                  size="2xl"
                  name={currentUser?.email}
                  bg="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                  border="4px solid"
                  borderColor="whiteAlpha.300"
                  boxShadow="0 8px 24px rgba(102, 126, 234, 0.4)"
                />
                <VStack align={{ base: "center", md: "start" }} spacing={2} flex={1}>
                  <Heading size="lg" color="white">
                    {currentUser?.displayName || currentUser?.email?.split('@')[0]}
                  </Heading>
                  <Text color="whiteAlpha.700" fontSize="md">
                    {currentUser?.email}
                  </Text>
                  <HStack spacing={2} mt={2}>
                    <Badge bgGradient="linear(to-r, #11998e, #38ef7d)" color="white" px={3} py={1} borderRadius="full">
                      ✓ Conta Ativa
                    </Badge>
                  </HStack>
                </VStack>
              </Flex>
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

        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #4facfe, #00f2fe)">
            <InformacoesConta />
          </GlassCard>
        </MotionBox>

        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6} mb={6}>
          <MotionBox variants={itemVariants}>
            <GlassCard gradient="linear(to-br, #667eea, #764ba2)">
              <VStack align="stretch" spacing={4}>
                <HStack>
                  <Text fontSize="2xl">🎨</Text>
                  <Heading size="md" color="white">
                    Aparência
                  </Heading>
                </HStack>

                <Flex
                  p={4}
                  bg="rgba(255, 255, 255, 0.1)"
                  borderRadius="xl"
                  justify="space-between"
                  align="center"
                >
                  <VStack align="start" spacing={0}>
                    <Text color="white" fontWeight="semibold">
                      {colorMode === 'dark' ? '🌙' : '☀️'} Modo {colorMode === 'dark' ? 'Escuro' : 'Claro'}
                    </Text>
                    <Text fontSize="xs" color="whiteAlpha.600">
                      Alterne entre temas
                    </Text>
                  </VStack>
                  <Switch
                    size="lg"
                    colorScheme="purple"
                    isChecked={colorMode === 'dark'}
                    onChange={handleToggleColorMode}
                  />
                </Flex>

                <Flex
                  p={4}
                  bg="rgba(255, 255, 255, 0.1)"
                  borderRadius="xl"
                  justify="space-between"
                  align="center"
                >
                  <VStack align="start" spacing={0}>
                    <Text color="white" fontWeight="semibold">
                      ✨ Animações
                    </Text>
                    <Text fontSize="xs" color="whiteAlpha.600">
                      Efeitos visuais
                    </Text>
                  </VStack>
                  <Switch
                    size="lg"
                    colorScheme="purple"
                    defaultChecked
                  />
                </Flex>
              </VStack>
            </GlassCard>
          </MotionBox>

          <MotionBox variants={itemVariants}>
            <GlassCard gradient="linear(to-br, #11998e, #38ef7d)">
              <VStack align="stretch" spacing={4}>
                <HStack>
                  <Text fontSize="2xl">🔔</Text>
                  <Heading size="md" color="white">
                    Notificações
                  </Heading>
                </HStack>

                <Flex
                  p={4}
                  bg="rgba(255, 255, 255, 0.1)"
                  borderRadius="xl"
                  justify="space-between"
                  align="center"
                >
                  <VStack align="start" spacing={0}>
                    <Text color="white" fontWeight="semibold">
                      📧 Email
                    </Text>
                    <Text fontSize="xs" color="whiteAlpha.600">
                      Resumos financeiros
                    </Text>
                  </VStack>
                  <Switch
                    size="lg"
                    colorScheme="green"
                    defaultChecked
                  />
                </Flex>

                <Flex
                  p={4}
                  bg="rgba(255, 255, 255, 0.1)"
                  borderRadius="xl"
                  justify="space-between"
                  align="center"
                >
                  <VStack align="start" spacing={0}>
                    <Text color="white" fontWeight="semibold">
                      💬 WhatsApp
                    </Text>
                    <Text fontSize="xs" color="whiteAlpha.600">
                      Alertas de metas
                    </Text>
                  </VStack>
                  <Switch
                    size="lg"
                    colorScheme="green"
                    defaultChecked
                  />
                </Flex>
              </VStack>
            </GlassCard>
          </MotionBox>
        </SimpleGrid>

        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #fc4a1a, #f7b733)">
            <VStack align="stretch" spacing={4}>
              <HStack>
                <Text fontSize="2xl">🔐</Text>
                <Heading size="md" color="white">
                  Segurança e Privacidade
                </Heading>
              </HStack>

              <SimpleGrid columns={{ base: 1, md: 1 }} spacing={4}>
                
                <Box p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl" textAlign="center">
                  <Text fontSize="3xl" mb={2}>📥</Text>
                  <Text color="white" fontWeight="semibold" mb={1}>
                    Exportar Dados (JSON)
                  </Text>
                  <Text fontSize="xs" color="whiteAlpha.600" mb={3}>
                    Baixe suas entradas e saídas em JSON.
                  </Text>
                  <Button 
                    size="sm" 
                    colorScheme="orange" 
                    borderRadius="lg" 
                    w="full"
                    onClick={handleExportData}
                    isLoading={isExporting}  
                    loadingText="Baixando..."
                  >
                    Baixar
                  </Button>
                </Box>
              </SimpleGrid>
            </VStack>
          </GlassCard>
        </MotionBox>

        {WHATSAPP_URL && (
        <MotionBox variants={itemVariants} mb={6}>
          <GlassCard gradient="linear(to-br, #f093fb, #f5576c)">
            <VStack align="stretch" spacing={4}>
              <HStack>
                <Text fontSize="2xl">💬</Text>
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
                leftIcon={<Text fontSize="xl">💬</Text>}
              >
                Abrir WhatsApp
              </Button>
            </VStack>
          </GlassCard>
        </MotionBox>
        )}

        <MotionBox variants={itemVariants}>
          <GlassCard>
            <VStack align="stretch" spacing={4}>
              <HStack>
                <Text fontSize="2xl">ℹ️</Text>
                <Heading size="md" color="white">
                  Sobre o FinanZas
                </Heading>
              </HStack>

              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4} textAlign="center">
                <Box>
                  <Text color="whiteAlpha.600" fontSize="xs" mb={1}>Plataforma</Text>
                  <Text color="white" fontWeight="bold">Web + WhatsApp</Text>
                </Box>
                <Box>
                  <Text color="whiteAlpha.600" fontSize="xs" mb={1}>Idioma</Text>
                  <Text color="white" fontWeight="bold">Português (BR)</Text>
                </Box>
                <Box>
                  <Text color="whiteAlpha.600" fontSize="xs" mb={1}>Moeda</Text>
                  <Text color="white" fontWeight="bold">Real (BRL)</Text>
                </Box>
                <Box>
                  <Text color="whiteAlpha.600" fontSize="xs" mb={1}>Conta</Text>
                  <Text color="white" fontWeight="bold">{currentUser?.email || "—"}</Text>
                </Box>
              </SimpleGrid>

              <Divider borderColor="whiteAlpha.300" />


              <Text textAlign="center" color="whiteAlpha.600" fontSize="xs" pt={2}>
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