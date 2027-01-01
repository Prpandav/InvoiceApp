'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Building2, Save, CheckCircle2, Sun, Moon, Monitor, Upload, Trash2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import { useTheme, ThemeMode } from '@/context/ThemeContext';
import { api } from '@/lib/api';
import { INDIAN_STATES } from '@/lib/indianStates';
import axios from 'axios';

export default function SettingsPage() {
  const { business, refreshBusiness } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [logoUri, setLogoUri] = useState<string | null>(business?.logoUri || null);

  const [businessName, setBusinessName] = useState(business?.businessName || '');
  const [phone, setPhone] = useState(business?.phone || '');
  const [email, setEmail] = useState(business?.email || '');
  const [gstin, setGstin] = useState(business?.gstin || '');
  const [stateCode, setStateCode] = useState(business?.stateCode || '24');
  const [address, setAddress] = useState(business?.address || '');
  const [upiId, setUpiId] = useState(business?.upiId || '');
  const [bankName, setBankName] = useState(business?.bankName || '');
  const [bankAccountNo, setBankAccountNo] = useState(business?.bankAccountNo || '');
  const [bankIfsc, setBankIfsc] = useState(business?.bankIfsc || '');
  const [invoiceFooterNote, setInvoiceFooterNote] = useState(business?.invoiceFooterNote || '');

  useEffect(() => {
    if (business) {
      setBusinessName(business.businessName || '');
      setPhone(business.phone || '');
      setEmail(business.email || '');
      setGstin(business.gstin || '');
      setStateCode(business.stateCode || '24');
      setAddress(business.address || '');
      setUpiId(business.upiId || '');
      setBankName(business.bankName || '');
      setBankAccountNo(business.bankAccountNo || '');
      setBankIfsc(business.bankIfsc || '');
      setInvoiceFooterNote(business.invoiceFooterNote || '');
      setLogoUri(business.logoUri || null);
    }
  }, [business]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.warning('Invalid file', 'Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.warning('Image too large', 'Please pick a logo smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setLogoUri(canvas.toDataURL('image/png', 0.9));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !phone.trim() || !email.trim()) {
      setError('Business name, phone number, and email address are required.');
      return;
    }

    if (gstin.trim() && gstin.trim().length !== 15) {
      setError('GSTIN must be exactly 15 characters when provided.');
      return;
    }

    if (bankIfsc.trim() && bankIfsc.trim().length !== 11) {
      setError('IFSC code must be exactly 11 characters when provided.');
      return;
    }

    try {
      setIsSaving(true);
      setError('');
      setSavedSuccess(false);

      const payload = {
        businessName: businessName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        gstin: gstin.trim().toUpperCase() || null,
        stateCode: stateCode.trim() || '24',
        address: address.trim() || null,
        logoUri,
        upiId: upiId.trim() || null,
        bankName: bankName.trim() || null,
        bankAccountNo: bankAccountNo.trim() || null,
        bankIfsc: bankIfsc.trim().toUpperCase() || null,
        invoiceFooterNote: invoiceFooterNote.trim() || null,
      };

      if (business?.id) {
        await api.put(`/business/${business.id}`, payload);
      } else {
        await api.post('/business', payload);
      }

      await refreshBusiness();
      setSavedSuccess(true);
      toast.success('Settings saved', 'Your store profile is updated and synced.');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: unknown) {
      let msg = 'Failed to save settings.';
      if (axios.isAxiosError(err)) {
        msg = err.response?.data?.error || err.response?.data?.message || err.message || msg;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      setError(msg);
      toast.error('Failed to save settings', msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Business Profile &amp; Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          These details are automatically printed on your tax invoices and synced with your mobile app.
        </p>
      </div>

      {savedSuccess && (
        <div role="status" aria-live="polite" className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-sm text-emerald-800 dark:text-emerald-200 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>Business settings saved successfully! Synced to cloud.</span>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-700 dark:text-rose-300 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSave}>
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-blue-600" />
              <CardTitle>Store & Tax Credentials</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Brand Logo Upload */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-16 h-16 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-center overflow-hidden shrink-0">
                {logoUri ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoUri} alt="Store brand logo" className="w-full h-full object-contain" />
                ) : (
                  <Building2 className="w-6 h-6 text-slate-400" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1.5">
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Business Logo (Printed on A4 Invoices)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  PNG, JPG, or WebP. Automatically resized for fast cloud sync.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<Upload className="w-3.5 h-3.5" aria-hidden="true" />}
                    onClick={() => logoInputRef.current?.click()}
                  >
                    {logoUri ? 'Change Logo' : 'Upload Logo'}
                  </Button>
                  {logoUri && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />}
                      onClick={() => setLogoUri(null)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Store / Business Name"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
              <Input
                label="Contact Phone Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@yourstore.com"
                required
              />
              <Input
                label="GSTIN (15-character)"
                value={gstin}
                maxLength={15}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setGstin(val);
                  if (val.length >= 2 && /^\d{2}$/.test(val.slice(0, 2))) {
                    setStateCode(val.slice(0, 2));
                  }
                }}
                placeholder="24AAAAA0000A1Z5"
              />
              <div className="w-full space-y-1.5">
                <label htmlFor="settings-state-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  State (GST Jurisdiction)
                </label>
                <select
                  id="settings-state-code"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="UPI ID (VPA for payments)"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="merchant@okhdfcbank"
              />
            </div>

            <Input
              label="Store Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop No. 12, Main Market Road..."
            />

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider mb-3">
                Bank Settlement Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Bank Name"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="HDFC Bank"
                />
                <Input
                  label="Account Number"
                  value={bankAccountNo}
                  onChange={(e) => setBankAccountNo(e.target.value)}
                  placeholder="50200012345678"
                />
                <Input
                  label="IFSC Code"
                  value={bankIfsc}
                  maxLength={11}
                  onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                  placeholder="HDFC0001234"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <label htmlFor="settings-footer-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Invoice Footer Note
              </label>
              <textarea
                id="settings-footer-note"
                rows={3}
                value={invoiceFooterNote}
                onChange={(e) => setInvoiceFooterNote(e.target.value)}
                placeholder="Thank you for your business! Goods once sold will not be taken back."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
              />
            </div>
          </CardContent>
          <CardFooter>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Changes reflect immediately on new bills and synced devices.
            </span>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSaving}
              leftIcon={<Save className="w-4 h-4" />}
            >
              Save Profile
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Appearance / Theme Preference */}
      <Card>
        <CardHeader>
          <CardTitle>Workspace Appearance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Choose your preferred workspace theme. Tax invoice previews and printed PDFs always stay bright light-mode for accurate printing.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md" role="group" aria-label="Theme preference">
            {(
              [
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'system', label: 'System', icon: Monitor },
              ] as Array<{ value: ThemeMode; label: string; icon: React.ElementType }>
            ).map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(opt.value)}
                  className={`flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

