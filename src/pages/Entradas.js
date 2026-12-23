import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Box,
  Button,
  IconButton,
  Input,
  VStack,
  HStack,
  Text,
  Select,
  useDisclosure,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  useToast,
  Heading,
  SimpleGrid,
  Badge,
  Flex,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  InputGroup,
  InputLeftElement,
  FormControl,
  FormLabel,
} from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useAuth } from '../auth/AuthContext';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import MonthNavigator from "../components/MonthNavigator";
import { ptBR } from "date-fns/locale";
import { parseLocalDate, toISODateLocal, hojeISO } from "../utils/dates";
import { Sk, ListSkeleton } from "../components/Skeletons";
import { API_URL } from "../config";
import MarcarCompartilhado from "../components/MarcarCompartilhado";
import { autorDoLancamento, ehCompartilhado, espacoIdDoItem, filtrarPorEscopo, normalizarEspacoId } from "../utils/compartilhado";
import EscopoToggle from "../components/EscopoToggle";
import { useEscopoCompartilhado } from "../hooks/useEscopoCompartilhado";
import { AddIcon, ArrowUpIcon, CheckCircleIcon, CheckIcon, CloseIcon, EmailIcon, StarIcon, TriangleUpIcon, ViewIcon, EditIcon, DeleteIcon } from "@chakra-ui/icons";

const MotionBox = motion(Box);

const formatInputCurrency = (value) => {
  if (!value && value !== 0) return '';
  const numericValue = Number(value);
  const fixed = numericValue.toFixed(2);
  const parts = fixed.split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimalPart = parts[1];
  return `${integerPart},${decimalPart}`;
};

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

const categoriaConfig = {
  salario: { icon: StarIcon, label: "Salário", gradient: "linear(to-r, #7c5cff, #7c5cff)", color: "#7c5cff" },
  freelance: { icon: ViewIcon, label: "Freelance", gradient: "linear(to-r, #7c5cff, #7c5cff)", color: "#7c5cff" },
  investimento: { icon: TriangleUpIcon, label: "Investimento", gradient: "linear(to-r, #2fbf71, #2fbf71)", color: "#2fbf71" },
  presente: { icon: StarIcon, label: "Presente", gradient: "linear(to-r, #7c5cff, #7c5cff)", color: "#7c5cff" },
  reembolso: { icon: CheckCircleIcon, label: "Reembolso", gradient: "linear(to-r, #7c5cff, #7c5cff)", color: "#7c5cff" },
  outros: { icon: ArrowUpIcon, label: "Outros", gradient: "linear(to-r, #7c5cff, #7c5cff)", color: "#7c5cff" },
};

