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
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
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
      const bData = res.data?.business || (res.data?.id ? res.data : res.data?.data);
      if (bData && bData.id) {
        setBusiness(bData);
        localStorage.setItem('invoice_app_business', JSON.stringify(bData));
      }
    } catch {
      // Business profile may not be created yet
    }
  }, []);

  // Initialize session from storage
  useEffect(() => {
    try {
      const savedToken =
        localStorage.getItem('invoice_app_token') || sessionStorage.getItem('invoice_app_token');
      const savedUser =
        localStorage.getItem('invoice_app_user') || sessionStorage.getItem('invoice_app_user');
      const savedBusiness =
        localStorage.getItem('invoice_app_business') || sessionStorage.getItem('invoice_app_business');

      if (savedToken) {
        const storage = localStorage.getItem('invoice_app_token') ? localStorage : sessionStorage;
        setToken(savedToken);
        if (savedUser) setUser(JSON.parse(savedUser));
        if (savedBusiness) setBusiness(JSON.parse(savedBusiness));

        // Fetch fresh user profile in background
        api.get('/auth/me').then((res) => {
          const freshUser = res.data?.user || res.data?.data;
          if (freshUser) {
            setUser(freshUser);
            storage.setItem('invoice_app_user', JSON.stringify(freshUser));
          }
          const freshBusiness = res.data?.business;
          if (freshBusiness) {
            setBusiness(freshBusiness);
            storage.setItem('invoice_app_business', JSON.stringify(freshBusiness));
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

  const login = async (email: string, password: string, remember: boolean = true) => {
    const res = await api.post('/auth/login', { email: email.trim().toLowerCase(), password });
    const token = res.data?.token || res.data?.data?.token;
    const user = res.data?.user || res.data?.data?.user;

    if (token && user) {
      // Clear stale token from the alternate storage
      localStorage.removeItem('invoice_app_token');
      localStorage.removeItem('invoice_app_user');
      localStorage.removeItem('invoice_app_business');
      sessionStorage.removeItem('invoice_app_token');
      sessionStorage.removeItem('invoice_app_user');
      sessionStorage.removeItem('invoice_app_business');

      const storage = remember ? localStorage : sessionStorage;
      setToken(token);
      setUser(user);
      storage.setItem('invoice_app_token', token);
      storage.setItem('invoice_app_user', JSON.stringify(user));

      const bProfile = res.data?.business || res.data?.data?.business;
      if (bProfile) {
        setBusiness(bProfile);
        storage.setItem('invoice_app_business', JSON.stringify(bProfile));
      } else {
        // Try fetching business profile
        try {
          const bRes = await api.get('/business');
          const bData = bRes.data?.business || (bRes.data?.id ? bRes.data : bRes.data?.data);
          if (bData && bData.id) {
            setBusiness(bData);
            storage.setItem('invoice_app_business', JSON.stringify(bData));
          }
        } catch {}
      }
    } else {
      throw new Error(res.data?.error || res.data?.message || 'Login failed');
    }
  };

  const register = async (name: string, email: string, password: string) => {
    const res = await api.post('/auth/register', {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });
    const token = res.data?.token || res.data?.data?.token;
    const user = res.data?.user || res.data?.data?.user;

    if (token && user) {
      setToken(token);
      setUser(user);
      localStorage.setItem('invoice_app_token', token);
      localStorage.setItem('invoice_app_user', JSON.stringify(user));

      const bProfile = res.data?.business || res.data?.data?.business;
      if (bProfile) {
        setBusiness(bProfile);
        localStorage.setItem('invoice_app_business', JSON.stringify(bProfile));
      }
    } else {
      throw new Error(res.data?.error || res.data?.message || 'Registration failed');
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setBusiness(null);
    localStorage.removeItem('invoice_app_token');
    localStorage.removeItem('invoice_app_user');
    localStorage.removeItem('invoice_app_business');
    sessionStorage.removeItem('invoice_app_token');
    sessionStorage.removeItem('invoice_app_user');
    sessionStorage.removeItem('invoice_app_business');
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('invoice_store_') || k.startsWith('invoice_app_'))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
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

