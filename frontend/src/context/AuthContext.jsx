import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  // Keep user logged in after page refresh
  useEffect(() => {
    const saved = localStorage.getItem('tn_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem('tn_user');
      }
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('tn_token', res.data.token);
    localStorage.setItem('tn_user', JSON.stringify(res.data));
    setUser(res.data);
    return res.data;
  };

  const register = async (name, email, password, role = 'customer') => {
    const res = await api.post('/auth/register', {
      name,
      email,
      password,
      role,
    });
    localStorage.setItem('tn_token', res.data.token);
    localStorage.setItem('tn_user', JSON.stringify(res.data));
    setUser(res.data);
    return res.data;
  };

  // Re-read the current user from the backend (fresh role / adminLevel)
  const refreshUser = async () => {
    try {
      const res = await api.get('/auth/me');
      const stored = JSON.parse(localStorage.getItem('tn_user') || '{}');
      const merged = { ...stored, ...res.data };
      localStorage.setItem('tn_user', JSON.stringify(merged));
      setUser(merged);
      return merged;
    } catch {
      return null;
    }
  };

  const logout = () => {
    localStorage.removeItem('tn_token');
    localStorage.removeItem('tn_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);