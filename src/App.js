import React, { Suspense, lazy } from 'react';
import {
  Box,
  Flex,
  HStack,
  Button,
  Text,
  VStack,
  IconButton,
  useDisclosure,
  Drawer,
  DrawerBody,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useBreakpointValue,
  useToast,
  Avatar,
  Badge,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Spinner,
  Center,
} from '@chakra-ui/react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Link,
  useNavigate,
  Navigate,
} from 'react-router-dom';
import { HamburgerIcon, ChevronDownIcon } from '@chakra-ui/icons';
import { motion } from 'framer-motion';

import ProtectedRoutes from './ProtectedRoutes';
import NotificationBell from './components/NotificationBell';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { WHATSAPP_URL } from './config';

// Code splitting por rota: gráficos (Recharts) e PDF (jsPDF/html2canvas)
// só baixam quando a página é aberta, não na tela de login.
const Home = lazy(() => import('./pages/Home'));
const Entradas = lazy(() => import('./pages/Entradas'));
const Saidas = lazy(() => import('./pages/Saidas'));
const Relatorios = lazy(() => import('./pages/Relatorios'));
const Configuracoes = lazy(() => import('./pages/Configuracoes'));
const LoginPage = lazy(() => import('./pages/Login'));
const CadastroPage = lazy(() => import('./pages/Cadastro'));
const EsqueciSenhaPage = lazy(() => import('./pages/EsqueciSenha'));
const Metas = lazy(() => import('./pages/Metas'));
const Recorrentes = lazy(() => import('./pages/Recorrentes'));
const Orcamentos = lazy(() => import('./pages/Orcamentos'));

const MotionBox = motion(Box);
const MotionFlex = motion(Flex);

const menuItems = [
  { name: 'Dashboard', path: '/', icon: '📊', gradient: 'linear(to-r, #667eea, #764ba2)' },
  { name: 'Entradas', path: '/entradas', icon: '💰', gradient: 'linear(to-r, #11998e, #38ef7d)' },
  { name: 'Saídas', path: '/saidas', icon: '💸', gradient: 'linear(to-r, #ee0979, #ff6a00)' },
  { name: 'Metas', path: '/metas', icon: '🎯', gradient: 'linear(to-r, #fc4a1a, #f7b733)' },
  { name: 'Relatórios', path: '/relatorios', icon: '📈', gradient: 'linear(to-r, #4facfe, #00f2fe)' },
  { name: 'Recorrências', path: '/recorrentes', icon: '🔁', gradient: 'linear(to-r, #a770ef, #cf8bf3)' },
  { name: 'Orçamentos', path: '/orcamentos', icon: '🧮', gradient: 'linear(to-r, #f7971e, #ffd200)' },
  
];

const configItem = { name: 'Configurações', path: '/configuracoes', icon: '⚙️', gradient: 'linear(to-r, #a8edea, #fed6e3)' };

// Emoji decorativo: leitor de tela não precisa anunciar "gráfico de barras"
// antes de cada item do menu.
const Emoji = ({ children, ...props }) => (
  <Text as="span" aria-hidden="true" {...props}>{children}</Text>
);

// Quem já está logado não precisa ver login/cadastro de novo.
function RotaPublica({ children }) {
  const { currentUser } = useAuth();
  return currentUser ? <Navigate to="/" replace /> : children;
}

function PaginaNaoEncontrada() {
  return (
    <Center minH="60vh" w="100%">
      <VStack spacing={4} textAlign="center" px={4}>
        <Text fontSize="6xl" aria-hidden="true">🧭</Text>
        <Text fontSize="3xl" fontWeight="black" color="white">
          Página não encontrada
        </Text>
        <Text color="whiteAlpha.700">
          O endereço que você abriu não existe no FinanZas.
        </Text>
        <Button
          as={Link}
          to="/"
          bgGradient="linear(to-r, #667eea, #764ba2)"
          color="white"
          _hover={{ opacity: 0.9 }}
          borderRadius="xl"
          size="lg"
        >
          Voltar ao dashboard
        </Button>
      </VStack>
    </Center>
  );
}

const carregandoPagina = (
  <Center minH="60vh" w="100%" role="status" aria-label="Carregando página">
    <Spinner size="xl" color="purple.300" thickness="4px" />
  </Center>
);

