'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  getAccessToken,
  setAccessToken,
  clearAuth,
  getUser,
  setUser,
  apiPost,
  apiGet,
} from '@/lib/api';

interface AuthContextType {
  user: any | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = async () => {
    try {
      const response = await apiGet('/auth/me');
      if (response.status === 'success') {
        const userData = response.data.user;
        if (userData && userData.role && typeof userData.role === 'object') {
          userData.role = userData.role.name;
        }
        setUserState(userData);
        setUser(userData);
      }
    } catch (err) {
      // Clear token and user if verification fails
      clearAuth();
      setUserState(null);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = getAccessToken();
      const localUser = getUser();
      
      if (token && localUser) {
        setUserState(localUser);
        // Refresh profile in the background to ensure it is valid
        await refreshUser();
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await apiPost('/auth/login', { email, password });
      if (response.status === 'success') {
        setAccessToken(response.data.accessToken);
        // Save initial user representation from login response
        const initialUser = response.data.user;
        setUserState(initialUser);
        setUser(initialUser);
        
        // Load detailed user object in background
        await refreshUser();
        
        const role = initialUser.role;
        if (role === 'ADMIN') {
          router.push('/admin');
        } else if (role === 'PROVIDER') {
          router.push('/dashboard/provider');
        } else if (role === 'AGENT') {
          router.push('/dashboard/agent');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (error) {
      setLoading(false);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: any) => {
    setLoading(true);
    try {
      const response = await apiPost('/auth/register', data);
      if (response.status === 'success') {
        setAccessToken(response.data.accessToken);
        const initialUser = response.data.user;
        setUserState(initialUser);
        setUser(initialUser);
        
        await refreshUser();
        
        const role = initialUser.role;
        if (role === 'ADMIN') {
          router.push('/admin');
        } else if (role === 'PROVIDER') {
          router.push('/dashboard/provider');
        } else if (role === 'AGENT') {
          router.push('/dashboard/agent');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (error) {
      setLoading(false);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearAuth();
    setUserState(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
