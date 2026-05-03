import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser  = localStorage.getItem('parkease_user');
    const storedToken = localStorage.getItem('parkease_token');
    if (storedUser && storedToken) {
      try { setUser(JSON.parse(storedUser)); } catch { /* ignore bad JSON */ }
    }
    setLoading(false);
  }, []);

  const login = (userData, token) => {
    localStorage.setItem('parkease_token', token);
    localStorage.setItem('parkease_user',  JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('parkease_token');
    localStorage.removeItem('parkease_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        loading,
        isAdmin:       user?.role === 'admin',
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};
