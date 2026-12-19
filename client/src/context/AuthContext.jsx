import { createContext, useContext, useState } from 'react';
import apiClient from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('rgp_token'));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('rgp_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [agency, setAgency] = useState(() => {
    const raw = localStorage.getItem('rgp_agency');
    return raw ? JSON.parse(raw) : null;
  });

  function persistSession({ token: nextToken, user: nextUser, agency: nextAgency }) {
    if (nextToken) localStorage.setItem('rgp_token', nextToken);
    if (nextUser) localStorage.setItem('rgp_user', JSON.stringify(nextUser));
    if (nextAgency) localStorage.setItem('rgp_agency', JSON.stringify(nextAgency));

    setToken(nextToken || null);
    setUser(nextUser || null);
    if (nextAgency) setAgency(nextAgency);
  }

  async function login(payload) {
    const { data } = await apiClient.post('/auth/login', payload);
    persistSession({
      token: data.data.token,
      user: data.data.user,
    });
    const meRes = await apiClient.get('/agency/me');
    persistSession({
      token: data.data.token,
      user: meRes.data.data.user,
      agency: meRes.data.data.agency,
    });
    return data.data;
  }

  async function registerAgency(payload) {
    const { data } = await apiClient.post('/auth/register-agency', payload);
    persistSession({
      token: data.data.token,
      user: data.data.user,
      agency: data.data.agency,
    });
    return data.data;
  }

  function logout() {
    localStorage.removeItem('rgp_token');
    localStorage.removeItem('rgp_user');
    localStorage.removeItem('rgp_agency');
    setToken(null);
    setUser(null);
    setAgency(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        agency,
        isAuthenticated: Boolean(token),
        login,
        registerAgency,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}