import React, { createContext, useState, useEffect } from 'react';
import { getToken, getUser, clearAuth } from '../services/authService';
import { unregisterTokenFromBackend } from '../services/notificationService';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Uygulama açılışında token kontrolü
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const savedToken = await getToken();
      const savedUser = await getUser();

      if (savedToken && savedUser) {
        setToken(savedToken);
        setUser(savedUser);
      }
    } catch (error) {
      console.error('Auth kontrolü hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
  };

  const logout = async () => {
    try {
      // Push token'ı backend'den sil
      await unregisterTokenFromBackend();
      
      // Auth bilgilerini temizle
      await clearAuth();
    } catch (error) {
      console.error('Logout hatası:', error);
    } finally {
      setToken(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
