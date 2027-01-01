'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Receipt,
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';

export default function RegisterPage() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const passwordsMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    try {
      setIsLoading(true);
      setError('');
      await register(name.trim(), email.trim().toLowerCase(), password);
      router.replace('/dashboard');
    } catch (err: unknown) {
      let message = 'Registration failed. An account with this email may already exist.';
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

        {/* Register Info */}
        <div className="space-y-6 relative z-10 max-w-lg">
          <h2 className="text-3xl font-bold tracking-tight text-white leading-tight">
            Start issuing GST invoices and managing your store in minutes.
          </h2>

          <div className="space-y-3 pt-2">
            {[
              'Unlimited bills and GST tax computations',
              'Single ledger Khata for customer credit (Udhar)',
              'Synchronized inventory across web and Android devices',
              'Fast WhatsApp bill sharing and thermal receipts',
            ].map((text) => (
              <div key={text} className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="text-xs text-slate-200 font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-400 relative z-10 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          <span>© {new Date().getFullYear()} InvoiceApp. Passwords secured with bcrypt hashing.</span>
        </div>
      </div>

      {/* Right Register Form Pane */}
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
              Create your store account
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Set up your business workspace to begin billing.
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
              label="Full Name / Store Owner"
              placeholder="e.g. Ramesh Patel"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              leftIcon={<User className="w-4 h-4" aria-hidden="true" />}
              autoComplete="name"
              required
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="ramesh@shreestore.com"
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
              minLength={6}
              helperText="Minimum 6 characters."
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              leftIcon={<Lock className="w-4 h-4" aria-hidden="true" />}
              autoComplete="new-password"
              required
            />

            <Input
              label="Confirm Password"
              type="password"
              showPasswordToggle
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError('');
              }}
              error={passwordsMismatch ? 'Passwords do not match.' : undefined}
              leftIcon={<Lock className="w-4 h-4" aria-hidden="true" />}
              autoComplete="new-password"
              required
            />

            <Button
              type="submit"
              className="w-full mt-2"
              size="lg"
              variant="primary"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
            >
              Create Free Account
            </Button>
          </form>

          <div className="pt-4 text-center border-t border-slate-100 dark:border-slate-800">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline underline-offset-2"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
