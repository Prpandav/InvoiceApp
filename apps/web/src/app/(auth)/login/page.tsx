'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Receipt,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  Zap,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const toast = useToast();

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      await login(email.trim().toLowerCase(), password, remember);
      router.replace('/dashboard');
    } catch (err: unknown) {
      let message = 'Invalid credentials. Please check your email and password.';
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        if (status && status >= 500) {
          message = 'Unable to reach the server right now. Please try again in a moment.';
        } else {
          message =
            err.response?.data?.error ||
            err.response?.data?.message ||
            message;
        }
      } else if (err instanceof Error) {
        message = err.message;
      }
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthLoading || isAuthenticated) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-dvh w-full flex items-center justify-center bg-slate-50 dark:bg-slate-950"
      >
        <Loader2 className="w-7 h-7 animate-spin text-blue-600" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full flex bg-white dark:bg-slate-950">
      {/* Left Feature Pane (Desktop Only) */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 text-white flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/30 rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-3 relative z-10 w-fit focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
        >
          <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Receipt className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight text-white leading-tight">
              InvoiceApp
            </div>
            <span className="text-xs text-blue-400 font-medium tracking-wide">
              GST &amp; Khata Suite
            </span>
          </div>
        </Link>

        {/* Value Propositions */}
        <div className="space-y-8 relative z-10 max-w-lg">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
              Fast GST Billing &amp; Khata Management built for growing stores.
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Synchronize sales across your desktop web counter, Android POS devices, and thermal
              printers with integer-paise financial precision.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/60">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 shrink-0">
                <RefreshCw className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-100">Multi-Device Sync</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Bills created on your mobile app sync directly with your web dashboard.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/60">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 shrink-0">
                <Zap className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-100">Rule-46 GST Invoicing</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  CGST, SGST, and IGST splits, WhatsApp sharing, A4 PDF, and thermal receipts.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-slate-800/50 border border-slate-700/60">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-100">Integer-Paise Precision</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Zero floating-point rounding drift across taxes, discounts, and Udhar balances.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-xs text-slate-400 relative z-10">
          © {new Date().getFullYear()} InvoiceApp. All rights reserved.
        </div>
      </div>

      {/* Right Login Form Pane */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 md:p-12">
        <div className="w-full max-w-md space-y-6 animate-page-in">
          {/* Mobile / Tablet Brand Header */}
          <Link
            href="/"
            className="flex lg:hidden items-center justify-center sm:justify-start gap-2.5 w-fit mx-auto sm:mx-0 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
          >
            <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-md shadow-blue-500/20">
              <Receipt className="w-5 h-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
                InvoiceApp
              </div>
              <span className="text-xs text-blue-600 dark:text-blue-400 font-medium tracking-wide">
                GST &amp; Khata Suite
              </span>
            </div>
          </Link>

          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Sign in to your portal
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Enter your credentials to access your store&apos;s dashboard.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-700 dark:text-rose-300 font-medium leading-relaxed"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="merchant@yourstore.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              leftIcon={<Mail className="w-4 h-4" aria-hidden="true" />}
              autoComplete="email"
              required
            />

            <Input
              label="Password"
              type="password"
              showPasswordToggle
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              leftIcon={<Lock className="w-4 h-4" aria-hidden="true" />}
              autoComplete="current-password"
              required
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400 select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 accent-blue-600 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40"
                />
                <span>Remember this device</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  toast.info(
                    'Password reset coming soon',
                    'Self-service reset is not yet enabled. Contact your workspace administrator if locked out.'
                  )
                }
                className="font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded-sm cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              variant="primary"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
            >
              Sign In to Workspace
            </Button>
          </form>

          <div className="pt-4 text-center border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Don&apos;t have an account yet?{' '}
              <Link
                href="/register"
                className="font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline underline-offset-2"
              >
                Create new account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