function Navigation() {
  const location = useLocation();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const isDesktop = useBreakpointValue({ base: false, lg: true });
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: '👋 Até logo!',
        description: 'Logout realizado com sucesso.',
        status: 'info',
        duration: 3000,
        isClosable: true,
        position: 'top-right',
      });
      navigate('/login');
    } catch (error) {
      toast({
        title: 'Erro ao fazer logout.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

 const currentPath = menuItems.find(item => item.path === location.pathname)
    || (location.pathname === configItem.path ? configItem : undefined);

  return (
    <MotionBox
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Flex
        as="nav"
        bg="rgba(25, 25, 25, 0.8)"
        backdropFilter="blur(20px)"
        borderBottom="1px solid"
        borderColor="whiteAlpha.200"
        px={{ base: 4, md: 8 }}
        py={4}
        justify="space-between"
        align="center"
        color="white"
        position="sticky"
        top={0}
        zIndex={1000}
        boxShadow="0 8px 32px 0 rgba(0, 0, 0, 0.37)"
      >
        {/* Logo com Gradiente */}
        <Link to="/">
          <MotionBox
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Text
              fontSize={{ base: "2xl", md: "3xl" }}
              fontWeight="black"
              bgGradient="linear(to-r, #667eea, #764ba2, #f093fb)"
              bgClip="text"
              letterSpacing="tight"
            >
              FinanZas
            </Text>
          </MotionBox>
        </Link>

        {currentUser && isDesktop ? (
          <HStack spacing={2}>
            {menuItems.map((item) => (
              <MotionBox
                key={item.name}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  as={Link}
                  to={item.path}
                  variant="ghost"
                  size="md"
                  color={location.pathname === item.path ? 'white' : 'whiteAlpha.700'}
                  fontWeight={location.pathname === item.path ? 'bold' : 'normal'}
                  bgGradient={location.pathname === item.path ? item.gradient : 'none'}
                  _hover={{
                    bgGradient: item.gradient,
                    transform: 'translateY(-2px)',
                  }}
                  transition="all 0.3s"
                  leftIcon={<Emoji fontSize="lg">{item.icon}</Emoji>}
                  borderRadius="xl"
                  px={6}
                >
                  {item.name}
                </Button>
              </MotionBox>
            ))}
            
                       <NotificationBell />

            <Menu>
              <MenuButton
                as={Button}
                variant="ghost"
                rightIcon={<ChevronDownIcon />}
                _hover={{ bg: 'whiteAlpha.200' }}
                borderRadius="xl"
              >
                <Avatar
                  size="sm"
                  name={currentUser?.email}
                  bg="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                />
              </MenuButton>
              <MenuList bg="#2D2D2D" borderColor="whiteAlpha.200">
               <MenuItem 
                  icon={<Emoji>⚙️</Emoji>}
                  bg="#2D2D2D" 
                  _hover={{ bg: 'whiteAlpha.200' }}
                  onClick={() => navigate('/configuracoes')}
                >
                  Configurações
                </MenuItem>
                <MenuItem 
                  icon={<Emoji>🚪</Emoji>}
                  bg="#2D2D2D" 
                  _hover={{ bg: 'whiteAlpha.200' }}
                  onClick={handleLogout}
                  color="red.300"
                >
                  Sair
                </MenuItem>
              </MenuList>
            </Menu>
          </HStack>
        ) : currentUser ? (
          <>
            <HStack>
              <Badge
                bgGradient={currentPath?.gradient}
                color="white"
                px={3}
                py={1}
                borderRadius="full"
                fontSize="xs"
                display={{ base: 'none', sm: 'block' }}
              >
                {currentPath?.icon} {currentPath?.name}
              </Badge>
              <NotificationBell />
              <IconButton
                aria-label="Abrir menu"
                icon={<HamburgerIcon />}
                onClick={onOpen}
                variant="ghost"
                color="white"
                size={{ base: "md", md: "lg" }}
                _hover={{ bg: 'whiteAlpha.300' }}
                borderRadius="xl"
              />
            </HStack>
            
            <Drawer isOpen={isOpen} placement="right" onClose={onClose} size="xs">
              <DrawerOverlay backdropFilter="blur(10px)" />
              <DrawerContent 
                bg="linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)" 
                color="white"
                borderLeft="1px solid"
                borderColor="whiteAlpha.200"
              >
                <DrawerCloseButton size="lg" />
                <DrawerBody>
                  <VStack spacing={6} mt={16} align="stretch">
<VStack spacing={3} pb={4} borderBottom="1px solid" borderColor="whiteAlpha.200">
                      <Avatar
                        size="lg"
                        name={currentUser?.email}
                        bg="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                      />
                      <Text fontSize="sm" color="whiteAlpha.700">
                        {currentUser?.email}
                      </Text>
                      <Button
                        size="sm"
                        variant="ghost"
                        color="whiteAlpha.700"
                        leftIcon={<Emoji>⚙️</Emoji>}
                        onClick={() => { navigate('/configuracoes'); onClose(); }}
                        _hover={{ bg: 'whiteAlpha.200' }}
                      >
                        Configurações
                      </Button>
                    </VStack>

                    {menuItems.map((item) => (
                      <MotionBox
                        key={item.name}
                        whileHover={{ x: 5 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <Button
                          as={Link}
                          to={item.path}
                          variant="ghost"
                          justifyContent="flex-start"
                          color={location.pathname === item.path ? 'white' : 'whiteAlpha.700'}
                          fontWeight={location.pathname === item.path ? 'bold' : 'normal'}
                          bgGradient={location.pathname === item.path ? item.gradient : 'none'}
                          _hover={{ bgGradient: item.gradient }}
                          onClick={onClose}
                          w="100%"
                          h="50px"
                          borderRadius="xl"
                          leftIcon={<Emoji fontSize="xl">{item.icon}</Emoji>}
                          size="lg"
                        >
                          {item.name}
                        </Button>
                      </MotionBox>
                    ))}

                    <MotionBox
                      whileHover={{ x: 5 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        variant="ghost"
                        justifyContent="flex-start"
                        colorScheme="red"
                        onClick={() => {
                          handleLogout();
                          onClose();
                        }}
                        w="100%"
                        h="50px"
                        borderRadius="xl"
                        leftIcon={<Emoji fontSize="xl">🚪</Emoji>}
                        size="lg"
                      >
                        Sair
                      </Button>
                    </MotionBox>
                  </VStack>
                </DrawerBody>
              </DrawerContent>
            </Drawer>
          </>
        ) : null}
      </Flex>
    </MotionBox>
  );
}

function App() {
  return (
    <Box 
      minHeight="100vh" 
      bgGradient="linear(to-br, #0f0c29, #302b63, #24243e)"
      position="relative"
      overflow="hidden"
    >
      <Box
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        opacity={0.1}
        bgImage="radial-gradient(circle at 20% 50%, rgba(120, 119, 198, 0.3), transparent 50%), radial-gradient(circle at 80% 80%, rgba(255, 102, 196, 0.3), transparent 50%)"
        animation="pulse 8s ease-in-out infinite"
        pointerEvents="none"
      />

      <Router>
        <AuthProvider>
          <Navigation />
          <MotionFlex 
            justify="center" 
            align="center" 
            px={{ base: 4, md: 8 }} 
            py={8}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Suspense fallback={carregandoPagina}>
            <Routes>
              <Route path="/login" element={<RotaPublica><LoginPage /></RotaPublica>} />
              <Route path="/cadastro" element={<RotaPublica><CadastroPage /></RotaPublica>} />
              <Route path="/esqueci-senha" element={<RotaPublica><EsqueciSenhaPage /></RotaPublica>} />
              <Route element={<ProtectedRoutes />}>
                <Route path="/" element={<Home />} />
                <Route path="/entradas" element={<Entradas />} />
                <Route path="/saidas" element={<Saidas />} />
                <Route path="/metas" element={<Metas />} />
                <Route path="/recorrentes" element={<Recorrentes />} />
                <Route path="/orcamentos" element={<Orcamentos />} />
                <Route path="/relatorios" element={<Relatorios />} />
                <Route path="/configuracoes" element={<Configuracoes />} />
              </Route>
              <Route path="*" element={<PaginaNaoEncontrada />} />
            </Routes>
            </Suspense>
          </MotionFlex>
        </AuthProvider>
      </Router>

      {WHATSAPP_URL && (
      <MotionBox
        position="fixed"
        bottom={{ base: "20px", md: "40px" }}
        right={{ base: "20px", md: "40px" }}
        whileHover={{ scale: 1.1, rotate: 5 }}
        whileTap={{ scale: 0.9 }}
      >
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir o bot do FinanZas no WhatsApp"
        >
          <Flex
            w={{ base: "50px", md: "60px" }}
            h={{ base: "50px", md: "60px" }}
            bg="linear-gradient(135deg, #25d366 0%, #128c7e 100%)"
            borderRadius="full"
            align="center"
            justify="center"
            boxShadow="0 8px 32px rgba(37, 211, 102, 0.4)"
            _hover={{
              boxShadow: "0 12px 48px rgba(37, 211, 102, 0.6)",
            }}
            transition="all 0.3s"
          >
            <Text fontSize={{ base: "25px", md: "30px" }}>
              <i className="fab fa-whatsapp" aria-hidden="true"></i>
            </Text>
          </Flex>
        </a>
      </MotionBox>
      )}

      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 0.1; }
            50% { opacity: 0.2; }
          }
        `}
      </style>
    </Box>
  );
}

export default App;