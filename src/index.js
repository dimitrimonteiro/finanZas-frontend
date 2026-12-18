import React from 'react';
import ReactDOM from 'react-dom/client';
import { ChakraProvider, ColorModeScript, extendTheme } from '@chakra-ui/react';
import App from './App';
import './App.css';

// A UI é desenhada escura (gradientes + texto branco em todas as telas).
// Fixar o color mode em dark faz as superfícies padrão do Chakra (modais,
// menus, popovers) combinarem com o restante em vez de abrirem brancas.
// Design system minimalista: neutros (quase-branco/quase-preto) + um único
// acento violeta tirado da logo. Verde/vermelho ficam só como semântica
// (entrada/saída, sucesso/erro), nunca como decoração.
const theme = extendTheme({
  config: { initialColorMode: 'dark', useSystemColorMode: false },
  colors: {
    brand: {
      50: '#f1edff', 100: '#ddd2ff', 200: '#b9a5ff', 300: '#a78bfa',
      400: '#8b6cff', 500: '#7c5cff', 600: '#6d4bd8', 700: '#5d3fc4',
      800: '#4a32a0', 900: '#37257a',
    },
    ink: { 900: '#0b0b0f', 800: '#111116', 700: '#17171c' },
  },
  // Tipografia: stack do sistema (zero download, render imediato) com
  // escala e pesos coerentes. Números tabulares para valores em dinheiro
  // alinharem em colunas e não "dançarem" ao atualizar.
  fonts: {
    heading: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    body: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
  fontSizes: {
    xs: '0.75rem', sm: '0.875rem', md: '1rem', lg: '1.125rem',
    xl: '1.25rem', '2xl': '1.5rem', '3xl': '1.875rem', '4xl': '2.25rem',
    '5xl': '3rem', '6xl': '3.75rem',
  },
  fontWeights: { normal: 400, medium: 500, semibold: 600, bold: 700, black: 800 },
  lineHeights: { normal: 'normal', none: 1, shorter: 1.25, short: 1.375, base: 1.5, tall: 1.625 },
  letterSpacings: { tighter: '-0.03em', tight: '-0.02em', normal: '0', wide: '0.01em', wider: '0.04em' },
  components: {
    Heading: { baseStyle: { fontWeight: 'bold', letterSpacing: 'tight', lineHeight: 'shorter' } },
    Button: { baseStyle: { fontWeight: 'semibold', letterSpacing: 'wide' } },
    MenuItem: { baseStyle: { fontSize: 'sm', fontWeight: 'medium' } },
  },
  radii: { xl: '0.75rem', '2xl': '1rem', '3xl': '1.5rem' },
  shadows: { outline: '0 0 0 3px rgba(124, 92, 255, 0.45)' },
  styles: {
    global: {
      body: { bg: '#0b0b0f', color: '#f5f5f7', fontSize: 'md', lineHeight: 'base', fontVariantNumeric: 'tabular-nums', WebkitFontSmoothing: 'antialiased', textRendering: 'optimizeLegibility' },
    },
  },
});

// Migração única: quem tinha ligado o antigo "modo claro" (quebrado — a UI
// é escura) voltaria preso nele sem o interruptor; volta para dark.
try {
  if (window.localStorage.getItem('chakra-ui-color-mode') === 'light') {
    window.localStorage.setItem('chakra-ui-color-mode', 'dark');
  }
} catch (e) { /* localStorage indisponível: segue com o padrão dark */ }

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ChakraProvider theme={theme}>
      <ColorModeScript initialColorMode="dark" />
      <App />
    </ChakraProvider>
  </React.StrictMode>
);
