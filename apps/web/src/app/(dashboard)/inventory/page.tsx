'use client';

import React, { useState, useMemo } from 'react';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  Edit2,
  TrendingUp,
  Percent,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { SlideOver } from '@/components/ui/SlideOver';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/components/ui/Toast';
import { useStoreData } from '@/hooks/useStoreData';
import { formatRupees, Product } from '@invoice/shared';

export default function InventoryPage() {
  const { products, addProduct, updateProduct } = useStoreData();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [hsnSacCode, setHsnSacCode] = useState('');
  const [unitOfMeasure, setUnitOfMeasure] = useState('PCS');
  const [salePriceRupees, setSalePriceRupees] = useState('');
  const [purchasePriceRupees, setPurchasePriceRupees] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [taxRate, setTaxRate] = useState('18');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Filtered products list
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.hsnSacCode && p.hsnSacCode.toLowerCase().includes(q));

      const isLow = p.stockQuantity <= (p.lowStockThreshold || 5) && p.stockQuantity > 0;
      const isOut = p.stockQuantity <= 0;

      if (stockFilter === 'LOW') return matchesSearch && isLow;
      if (stockFilter === 'OUT') return matchesSearch && isOut;
      return matchesSearch;
    });
  }, [products, searchQuery, stockFilter]);

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, page, pageSize]);

  // Open Drawer for Add
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setName('');
    setBarcode('');
    setHsnSacCode('');
    setUnitOfMeasure('PCS');
    setSalePriceRupees('');
    setPurchasePriceRupees('');
    setStockQuantity('10');
    setLowStockThreshold('5');
    setTaxRate('18');
    setFormError('');
    setIsDrawerOpen(true);
  };

  // Open Drawer for Edit
  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setBarcode(product.barcode || '');
    setHsnSacCode(product.hsnSacCode || '');
    setUnitOfMeasure(product.unitOfMeasure || 'PCS');
    setSalePriceRupees((product.salePrice / 100).toString());
    setPurchasePriceRupees((product.purchasePrice / 100).toString());
    setStockQuantity(product.stockQuantity.toString());
    setLowStockThreshold(product.lowStockThreshold.toString());
    setTaxRate(product.taxRate.toString());
    setFormError('');
    setIsDrawerOpen(true);
  };

  // Save product handler
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    const saleNum = parseFloat(salePriceRupees);
    if (isNaN(saleNum) || saleNum < 0) {
      setFormError('Please enter a valid selling price.');
      return;
    }

    try {
      setIsSaving(true);
      setFormError('');

      const salePaise = Math.round(saleNum * 100);
      const purchaseRaw = parseFloat(purchasePriceRupees);
      const purchasePaise = !isNaN(purchaseRaw) && purchaseRaw >= 0 ? Math.round(purchaseRaw * 100) : 0;
      const stockRaw = parseFloat(stockQuantity);
      const stockNum = !isNaN(stockRaw) && stockRaw >= 0 ? stockRaw : 0;
      const thresholdRaw = parseFloat(lowStockThreshold);
      const thresholdNum = !isNaN(thresholdRaw) && thresholdRaw >= 0 ? thresholdRaw : 5;
      const taxNum = parseFloat(taxRate) || 0;

      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          name: name.trim(),
          barcode: barcode.trim() || null,
          hsnSacCode: hsnSacCode.trim() || '9999',
          unitOfMeasure,
          salePrice: salePaise,
          purchasePrice: purchasePaise,
          stockQuantity: stockNum,
          lowStockThreshold: thresholdNum,
          taxRate: taxNum,
        });
        toast.success('Product updated', `${name.trim()} saved to catalog.`);
      } else {
        await addProduct({
          name: name.trim(),
          barcode: barcode.trim() || null,
          hsnSacCode: hsnSacCode.trim() || '9999',
          unitOfMeasure,
          salePrice: salePaise,
          purchasePrice: purchasePaise,
          stockQuantity: stockNum,
          lowStockThreshold: thresholdNum,
          taxRate: taxNum,
        });
        toast.success('Product added', `${name.trim()} is ready for billing.`);
      }

      setIsDrawerOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save product.';
      setFormError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Profit Margin calculation
  const saleVal = parseFloat(salePriceRupees) || 0;
  const purchaseVal = parseFloat(purchasePriceRupees) || 0;
  const profitMarginPercent =
    saleVal > 0 ? Math.round(((saleVal - purchaseVal) / saleVal) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Inventory &amp; Price Catalog
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Stock monitoring, HSN classification, and barcode synchronization.
          </p>
        </div>
        <Button
          size="sm"
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
          onClick={handleOpenAdd}
        >
          Add Product
        </Button>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Stock Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter inventory by stock status"
            className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full"
          >
            <button
              type="button"
              role="tab"
              aria-selected={stockFilter === 'ALL'}
              onClick={() => {
                setStockFilter('ALL');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                stockFilter === 'ALL'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              All Items ({products.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stockFilter === 'LOW'}
              onClick={() => {
                setStockFilter('LOW');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                stockFilter === 'LOW'
                  ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              <span>
                Low Stock (
                {
                  products.filter(
                    (p) => p.stockQuantity <= (p.lowStockThreshold ?? 5) && p.stockQuantity > 0
                  ).length
                }
                )
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stockFilter === 'OUT'}
              onClick={() => {
                setStockFilter('OUT');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                stockFilter === 'OUT'
                  ? 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              Out of Stock ({products.filter((p) => p.stockQuantity <= 0).length})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" aria-hidden="true" />
            </div>
            <input
              type="text"
              aria-label="Search inventory products"
              placeholder="Search product, barcode, HSN..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 pl-9 pr-3 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Product Name</th>
                  <th className="px-6 py-3.5">HSN / SAC</th>
                  <th className="px-6 py-3.5">Barcode / SKU</th>
                  <th className="px-6 py-3.5 text-center">Stock Quantity</th>
                  <th className="px-6 py-3.5 text-right">Purchase Price</th>
                  <th className="px-6 py-3.5 text-right">Selling Price</th>
                  <th className="px-6 py-3.5 text-center">Tax Rate</th>
                  <th className="px-6 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      <Package className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">No products found</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Click &apos;+ Add Product&apos; to register items in your catalog.
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((p) => {
                    const isLow =
                      p.stockQuantity <= (p.lowStockThreshold || 5) && p.stockQuantity > 0;
                    const isOut = p.stockQuantity <= 0;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                        <td className="px-6 py-3.5">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{p.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">Unit: {p.unitOfMeasure}</div>
                        </td>
                        <td className="px-6 py-3.5 font-mono text-slate-500 dark:text-slate-400">
                          {p.hsnSacCode || '-'}
                        </td>
                        <td className="px-6 py-3.5 font-mono text-slate-500 dark:text-slate-400 text-xs">
                          {p.barcode || '-'}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <Badge
                            variant={
                              isOut ? 'danger' : isLow ? 'warning' : 'success'
                            }
                          >
                            {p.stockQuantity} {p.unitOfMeasure}
                          </Badge>
                        </td>
                        <td className="px-6 py-3.5 text-right tabular-nums text-slate-500 dark:text-slate-400">
                          {formatRupees(p.purchasePrice)}
                        </td>
                        <td className="px-6 py-3.5 text-right font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatRupees(p.salePrice)}
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold font-mono text-xs">
                            {p.taxRate}%
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(p)}
                            aria-label={`Edit ${p.name}`}
                            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors cursor-pointer"
                            title="Edit product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filteredProducts.length}
            onPageChange={setPage}
            onPageSizeChange={(next) => {
              setPageSize(next);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      {/* SlideOver Drawer: Add / Edit Product */}
      <SlideOver
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingProduct ? 'Edit Catalog Item' : 'New Catalog Product'}
        description="Synchronizes immediately with mobile scanner & web billing"
        width="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDrawerOpen(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="product-catalog-form"
              variant="primary"
              size="sm"
              isLoading={isSaving}
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </Button>
          </>
        }
      >
        <form id="product-catalog-form" onSubmit={handleSaveProduct} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-700 dark:text-rose-300 font-medium">
              {formError}
            </div>
          )}

          <Input
            label="Product Title / Name"
            placeholder="e.g. Royal Basmati Rice 5kg"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Barcode / EAN Code"
              placeholder="e.g. 8901234567890"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
            />
            <Input
              label="HSN / SAC Code"
              placeholder="e.g. 1006"
              value={hsnSacCode}
              onChange={(e) => setHsnSacCode(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="product-uom" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">
                Unit of Measure
              </label>
              <select
                id="product-uom"
                value={unitOfMeasure}
                onChange={(e) => setUnitOfMeasure(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="PCS">PCS (Pieces)</option>
                <option value="BAG">BAG (Bags / Sacks)</option>
                <option value="KG">KG (Kilograms)</option>
                <option value="LTR">LTR (Liters)</option>
                <option value="PKT">PKT (Packets)</option>
                <option value="BOX">BOX (Cartons)</option>
              </select>
            </div>

            <div>
              <label htmlFor="product-gst-rate" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">
                GST Tax Rate
              </label>
              <select
                id="product-gst-rate"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              >
                <option value="0">0% (Nil / Exempted)</option>
                <option value="5">5% (Essential Commodities)</option>
                <option value="12">12% (Standard Low)</option>
                <option value="18">18% (Standard High)</option>
                <option value="28">28% (Luxury / De-merit)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Purchase Cost Price (₹)"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={purchasePriceRupees}
              onChange={(e) => setPurchasePriceRupees(e.target.value)}
            />
            <Input
              label="Retail Selling Price (₹)"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={salePriceRupees}
              onChange={(e) => setSalePriceRupees(e.target.value)}
              required
            />
          </div>

          {/* Dynamic Profit Margin Pill (reflects positive, zero, or negative margin) */}
          {saleVal > 0 && (
            <div
              className={`p-3 rounded-xl border flex items-center justify-between text-sm ${
                Number(profitMarginPercent) < 0
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-900/60 text-rose-800 dark:text-rose-200'
                  : Number(profitMarginPercent) === 0
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-900/60 text-amber-800 dark:text-amber-200'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
                <span>
                  {Number(profitMarginPercent) < 0
                    ? 'Selling Below Cost (Loss):'
                    : 'Estimated Gross Margin:'}
                </span>
              </div>
              <div className="flex items-center gap-0.5 font-bold font-mono tabular-nums text-sm">
                <span>{profitMarginPercent}</span>
                <Percent className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <Input
              label="Current In-Stock Quantity"
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={stockQuantity}
              onChange={(e) => setStockQuantity(e.target.value)}
              required
            />
            <Input
              label="Low Stock Warning Limit"
              type="number"
              min="0"
              step="any"
              placeholder="5"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
            />
          </div>
        </form>
      </SlideOver>
    </div>
  );
}
