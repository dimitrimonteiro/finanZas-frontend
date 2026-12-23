import React, { useState } from "react";
import {
  Alert, AlertIcon, Box, Button, Heading, HStack, Input, Modal, ModalBody,
  ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay,
  Text, useDisclosure, useToast, VStack,
} from "@chakra-ui/react";
import { DeleteIcon } from "@chakra-ui/icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

/** Zona de perigo (LGPD): exclusão definitiva com confirmação digitada. */
export default function ExcluirConta() {
  const { excluirConta, temSenha } = useAuth();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [confirmacao, setConfirmacao] = useState("");
  const [senha, setSenha] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();
  const podeExcluir = confirmacao === "EXCLUIR" && (!temSenha || senha.length > 0);

  const confirmar = async () => {
    setExcluindo(true);
    try {
      await excluirConta(senha);
      toast({
        title: "Conta excluída",
        description: "Seus dados foram apagados e a assinatura Pro, se existia, foi cancelada.",
        status: "success", duration: 6000, isClosable: true, position: "bottom-right",
      });
      navigate("/", { replace: true });
    } catch (error) {
      toast({
        title: "Não foi possível excluir",
        description:
          error.response?.data?.erro ||
          (error.code === "auth/wrong-password" || error.code === "auth/invalid-credential"
            ? "Senha incorreta."
            : "Tente de novo em instantes. Nada foi apagado."),
        status: "error", duration: 6000, isClosable: true, position: "bottom-right",
      });
      setExcluindo(false);
    }
  };

  return (
    <VStack align="stretch" spacing={4}>
      <HStack>
        <DeleteIcon boxSize={6} aria-hidden="true" color="red.300" />
        <Heading size="md" color="white">Excluir conta</Heading>
      </HStack>
      <Text color="whiteAlpha.800" fontSize="sm">
        Apaga definitivamente sua conta e todos os dados (lançamentos, metas,
        cartões, orçamentos e vínculos). Se você assina o Pro, a assinatura é
        cancelada antes. Não dá para desfazer — exporte seus dados antes, se quiser.
      </Text>
      <Box>
        <Button colorScheme="red" variant="outline" borderRadius="xl" onClick={onOpen}>
          Excluir minha conta
        </Button>
      </Box>
      <Modal isOpen={isOpen} onClose={excluindo ? undefined : onClose} isCentered>
        <ModalOverlay />
        <ModalContent bg="#14141c" color="white" mx={4}>
          <ModalHeader>Excluir conta para sempre?</ModalHeader>
          <ModalCloseButton isDisabled={excluindo} />
          <ModalBody>
            <VStack align="stretch" spacing={4}>
              <Alert status="error" borderRadius="xl" bg="rgba(229,62,62,0.15)" color="white">
                <AlertIcon />
                <Text fontSize="sm">
                  Todos os seus dados serão apagados e a assinatura Pro cancelada.
                  Essa ação não pode ser desfeita.
                </Text>
              </Alert>
              <Box>
                <Text fontSize="sm" mb={2}>Digite <b>EXCLUIR</b> para confirmar:</Text>
                <Input value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)}
                  placeholder="EXCLUIR" autoComplete="off" aria-label="Digite EXCLUIR" />
              </Box>
              {temSenha ? (
                <Box>
                  <Text fontSize="sm" mb={2}>Sua senha atual:</Text>
                  <Input type="password" value={senha} onChange={(e) => setSenha(e.target.value)}
                    autoComplete="current-password" aria-label="Senha atual" />
                </Box>
              ) : (
                <Text fontSize="sm" color="whiteAlpha.700">
                  Ao confirmar, o Google vai pedir para você entrar de novo.
                </Text>
              )}
            </VStack>
          </ModalBody>
          <ModalFooter gap={3}>
            <Button variant="ghost" color="white" onClick={onClose} isDisabled={excluindo}>
              Cancelar
            </Button>
            <Button colorScheme="red" onClick={confirmar} isDisabled={!podeExcluir}
              isLoading={excluindo} loadingText="Excluindo...">
              Excluir para sempre
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </VStack>
  );
}
