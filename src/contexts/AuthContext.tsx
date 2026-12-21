import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: string;
  isEmailVerified: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

import { API_BASE_URL } from '../config';
const TOKEN_KEY = 'fitai_access_token';
const REFRESH_KEY = 'fitai_refresh_token';
const USER_KEY = 'fitai_user';

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const getToken = (): { accessToken: string | null; refreshToken: string | null } => ({
  accessToken: localStorage.getItem(TOKEN_KEY),
  refreshToken: localStorage.getItem(REFRESH_KEY),
});

const setToken = (accessToken: string | null, refreshToken?: string | null) => {
  if (accessToken) {
    localStorage.setItem(TOKEN_KEY, accessToken);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
  if (refreshToken !== undefined) {
    if (refreshToken) {
      localStorage.setItem(REFRESH_KEY, refreshToken);
    } else {
      localStorage.removeItem(REFRESH_KEY);
    }
  }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!accessToken && !!user;

  const refreshAccessToken = async (refreshToken: string): Promise<string | null> => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) {
        return null;
      }
      const data = await response.json();
      setToken(data.accessToken, data.refreshToken || refreshToken);
      return data.accessToken;
    } catch {
      return null;
    }
  };

  const apiRequest = async (endpoint: string, options: RequestInit = {}): Promise<any> => {
    const token = getToken().accessToken;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    let response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });

    if (response.status === 401 && getToken().refreshToken) {
      const newToken = await refreshAccessToken(getToken().refreshToken || '');
      if (newToken) {
        headers.Authorization = `Bearer ${newToken}`;
        response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
      } else {
        setToken(null, null);
        setUser(null);
        setAccessToken(null);
        throw new Error('Session expired');
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.statusText }));
      throw new Error(error.error || error.message || 'API request failed');
    }

    return response.json();
  };

  // Sign in or sign up against the backend. Failures throw so the form can show
  // why. These must not touch isLoading: App swaps in its loading screen then,
  // which would unmount the form and lose the error message.
  const startSession = async (path: 'login' | 'register', body: object): Promise<void> => {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/auth/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    }

    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.accessToken || !data?.user) {
      throw new Error(data?.error || data?.message || 'Something went wrong. Please try again.');
    }

    const userObj: User = {
      id: data.user._id || data.user.id,
      email: data.user.email,
      name: data.user.name,
      avatar: data.user.avatar,
      role: data.user.role || 'user',
      isEmailVerified: data.user.isEmailVerified ?? false,
      createdAt: data.user.createdAt,
      lastLoginAt: data.user.lastLoginAt,
    };

    setToken(data.accessToken, data.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userObj));
    setUser(userObj);
    setAccessToken(data.accessToken);
  };

  const login = (email: string, password: string) => startSession('login', { email, password });

  const register = (email: string, password: string, name: string) =>
    startSession('register', { email, password, name });
  const logout = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const refreshToken = getToken().refreshToken;
      if (refreshToken) {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        }).catch(() => {});
      }
    } catch {
      // ignore
    } finally {
      setToken(null, null);
      setUser(null);
      setAccessToken(null);
      localStorage.removeItem(USER_KEY);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = getToken().accessToken;
      const savedUser = localStorage.getItem(USER_KEY);

      // Older builds saved placeholder "demo" tokens; only a real JWT counts.
      if (savedToken && savedToken.split('.').length !== 3) {
        setToken(null, null);
        localStorage.removeItem(USER_KEY);
      } else if (savedToken && savedUser) {
        try {
          const parsed = JSON.parse(savedUser);
          setUser(parsed);
          setAccessToken(savedToken);
        } catch {
          setToken(null, null);
          localStorage.removeItem(USER_KEY);
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        isAuthenticated,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
