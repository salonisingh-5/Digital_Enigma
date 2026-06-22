import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [player,  setPlayer]  = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on page load
  useEffect(() => {
    try {
      const stored = localStorage.getItem('player');
      if (stored) {
        const parsed = JSON.parse(stored);
        // Make sure it's a valid object before setting
        if (parsed && typeof parsed === 'object' && parsed.username) {
          setPlayer(parsed);
        } else {
          localStorage.removeItem('player');
        }
      }
    } catch {
      // Bad data in localStorage — clear it
      localStorage.removeItem('player');
      localStorage.removeItem('token');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    const playerData = res.data.player;
    localStorage.setItem('token',  res.data.token);
    localStorage.setItem('player', JSON.stringify(playerData));
    setPlayer(playerData);
    return res.data;
  };

  const register = async (username, password) => {
    const res = await api.post('/auth/register', { username, password });
    const playerData = res.data.player;
    localStorage.setItem('token',  res.data.token);
    localStorage.setItem('player', JSON.stringify(playerData));
    setPlayer(playerData);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('player');
    setPlayer(null);
  };

  // Sync token balance — safe, never crashes
  const sync = async () => {
    try {
      const token = localStorage.getItem('token');
      // Only sync if we have a token AND a player
      if (!token || !player) return;

      const res = await api.get('/tokens/balance');
      if (res.data && typeof res.data.tokens === 'number') {
        setPlayer(prev => {
          if (!prev) return prev;
          const updated = { ...prev, tokens: res.data.tokens };
          localStorage.setItem('player', JSON.stringify(updated));
          return updated;
        });
      }
    } catch {
      // Backend down or token expired — silently ignore, no crash
    }
  };

  const updateTokens = (newBalance) => {
  if (typeof newBalance !== 'number') return;
  setPlayer(prev => {
    if (!prev) return prev;
    const updated = { ...prev, tokens: newBalance };
    localStorage.setItem('player', JSON.stringify(updated));
    return updated;
  });
};

  return (
    <AuthContext.Provider value={{
      player,
      login,
      register,
      logout,
      sync,
      updateTokens,
      loading,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);