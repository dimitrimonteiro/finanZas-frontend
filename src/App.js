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
  Icon,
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
import {
  HamburgerIcon, ChevronDownIcon, ViewIcon, ArrowUpIcon, ArrowDownIcon,
  StarIcon, TimeIcon, RepeatIcon, CheckCircleIcon, SettingsIcon,
} from '@chakra-ui/icons';
import { motion } from 'framer-motion';

import ProtectedRoutes from './ProtectedRoutes';
import NotificationBell from './components/NotificationBell';
import AcordandoServidor from './components/AcordandoServidor';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { PlanoProvider, usePlano } from './auth/PlanoContext';
import { RotaPro } from './components/ProGate';
import { WHATSAPP_URL } from './config';
import { DESTINO_POS_LOGOUT, destinoPosLogin } from './utils/rotas';

// Code splitting por rota: gráficos (Recharts) e PDF (jsPDF/html2canvas)
// só baixam quando a página é aberta, não na tela de login.
const Landing = lazy(() => import('./pages/Landing'));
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
const Cartoes = lazy(() => import('./pages/Cartoes'));
const Assinatura = lazy(() => import('./pages/Assinatura'));
const Legal = lazy(() => import('./pages/Legal'));

const MotionBox = motion(Box);
const MotionFlex = motion(Flex);

// Ícone de cartão de crédito (contorno), distinto do check de Orçamentos.
const CartaoIcon = (props) => (
  <Icon viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </Icon>
);

const menuItems = [
  { name: 'Dashboard', path: '/dashboard', Icon: ViewIcon },
  { name: 'Entradas', path: '/entradas', Icon: ArrowUpIcon },
  { name: 'Saídas', path: '/saidas', Icon: ArrowDownIcon },
  { name: 'Metas', path: '/metas', Icon: StarIcon },
  { name: 'Relatórios', path: '/relatorios', Icon: TimeIcon },
  { name: 'Recorrências', path: '/recorrentes', Icon: RepeatIcon },
  { name: 'Orçamentos', path: '/orcamentos', Icon: CheckCircleIcon },
  { name: 'Cartões', path: '/cartoes', Icon: CartaoIcon },
];

const configItem = { name: 'Configurações', path: '/configuracoes', Icon: SettingsIcon };
const assinaturaItem = { name: 'Assinatura', path: '/assinatura', Icon: StarIcon };

function RotaPublica({ children }) {
  const { currentUser } = useAuth();
  const location = useLocation();
  return currentUser ? <Navigate to={destinoPosLogin(location.state, location.search)} replace /> : children;
}

