import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  VStack,
  Text,
  Heading,
  Center,
  Image,
  Link as ChakraLink,
  FormErrorMessage,
  useToast,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../auth/AuthContext';
import { mensagemErroAuth } from '../utils/authErrors';

const MotionBox = motion(Box);

function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erroEmail, setErroEmail] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);
  const toast = useToast();
  const { resetPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || cooldown > 0) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErroEmail('Confira o e-mail digitado — parece incompleto.');
      return;
    }
    setErroEmail('');
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setEnviado(true);
      setCooldown(60);
    } catch (error) {
      // Só e-mail malformado e limite de tentativas viram aviso; qualquer
      // outro resultado mostra a mesma tela de "enviado" para não revelar
      // se o e-mail tem conta.
      if (['auth/invalid-email', 'auth/too-many-requests', 'auth/network-request-failed'].includes(error.code)) {
        toast({
          title: error.code === 'auth/invalid-email' ? 'E-mail inválido' : error.code === 'auth/network-request-failed' ? 'Sem conexão' : 'Muitas tentativas',
          description: mensagemErroAuth(error),
          status: 'warning',
          duration: 4000,
          isClosable: true,
          position: 'top-right',
        });
      } else {
        setEnviado(true);
        setCooldown(60);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Center h="100dvh" w="100%" py={2} overflowY="auto" sx={{ paddingTop: { base: 'max(0.75rem, env(safe-area-inset-top))' }, paddingBottom: { base: 'max(0.75rem, env(safe-area-inset-bottom))' } }}>
      <MotionBox
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        w={{ base: '90%', sm: '400px', md: '450px' }}
      >
        <Box
          bg="rgba(255, 255, 255, 0.05)"
          backdropFilter="blur(20px)"
          borderRadius="3xl"
          border="1px solid"
          borderColor="whiteAlpha.200"
          p={{ base: 4, md: 8 }} sx={{ '@media (max-height: 820px)': { padding: '1.25rem' }, '@media (max-height: 700px)': { padding: '1rem' } }}
          boxShadow="0 8px 32px 0 rgba(0, 0, 0, 0.37)"
        >
          <VStack spacing={{ base: 2, md: 4 }} align="stretch">
            <Center>
              <ChakraLink as={RouterLink} to="/" aria-label="Voltar para a página inicial do FinanZas" cursor="pointer" borderRadius="2xl" _focusVisible={{ outline: '2px solid #7c5cff', outlineOffset: '4px' }}>
              <Image
                src="./finanzas_logo.svg"
                width={{ base: "72px", md: "150px" }} sx={{ '@media (max-height: 820px)': { width: "96px" }, '@media (max-height: 700px)': { width: "64px" } }}
                alt=""
                filter="drop-shadow(0 0 20px rgba(124, 92, 255, 0.5))"
              />
              </ChakraLink>
            </Center>

            <VStack spacing={2}>
              <Heading
                as="h1"
                size={{ base: 'lg', md: 'xl' }}
                textAlign="center"
                bgGradient="linear(to-r, #7c5cff, #7c5cff, #7c5cff)"
                bgClip="text"
                fontWeight="black"
              >
                Esqueceu a senha?
              </Heading>
              <Text color="whiteAlpha.700" textAlign="center" fontSize="sm">
                {enviado
                  ? 'Pronto! Verifique seu e-mail.'
                  : 'Informe seu e-mail e enviaremos um link para criar uma nova senha.'}
              </Text>
            </VStack>

            {enviado ? (
              <VStack spacing={{ base: 2, md: 3 }}>
                <Box p={4} bg="rgba(255, 255, 255, 0.08)" borderRadius="xl">
                  <Text color="whiteAlpha.900" fontSize="sm" textAlign="center">
                    📧 Se existir uma conta com <b>{email}</b>, enviamos um link para redefinir a senha.
                    Confira também a caixa de <b>spam</b>.
                  </Text>
                </Box>
                <Button
                  variant="ghost"
                  color="purple.300"
                  size="sm"
                  isDisabled={cooldown > 0 || loading}
                  isLoading={loading}
                  onClick={() => { setEnviado(false); }}
                  _hover={{ color: 'purple.200' }}
                >
                  {cooldown > 0 ? `Reenviar e-mail em ${cooldown}s` : 'Não chegou? Reenviar e-mail'}
                </Button>
                <Button
                  as={RouterLink}
                  to="/login"
                  size={{ base: 'md', md: 'lg' }}
                  w="100%"
                  bgGradient="linear(to-r, #7c5cff, #7c5cff)"
                  color="white"
                  borderRadius="xl"
                  fontWeight="bold"
                  _hover={{ transform: 'translateY(-2px)' }}
                >
                  Voltar para o login
                </Button>
              </VStack>
            ) : (
              <form onSubmit={handleSubmit}>
                <VStack spacing={{ base: 2, md: 3 }}>
                  <FormControl isRequired isInvalid={!!erroEmail}>
                    <FormLabel color="whiteAlpha.900" fontSize="sm" fontWeight="semibold">
                      Email
                    </FormLabel>
                    <Input
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setErroEmail(''); }}
                      placeholder="seu@email.com"
                      color="white"
                      bg="rgba(255, 255, 255, 0.05)"
                      border="1px solid"
                      borderColor="whiteAlpha.200"
                      _placeholder={{ color: 'whiteAlpha.500' }}
                      _hover={{ borderColor: 'whiteAlpha.400' }}
                      _focus={{ borderColor: 'purple.400', boxShadow: '0 0 0 1px #7c5cff' }}
                      size={{ base: 'md', md: 'lg' }}
                      borderRadius="xl"
                    />
                    {erroEmail && <FormErrorMessage>{erroEmail}</FormErrorMessage>}
                  </FormControl>

                  <Button
                    type="submit"
                    isLoading={loading}
                    loadingText="Enviando…"
                    size={{ base: 'md', md: 'lg' }}
                    w="100%"
                    bgGradient="linear(to-r, #7c5cff, #7c5cff)"
                    color="white"
                    borderRadius="xl"
                    fontWeight="bold"
                    _hover={{ transform: 'translateY(-2px)' }}
                  >
                    Enviar link de recuperação
                  </Button>
                </VStack>
              </form>
            )}

            <Center>
              <ChakraLink
                as={RouterLink}
                to="/login"
                color="purple.300"
                fontSize="sm"
                _hover={{ color: 'purple.200', textDecoration: 'underline' }}
              >
                ← Voltar para o login
              </ChakraLink>
            </Center>
          </VStack>
        </Box>
      </MotionBox>
    </Center>
  );
}

export default EsqueciSenhaPage;