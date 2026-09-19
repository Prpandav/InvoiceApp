'use client';

import React from 'react';
import Link from 'next/link';
import { Receipt, Plus, Filter, Download } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function InvoicesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Invoices & Bills</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage tax invoices, monitor payments, and download A4 PDFs.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button size="sm" variant="outline" leftIcon={<Download className="w-4 h-4" />}>
            Export CSV
          </Button>
          <Link href="/invoices/new">
            <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
              + Create Bill
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Receipt className="w-5 h-5 text-blue-600" />
            <CardTitle>Invoice Ledger</CardTitle>
          </div>
          <Button size="sm" variant="ghost" leftIcon={<Filter className="w-4 h-4" />}>
            Filters
          </Button>
        </CardHeader>
        <CardContent className="p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Receipt className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Desktop Invoice Table Ready for Phase 3</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            High-density sorting, filtering, batch operations, and thermal/A4 printing will be populated here in Phase 3.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

