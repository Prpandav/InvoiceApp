'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Building2, Save, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { INDIAN_STATES } from '@/lib/indianStates';
import axios from 'axios';

export default function SettingsPage() {
  const { business, refreshBusiness } = useAuth();
  const toast = useToast();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    }
  }, [business]);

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
      <div className="pb-2 border-b border-slate-200/80">
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Business Profile & Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          These details are automatically printed on your tax invoices and synced with your mobile app.
        </p>
      </div>

      {savedSuccess && (
        <div role="status" aria-live="polite" className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          <span>Business settings saved successfully! Synced to cloud.</span>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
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
                <label htmlFor="settings-state-code" className="block text-xs font-semibold text-slate-700">
                  State (GST Jurisdiction)
                </label>
                <select
                  id="settings-state-code"
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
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

            <div className="pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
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

            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <label htmlFor="settings-footer-note" className="block text-xs font-semibold text-slate-700">
                Invoice Footer Note
              </label>
              <textarea
                id="settings-footer-note"
                rows={3}
                value={invoiceFooterNote}
                onChange={(e) => setInvoiceFooterNote(e.target.value)}
                placeholder="Thank you for your business! Goods once sold will not be taken back."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
              />
            </div>
          </CardContent>
          <CardFooter>
            <span className="text-xs text-slate-500">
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
    </div>
  );
}

