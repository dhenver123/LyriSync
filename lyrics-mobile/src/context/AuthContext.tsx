import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState } from 'react';

import { ApiError, apiRequest, subscribeToUnauthorized } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { AUTH_TOKEN_KEY } from '@/constants/config';
import type { AuthSession, ProfileUpdate, User } from '@/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  sessionError: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (profile: ProfileUpdate) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(
    () =>
      subscribeToUnauthorized(() => {
        setToken(null);
        setUser(null);
        setSessionError(null);
      }),
    [],
  );

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const savedToken = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
        if (!savedToken) {
          return;
        }

        if (active) {
          setToken(savedToken);
        }

        const response = await apiRequest<User>(API_ENDPOINTS.user);
        if (active) {
          setUser(response.data);
          setSessionError(null);
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return;
        }

        console.error('Unable to verify the saved LyriSync session.', error);
        if (active) {
          setSessionError(
            error instanceof ApiError
              ? error.message
              : 'Unable to verify your saved session. Check your connection and try again.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const saveSession = async (session: AuthSession) => {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    setSessionError(null);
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
      setToken(null);
      setUser(null);
      setSessionError(null);
      await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    }
  };

  const updateProfile = async (profile: ProfileUpdate) => {
    const response = await apiRequest<{ user: User }>(API_ENDPOINTS.profile, {
      method: 'PUT',
      body: profile,
    });
    setUser(response.data.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        sessionError,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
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
