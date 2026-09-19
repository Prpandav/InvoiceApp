'use client';

import React from 'react';
import { Users, UserPlus } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function PartiesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Khata & Contacts</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Customer receivables (Udhar), supplier payables, and WhatsApp reminders.
          </p>
        </div>
        <Button size="sm" variant="primary" leftIcon={<UserPlus className="w-4 h-4" />}>
          + Add Contact
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-emerald-600" />
            <CardTitle>Contact Directory</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Master-Detail Khata Split Ready for Phase 3</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Desktop split layout: browse customers on the left, inspect complete transaction timeline, balances, and WhatsApp reminders on the right.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

