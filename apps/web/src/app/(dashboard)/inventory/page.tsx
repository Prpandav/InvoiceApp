'use client';

import React from 'react';
import { Package, Plus } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export default function InventoryPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Inventory Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Stock quantities, HSN codes, and sale/purchase prices.
          </p>
        </div>
        <Button size="sm" variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
          + Add Product
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-indigo-600" />
            <CardTitle>Catalog Items</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Desktop Inventory Table Ready for Phase 3</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Desktop slide-over drawers for adding and editing products, low-stock threshold alerts, and barcode management.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

