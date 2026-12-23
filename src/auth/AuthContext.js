import React, { createContext, useContext, useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile, updatePassword, reauthenticateWithCredential, EmailAuthProvider, verifyBeforeUpdateEmail, deleteUser, reauthenticateWithPopup } from 'firebase/auth';
import axios from 'axios';
import { API_URL } from "../config";
import {
  aguardarServidorAcordar,
  ehServidorAcordando,
  podeRepetir,
} from "../utils/servidor";

const firebaseConfig = {
  apiKey: "AIzaSyACJziOGGZFkBEzez29Ye8GIBDle6ONJ3U", 
  authDomain: "usefinanzas.com.br", 
  projectId: "finanzas-b79fb", 
  storageBucket: "finanzas-b79fb.firebasestorage.app", 
  messagingSenderId: "983109493563", 
  appId: "1:983109493563:web:571b90cc3e220870294d1e", 
  measurementId: "G-WTC6NG323T" 
};


const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'pt-BR';
const googleProvider = new GoogleAuthProvider();

const API_BASE_URL = API_URL;

axios.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user && config.url && config.url.startsWith(API_BASE_URL)) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
    // Sem timeout, a requisição fica pendurada o cold start inteiro e
    // parece erro. Com ele, detectamos "acordando", mostramos o overlay
    // e repetimos sozinhos quando o servidor responder.
    if (!config.timeout && !(config.data instanceof FormData)) {
      config.timeout = 20000;
    }
  }
  return config;
});

// Sonda leve: qualquer resposta HTTP (mesmo 401/404) significa "acordou".
async function sondarServidor() {
  try {
    await fetch(`${API_BASE_URL}/entradas`, { method: "GET" });
    return true;
  } catch {
    return false;
  }
}

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const daApi = config?.url?.startsWith(API_BASE_URL);
    if (
      !daApi ||
      config.__aposAcordar ||
      !ehServidorAcordando(error) ||
      !podeRepetir(config)
    ) {
      return Promise.reject(error);
    }
    const acordou = await aguardarServidorAcordar(sondarServidor);
    if (!acordou) {
      // Janela de espera estourou: agora sim é erro de verdade.
      error.servidorIndisponivel = true;
      return Promise.reject(error);
    }
    config.__aposAcordar = true;
    return axios(config);
  }
);

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const signup = (email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = () => {
    return signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    await signOut(auth);
    // Limpa já, sem esperar o onAuthStateChanged: quem navega logo
    // depois (para a landing) não pode ver a sessão ainda ativa.
    setCurrentUser(null);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const [, setVersion] = useState(0);
  const refreshUser = () => setVersion((v) => v + 1);

  const resetPassword = (email) =>
    sendPasswordResetEmail(auth, email, {
      // Depois de redefinir na página do Firebase, volta para o login do app.
      url: `${window.location.origin}/login`,
      handleCodeInApp: false,
    });

  const atualizarNome = async (nome) => {
    await updateProfile(auth.currentUser, { displayName: nome });
    refreshUser();
  };

  const reautenticar = (senhaAtual) => {
    const user = auth.currentUser;
    const credencial = EmailAuthProvider.credential(user.email, senhaAtual);
    return reauthenticateWithCredential(user, credencial);
  };

  const alterarSenha = async (senhaAtual, novaSenha) => {
    await reautenticar(senhaAtual);
    await updatePassword(auth.currentUser, novaSenha);
  };

  const alterarEmail = async (senhaAtual, novoEmail) => {
    await reautenticar(senhaAtual);
    await verifyBeforeUpdateEmail(auth.currentUser, novoEmail);
  };

  // LGPD: reautentica, apaga os dados no backend (que cancela a
  // assinatura Pro antes) e só então apaga o usuário do Firebase.
  const excluirConta = async (senhaAtual) => {
    const user = auth.currentUser;
    if (!user) throw new Error('Não autenticado.');
    if (user.providerData?.some((p) => p.providerId === 'password')) {
      await reautenticar(senhaAtual);
    } else {
      await reauthenticateWithPopup(user, googleProvider);
    }
    await user.getIdToken(true);
    await axios.delete(`${API_BASE_URL}/conta`, { data: { confirmacao: 'EXCLUIR' } });
    await deleteUser(user);
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('finanzas'))
        .forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
    setCurrentUser(null);
  };

  const temSenha = !!currentUser?.providerData?.some((p) => p.providerId === 'password');

  const value = {
    resetPassword,
    atualizarNome,
    alterarSenha,
    alterarEmail,
    excluirConta,
    temSenha,
    currentUser,
    login,
    signup,
    loginWithGoogle,
    logout,
    auth,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};