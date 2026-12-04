import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('ib_token') || '');
  const [rol, setRol] = useState(() => localStorage.getItem('ib_role') || 'Cliente');
  const [cliente, setCliente] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem('ib_token')));

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      if (!token) {
        setCliente(null);
        setChecking(false);
        return;
      }

      setChecking(true);
      if (rol === 'Administrador') {
        const usuario = localStorage.getItem('ib_admin_user') || 'admin';
        setCliente({ nombre: usuario, apellido: '', usuario });
        setChecking(false);
        return;
      }

      try {
        const profile = await apiRequest('/api/clientes/me', { token });
        if (!cancelled) setCliente(profile);
      } catch {
        localStorage.removeItem('ib_token');
        localStorage.removeItem('ib_role');
        localStorage.removeItem('ib_admin_user');
        if (!cancelled) {
          setToken('');
          setRol('Cliente');
          setCliente(null);
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    restoreSession();
    return () => { cancelled = true; };
  }, [token, rol]);

  async function login(cedula) {
    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ cedula })
    });

    localStorage.setItem('ib_token', result.token);
    localStorage.setItem('ib_role', 'Cliente');
    localStorage.removeItem('ib_admin_user');
    setCliente(result.cliente);
    setRol('Cliente');
    setToken(result.token);
    return result;
  }

  async function loginAdmin(usuario, contrasena) {
    const result = await apiRequest('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ usuario, contrasena })
    });

    localStorage.setItem('ib_token', result.token);
    localStorage.setItem('ib_role', 'Administrador');
    localStorage.setItem('ib_admin_user', result.administrador.usuario);
    setCliente({ nombre: result.administrador.usuario, apellido: '', usuario: result.administrador.usuario });
    setRol('Administrador');
    setToken(result.token);
    return result;
  }

  function logout() {
    localStorage.removeItem('ib_token');
    localStorage.removeItem('ib_role');
    localStorage.removeItem('ib_admin_user');
    setToken('');
    setRol('Cliente');
    setCliente(null);
    setChecking(false);
  }

  const value = useMemo(() => ({ token, rol, cliente, checking, login, loginAdmin, logout }),
    [token, rol, cliente, checking]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  return context;
}
