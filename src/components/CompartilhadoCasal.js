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
  Select,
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
  convitePendente,
  emailValido,
  mensagemErroCompartilhado,
  normalizarCodigo,
  normalizarConvite,
  normalizarConvites,
  normalizarEspaco,
  normalizarEspacos,
  normalizarMembros,
} from "../utils/compartilhado";

// Seção "Finanças do casal" das Configurações, sobre o contrato real:
// GET/POST /espacos, GET /espacos/{id}/membros,
// DELETE /espacos/{id}/membros/{userId}, POST /espacos/{id}/sair,
// POST/GET /espacos/{id}/convites, DELETE /espacos/{id}/convites/{id},
// GET /espacos/convites/pendentes e
// POST /espacos/convites/aceitar { codigo } | { conviteId }.
// Só o DONO convida, lista/revoga convites e remove membros.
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
  const [espacos, setEspacos] = useState([]);
  const [espacoId, setEspacoId] = useState(null);
  const [membros, setMembros] = useState([]);
  const [convites, setConvites] = useState([]); // convites que eu criei (só dono lista)
  const [pendentesParaMim, setPendentesParaMim] = useState([]);
  const [nomeEspaco, setNomeEspaco] = useState("");
  const [emailConvite, setEmailConvite] = useState("");
  const [codigoAceitar, setCodigoAceitar] = useState("");
  const [ultimoConvite, setUltimoConvite] = useState(null);
  const [acao, setAcao] = useState(null);
  const { onCopy, hasCopied, setValue } = useClipboard("");

  const espaco = espacos.find((e) => e.id === espacoId) || null;
  const souDono = !!espaco?.dono;

  useEffect(() => {
    setValue(ultimoConvite?.codigo || "");
  }, [ultimoConvite, setValue]);

  const carregar = useCallback(
    async (idPreferido) => {
      const [espacosRes, pendentesRes] = await Promise.all([
        axios.get(`${API_URL}/espacos`),
        axios.get(`${API_URL}/espacos/convites/pendentes`),
      ]);
      const lista = normalizarEspacos(espacosRes.data);
      setEspacos(lista);
      setPendentesParaMim(normalizarConvites(pendentesRes.data).filter(convitePendente));
      const escolhido =
        lista.find((e) => e.id === idPreferido) || lista[0] || null;
      setEspacoId(escolhido?.id ?? null);
      if (!escolhido) {
        setMembros([]);
        setConvites([]);
        return;
      }
      const membrosRes = await axios.get(`${API_URL}/espacos/${escolhido.id}/membros`);
      setMembros(normalizarMembros(membrosRes.data));
      if (escolhido.dono) {
        const convitesRes = await axios.get(`${API_URL}/espacos/${escolhido.id}/convites`);
        setConvites(normalizarConvites(convitesRes.data).filter(convitePendente));
      } else {
        setConvites([]);
      }
    },
    []
  );

  const recarregar = useCallback(
    async (idPreferido) => {
      try {
        await carregar(idPreferido ?? espacoId);
        setErroCarregar(null);
      } catch (error) {
        console.error("Erro ao buscar espaços compartilhados:", error);
        setErroCarregar(
          mensagemErroCompartilhado(error, "Não consegui verificar o compartilhamento agora.")
        );
      } finally {
        setCarregando(false);
      }
    },
    [carregar, espacoId]
  );

  useEffect(() => {
    recarregar(null);
    // Só na montagem; trocas de espaço passam por selecionarEspaco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selecionarEspaco = async (id) => {
    const numero = Number(id);
    setEspacoId(numero);
    setUltimoConvite(null);
    setCarregando(true);
    await recarregar(numero);
  };

  const avisarErro = (error, fallback) =>
    toast({
      title: "Não foi possível concluir",
      description: mensagemErroCompartilhado(error, fallback),
      status: "error",
      duration: 5000,
      isClosable: true,
      position: "bottom-right",
    });

  const sucesso = (title, description) =>
    toast({ title, description, status: "success", duration: 5000, isClosable: true, position: "bottom-right" });

  const criarEspaco = async () => {
    const nome = nomeEspaco.trim();
    if (!nome) {
      toast({
        title: "Dê um nome ao espaço",
        description: "Ex.: Casal, Família, Casa.",
        status: "warning",
        duration: 4000,
        isClosable: true,
        position: "bottom-right",
      });
      return;
    }
    setAcao("criar");
    try {
      const { data } = await axios.post(`${API_URL}/espacos`, { nome });
      const criado = normalizarEspaco(data);
      setNomeEspaco("");
      sucesso("Espaço criado", "Agora convide a outra pessoa por e-mail ou com um código.");
      await recarregar(criado?.id ?? null);
    } catch (error) {
      console.error("Erro ao criar espaço:", error);
      avisarErro(error, "Não consegui criar o espaço agora.");
    } finally {
      setAcao(null);
    }
  };

  const convidar = async (comEmail) => {
    if (!espaco) return;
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
        `${API_URL}/espacos/${espaco.id}/convites`,
        comEmail ? { email } : {}
      );
      const convite = normalizarConvite(data);
      setUltimoConvite(convite);
      setEmailConvite("");
      sucesso(
        comEmail ? "Convite criado" : "Código gerado",
        convite?.codigo
          ? "Compartilhe o código com a outra pessoa para ela aceitar aqui nas Configurações."
          : "A outra pessoa aceita o convite nas Configurações dela."
      );
      await recarregar(espaco.id);
    } catch (error) {
      console.error("Erro ao convidar:", error);
      avisarErro(error, "Não consegui criar o convite agora.");
    } finally {
      setAcao(null);
    }
  };

  const aceitar = async (payload, rotuloAcao) => {
    setAcao(rotuloAcao);
    try {
      const { data } = await axios.post(`${API_URL}/espacos/convites/aceitar`, payload);
      const aceito = normalizarEspaco(data);
      setCodigoAceitar("");
      sucesso(
        "Vocês estão compartilhando",
        "Marque um registro como compartilhado para ele aparecer para os dois."
      );
      await recarregar(aceito?.id ?? null);
    } catch (error) {
      console.error("Erro ao aceitar convite:", error);
      avisarErro(error, "Não consegui aceitar esse convite. Confira se ele ainda é válido.");
    } finally {
      setAcao(null);
    }
  };

  const aceitarCodigo = async () => {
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
    await aceitar({ codigo }, "aceitar");
  };

  const removerMembro = async (membro) => {
    if (!espaco || !membro.userId) return;
    const rotulo = membro.nome || membro.email || "esta pessoa";
    if (!window.confirm(`Remover ${rotulo} de "${espaco.nome}"? Os registros compartilhados deixam de aparecer para ela.`)) return;
    setAcao(`membro-${membro.userId}`);
    try {
      await axios.delete(
        `${API_URL}/espacos/${espaco.id}/membros/${encodeURIComponent(membro.userId)}`
      );
      toast({ title: "Pessoa removida", status: "info", duration: 4000, isClosable: true, position: "bottom-right" });
      await recarregar(espaco.id);
    } catch (error) {
      console.error("Erro ao remover membro:", error);
      avisarErro(error, "Não consegui remover essa pessoa agora.");
    } finally {
      setAcao(null);
    }
  };

  const sair = async () => {
    if (!espaco) return;
    const outros = membros.filter((m) => !m.voce).length;
    const texto = !souDono
      ? `Sair de "${espaco.nome}"? Os registros compartilhados deixam de aparecer para você.`
      : outros > 0
        ? `Você é o dono de "${espaco.nome}". Ao sair, a posse passa para a pessoa mais antiga do espaço. Continuar?`
        : `Você está sozinho em "${espaco.nome}". Ao sair, o espaço é apagado e os registros dele voltam a ser pessoais. Continuar?`;
    if (!window.confirm(texto)) return;
    setAcao("sair");
    try {
      await axios.post(`${API_URL}/espacos/${espaco.id}/sair`);
      setUltimoConvite(null);
      toast({ title: "Você saiu do espaço", status: "info", duration: 4000, isClosable: true, position: "bottom-right" });
      await recarregar(null);
    } catch (error) {
      console.error("Erro ao sair do espaço:", error);
      avisarErro(error, "Não consegui sair do espaço agora.");
    } finally {
      setAcao(null);
    }
  };

  const cancelarConvite = async (convite) => {
    if (!espaco || !convite.id) return;
    setAcao(`convite-${convite.id}`);
    try {
      await axios.delete(`${API_URL}/espacos/${espaco.id}/convites/${convite.id}`);
      if (ultimoConvite?.id === convite.id) setUltimoConvite(null);
      toast({ title: "Convite cancelado", status: "info", duration: 3000, isClosable: true, position: "bottom-right" });
      await recarregar(espaco.id);
    } catch (error) {
      console.error("Erro ao cancelar convite:", error);
      avisarErro(error, "Não consegui cancelar esse convite agora.");
    } finally {
      setAcao(null);
    }
  };

  const ocupado = acao !== null;

  return (
    <VStack align="stretch" spacing={4}>
      <HStack justify="space-between" flexWrap="wrap" gap={2}>
        <HStack>
          <LockIcon boxSize={6} aria-hidden="true" />
          <VStack align="start" spacing={0}>
            <Heading size="md" color="white">Finanças do casal</Heading>
            <Text fontSize="sm" color="whiteAlpha.700">
              Compartilhe só os registros que você marcar. O resto continua privado.
            </Text>
          </VStack>
        </HStack>
        {!carregando && !erroCarregar && (
          <Badge
            bg={espaco ? "#7c5cff" : "whiteAlpha.200"}
            color="white"
            fontSize="xs"
            px={3}
            py={1}
            borderRadius="full"
          >
            {espaco ? (souDono ? "Você é dono" : "Você é membro") : "Não compartilhado"}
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
              onClick={() => { setCarregando(true); recarregar(espacoId); }}>
              Tentar de novo
            </Button>
          </VStack>
        </Alert>
      ) : (
        <>
          {pendentesParaMim.length > 0 && (
            <VStack align="stretch" spacing={2}>
              <Text color="white" fontWeight="semibold" fontSize="sm">
                Convites para você
              </Text>
              {pendentesParaMim.map((convite) => (
                <Flex
                  key={convite.id}
                  align="center"
                  justify="space-between"
                  gap={3}
                  p={3}
                  bg="rgba(124,92,255,0.10)"
                  border="1px solid"
                  borderColor="rgba(124,92,255,0.40)"
                  borderRadius="xl"
                  flexWrap="wrap"
                >
                  <Text color="whiteAlpha.900" fontSize="sm">
                    Entrar em <strong>{convite.espacoNome || "espaço compartilhado"}</strong>
                    {formatarExpiracao(convite.expiraEm)
                      ? ` · válido até ${formatarExpiracao(convite.expiraEm)}`
                      : ""}
                  </Text>
                  <Button
                    size="sm"
                    bg="#7c5cff"
                    color="white"
                    _hover={{ opacity: 0.9 }}
                    borderRadius="lg"
                    isLoading={acao === `aceitar-${convite.id}`}
                    loadingText="Aceitando..."
                    isDisabled={ocupado}
                    onClick={() => aceitar({ conviteId: convite.id }, `aceitar-${convite.id}`)}
                  >
                    Aceitar convite
                  </Button>
                </Flex>
              ))}
            </VStack>
          )}

          {espacos.length > 1 && (
            <Flex align="center" gap={3} flexWrap="wrap">
              <Text color="white" fontWeight="semibold" fontSize="sm">Espaço</Text>
              <Select
                aria-label="Espaço compartilhado"
                value={espacoId ?? ""}
                onChange={(e) => selecionarEspaco(e.target.value)}
                color="white"
                bg="rgba(255,255,255,0.08)"
                borderColor="whiteAlpha.300"
                borderRadius="xl"
                w={{ base: "100%", md: "260px" }}
                sx={{ option: { color: "#111116" } }}
              >
                {espacos.map((e) => (
                  <option key={e.id} value={e.id}>{e.nome}</option>
                ))}
              </Select>
            </Flex>
          )}

          {espaco && (
            <VStack align="stretch" spacing={3}>
              <Text color="white" fontWeight="semibold" fontSize="sm">
                Quem compartilha com você em "{espaco.nome}"
              </Text>
              {membros.length <= 1 ? (
                <Text color="whiteAlpha.700" fontSize="sm">
                  Ninguém ainda. Convide a outra pessoa abaixo.
                </Text>
              ) : null}
              {membros.map((membro) => (
                <Flex
                  key={membro.userId || membro.email}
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
                        {membro.voce ? " (você)" : ""}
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
                    {souDono && !membro.voce && membro.userId && (
                      <Button
                        size="sm"
                        variant="ghost"
                        color="red.300"
                        leftIcon={<DeleteIcon aria-hidden="true" />}
                        _hover={{ bg: "whiteAlpha.200" }}
                        borderRadius="lg"
                        isLoading={acao === `membro-${membro.userId}`}
                        isDisabled={ocupado}
                        onClick={() => removerMembro(membro)}
                      >
                        Remover
                      </Button>
                    )}
                  </HStack>
                </Flex>
              ))}
            </VStack>
          )}

          {espaco && souDono && (
            <VStack align="stretch" spacing={3}>
              <Text color="white" fontWeight="semibold" fontSize="sm">
                Convidar outra pessoa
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
                      Válido até {formatarExpiracao(ultimoConvite.expiraEm)}. O código só aparece agora.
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

              {convites.length > 0 && (
                <VStack align="stretch" spacing={2}>
                  <Text color="whiteAlpha.700" fontSize="xs" fontWeight="semibold">
                    Convites pendentes
                  </Text>
                  {convites.map((convite) => (
                    <Flex
                      key={convite.id}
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
                        {formatarExpiracao(convite.expiraEm)
                          ? ` · até ${formatarExpiracao(convite.expiraEm)}`
                          : ""}
                      </Text>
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
                    </Flex>
                  ))}
                </VStack>
              )}
            </VStack>
          )}

          {espaco && !souDono && (
            <Text color="whiteAlpha.700" fontSize="sm">
              Só quem criou o espaço pode convidar outras pessoas.
            </Text>
          )}

          {!espaco && (
            <VStack align="stretch" spacing={3}>
              <Text color="white" fontWeight="semibold" fontSize="sm">
                Criar um espaço compartilhado
              </Text>
              <Text color="whiteAlpha.700" fontSize="sm">
                Crie o espaço do casal e depois convide a outra pessoa por
                e-mail ou com um código. Você entra como dono.
              </Text>
              <Flex gap={3} flexDirection={{ base: "column", md: "row" }}>
                <Input
                  {...inputProps}
                  placeholder="Nome do espaço (ex.: Casal)"
                  aria-label="Nome do espaço compartilhado"
                  maxLength={80}
                  value={nomeEspaco}
                  onChange={(e) => setNomeEspaco(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") criarEspaco(); }}
                />
                <Button
                  size="lg"
                  bg="#7c5cff"
                  color="white"
                  _hover={{ opacity: 0.9 }}
                  borderRadius="xl"
                  px={6}
                  flexShrink={0}
                  isLoading={acao === "criar"}
                  loadingText="Criando..."
                  isDisabled={ocupado}
                  onClick={criarEspaco}
                >
                  Criar espaço
                </Button>
              </Flex>
            </VStack>
          )}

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
                onKeyDown={(e) => { if (e.key === "Enter") aceitarCodigo(); }}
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
                onClick={aceitarCodigo}
              >
                Aceitar convite
              </Button>
            </Flex>
          </VStack>

          {espaco && (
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
              Sair do espaço
            </Button>
          )}

          <Text color="whiteAlpha.600" fontSize="xs">
            No dashboard, nas entradas, saídas, metas e relatórios você
            alterna entre Pessoal, Compartilhado e Tudo. Registros pessoais
            nunca aparecem para a outra pessoa.
          </Text>
        </>
      )}
    </VStack>
  );
}

export default CompartilhadoCasal;
