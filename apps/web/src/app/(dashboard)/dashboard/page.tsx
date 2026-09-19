'use client';

import React from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Receipt,
  Users,
  Package,
  Plus,
  ArrowUpRight,
  Building2,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { formatRupees } from '@invoice/shared';

export default function DashboardPage() {
  const { user, business } = useAuth();

  return (
    <div className="space-y-8">
      {/* Top Banner: Store Welcome & Live Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Store Command Center</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Welcome back, {user?.name || 'Merchant'} 👋
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Here is your store&apos;s live financial summary and multi-device activity.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/invoices/new">
            <Button size="md" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
              Create New Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today&apos;s Sales</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {formatRupees(0)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Real-time cloud sync active</span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Outstanding Udhar</span>
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-rose-600 tracking-tight">
                {formatRupees(0)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Receivables from customer accounts
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cash in Hand</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-emerald-700 tracking-tight">
                {formatRupees(0)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Collected cash in drawer
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Catalog Items</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                Active
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-medium">
              Synchronized with mobile barcode scanner
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Layout: Store Info & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Business Profile Status */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-blue-600" />
                <div>
                  <CardTitle>Business Information</CardTitle>
                  <span className="text-xs text-slate-400 font-medium">Active storefront profile used on tax invoices</span>
                </div>
              </div>
              <Link href="/settings">
                <Button size="sm" variant="outline">
                  Edit Profile
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                  <div className="text-[11px] font-bold text-slate-400 uppercase">Registered Store</div>
                  <div className="text-sm font-black text-slate-900 mt-1">
                    {business?.businessName || 'Store Profile Not Configured'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60">
                  <div className="text-[11px] font-bold text-slate-400 uppercase">GSTIN / Tax ID</div>
                  <div className="text-sm font-bold font-mono text-slate-900 mt-1">
                    {business?.gstin || 'Unregistered Dealer (URP)'}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center gap-3">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Support Contact</div>
                    <div className="text-xs font-semibold text-slate-800">{business?.phone || 'N/A'}</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center gap-3">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Email</div>
                    <div className="text-xs font-semibold text-slate-800">{business?.email || user?.email}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Quick Links */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Management</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Link href="/invoices" className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-600 group-hover:scale-105 transition-transform">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">View Invoices</div>
                    <div className="text-[11px] text-slate-500">History, A4 download, WhatsApp share</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
              </Link>

              <Link href="/inventory" className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 group-hover:scale-105 transition-transform">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Manage Inventory</div>
                    <div className="text-[11px] text-slate-500">Price lists, HSN codes, stock alerts</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
              </Link>

              <Link href="/parties" className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all group">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 group-hover:scale-105 transition-transform">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">Khata & Contacts</div>
                    <div className="text-[11px] text-slate-500">Customer balances, payment reminders</div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