// Rota desconhecida: logado volta ao dashboard; deslogado vai para o
// login (sem guardar o endereço inválido para retorno pós-login).
function RotaDesconhecida() {
  const { currentUser } = useAuth();
  return <Navigate to={currentUser ? '/dashboard' : '/login'} replace />;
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
  const { pro } = usePlano();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: 'Até logo!',
        description: 'Logout realizado com sucesso.',
        status: 'info',
        duration: 3000,
        isClosable: true,
        position: 'bottom-right',
      });
      navigate(DESTINO_POS_LOGOUT, { replace: true });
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
    || (location.pathname === configItem.path ? configItem
      : location.pathname === assinaturaItem.path ? assinaturaItem : undefined);

  return (
    <MotionBox
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Flex
        as="nav"
        bg="rgba(11, 11, 15, 0.92)"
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
        <Link to={currentUser ? "/dashboard" : "/"} aria-label="FinanZas — início">
          <MotionBox
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Text
              fontSize={{ base: "2xl", md: "3xl" }}
              fontWeight="black"
              color="white"
              letterSpacing="tight"
            >
              FinanZas
            </Text>
          </MotionBox>
        </Link>

        {currentUser && isDesktop ? (
          <>
          <HStack as="ul" spacing={1} flex="1" justify="center" listStyleType="none">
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
                  fontWeight={location.pathname === item.path ? 'semibold' : 'medium'}
                  fontSize="sm"
                  letterSpacing="wide"
                  bg={location.pathname === item.path ? 'whiteAlpha.200' : 'transparent'}
                  _hover={{ bg: 'whiteAlpha.150' }}
                  transition="all 0.3s"
                  leftIcon={<item.Icon boxSize={4} aria-hidden="true" />}
                  borderRadius="xl"
                  px={3}
                >
                  {item.name}
                </Button>
              </MotionBox>
            ))}
          </HStack>
          <HStack spacing={2}>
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
                  bg="linear-gradient(135deg, #7c5cff 0%, #7c5cff 100%)"
                />
              </MenuButton>
              <MenuList bg="#2D2D2D" borderColor="whiteAlpha.200">
                {pro === false && (
                <MenuItem
                  icon={<StarIcon aria-hidden="true" />}
                  bg="#2D2D2D"
                  _hover={{ bg: 'whiteAlpha.200' }}
                  onClick={() => navigate('/assinatura')}
                >
                  Assinar Pro
                </MenuItem>
                )}
               <MenuItem 
                  icon={<SettingsIcon aria-hidden="true" />}
                  bg="#2D2D2D" 
                  _hover={{ bg: 'whiteAlpha.200' }}
                  onClick={() => navigate('/configuracoes')}
                >
                  Configurações
                </MenuItem>
                <MenuItem 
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
          </>
        ) : currentUser ? (
          <>
            <HStack>
              <Badge
                bg="whiteAlpha.200"
                color="white"
                px={3}
                py={1}
                borderRadius="full"
                fontSize="xs"
                display={{ base: 'none', sm: 'block' }}
              >
                {currentPath?.name}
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
              <DrawerContent w="min(85vw, 320px)" maxW="320px" style={{paddingTop:"env(safe-area-inset-top)",paddingBottom:"env(safe-area-inset-bottom)"}} bg="#111116" 
                color="white"
                borderLeft="1px solid"
                borderColor="whiteAlpha.200"
              >
                <DrawerCloseButton size="lg" />
                <DrawerBody>
                  <VStack spacing={1} mt={10} align="stretch" textAlign="left">
<VStack spacing={1} pb={3} mb={2} align="stretch" borderBottom="1px solid" borderColor="whiteAlpha.200">
                      <Avatar
                        size="md"
                        name={currentUser?.email}
                        bg="linear-gradient(135deg, #7c5cff 0%, #7c5cff 100%)"
                      />
                      <Text fontSize="sm" color="whiteAlpha.700">
                        {currentUser?.email}
                      </Text>
                      <Button
                        size="sm"
                        variant="ghost"
                        color="whiteAlpha.700"
                        leftIcon={<SettingsIcon aria-hidden="true" />}
                        onClick={() => { navigate('/configuracoes'); onClose(); }}
                        _hover={{ bg: 'whiteAlpha.200' }}
                      >
                        Configurações
                      </Button>
                      {pro === false && (
                      <Button
                        size="sm"
                        variant="ghost"
                        color="whiteAlpha.700"
                        leftIcon={<StarIcon aria-hidden="true" />}
                        onClick={() => { navigate('/assinatura'); onClose(); }}
                        _hover={{ bg: 'whiteAlpha.200' }}
                      >
                        Assinar Pro
                      </Button>
                      )}
                    </VStack>

                    {menuItems.map((item) => (
                      <MotionBox
                        key={item.name}
                        w="100%"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <Button
                          as={Link}
                          to={item.path}
                          variant="ghost"
                          justifyContent="flex-start"
                          color={location.pathname === item.path ? 'white' : 'whiteAlpha.700'}
                          fontWeight={location.pathname === item.path ? 'semibold' : 'medium'}
                  fontSize="sm"
                  letterSpacing="wide"
                          bg={location.pathname === item.path ? 'whiteAlpha.200' : 'transparent'}
                          _hover={{ bg: 'whiteAlpha.150' }}
                          onClick={onClose}
                          w="100%"
                          h="52px"
                          borderRadius="xl"
                          leftIcon={<item.Icon boxSize={5} aria-hidden="true" />}
                          size="lg"
                        >
                          {item.name}
                        </Button>
                      </MotionBox>
                    ))}

                    <MotionBox w="100%" mt={2}
                      whileHover={{ scale: 1.02 }}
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
                        h="52px"
                        borderRadius="xl"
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

function Shell() {
  const location = useLocation();
  const { currentUser } = useAuth();
  const landing = location.pathname === '/' && !currentUser;
  const auth = ['/login', '/cadastro', '/esqueci-senha'].includes(location.pathname);

  return (
    <Box minHeight="100dvh" bg={landing ? '#fafafa' : '#0b0b0f'} position="relative">
      {!landing && !auth && <Navigation />}
      <MotionFlex
        justify="center"
        align={landing ? 'stretch' : 'center'}
        px={landing || auth ? 0 : { base: 4, md: 8 }}
        py={landing || auth ? 0 : 8}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <Suspense fallback={carregandoPagina}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<RotaPublica><LoginPage /></RotaPublica>} />
            <Route path="/cadastro" element={<RotaPublica><CadastroPage /></RotaPublica>} />
            <Route path="/esqueci-senha" element={<RotaPublica><EsqueciSenhaPage /></RotaPublica>} />
            <Route path="/termos" element={<Legal tipo="termos" />} />
            <Route path="/privacidade" element={<Legal tipo="privacidade" />} />
            <Route element={<ProtectedRoutes />}>
              <Route path="/dashboard" element={<Home />} />
              {/* Alias antigo/intuitivo do dashboard */}
              <Route path="/home" element={<Navigate to="/dashboard" replace />} />
              <Route path="/entradas" element={<Entradas />} />
              <Route path="/saidas" element={<Saidas />} />
              <Route path="/metas" element={<Metas />} />
              <Route path="/recorrentes" element={<Recorrentes />} />
              <Route path="/orcamentos" element={<Orcamentos />} />
              <Route path="/cartoes" element={<RotaPro recurso="Cartões"><Cartoes /></RotaPro>} />
              <Route path="/relatorios" element={<Relatorios />} />
              <Route path="/configuracoes" element={<Configuracoes />} />
              <Route path="/assinatura" element={<Assinatura />} />
            </Route>
            <Route path="*" element={<RotaDesconhecida />} />
          </Routes>
        </Suspense>
      </MotionFlex>

      {WHATSAPP_URL && !landing && (
        <MotionBox
          position="fixed"
          bottom={{ base: '20px', md: '40px' }}
          right={{ base: '20px', md: '40px' }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Abrir o bot do FinanZas no WhatsApp"
          >
            <Flex
              w={{ base: '50px', md: '56px' }}
              h={{ base: '50px', md: '56px' }}
              bg="#1fa855"
              borderRadius="full"
              align="center"
              justify="center"
              boxShadow="0 8px 24px rgba(0,0,0,0.35)"
              transition="all 0.2s"
            >
              <Text fontSize={{ base: '24px', md: '28px' }} color="white">
                <i className="fab fa-whatsapp" aria-hidden="true"></i>
              </Text>
            </Flex>
          </a>
        </MotionBox>
      )}
    </Box>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <PlanoProvider>
          <Shell />
          <AcordandoServidor />
        </PlanoProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;