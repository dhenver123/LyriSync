import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState } from 'react';

import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { AUTH_TOKEN_KEY } from '@/constants/config';
import type { AuthSession, User } from '@/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    SecureStore.getItemAsync(AUTH_TOKEN_KEY)
      .then((savedToken) => {
        if (active) {
          setToken(savedToken);
        }
      })
      .catch((error: unknown) => {
        console.error('Unable to restore the saved LyriSync session.', error);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const saveSession = async (session: AuthSession) => {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
  };

  const login = async (email: string, password: string) => {
    const response = await apiRequest<AuthSession>(API_ENDPOINTS.login, {
      method: 'POST',
      authenticated: false,
      body: { email, password },
    });
    await saveSession(response.data);
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ) => {
    const response = await apiRequest<AuthSession>(API_ENDPOINTS.register, {
      method: 'POST',
      authenticated: false,
      body: {
        name,
        email,
        password,
        password_confirmation: passwordConfirmation,
      },
    });
    await saveSession(response.data);
  };

  const logout = async () => {
    try {
      if (token) {
        await apiRequest<null>(API_ENDPOINTS.logout, { method: 'POST' });
      }
    } finally {
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
      setToken(null);
      setUser(null);
    }
  };

  const refreshUser = async () => {
    if (!token) {
      return;
    }

    const response = await apiRequest<User>(API_ENDPOINTS.user);
    setUser(response.data);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
