import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  AlertIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  Heading,
  HStack,
  Input,
  Skeleton,
  Text,
  VStack,
  useClipboard,
  useToast,
} from "@chakra-ui/react";
import { CopyIcon, DeleteIcon, EmailIcon, LockIcon } from "@chakra-ui/icons";
import axios from "axios";
import { API_URL } from "../config";
import { useAuth } from "../auth/AuthContext";
import {
  codigoValido,
  emailValido,
  mensagemErroCompartilhado,
  normalizarCodigo,
  normalizarConvite,
  normalizarEstadoCompartilhado,
} from "../utils/compartilhado";

// Seção "Finanças do casal" das Configurações.
// Contrato assumido documentado em src/utils/compartilhado.js.
const inputProps = {
  color: "white",
  bg: "rgba(255,255,255,0.08)",
  borderColor: "whiteAlpha.300",
  _placeholder: { color: "whiteAlpha.500" },
  _focus: { borderColor: "#7c5cff", boxShadow: "0 0 0 1px #7c5cff" },
  borderRadius: "xl",
  size: "lg",
};

function formatarExpiracao(expiraEm) {
  if (!expiraEm) return null;
  const data = new Date(expiraEm);
  if (Number.isNaN(data.getTime())) return null;
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function CompartilhadoCasal() {
  const { currentUser } = useAuth();
  const toast = useToast();
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState(null);
  const [estado, setEstado] = useState(() => normalizarEstadoCompartilhado(null));
  const [emailConvite, setEmailConvite] = useState("");
  const [codigoAceitar, setCodigoAceitar] = useState("");
  const [ultimoConvite, setUltimoConvite] = useState(null);
  const [acao, setAcao] = useState(null); // "email" | "codigo" | "aceitar" | "sair" | id do membro/convite
  const { onCopy, hasCopied, setValue } = useClipboard("");

  useEffect(() => {
    setValue(ultimoConvite?.codigo || "");
  }, [ultimoConvite, setValue]);

  const carregar = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_URL}/compartilhado`);
      setEstado(normalizarEstadoCompartilhado(data));
      setErroCarregar(null);
    } catch (error) {
      console.error("Erro ao buscar compartilhamento:", error);
      setErroCarregar(mensagemErroCompartilhado(error, "Não consegui verificar o compartilhamento agora."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const avisarErro = (error, fallback) =>
    toast({
      title: "Não foi possível concluir",
      description: mensagemErroCompartilhado(error, fallback),
      status: "error",
      duration: 5000,
      isClosable: true,
      position: "bottom-right",
    });

  const convidar = async (comEmail) => {
    const email = emailConvite.trim().toLowerCase();
    if (comEmail && !emailValido(email)) {
      toast({
        title: "E-mail inválido",
        description: "Confira o e-mail da pessoa que você quer convidar.",
        status: "warning",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
      return;
    }
    if (comEmail && email === (currentUser?.email || "").toLowerCase()) {
      toast({
        title: "Esse é o seu e-mail",
        description: "Convide a outra pessoa do casal.",
        status: "warning",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
      return;
    }
    setAcao(comEmail ? "email" : "codigo");
    try {
      const { data } = await axios.post(
        `${API_URL}/compartilhado/convites`,
        comEmail ? { email } : {}
      );
      const convite = normalizarConvite(data) || { email: comEmail ? email : null, codigo: null };
      setUltimoConvite(convite);
      setEmailConvite("");
      toast({
        title: comEmail ? "Convite criado" : "Código gerado",
        description: convite.codigo
          ? "Compartilhe o código com a outra pessoa para ela aceitar aqui nas Configurações."
          : "A outra pessoa aceita o convite nas Configurações dela.",
        status: "success",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
      await carregar();
    } catch (error) {
      console.error("Erro ao convidar:", error);
      avisarErro(error, "Não consegui criar o convite agora.");
    } finally {
      setAcao(null);
    }
  };

  const aceitar = async () => {
    const codigo = normalizarCodigo(codigoAceitar);
    if (!codigoValido(codigo)) {
      toast({
        title: "Código inválido",
        description: "Cole o código de convite que você recebeu.",
        status: "warning",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
      return;
    }
    setAcao("aceitar");
    try {
      const { data } = await axios.post(`${API_URL}/compartilhado/aceitar`, { codigo });
      const novoEstado = normalizarEstadoCompartilhado(data);
      if (novoEstado.grupo) {
        setEstado(novoEstado);
      } else {
        await carregar();
      }
      setCodigoAceitar("");
      toast({
        title: "Vocês estão compartilhando",
        description: "Marque um lançamento como compartilhado para ele aparecer para os dois.",
        status: "success",
        duration: 5000,
        isClosable: true,
        position: "bottom-right",
      });
    } catch (error) {
      console.error("Erro ao aceitar convite:", error);
      avisarErro(error, "Não consegui aceitar esse código. Confira se ele ainda é válido.");
    } finally {
      setAcao(null);
    }
  };

  const removerMembro = async (membro) => {
    const rotulo = membro.nome || membro.email || "esta pessoa";
    if (!window.confirm(`Remover ${rotulo} do compartilhamento? Os lançamentos compartilhados dela deixam de aparecer para você.`)) return;
    setAcao(`membro-${membro.usuarioId}`);
    try {
      await axios.delete(
        `${API_URL}/compartilhado/membros/${encodeURIComponent(membro.usuarioId)}`
      );
      toast({ title: "Pessoa removida", status: "info", duration: 4000, isClosable: true, position: "bottom-right" });
      await carregar();
    } catch (error) {
      console.error("Erro ao remover membro:", error);
      avisarErro(error, "Não consegui remover essa pessoa agora.");
    } finally {
      setAcao(null);
    }
  };

  const sair = async () => {
    const texto =
      estado.papel === "dono"
        ? "Você é quem criou o compartilhamento. Ao sair, ele é encerrado para todo mundo. Continuar?"
        : "Sair do compartilhamento? Os lançamentos compartilhados deixam de aparecer para você.";
    if (!window.confirm(texto)) return;
    setAcao("sair");
    try {
      await axios.post(`${API_URL}/compartilhado/sair`);
      setEstado(normalizarEstadoCompartilhado(null));
      setUltimoConvite(null);
      toast({ title: "Você saiu do compartilhamento", status: "info", duration: 4000, isClosable: true, position: "bottom-right" });
      await carregar();
    } catch (error) {
      console.error("Erro ao sair do compartilhamento:", error);
      avisarErro(error, "Não consegui sair do compartilhamento agora.");
    } finally {
      setAcao(null);
    }
  };

  const cancelarConvite = async (convite) => {
    if (!convite.id) return;
    setAcao(`convite-${convite.id}`);
    try {
      await axios.delete(`${API_URL}/compartilhado/convites/${encodeURIComponent(convite.id)}`);
      if (ultimoConvite?.id === convite.id) setUltimoConvite(null);
      toast({ title: "Convite cancelado", status: "info", duration: 3000, isClosable: true, position: "bottom-right" });
      await carregar();
    } catch (error) {
      console.error("Erro ao cancelar convite:", error);
      avisarErro(error, "Não consegui cancelar esse convite agora.");
    } finally {
      setAcao(null);
    }
  };

  const temGrupo = !!estado.grupo;
  const souDono = estado.papel === "dono";
  const podeConvidar = !temGrupo || souDono || estado.papel === null;
  const ocupado = acao !== null;

  return (
    <VStack align="stretch" spacing={4}>
      <HStack justify="space-between" flexWrap="wrap" gap={2}>
        <HStack>
          <LockIcon boxSize={6} aria-hidden="true" />
          <VStack align="start" spacing={0}>
            <Heading size="md" color="white">Finanças do casal</Heading>
            <Text fontSize="sm" color="whiteAlpha.700">
              Compartilhe só os lançamentos que você marcar. O resto continua privado.
            </Text>
          </VStack>
        </HStack>
        {!carregando && !erroCarregar && (
          <Badge
            bg={temGrupo ? "#7c5cff" : "whiteAlpha.200"}
            color="white"
            fontSize="xs"
            px={3}
            py={1}
            borderRadius="full"
          >
            {temGrupo ? (souDono ? "Você é dono" : "Você é membro") : "Não compartilhado"}
          </Badge>
        )}
      </HStack>

      <Divider borderColor="whiteAlpha.300" />

      {carregando ? (
        <VStack align="stretch" spacing={3} aria-label="Carregando compartilhamento">
          <Skeleton height="20px" borderRadius="md" startColor="whiteAlpha.100" endColor="whiteAlpha.300" />
          <Skeleton height="48px" borderRadius="xl" startColor="whiteAlpha.100" endColor="whiteAlpha.300" />
        </VStack>
      ) : erroCarregar ? (
        <Alert status="error" borderRadius="xl" bg="rgba(254, 178, 178, 0.12)" color="white">
          <AlertIcon />
          <VStack align="start" spacing={2}>
            <Text fontSize="sm">{erroCarregar}</Text>
            <Button size="sm" variant="outline" color="white" borderColor="whiteAlpha.400"
              _hover={{ bg: "whiteAlpha.200" }} borderRadius="lg"
              onClick={() => { setCarregando(true); carregar(); }}>
              Tentar de novo
            </Button>
          </VStack>
        </Alert>
      ) : (
        <>
          {temGrupo && (
            <VStack align="stretch" spacing={3}>
              <Text color="white" fontWeight="semibold" fontSize="sm">
                Quem compartilha com você
              </Text>
              {estado.membros.length === 0 ? (
                <Text color="whiteAlpha.700" fontSize="sm">
                  Ninguém ainda. Convide a outra pessoa abaixo.
                </Text>
              ) : (
                estado.membros.map((membro) => {
                  const souEu =
                    (membro.usuarioId && membro.usuarioId === currentUser?.uid) ||
                    (membro.email && membro.email === currentUser?.email);
                  return (
                    <Flex
                      key={membro.usuarioId || membro.email}
                      align="center"
                      justify="space-between"
                      gap={3}
                      p={3}
                      bg="rgba(255,255,255,0.05)"
                      border="1px solid"
                      borderColor="whiteAlpha.100"
                      borderRadius="xl"
                      flexWrap="wrap"
                    >
                      <HStack spacing={3} minW={0}>
                        <Avatar size="sm" name={membro.nome || membro.email} bg="#7c5cff" color="white" />
                        <VStack align="start" spacing={0} minW={0}>
                          <Text color="white" fontWeight="semibold" noOfLines={1}>
                            {membro.nome || membro.email || "Pessoa convidada"}
                            {souEu ? " (você)" : ""}
                          </Text>
                          {membro.nome && membro.email && (
                            <Text color="whiteAlpha.600" fontSize="xs" noOfLines={1}>{membro.email}</Text>
                          )}
                        </VStack>
                      </HStack>
                      <HStack spacing={2}>
                        <Badge
                          bg={membro.papel === "dono" ? "#7c5cff" : "whiteAlpha.200"}
                          color="white"
                          px={2}
                          py={1}
                          borderRadius="md"
                          fontSize="xs"
                        >
                          {membro.papel === "dono" ? "Dono" : "Membro"}
                        </Badge>
                        {souDono && !souEu && membro.usuarioId && (
                          <Button
                            size="sm"
                            variant="ghost"
                            color="red.300"
                            leftIcon={<DeleteIcon aria-hidden="true" />}
                            _hover={{ bg: "whiteAlpha.200" }}
                            borderRadius="lg"
                            isLoading={acao === `membro-${membro.usuarioId}`}
                            isDisabled={ocupado}
                            onClick={() => removerMembro(membro)}
                          >
                            Remover
                          </Button>
                        )}
                      </HStack>
                    </Flex>
                  );
                })
              )}
            </VStack>
          )}

          {podeConvidar ? (
            <VStack align="stretch" spacing={3}>
              <Text color="white" fontWeight="semibold" fontSize="sm">
                {temGrupo ? "Convidar outra pessoa" : "Convidar seu par"}
              </Text>
              <Flex gap={3} flexDirection={{ base: "column", md: "row" }}>
                <Input
                  {...inputProps}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="email@exemplo.com"
                  aria-label="E-mail da pessoa convidada"
                  value={emailConvite}
                  onChange={(e) => setEmailConvite(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") convidar(true); }}
                />
                <Button
                  size="lg"
                  bg="#7c5cff"
                  color="white"
                  _hover={{ opacity: 0.9 }}
                  borderRadius="xl"
                  px={6}
                  flexShrink={0}
                  leftIcon={<EmailIcon aria-hidden="true" />}
                  isLoading={acao === "email"}
                  loadingText="Convidando..."
                  isDisabled={ocupado}
                  onClick={() => convidar(true)}
                >
                  Convidar por e-mail
                </Button>
              </Flex>
              <Button
                variant="outline"
                color="white"
                borderColor="whiteAlpha.400"
                _hover={{ bg: "whiteAlpha.200" }}
                borderRadius="xl"
                isLoading={acao === "codigo"}
                loadingText="Gerando..."
                isDisabled={ocupado}
                onClick={() => convidar(false)}
              >
                Gerar código de convite
              </Button>

              {ultimoConvite?.codigo && (
                <Box p={4} bg="rgba(0,0,0,0.35)" border="1px solid" borderColor="rgba(124,92,255,0.45)" borderRadius="xl" textAlign="center">
                  <Text color="whiteAlpha.800" fontSize="sm" mb={1}>
                    {ultimoConvite.email
                      ? `Convite para ${ultimoConvite.email}. Passe este código para a pessoa aceitar:`
                      : "Passe este código para a outra pessoa aceitar nas Configurações dela:"}
                  </Text>
                  <Text color="white" fontFamily="mono" fontSize="2xl" fontWeight="bold" letterSpacing="widest">
                    {ultimoConvite.codigo}
                  </Text>
                  {formatarExpiracao(ultimoConvite.expiraEm) && (
                    <Text color="whiteAlpha.600" fontSize="xs" mt={1}>
                      Válido até {formatarExpiracao(ultimoConvite.expiraEm)}.
                    </Text>
                  )}
                  <Button
                    mt={3}
                    size="sm"
                    variant="outline"
                    color="white"
                    borderColor="whiteAlpha.400"
                    _hover={{ bg: "whiteAlpha.200" }}
                    borderRadius="lg"
                    leftIcon={<CopyIcon aria-hidden="true" />}
                    onClick={onCopy}
                  >
                    {hasCopied ? "Copiado" : "Copiar código"}
                  </Button>
                </Box>
              )}

              {estado.convites.length > 0 && (
                <VStack align="stretch" spacing={2}>
                  <Text color="whiteAlpha.700" fontSize="xs" fontWeight="semibold">
                    Convites pendentes
                  </Text>
                  {estado.convites.map((convite) => (
                    <Flex
                      key={convite.id || convite.codigo}
                      align="center"
                      justify="space-between"
                      gap={3}
                      p={3}
                      bg="rgba(255,255,255,0.03)"
                      border="1px solid"
                      borderColor="whiteAlpha.100"
                      borderRadius="xl"
                      flexWrap="wrap"
                    >
                      <Text color="whiteAlpha.800" fontSize="sm">
                        {convite.email || "Código sem e-mail"}
                        {convite.codigo ? (
                          <Text as="span" color="white" fontFamily="mono" fontWeight="bold">
                            {" "}· {convite.codigo}
                          </Text>
                        ) : null}
                        {formatarExpiracao(convite.expiraEm)
                          ? ` · até ${formatarExpiracao(convite.expiraEm)}`
                          : ""}
                      </Text>
                      {convite.id && (
                        <Button
                          size="sm"
                          variant="ghost"
                          color="red.300"
                          _hover={{ bg: "whiteAlpha.200" }}
                          borderRadius="lg"
                          isLoading={acao === `convite-${convite.id}`}
                          isDisabled={ocupado}
                          onClick={() => cancelarConvite(convite)}
                        >
                          Cancelar
                        </Button>
                      )}
                    </Flex>
                  ))}
                </VStack>
              )}
            </VStack>
          ) : (
            <Text color="whiteAlpha.700" fontSize="sm">
              Só quem criou o compartilhamento pode convidar outras pessoas.
            </Text>
          )}

          {!temGrupo && (
            <>
              <Divider borderColor="whiteAlpha.200" />
              <VStack align="stretch" spacing={3}>
                <Text color="white" fontWeight="semibold" fontSize="sm">
                  Recebeu um código?
                </Text>
                <Flex gap={3} flexDirection={{ base: "column", md: "row" }}>
                  <Input
                    {...inputProps}
                    placeholder="Cole o código de convite"
                    aria-label="Código de convite recebido"
                    autoCapitalize="characters"
                    autoComplete="off"
                    fontFamily="mono"
                    value={codigoAceitar}
                    onChange={(e) => setCodigoAceitar(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") aceitar(); }}
                  />
                  <Button
                    size="lg"
                    bg="white"
                    color="#14141c"
                    _hover={{ opacity: 0.9 }}
                    borderRadius="xl"
                    px={6}
                    flexShrink={0}
                    isLoading={acao === "aceitar"}
                    loadingText="Aceitando..."
                    isDisabled={ocupado}
                    onClick={aceitar}
                  >
                    Aceitar convite
                  </Button>
                </Flex>
              </VStack>
            </>
          )}

          {temGrupo && (
            <Button
              variant="ghost"
              color="red.300"
              _hover={{ bg: "whiteAlpha.200" }}
              borderRadius="xl"
              alignSelf="flex-start"
              isLoading={acao === "sair"}
              loadingText="Saindo..."
              isDisabled={ocupado}
              onClick={sair}
            >
              {souDono ? "Encerrar compartilhamento" : "Sair do compartilhamento"}
            </Button>
          )}

          <Text color="whiteAlpha.600" fontSize="xs">
            No dashboard e nos relatórios você alterna entre Pessoal,
            Compartilhado e Tudo. Lançamentos sem a marca de compartilhado
            nunca aparecem para a outra pessoa.
          </Text>
        </>
      )}
    </VStack>
  );
}

export default CompartilhadoCasal;
