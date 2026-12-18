import React from 'react';
import ReactDOM from 'react-dom/client';
import { ChakraProvider, ColorModeScript, extendTheme } from '@chakra-ui/react';
import App from './App';
import './App.css';

// A UI é desenhada escura (gradientes + texto branco em todas as telas).
// Fixar o color mode em dark faz as superfícies padrão do Chakra (modais,
// menus, popovers) combinarem com o restante em vez de abrirem brancas.
const theme = extendTheme({
  config: { initialColorMode: 'dark', useSystemColorMode: false },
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
