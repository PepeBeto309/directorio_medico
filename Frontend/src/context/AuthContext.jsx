import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getPerfil, loginUsuario, registrarUsuario } from '../services/api.js';

const TOKEN_KEY = 'token';
const AuthContext = createContext(null);

function extraerUsuario(json) {
  return json?.data?.user ?? json?.user ?? json?.data ?? null;
}

function extraerToken(json) {
  return json?.data?.token ?? json?.token ?? null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(() => Boolean(window.localStorage.getItem(TOKEN_KEY)));

  const guardarSesion = useCallback((nuevoToken, nuevoUsuario) => {
    if (nuevoToken) {
      window.localStorage.setItem(TOKEN_KEY, nuevoToken);
      setToken(nuevoToken);
    }
    setUser(nuevoUsuario);
    setLoading(false);
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!token || user) return;

    let cancel = false;

    async function validarSesion() {
      try {
        const json = await getPerfil();
        const perfil = extraerUsuario(json);
        if (!cancel) {
          if (perfil) {
            setUser(perfil);
          } else {
            logout();
          }
        }
      } catch {
        if (!cancel) {
          logout();
        }
      } finally {
        if (!cancel) setLoading(false);
      }
    }

    validarSesion();
    return () => {
      cancel = true;
    };
  }, [token, user, logout]);

  const login = useCallback(
    async ({ email, password }) => {
      const json = await loginUsuario({ email, password });
      const nuevoToken = extraerToken(json);
      const nuevoUsuario = extraerUsuario(json);
      guardarSesion(nuevoToken, nuevoUsuario);
      return nuevoUsuario;
    },
    [guardarSesion],
  );

  const register = useCallback(
    async ({ nombre, email, password }) => {
      const json = await registrarUsuario({ nombre, email, password });
      const nuevoToken = extraerToken(json);
      const nuevoUsuario = extraerUsuario(json);

      if (nuevoToken && nuevoUsuario) {
        guardarSesion(nuevoToken, nuevoUsuario);
        return nuevoUsuario;
      }

      // Si /api/auth/register no devuelve token, inicia sesión automáticamente
      return login({ email, password });
    },
    [guardarSesion, login],
  );

  const refreshUser = useCallback(async () => {
    const activeToken = token || window.localStorage.getItem(TOKEN_KEY);
    if (!activeToken) return null;

    try {
      const json = await getPerfil();
      const perfil = extraerUsuario(json);
      if (perfil) {
        setUser(perfil);
        return perfil;
      }
      return null;
    } catch (err) {
      if (err?.status === 401) {
        logout();
      }
      return null;
    }
  }, [token, logout]);

  const rol = user?.rol ?? null;

  const value = {
    user,
    rol,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    isMedico: rol === 'medico',
    isAdmin: rol === 'admin',
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider');
  }
  return ctx;
}
