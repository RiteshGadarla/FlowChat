import { createContext, useContext, useState, useEffect } from 'react';
import { loginUser } from '../services/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);       // { username }
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate from localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem('flowchat_token');
    const savedUser = localStorage.getItem('flowchat_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  async function login(username, password) {
    const data = await loginUser(username, password);
    const userObj = { 
      username: data.username, 
      allowed_datasets: data.allowed_datasets || [] 
    };
    setToken(data.access_token);
    setUser(userObj);
    localStorage.setItem('flowchat_token', data.access_token);
    localStorage.setItem('flowchat_user', JSON.stringify(userObj));
    return data;
  }

  function logout() {
    setToken(null);
    setUser(null);
    localStorage.removeItem('flowchat_token');
    localStorage.removeItem('flowchat_user');
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
