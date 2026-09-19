'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { User, BusinessProfile } from '@invoice/shared';

interface AuthContextType {
  user: User | null;
  business: BusinessProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshBusiness: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshBusiness = useCallback(async () => {
    try {
      const res = await api.get('/business');
      if (res.data?.success && res.data?.data) {
        setBusiness(res.data.data);
        localStorage.setItem('invoice_app_business', JSON.stringify(res.data.data));
      }
    } catch {
      // Business profile may not be created yet
    }
  }, []);

  // Initialize session from storage
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('invoice_app_token');
      const savedUser = localStorage.getItem('invoice_app_user');
      const savedBusiness = localStorage.getItem('invoice_app_business');

      if (savedToken) {
        setToken(savedToken);
        if (savedUser) setUser(JSON.parse(savedUser));
        if (savedBusiness) setBusiness(JSON.parse(savedBusiness));

        // Fetch fresh user profile in background
        api.get('/auth/me').then((res) => {
          if (res.data?.success && res.data?.data) {
            setUser(res.data.data);
            localStorage.setItem('invoice_app_user', JSON.stringify(res.data.data));
          }
        }).catch(() => {});

        // Fetch fresh business profile
        refreshBusiness();
      }
    } catch (err) {
      console.error('Session load error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [refreshBusiness]);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data?.success) {
      const { token: newToken, user: newUser } = res.data.data;
      setToken(newToken);
      setUser(newUser);
      localStorage.setItem('invoice_app_token', newToken);
      localStorage.setItem('invoice_app_user', JSON.stringify(newUser));

      // Fetch business profile associated with this account
      try {
        const bRes = await api.get('/business');
        if (bRes.data?.success && bRes.data?.data) {
          setBusiness(bRes.data.data);
          localStorage.setItem('invoice_app_business', JSON.stringify(bRes.data.data));
        }
      } catch {}
    } else {
      throw new Error(res.data?.message || 'Login failed');
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { name, email, password });
    if (res.data?.success) {
      const { token: newToken, user: newUser } = res.data.data;
      setToken(newToken);
      setUser(newUser);
      localStorage.setItem('invoice_app_token', newToken);
      localStorage.setItem('invoice_app_user', JSON.stringify(newUser));
    } else {
      throw new Error(res.data?.message || 'Registration failed');
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setBusiness(null);
    localStorage.removeItem('invoice_app_token');
    localStorage.removeItem('invoice_app_user');
    localStorage.removeItem('invoice_app_business');
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        token,
        isAuthenticated: Boolean(token),
        isLoading,
        login,
        register,
        logout,
        refreshBusiness,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

