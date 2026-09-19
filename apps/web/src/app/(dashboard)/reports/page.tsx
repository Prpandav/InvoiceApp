'use client';

import React from 'react';
import { BarChart3, FileSpreadsheet } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reports & Compliance</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Day-End Z-Reports, cash reconciliation, and GSTR-1 government filings.
          </p>
        </div>
        <Button size="sm" variant="primary" leftIcon={<FileSpreadsheet className="w-4 h-4" />}>
          Run Z-Report
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-purple-600" />
            <CardTitle>Financial Analytics</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Reports Suite Ready for Phase 3</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Full cash reconciliation, sales breakdowns by payment mode, and 1-click GSTR-1 CSV exports.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