function Entradas() {
  const [carregando, setCarregando] = useState(true);
  const [entradas, setEntradas] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
const [novaEntrada, setNovaEntrada] = useState({
    descricao: "",
    valor: "",
    data: hojeISO(),
    categoria: "outros",
    espacoId: null,
  });
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [entradaParaExcluir, setEntradaParaExcluir] = useState(null);
  const [entradaParaEditar, setEntradaParaEditar] = useState(null);

  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef();
  const toast = useToast();
  const { currentUser } = useAuth();
  const [escopo, setEscopo] = useEscopoCompartilhado(currentUser?.uid);

  const fetchEntradas = useCallback(async () => {
    if (!currentUser) return;
    try {
      const userId = currentUser.uid;
      const response = await axios.get(`${API_URL}/entradas?userId=${userId}&escopo=${escopo}`);
      
  const entradasDoMes = filtrarPorEscopo(response.data, escopo, userId).filter(entrada => {
        const dataEntrada = parseLocalDate(entrada.data);
        return dataEntrada.getMonth() === selectedMonth && dataEntrada.getFullYear() === selectedYear;
      });
      setEntradas(entradasDoMes);
      setCarregando(false);
    } catch (error) {
      console.error("Erro ao buscar entradas:", error);
      setCarregando(false);
      toast({
        title: "Erro ao carregar",
        description: "Não foi possível conectar ao servidor.",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "bottom-right",
      });
    }
  }, [currentUser, selectedMonth, selectedYear, toast, escopo]);

useEffect(() => {
    fetchEntradas();
  }, [fetchEntradas]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'valor') {
      const digits = value.replace(/\D/g, '');
      const newNumericValue = digits === '' ? '' : (Number(digits) / 100);
      setNovaEntrada({ ...novaEntrada, valor: newNumericValue });
      return;
    }

    setNovaEntrada({
      ...novaEntrada,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const adicionarEntrada = async (e) => {
    e?.preventDefault();
    if (salvando) return;
    if (!currentUser) return;
    const userId = currentUser.uid;

    if (novaEntrada.valor === '' || isNaN(novaEntrada.valor) || Number(novaEntrada.valor) <= 0) {
      toast({ 
        title: "Valor inválido", 
        description: "O valor deve ser maior que zero.",
        status: "warning", 
        duration: 3000,
        position: "bottom-right",
      });
      return;
    }
    
    if (!novaEntrada.data) {
      toast({
        title: "Data obrigatória",
        description: "Selecione a data da entrada.",
        status: "warning",
        duration: 3000,
        position: "bottom-right",
      });
      return;
    }

    const payload = {
      descricao: novaEntrada.descricao,
      valor: Number(novaEntrada.valor),
      data: novaEntrada.data,
      categoria: novaEntrada.categoria || "outros",
      userId,
      espacoId: normalizarEspacoId(novaEntrada.espacoId),
    };

    setSalvando(true);
    try {
      if (entradaParaEditar) {
        await axios.put(`${API_URL}/entradas/${entradaParaEditar.id}?userId=${userId}`, payload);
        toast({ 
          title: "Entrada editada!", 
          status: "success", 
          duration: 3000,
          position: "bottom-right",
        });
      } else {
        await axios.post(`${API_URL}/entradas?userId=${userId}`, payload);
        toast({ 
          title: "Entrada adicionada!", 
          status: "success", 
          duration: 3000,
          position: "bottom-right",
        });
      }
      setNovaEntrada({ descricao: "", valor: "", data: hojeISO(), categoria: "outros", espacoId: null });
      setMostrarFormulario(false);
      setEntradaParaEditar(null);
      fetchEntradas();
    } catch (error) {
      console.error("Erro ao salvar entrada:", error);
      toast({ 
        title: "Erro ao salvar", 
        status: "error", 
        duration: 3000,
        position: "bottom-right",
      });
    } finally {
      setSalvando(false);
    }
  };

const iniciarEdicao = (entrada) => {
    setNovaEntrada({
      descricao: entrada.descricao || "",
      valor: Number(entrada.valor),
      data: entrada.data,
      categoria: entrada.categoria || "outros",
      espacoId: espacoIdDoItem(entrada),
    });
    setEntradaParaEditar(entrada);
    setMostrarFormulario(true);
  };

  const confirmarExclusao = (id) => {
    setEntradaParaExcluir(id);
    onOpen();
  };

  const excluirEntrada = async () => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    try {
      await axios.delete(`${API_URL}/entradas/${entradaParaExcluir}?userId=${userId}`);
      toast({ 
        title: "Entrada excluída", 
        status: "info", 
        duration: 3000,
        position: "bottom-right",
      });
      setEntradaParaExcluir(null);
      onClose();
      fetchEntradas();
    } catch (error) {
      console.error("Erro ao excluir entrada:", error);
      toast({ 
        title: "Erro ao excluir", 
        status: "error", 
        duration: 3000,
        position: "bottom-right",
      });
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };
  
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const [year, month, day] = dateString.split("-");
    return `${day}/${month}/${year}`;
  };

  const totalEntradas = entradas.reduce((acc, e) => acc + Number(e.valor), 0);
const totalSalarios = entradas.filter(e => e.categoria === "salario").reduce((acc, e) => acc + Number(e.valor), 0);
  const totalOutros = totalEntradas - totalSalarios;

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
    <Box w="100%" maxW="1400px" mx="auto">
      <MotionBox
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        mb={8}
      >
        <Flex justify="space-between" align="center" mb={6} flexWrap="wrap" gap={4}>
          <VStack align="start" spacing={1}>
            <Heading
              fontSize={{ base: "3xl", md: "4xl" }}
              fontWeight="black"
              bgGradient="linear(to-r, #2fbf71, #2fbf71)"
              bgClip="text"
            >
              Entradas
            </Heading>
            <Text color="whiteAlpha.700" fontSize={{ base: "sm", md: "md" }}>
              Gerencie suas fontes de renda
            </Text>
            <EscopoToggle escopo={escopo} onChange={setEscopo} />
          </VStack>

          <Button
            onClick={() => {
              setMostrarFormulario(!mostrarFormulario);
              setNovaEntrada({ descricao: "", valor: "", data: hojeISO(), categoria: "outros", espacoId: null });
              setEntradaParaEditar(null);
            }}
            size="lg"
            bgGradient="linear(to-r, #2fbf71, #2fbf71)"
            color="white"
            _hover={{ 
              bgGradient: "linear(to-r, #2fbf71, #2fbf71)",
              transform: "translateY(-2px)",
              boxShadow: "0 8px 24px rgba(56, 239, 125, 0.4)"
            }}
            transition="all 0.3s"
            borderRadius="xl"
            leftIcon={mostrarFormulario ? <CloseIcon aria-hidden="true" /> : <AddIcon aria-hidden="true" />}
          >
            {mostrarFormulario ? "Cancelar" : "Nova Entrada"}
          </Button>
        </Flex>

        <MonthNavigator
                  month={selectedMonth}
                  year={selectedYear}
                  onChange={(m, y) => { setSelectedMonth(m); setSelectedYear(y); }}
                  gradient="linear(to-r, #2fbf71, #2fbf71)"
        />

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
          <GlassCard gradient="linear(to-br, #2fbf71, #2fbf71)">
            <Stat>
              <StatLabel color="whiteAlpha.800" fontSize="sm">Total de Entradas</StatLabel>
              <Sk isLoaded={!carregando}><StatNumber fontSize="3xl" color="white">{formatCurrency(totalEntradas)}</StatNumber></Sk>
              <StatHelpText color="green.300" mb={0}>
                {entradas.length} {entradas.length === 1 ? 'registro' : 'registros'} este mês
              </StatHelpText>
            </Stat>
          </GlassCard>

          <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
            <Stat>
              <StatLabel color="whiteAlpha.800" fontSize="sm">Salários</StatLabel>
              <Sk isLoaded={!carregando}><StatNumber fontSize="3xl" color="white">{formatCurrency(totalSalarios)}</StatNumber></Sk>
          <StatHelpText color="purple.300" mb={0}>
                {entradas.filter(e => e.categoria === "salario").length} recebimento(s)
              </StatHelpText>
            </Stat>
          </GlassCard>

          <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
            <Stat>
              <StatLabel color="whiteAlpha.800" fontSize="sm">Outras Fontes</StatLabel>
              <Sk isLoaded={!carregando}><StatNumber fontSize="3xl" color="white">{formatCurrency(totalOutros)}</StatNumber></Sk>
              <StatHelpText color="whiteAlpha.800" mb={0}>
                Freelances, extras, etc
              </StatHelpText>
            </Stat>
          </GlassCard>
        </SimpleGrid>
      </MotionBox>

      <AnimatePresence>
        {mostrarFormulario && (
          <MotionBox
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            mb={8}
          >
            <GlassCard gradient="linear(to-br, #2fbf71, #2fbf71)">
              <VStack as="form" onSubmit={adicionarEntrada} spacing={5} align="stretch">
                <Heading size="md" color="white">
                  {entradaParaEditar ? "Editar Entrada" : "Nova Entrada"}
                </Heading>

                <FormControl>
                  <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Descrição
                  </FormLabel>
                  <Input
                    placeholder="Ex: Salário, Freelance, Investimento..."
                    name="descricao"
                    maxLength={120}
                    value={novaEntrada.descricao}
                    onChange={handleChange}
                    color="white"
                    bg="rgba(255, 255, 255, 0.1)"
                    border="1px solid"
                    borderColor="whiteAlpha.300"
                    _placeholder={{ color: 'whiteAlpha.500' }}
                    _hover={{ borderColor: 'whiteAlpha.400' }}
                    _focus={{ borderColor: 'green.400', boxShadow: '0 0 0 1px #2fbf71' }}
                    size="lg"
                    borderRadius="xl"
                  />
                </FormControl>

                <FormControl>
                  <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Valor
                  </FormLabel>
                  <InputGroup size="lg">
                    <InputLeftElement pointerEvents="none" color="whiteAlpha.700">
                      R$
                    </InputLeftElement>
                    <Input
                      placeholder="0,00"
                      name="valor"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={formatInputCurrency(novaEntrada.valor)}
                      onChange={handleChange}
                      color="white"
                      bg="rgba(255, 255, 255, 0.1)"
                      border="1px solid"
                      borderColor="whiteAlpha.300"
                      _placeholder={{ color: 'whiteAlpha.500' }}
                      _hover={{ borderColor: 'whiteAlpha.400' }}
                      _focus={{ borderColor: 'green.400', boxShadow: '0 0 0 1px #2fbf71' }}
                      borderRadius="xl"
                      pl={12}
                    />
                  </InputGroup>
                </FormControl>

                <FormControl>
                  <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Data *
                  </FormLabel>
                  <DatePicker
                    selected={novaEntrada.data ? parseLocalDate(novaEntrada.data) : null}
                    onChange={(date) =>
                      setNovaEntrada({
                        ...novaEntrada,
                        data: date ? toISODateLocal(date) : "",
                      })
                    }
                    dateFormat="dd/MM/yyyy"
                    locale={ptBR}
                    placeholderText="Selecione uma data"
                    withPortal
                    portalId="finanzas-datepicker-portal"
                    customInput={
                      <Input
                        color="white"
                        bg="rgba(255, 255, 255, 0.1)"
                        border="1px solid"
                        borderColor="whiteAlpha.300"
                        _placeholder={{ color: 'whiteAlpha.500' }}
                        size="lg"
                        borderRadius="xl"
                      />
                    }
                    calendarStartDay={1}
                  />
                </FormControl>

        <FormControl>
                  <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Categoria
                  </FormLabel>
                  <Select
                    name="categoria"
                    value={novaEntrada.categoria}
                    onChange={handleChange}
                    color="white"
                    bg="rgba(255, 255, 255, 0.1)"
                    border="1px solid"
                    borderColor="whiteAlpha.300"
                    _hover={{ borderColor: 'whiteAlpha.400' }}
                    _focus={{ borderColor: 'green.400', boxShadow: '0 0 0 1px #2fbf71' }}
                    size="lg"
                    borderRadius="xl"
                  >
                    {Object.entries(categoriaConfig).map(([key, cfg]) => (
                      <option key={key} value={key} style={{ backgroundColor: '#191919' }}>
                        {cfg.label}
                      </option>
                    ))}
                  </Select>
                </FormControl>

                <MarcarCompartilhado
                  espacoId={novaEntrada.espacoId}
                  onChange={(espacoId) => setNovaEntrada({ ...novaEntrada, espacoId })}
                />

                <Button
                  type="submit"
                  isLoading={salvando}
                  loadingText="Salvando..."
                  size="lg"
                  bg="white"
                  color="#2fbf71"
                  _hover={{ 
                    transform: "translateY(-2px)",
                    boxShadow: "xl"
                  }}
                  transition="all 0.3s"
                  borderRadius="xl"
                  fontWeight="bold"
                  leftIcon={entradaParaEditar ? <CheckIcon aria-hidden="true" /> : <CheckCircleIcon aria-hidden="true" />}
                >
                  {entradaParaEditar ? "Salvar Alterações" : "Adicionar Entrada"}
                </Button>
              </VStack>
            </GlassCard>
          </MotionBox>
        )}
      </AnimatePresence>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        <VStack spacing={4} align="stretch">
          {carregando ? (
            <ListSkeleton count={4} />
          ) : entradas.length === 0 ? (
            <GlassCard>
              <VStack py={12} spacing={4}>
                <EmailIcon boxSize={8} aria-hidden="true" />
                <Heading size="md" color="white">Nenhuma entrada registrada</Heading>
                <Text color="whiteAlpha.700" textAlign="center">
                  Nenhuma entrada registrada neste mês.
                </Text>
                <Button
                  onClick={() => setMostrarFormulario(true)}
                  bgGradient="linear(to-r, #2fbf71, #2fbf71)"
                  color="white"
                  size="lg"
                  borderRadius="xl"
                >Adicionar Primeira Entrada
                </Button>
              </VStack>
            </GlassCard>
          ) : (
            entradas.sort((a, b) => parseLocalDate(b.data) - parseLocalDate(a.data)).map((entrada, index) => (
              <MotionBox
                key={entrada.id}
                variants={itemVariants}
                whileHover={{ x: 5 }}
                transition={{ duration: 0.2 }}
              >
                <GlassCard gradient="linear(to-r, rgba(17, 153, 142, 0.1), rgba(56, 239, 125, 0.1))">
                  <Flex
                    justify="space-between"
                    align="center"
                    flexWrap="wrap"
                    gap={4}
                  >
                    <HStack spacing={4} flex={1}>
                  <Flex
                        w={12}
                        h={12}
                        bg="whiteAlpha.150"
                        borderRadius="xl"
                        align="center"
                        justify="center"
                        fontSize="2xl"
                        flexShrink={0}
                      >
                        {(() => { const Icone = (categoriaConfig[entrada.categoria] || categoriaConfig.outros).icon; return Icone ? <Icone boxSize={6} color="white" aria-hidden="true" /> : null; })()}
                      </Flex>
                      <VStack align="start" spacing={1}>
                        <Text color="white" fontWeight="bold" fontSize="lg">
                          {entrada.descricao}
                        </Text>
                        <HStack spacing={2} flexWrap="wrap">
                          <Text fontSize="sm" color="whiteAlpha.700">{formatDate(entrada.data)}
                          </Text>
                          <Badge
                            bg="whiteAlpha.150"
                            color="white"
                            px={2}
                            py={1}
                            borderRadius="md"
                            fontSize="xs"
                          >
                            {(categoriaConfig[entrada.categoria] || categoriaConfig.outros).label}
                          </Badge>
                          {entrada.recorrenteId && (
                            <Badge colorScheme="purple" px={2} py={1} borderRadius="md" fontSize="xs">Automática
                            </Badge>
                          )}
                          {ehCompartilhado(entrada) && (
                            <Badge bg="#7c5cff" color="white" px={2} py={1} borderRadius="md" fontSize="xs">
                              Compartilhado{autorDoLancamento(entrada) && entrada.userId !== currentUser?.uid ? ` · ${autorDoLancamento(entrada)}` : ""}
                            </Badge>
                          )}
                        </HStack>
                      </VStack>
                    </HStack>

                    <HStack spacing={3}>
                      <Text
                        fontSize={{ base: "xl", md: "2xl" }}
                        fontWeight="black"
                        color="#2fbf71"
                      >
                        {formatCurrency(entrada.valor)}
                      </Text>
                      {(!entrada.userId || entrada.userId === currentUser?.uid) && (<>
                      <IconButton size="sm" variant="ghost" color="gray.200" _hover={{ bg: "whiteAlpha.200" }} icon={<EditIcon boxSize={5} />} aria-label="Editar entrada" onClick={() => iniciarEdicao(entrada)}
                        borderRadius="lg"
                       />
                      <IconButton size="sm" variant="ghost" color="red.300" _hover={{ bg: "whiteAlpha.200" }} icon={<DeleteIcon boxSize={5} />} aria-label="Excluir entrada" onClick={() => confirmarExclusao(entrada.id)}
                        borderRadius="lg"
                       />
                      </>)}
                    </HStack>
                  </Flex>
                </GlassCard>
              </MotionBox>
            ))
          )}
        </VStack>
      </motion.div>

      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={onClose}
        isCentered
      >
        <AlertDialogOverlay backdropFilter="blur(10px)">
          <AlertDialogContent
            bg="rgba(26, 32, 44, 0.95)"
            backdropFilter="blur(20px)"
            border="1px solid"
            borderColor="whiteAlpha.200"
            borderRadius="2xl"
            mx={4}
          >
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="white">Confirmar Exclusão
            </AlertDialogHeader>

            <AlertDialogBody color="whiteAlpha.800">
              Tem certeza que deseja excluir esta entrada? Esta ação não pode ser desfeita.
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose} borderRadius="xl">
                Cancelar
              </Button>
              <Button
                bgGradient="linear(to-r, #7c5cff, #7c5cff)"
                color="white"
                onClick={excluirEntrada}
                ml={3}
                borderRadius="xl"
                _hover={{ transform: "scale(1.05)" }}
              >
                Excluir
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}

export default Entradas;