import { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('novacart_token');
    if (!token) {
      setLoading(false);
      return;
    }

    apiClient
      .get('/auth/me')
      .then((res) => {
        setUser(res.data?.data?.user || null);
      })
      .catch(() => {
        localStorage.removeItem('novacart_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await apiClient.post('/auth/login', { email, password });
    const { token, user: loggedInUser } = res.data.data;
    localStorage.setItem('novacart_token', token);
    setUser(loggedInUser);
    return loggedInUser;
  }

  async function register(name, email, password) {
    const res = await apiClient.post('/auth/register', { name, email, password });
    const { token, user: newUser } = res.data.data;
    localStorage.setItem('novacart_token', token);
    setUser(newUser);
    return newUser;
  }

  function logout() {
    localStorage.removeItem('novacart_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
