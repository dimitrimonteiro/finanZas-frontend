import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';

// Sem login, manda para /login guardando a página tentada em state.from
// para voltar a ela depois de autenticar (ver utils/rotas.js).
const ProtectedRoutes = () => {
  const { currentUser } = useAuth();
  const location = useLocation();
  return currentUser ? (
    <Outlet />
  ) : (
    <Navigate to="/login" replace state={{ from: location }} />
  );
};

export default ProtectedRoutes;
