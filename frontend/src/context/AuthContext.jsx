import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  demoLogin as apiDemoLogin,
  getCatalogs,
  getDemoAccounts,
  getHealth,
  getMe,
  getStoredToken,
  login as apiLogin,
  register as apiRegister,
  setStoredToken
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [catalogs, setCatalogs] = useState({
    barreras: [],
    intervenciones: [],
    preguntasOnboarding: [],
    arquetipos: {}
  });
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [welcomeEvent, setWelcomeEvent] = useState(null);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, demoRes, healthRes] = await Promise.allSettled([
        getCatalogs(),
        getDemoAccounts(),
        getHealth()
      ]);

      if (catRes.status === 'fulfilled') setCatalogs(catRes.value);
      if (demoRes.status === 'fulfilled') setDemoAccounts(demoRes.value.accounts || []);
      if (healthRes.status === 'fulfilled') setHealth(healthRes.value);

      const savedToken = getStoredToken();
      if (savedToken) {
        try {
          const meRes = await getMe();
          setUser(meRes.user);
          setToken(savedToken);
        } catch {
          setStoredToken('');
          setToken('');
          setUser(null);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const applyAuthSession = useCallback((result, mode = 'login') => {
    setStoredToken(result.token);
    setToken(result.token);
    setUser(result.user);
    setAuthError('');
    if (result?.user) {
      setWelcomeEvent({
        id: Date.now(),
        mode,
        user: result.user
      });
    }
    return result.user;
  }, []);

  const dismissWelcome = useCallback(() => {
    setWelcomeEvent(null);
  }, []);

  const switchDemoAccount = useCallback(
    async (identifier) => {
      setAuthError('');
      const res = await apiDemoLogin(identifier);
      return applyAuthSession(res, 'demo');
    },
    [applyAuthSession]
  );

  const login = useCallback(
    async (credentials) => {
      setAuthError('');
      const res = await apiLogin(credentials);
      return applyAuthSession(res, 'login');
    },
    [applyAuthSession]
  );

  const register = useCallback(
    async (data) => {
      setAuthError('');
      const res = await apiRegister(data);
      return applyAuthSession(res, 'register');
    },
    [applyAuthSession]
  );

  const logout = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
    setAuthError('');
    setWelcomeEvent(null);
  }, []);

  const refreshDemoAccounts = useCallback(async () => {
    try {
      const res = await getDemoAccounts();
      setDemoAccounts(res.accounts || []);
    } catch {
      // Ignorar fallo silencioso de refresco
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const savedToken = getStoredToken();
    if (!savedToken) return null;
    const meRes = await getMe();
    setUser(meRes.user);
    return meRes.user;
  }, []);

  const updateLocalSession = useCallback(({ user: nextUser, token: nextToken } = {}) => {
    if (nextToken !== undefined) {
      setStoredToken(nextToken);
      setToken(nextToken);
    }
    if (nextUser) {
      setUser(nextUser);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        catalogs,
        demoAccounts,
        health,
        loading,
        authError,
        setAuthError,
        welcomeEvent,
        dismissWelcome,
        switchDemoAccount,
        login,
        register,
        logout,
        applyAuthSession,
        updateLocalSession,
        refreshDemoAccounts,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
