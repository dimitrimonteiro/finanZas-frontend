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
  InputGroup,
  InputLeftElement,
  FormControl,
  FormLabel,
  Switch,
  NumberInput,
  NumberInputField,
} from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useAuth } from "../auth/AuthContext";
import { categoriasSaida } from "../utils/categoriasSaida";
import { ListSkeleton } from "../components/Skeletons";
import { API_URL } from "../config";
import { AddIcon, ArrowDownIcon, ArrowUpIcon, CloseIcon, RepeatIcon, EditIcon, DeleteIcon } from "@chakra-ui/icons";

const MotionBox = motion(Box);
const BASE_URL = `${API_URL}/recorrentes`;

const formatInputCurrency = (value) => {
  if (!value && value !== 0) return "";
  const numericValue = Number(value);
  const fixed = numericValue.toFixed(2);
  const parts = fixed.split(".");
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${integerPart},${parts[1]}`;
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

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
      <Box position="absolute" top={0} left={0} right={0} bottom={0} bg="whiteAlpha.100" opacity={0.1} pointerEvents="none" />
    )}
    {children}
  </MotionBox>
);

const emptyForm = {
  descricao: "",
  valor: "",
  tipoTransacao: "saida",
    tipoSaida: "fixa",
  categoriaSaida: "outros",
  salario: false,
  diaVencimento: 5,
  ativa: true,
};

function Recorrentes() {
  const [carregando, setCarregando] = useState(true);
  const [recorrentes, setRecorrentes] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [paraExcluir, setParaExcluir] = useState(null);
  const [paraEditar, setParaEditar] = useState(null);

  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef();
  const toast = useToast();
  const { currentUser } = useAuth();

  const fetchRecorrentes = useCallback(async () => {
    if (!currentUser) return;
    try {
      const response = await axios.get(`${BASE_URL}?userId=${currentUser.uid}`);
      setRecorrentes(response.data);
      setCarregando(false);
    } catch (error) {
      console.error("Erro ao buscar recorrentes:", error);
      setCarregando(false);
      toast({ title: "Erro ao carregar", status: "error", duration: 3000, position: "bottom-right" });
    }
  }, [currentUser, toast]);

  useEffect(() => {
    fetchRecorrentes();
  }, [fetchRecorrentes]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "valor") {
      const digits = value.replace(/\D/g, "");
      setForm({ ...form, valor: digits === "" ? "" : Number(digits) / 100 });
      return;
    }
    setForm({ ...form, [name]: value });
  };

  const salvar = async () => {
    if (!currentUser) return;
    const userId = currentUser.uid;

    if (!form.descricao || form.valor === "" || isNaN(form.valor) || Number(form.valor) <= 0) {
      toast({ title: "Preencha descrição e valor válido", status: "warning", duration: 3000, position: "bottom-right" });
      return;
    }
    if (!form.diaVencimento || form.diaVencimento < 1 || form.diaVencimento > 28) {
      toast({ title: "Dia de vencimento deve ser entre 1 e 28", status: "warning", duration: 3000, position: "bottom-right" });
      return;
    }

    const payload = { ...form, valor: Number(form.valor), diaVencimento: Number(form.diaVencimento) };

    try {
      if (paraEditar) {
        await axios.put(`${BASE_URL}/${paraEditar.id}?userId=${userId}`, payload);
        toast({ title: "Recorrência editada!", status: "success", duration: 3000, position: "bottom-right" });
      } else {
        await axios.post(`${BASE_URL}?userId=${userId}`, payload);
        toast({ title: "Recorrência criada!", status: "success", duration: 3000, position: "bottom-right" });
      }
      setForm(emptyForm);
      setMostrarFormulario(false);
      setParaEditar(null);
      fetchRecorrentes();
    } catch (error) {
      console.error("Erro ao salvar recorrente:", error);
      toast({ title: "Erro ao salvar", status: "error", duration: 3000, position: "bottom-right" });
    }
  };

  const iniciarEdicao = (r) => {
    setForm({ ...r, valor: Number(r.valor), categoriaSaida: r.categoriaSaida || "outros" });
    setParaEditar(r);
    setMostrarFormulario(true);
  };

  const alternarAtiva = async (r) => {
    if (!currentUser) return;
    try {
      await axios.put(`${BASE_URL}/${r.id}?userId=${currentUser.uid}`, { ...r, ativa: !r.ativa });
      fetchRecorrentes();
    } catch (error) {
      console.error("Erro ao alternar recorrente:", error);
    }
  };

  const confirmarExclusao = (id) => {
    setParaExcluir(id);
    onOpen();
  };

  const excluir = async () => {
    if (!currentUser) return;
    try {
      await axios.delete(`${BASE_URL}/${paraExcluir}?userId=${currentUser.uid}`);
      toast({ title: "Recorrência excluída", status: "info", duration: 3000, position: "bottom-right" });
      setParaExcluir(null);
      onClose();
      fetchRecorrentes();
    } catch (error) {
      console.error("Erro ao excluir recorrente:", error);
      toast({ title: "Erro ao excluir", status: "error", duration: 3000, position: "bottom-right" });
    }
  };

  return (
    <Box w="100%" maxW="1400px" mx="auto">
      <MotionBox initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} mb={8}>
        <Flex justify="space-between" align="center" mb={6} flexWrap="wrap" gap={4}>
          <VStack align="start" spacing={1}>
            <Heading fontSize={{ base: "3xl", md: "4xl" }} fontWeight="black" bgGradient="linear(to-r, #7c5cff, #7c5cff)" bgClip="text">
              Recorrências
            </Heading>
            <Text color="whiteAlpha.700" fontSize={{ base: "sm", md: "md" }}>
              Contas fixas que se lançam sozinhas todo mês
            </Text>
          </VStack>

          <Button
            onClick={() => {
              setMostrarFormulario(!mostrarFormulario);
              setForm(emptyForm);
              setParaEditar(null);
            }}
            size="lg"
            bgGradient="linear(to-r, #7c5cff, #7c5cff)"
            color="white"
            _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
            transition="all 0.3s"
            borderRadius="xl"
            leftIcon={mostrarFormulario ? <CloseIcon aria-hidden="true" /> : <AddIcon aria-hidden="true" />}
          >
            {mostrarFormulario ? "Cancelar" : "Nova Recorrência"}
          </Button>
        </Flex>
      </MotionBox>

      <AnimatePresence>
        {mostrarFormulario && (
          <MotionBox initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} mb={8}>
            <GlassCard gradient="linear(to-br, #7c5cff, #7c5cff)">
              <VStack spacing={5} align="stretch">
                <Heading size="md" color="white">
                  {paraEditar ? "Editar Recorrência" : "Nova Recorrência"}
                </Heading>

                <FormControl>
                  <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Descrição</FormLabel>
                  <Input
                    placeholder="Ex: Aluguel, Netflix, Salário..."
                    name="descricao"
                    value={form.descricao}
                    onChange={handleChange}
                    color="white"
                    bg="rgba(255, 255, 255, 0.1)"
                    border="1px solid"
                    borderColor="whiteAlpha.300"
                    size="lg"
                    borderRadius="xl"
                  />
                </FormControl>

                <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
                  <FormControl>
                    <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Valor</FormLabel>
                    <InputGroup size="lg">
                      <InputLeftElement pointerEvents="none" color="whiteAlpha.700">R$</InputLeftElement>
                      <Input
                        placeholder="0,00"
                        name="valor"
                        value={formatInputCurrency(form.valor)}
                        onChange={handleChange}
                        color="white"
                        bg="rgba(255, 255, 255, 0.1)"
                        border="1px solid"
                        borderColor="whiteAlpha.300"
                        borderRadius="xl"
                        pl={12}
                      />
                    </InputGroup>
                  </FormControl>

                  <FormControl>
                    <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Dia do Vencimento</FormLabel>
                    <NumberInput min={1} max={28} value={form.diaVencimento} onChange={(v) => setForm({ ...form, diaVencimento: v })}>
                      <NumberInputField color="white" bg="rgba(255, 255, 255, 0.1)" border="1px solid" borderColor="whiteAlpha.300" borderRadius="xl" size="lg" />
                    </NumberInput>
                  </FormControl>
                </SimpleGrid>

                <FormControl>
                  <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Tipo</FormLabel>
                  <Select
                    name="tipoTransacao"
                    value={form.tipoTransacao}
                    onChange={handleChange}
                    color="white"
                    bg="rgba(255, 255, 255, 0.1)"
                    border="1px solid"
                    borderColor="whiteAlpha.300"
                    size="lg"
                    borderRadius="xl"
                  >
                    <option value="saida" style={{ backgroundColor: "#191919" }}>Saída</option>
                    <option value="entrada" style={{ backgroundColor: "#191919" }}>Entrada</option>
                  </Select>
                </FormControl>

                                {form.tipoTransacao === "saida" && (
                  <FormControl>
                    <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Categoria de Gasto</FormLabel>
                    <Select
                      name="categoriaSaida"
                      value={form.categoriaSaida}
                      onChange={handleChange}
                      color="white"
                      bg="rgba(255, 255, 255, 0.1)"
                      border="1px solid"
                      borderColor="whiteAlpha.300"
                      size="lg"
                      borderRadius="xl"
                    >
                      {Object.entries(categoriasSaida).map(([key, cfg]) => (
                        <option key={key} value={key} style={{ backgroundColor: "#191919" }}>
                          {cfg.label}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                )}
                  <FormControl>
                    <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">Categoria da Saída</FormLabel>
                    <Select
                      name="tipoSaida"
                      value={form.tipoSaida}
                      onChange={handleChange}
                      color="white"
                      bg="rgba(255, 255, 255, 0.1)"
                      border="1px solid"
                      borderColor="whiteAlpha.300"
                      size="lg"
                      borderRadius="xl"
                    >
                      <option value="fixa" style={{ backgroundColor: "#191919" }}>Fixa</option>
                      <option value="variável" style={{ backgroundColor: "#191919" }}>Variável</option>
                    </Select>
                  </FormControl>
                ) : (
                  <Flex p={4} bg="rgba(255, 255, 255, 0.1)" borderRadius="xl" align="center" justify="space-between">
                    <Text color="white" fontWeight="semibold">É salário?</Text>
                    <Switch
                      size="lg"
                      colorScheme="purple"
                      isChecked={form.salario}
                      onChange={(e) => setForm({ ...form, salario: e.target.checked })}
                    />
                  </Flex>
                )}

                <Button
                  onClick={salvar}
                  size="lg"
                  bg="white"
                  color="#7c5cff"
                  _hover={{ transform: "translateY(-2px)", boxShadow: "xl" }}
                  transition="all 0.3s"
                  borderRadius="xl"
                  fontWeight="bold"
                >
                  {paraEditar ? "Salvar Alterações" : "Criar Recorrência"}
                </Button>
              </VStack>
            </GlassCard>
          </MotionBox>
        )}
      </AnimatePresence>

      <VStack spacing={4} align="stretch">
        {carregando ? (
          <ListSkeleton count={3} />
        ) : recorrentes.length === 0 ? (
          <GlassCard>
            <VStack py={12} spacing={4}>
              <RepeatIcon boxSize={8} aria-hidden="true" />
              <Heading size="md" color="white">Nenhuma recorrência cadastrada</Heading>
              <Text color="whiteAlpha.700" textAlign="center">
                Cadastre contas fixas (aluguel, assinaturas, salário) para que sejam lançadas automaticamente todo mês
              </Text>
            </VStack>
          </GlassCard>
        ) : (
          recorrentes.map((r) => (
            <GlassCard key={r.id} gradient={r.tipoTransacao === "entrada" ? "linear(to-r, #2fbf71, #2fbf71)" : "linear(to-r, #7c5cff, #7c5cff)"}>
              <Flex justify="space-between" align="center" flexWrap="wrap" gap={4}>
                <HStack spacing={4} flex={1}>
                  <Flex
                    w={12} h={12}
                    bgGradient={r.tipoTransacao === "entrada" ? "linear(to-br, #2fbf71, #2fbf71)" : "linear(to-br, #7c5cff, #7c5cff)"}
                    borderRadius="xl" align="center" justify="center" fontSize="2xl" flexShrink={0}
                    opacity={r.ativa ? 1 : 0.4}
                  >
                    {r.tipoTransacao === "entrada" ? <ArrowUpIcon boxSize={6} color="white" aria-hidden="true" /> : <ArrowDownIcon boxSize={6} color="white" aria-hidden="true" />}
                  </Flex>
                  <VStack align="start" spacing={1}>
                    <Text color="white" fontWeight="bold" fontSize="lg" opacity={r.ativa ? 1 : 0.5}>
                      {r.descricao}
                    </Text>
                    <HStack spacing={2}>
                      <Text fontSize="sm" color="whiteAlpha.700">Todo dia {r.diaVencimento}</Text>
                      {!r.ativa && <Badge colorScheme="gray" fontSize="xs">Pausada</Badge>}
                    </HStack>
                  </VStack>
                </HStack>

                <HStack spacing={3}>
                  <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="black" color={r.tipoTransacao === "entrada" ? "#2fbf71" : "#7c5cff"} opacity={r.ativa ? 1 : 0.5}>
                    {r.tipoTransacao === "entrada" ? "+" : "-"} {formatCurrency(r.valor)}
                  </Text>
                  <Switch isChecked={r.ativa} onChange={() => alternarAtiva(r)} colorScheme="purple" size="lg" />
                  <IconButton size="sm" variant="ghost" color="gray.200" _hover={{ bg: "whiteAlpha.200" }} icon={<EditIcon boxSize={5} />} aria-label="Editar recorrência" onClick={() => iniciarEdicao(r)} borderRadius="lg" />
                  <IconButton size="sm" variant="ghost" color="red.300" _hover={{ bg: "whiteAlpha.200" }} icon={<DeleteIcon boxSize={5} />} aria-label="Excluir recorrência" onClick={() => confirmarExclusao(r.id)} borderRadius="lg" />
                </HStack>
              </Flex>
            </GlassCard>
          ))
        )}
      </VStack>

      <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose} isCentered>
        <AlertDialogOverlay backdropFilter="blur(10px)">
          <AlertDialogContent bg="rgba(26, 32, 44, 0.95)" backdropFilter="blur(20px)" border="1px solid" borderColor="whiteAlpha.200" borderRadius="2xl" mx={4}>
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="white">Confirmar Exclusão</AlertDialogHeader>
            <AlertDialogBody color="whiteAlpha.800">
              Tem certeza que deseja excluir esta recorrência? Transações já lançadas não serão apagadas.
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose} borderRadius="xl">Cancelar</Button>
              <Button bgGradient="linear(to-r, #7c5cff, #7c5cff)" color="white" onClick={excluir} ml={3} borderRadius="xl">Excluir</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}

export default Recorrentes;