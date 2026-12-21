import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sessionError, setSessionError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    authApi.me()
      .then((response) => {
        if (!active) return;
        setUser(response.user);
        setSessionError('');
        setStatus('authenticated');
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          setUser(null);
          setSessionError('');
          setStatus('anonymous');
          return;
        }
        setUser(null);
        setSessionError(error.message);
        setStatus('error');
      });

    return () => { active = false; };
  }, [reloadKey]);

  const signIn = useCallback(async (credentials) => {
    const response = await authApi.login(credentials);
    setUser(response.user);
    setSessionError('');
    setStatus('authenticated');
    return response.user;
  }, []);

  const register = useCallback(async (credentials) => {
    const response = await authApi.register(credentials);
    setUser(response.user);
    setSessionError('');
    setStatus('authenticated');
    return response.user;
  }, []);

  const signOut = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    setSessionError('');
    setStatus('anonymous');
  }, []);

  const retrySession = useCallback(() => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, sessionError, signIn, register, signOut, retrySession }}>
      {children}
    </AuthContext.Provider>
  );
}

// The auth context hook lives beside its provider to keep the session API in one module.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
