'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  UserPlus,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Printer,
  Sparkles,
  ShoppingBag,
  Phone,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { InvoicePrintModal } from '@/components/invoice/InvoicePrintModal';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { getLocalIsoDate } from '@/lib/dates';
import { INDIAN_STATES } from '@/lib/indianStates';
import {
  formatRupees,
  calculateItemTax,
  Product,
  Transaction,
  TransactionItem,
  PaymentMode,
  TransactionStatus,
} from '@invoice/shared';

function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const suffix = `${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
  return `INV-${year}-${suffix}`;
}

interface CartLineItem {
  productId: string;
  productName: string;
  hsnSacCode: string;
  quantity: number;
  unitPricePaise: number;
  taxRatePercent: number;
  discountPaise: number;
  serialNumber?: string;
  warrantyPeriod?: string;
}

export default function NewInvoicePage() {
  const { business } = useAuth();
  const { products, parties, addTransaction, addParty } = useStoreData();
  const toast = useToast();

  // Search & Cart State
  const [productSearch, setProductSearch] = useState('');
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [expandedSerialIds, setExpandedSerialIds] = useState<string[]>([]);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Invoice Settlement State
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string>(() => generateInvoiceNumber());
  const [invoiceDate, setInvoiceDate] = useState<string>(() => getLocalIsoDate());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [discountRupees, setDiscountRupees] = useState<string>('0');
  const [amountPaidRupees, setAmountPaidRupees] = useState<string>('0.00');

  // Modals
  const [isAddPartyOpen, setIsAddPartyOpen] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyPhone, setNewPartyPhone] = useState('');
  const [newPartyGstin, setNewPartyGstin] = useState('');
  const [newPartyStateCode, setNewPartyStateCode] = useState<string>(business?.stateCode || '24');
  const [isCreatingParty, setIsCreatingParty] = useState(false);
  const [newPartyError, setNewPartyError] = useState('');

  // Print Modal State
  const [savedInvoice, setSavedInvoice] = useState<Transaction | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successBanner, setSuccessBanner] = useState(false);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  // Focus search input on mount
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Selected party object
  const selectedParty = useMemo(() => {
    return parties.find((p) => p.id === selectedPartyId) || null;
  }, [parties, selectedPartyId]);

  // Filtered parties for search combobox
  const filteredParties = useMemo(() => {
    const customerParties = parties.filter(
      (p) => p.partyType === 'CUSTOMER' || p.partyType === 'BOTH'
    );
    if (!partySearchQuery.trim()) return customerParties;
    const q = partySearchQuery.toLowerCase().trim();
    return customerParties.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.phoneNumber && p.phoneNumber.includes(q)) ||
        (p.gstin && p.gstin.toLowerCase().includes(q))
    );
  }, [parties, partySearchQuery]);

  // Serial & warranty item helpers (keyed by stable productId)
  const toggleExpandSerial = (productId: string) => {
    setExpandedSerialIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const updateItemSerial = (productId: string, val: string) => {
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, serialNumber: val } : item))
    );
  };

  const updateItemWarranty = (productId: string, val: string) => {
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, warrantyPeriod: val } : item))
    );
  };

  // Autocomplete products
  const searchResults = useMemo(() => {
    if (!productSearch.trim()) return [];
    const q = productSearch.toLowerCase().trim();
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q)) ||
          (p.hsnSacCode && p.hsnSacCode.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [products, productSearch]);

  // Add product to cart (with out-of-stock / stock limit warning)
  const handleAddToCart = (product: Product) => {
    const existingItem = cart.find((item) => item.productId === product.id);
    const nextQty = (existingItem?.quantity || 0) + 1;
    if (product.stockQuantity <= 0) {
      toast.warning(
        'Out of stock',
        `${product.name} has 0 stock remaining. Added to bill—verify inventory.`
      );
    } else if (nextQty > product.stockQuantity) {
      toast.warning(
        'Exceeds available stock',
        `${product.name} only has ${product.stockQuantity} in stock.`
      );
    }

    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.productId === product.id);
      if (existingIdx >= 0) {
        return prev.map((item, i) =>
          i === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          hsnSacCode: product.hsnSacCode || '9999',
          quantity: 1,
          unitPricePaise: product.salePrice,
          taxRatePercent: product.taxRate,
          discountPaise: 0,
        },
      ];
    });
    setProductSearch('');
    searchInputRef.current?.focus();
  };

  // Barcode enter key support
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && productSearch.trim()) {
      e.preventDefault();
      const exactMatch = products.find(
        (p) =>
          (p.barcode && p.barcode.toLowerCase() === productSearch.toLowerCase().trim()) ||
          p.name.toLowerCase() === productSearch.toLowerCase().trim()
      );
      if (exactMatch) {
        handleAddToCart(exactMatch);
      } else if (searchResults.length > 0) {
        handleAddToCart(searchResults[0]);
      }
    }
  };

  // Stable ref for keyboard shortcuts so window listener binds once
  const shortcutStateRef = useRef<{
    save: (openPrint: boolean) => void;
    blocked: boolean;
  }>({ save: () => {}, blocked: false });

  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (shortcutStateRef.current.blocked) return;
      if (e.key === 'F2') {
        e.preventDefault();
        shortcutStateRef.current.save(false);
      } else if (e.key === 'F9') {
        e.preventDefault();
        shortcutStateRef.current.save(true);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, []);

  // Modify cart quantity (by stable productId)
  const updateQuantity = (productId: string, delta: number) => {
    const product = productById.get(productId);
    setCart((prev) =>
      prev.flatMap((item) => {
        if (item.productId !== productId) return [item];
        const newQty = item.quantity + delta;
        if (newQty <= 0) return [];
        if (delta > 0 && product && newQty > product.stockQuantity) {
          toast.warning(
            'Stock limit reached',
            `Only ${product.stockQuantity} ${product.unitOfMeasure || 'units'} available for ${product.name}.`
          );
        }
        return [{ ...item, quantity: newQty }];
      })
    );
  };

  const removeCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
    setExpandedSerialIds((prev) => prev.filter((id) => id !== productId));
  };

  // Calculations
  const businessState = business?.stateCode || '24';
  const customerState = selectedParty?.stateCode || businessState;

  const totals = useMemo(() => {
    let subtotalPaise = 0;
    let cgstPaise = 0;
    let sgstPaise = 0;
    let igstPaise = 0;
    let totalTaxPaise = 0;

    cart.forEach((item) => {
      const tax = calculateItemTax(
        item.unitPricePaise,
        item.quantity,
        item.discountPaise,
        item.taxRatePercent,
        businessState,
        customerState
      );
      subtotalPaise += tax.taxableBasePaise;
      cgstPaise += tax.cgstPaise;
      sgstPaise += tax.sgstPaise;
      igstPaise += tax.igstPaise;
      totalTaxPaise += tax.totalTaxPaise;
    });

    const flatDiscountRaw = parseFloat(discountRupees);
    const flatDiscountPaise =
      !isNaN(flatDiscountRaw) && flatDiscountRaw > 0 ? Math.round(flatDiscountRaw * 100) : 0;
    const calculatedGrandTotal = Math.max(0, subtotalPaise + totalTaxPaise - flatDiscountPaise);

    // Round off to nearest whole rupee (100 paise)
    const nearestRupeePaise = Math.round(calculatedGrandTotal / 100) * 100;
    const roundOffPaise = nearestRupeePaise - calculatedGrandTotal;
    const finalGrandTotalPaise = nearestRupeePaise;

    return {
      subtotalPaise,
      cgstPaise,
      sgstPaise,
      igstPaise,
      totalTaxPaise,
      flatDiscountPaise,
      roundOffPaise,
      grandTotalPaise: finalGrandTotalPaise,
    };
  }, [cart, discountRupees, businessState, customerState]);

  // Synchronize default amount paid when NOT in CREDIT mode (never snap back when user clears field in CREDIT mode)
  useEffect(() => {
    if (paymentMode !== 'CREDIT') {
      setAmountPaidRupees((totals.grandTotalPaise / 100).toFixed(2));
    }
  }, [totals.grandTotalPaise, paymentMode]);

  // Save invoice handler
  const handleSaveInvoice = useCallback(async (openPrint: boolean) => {
    if (isSaving) return;
    setValidationError(null);

    if (!selectedPartyId || !selectedParty) {
      const msg = 'Customer is required. Please select or add a customer to generate this bill.';
      setValidationError(msg);
      toast.warning('Customer required', 'Select or create a customer before saving.');
      return;
    }

    if (cart.length === 0) {
      toast.warning('Cart is empty', 'Add at least one item to create an invoice.');
      return;
    }

    try {
      setIsSaving(true);

      const rawPaid = parseFloat(amountPaidRupees);
      const paidPaise =
        paymentMode === 'CREDIT'
          ? Math.min(totals.grandTotalPaise, Math.max(0, Math.round((isNaN(rawPaid) ? 0 : rawPaid) * 100)))
          : totals.grandTotalPaise;

      let status: TransactionStatus = 'PAID';
      if (paidPaise <= 0) {
        status = 'UNPAID';
      } else if (paidPaise < totals.grandTotalPaise) {
        status = 'PARTIAL';
      }

      const itemsPayload: TransactionItem[] = cart.map((item, idx) => {
        const tax = calculateItemTax(
          item.unitPricePaise,
          item.quantity,
          item.discountPaise,
          item.taxRatePercent,
          businessState,
          customerState
        );
        return {
          id: `item-${Date.now()}-${idx}`,
          transactionId: '',
          productId: item.productId,
          productName: item.productName,
          hsnSacCode: item.hsnSacCode,
          serialNumber: item.serialNumber?.trim() || null,
          warrantyPeriod: item.warrantyPeriod?.trim() || null,
          quantity: item.quantity,
          unitPrice: item.unitPricePaise,
          discountAmount: item.discountPaise,
          taxAmount: tax.totalTaxPaise,
          total: tax.grandTotalPaise,
        };
      });

      const [yr, mo, dy] = invoiceDate.split('-').map(Number);
      const localDateObj =
        yr && mo && dy ? new Date(yr, mo - 1, dy, new Date().getHours(), new Date().getMinutes()) : new Date();

      const newTxn = await addTransaction(
        {
          transactionType: 'SALE',
          invoiceNumber,
          partyId: selectedParty.id,
          partyName: selectedParty.name,
          placeOfSupplyStateCode: customerState,
          date: localDateObj.toISOString(),
          subtotal: totals.subtotalPaise,
          discountAmount: totals.flatDiscountPaise,
          cgstAmount: totals.cgstPaise,
          sgstAmount: totals.sgstPaise,
          igstAmount: totals.igstPaise,
          roundOffAmount: totals.roundOffPaise,
          grandTotal: totals.grandTotalPaise,
          paidAmount: paidPaise,
          paymentMode,
          status,
          isVoided: 0,
        },
        itemsPayload
      );

      setSavedInvoice(newTxn);
      setSuccessBanner(true);
      toast.success('Invoice saved', `${newTxn.invoiceNumber} (${formatRupees(newTxn.grandTotal)}) recorded.`);

      if (openPrint) {
        setIsPrintModalOpen(true);
      }
    } catch (err) {
      console.error('Invoice creation error:', err);
      toast.error('Failed to save invoice', 'Please check inputs and try again.');
    } finally {
      setIsSaving(false);
    }
  }, [
    isSaving,
    selectedPartyId,
    selectedParty,
    cart,
    amountPaidRupees,
    paymentMode,
    totals,
    businessState,
    customerState,
    invoiceDate,
    invoiceNumber,
    addTransaction,
    toast,
  ]);

  // Keep shortcut ref up to date
  useEffect(() => {
    shortcutStateRef.current = {
      save: handleSaveInvoice,
      blocked: isSaving || isAddPartyOpen || isPrintModalOpen || isClearConfirmOpen,
    };
  }, [handleSaveInvoice, isSaving, isAddPartyOpen, isPrintModalOpen, isClearConfirmOpen]);

  // Reset for next invoice (regenerates invoice number, resets date & payment mode)
  const handleResetForNext = () => {
    setCart([]);
    setSelectedPartyId('');
    setPartySearchQuery('');
    setValidationError(null);
    setExpandedSerialIds([]);
    setDiscountRupees('0');
    setPaymentMode('CASH');
    setAmountPaidRupees('0.00');
    setInvoiceDate(getLocalIsoDate());
    setInvoiceNumber(generateInvoiceNumber());
    setSuccessBanner(false);
    setSavedInvoice(null);
    searchInputRef.current?.focus();
  };

  // Create new customer inline
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartyName.trim()) {
      setNewPartyError('Customer name is required.');
      return;
    }

    try {
      setIsCreatingParty(true);
      setNewPartyError('');
      const created = await addParty({
        name: newPartyName.trim(),
        phoneNumber: newPartyPhone.trim() || null,
        gstin: newPartyGstin.trim().toUpperCase() || null,
        partyType: 'CUSTOMER',
        stateCode: newPartyStateCode || businessState,
        balance: 0,
      });

      setSelectedPartyId(created.id);
      setPartySearchQuery('');
      setValidationError(null);
      setIsAddPartyOpen(false);
      setNewPartyName('');
      setNewPartyPhone('');
      setNewPartyGstin('');
      toast.success('Customer created', `${created.name} selected for this bill.`);
    } catch (err) {
      console.error('Inline customer create failed:', err);
      setNewPartyError('Failed to save customer. Please try again.');
    } finally {
      setIsCreatingParty(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            aria-label="Back to invoices"
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-blue-500/40 transition-colors text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
              <span>POS Billing Terminal</span>
              <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold">
                {invoiceNumber}
              </span>
            </h1>
            <p className="text-xs text-slate-500">
              High-speed retail invoicing with barcode support &amp; GST auto-calculation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden md:inline text-slate-500 font-mono text-[11px]">
            Shortcuts:{' '}
            <kbd className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-300 text-slate-700">
              F2
            </kbd>{' '}
            Save ·{' '}
            <kbd className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-300 text-slate-700">
              F9
            </kbd>{' '}
            Save &amp; Print
          </span>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successBanner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-900 font-semibold animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Invoice saved and synchronized to cloud successfully!</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={() => setIsPrintModalOpen(true)}
            >
              Print Document
            </Button>
            <Button size="sm" variant="primary" onClick={handleResetForNext}>
              + New Bill
            </Button>
          </div>
        </div>
      )}

      {/* Two Pane Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane: Search & Cart Items Grid (7 Columns) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Live Product Search & Barcode Bar */}
          <div className="relative">
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                <Search className="w-4 h-4" />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search products or scan barcode"
                placeholder="Scan barcode or type item title, HSN... (Press Enter to add)"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full h-11 pl-10 pr-4 text-xs rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-xs transition-all font-medium"
              />
            </div>

            {/* Autocomplete Dropdown */}
            {searchResults.length > 0 && (
              <div
                role="listbox"
                aria-label="Product search results"
                className="absolute top-12 left-0 right-0 z-30 bg-white rounded-xl shadow-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden"
              >
                {searchResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => handleAddToCart(p)}
                    className="w-full text-left p-3 hover:bg-blue-50 focus:bg-blue-50 focus:outline-hidden cursor-pointer transition-colors flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        HSN: {p.hsnSacCode} ·{' '}
                        <span
                          className={
                            p.stockQuantity <= 0
                              ? 'text-rose-600 font-semibold'
                              : p.stockQuantity <= (p.lowStockThreshold ?? 5)
                                ? 'text-amber-700 font-semibold'
                                : 'text-emerald-700 font-semibold'
                          }
                        >
                          Stock: {p.stockQuantity} {p.unitOfMeasure}
                        </span>{' '}
                        · GST: {p.taxRate}%
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-bold text-slate-900 font-mono tabular-nums text-sm">
                        {formatRupees(p.salePrice)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cart Items Table */}
          <Card>
            <CardHeader className="py-3 px-4 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-xs">Invoice Items ({cart.length})</CardTitle>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsClearConfirmOpen(true)}
                  className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </CardHeader>

            <CardContent className="p-0">
              {cart.length === 0 ? (
                <div className="p-12 text-center text-slate-400 space-y-2">
                  <Receipt className="w-10 h-10 mx-auto text-slate-300" />
                  <h3 className="text-sm font-bold text-slate-700">No items added to bill</h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Use the search bar above or scan barcodes with your USB/Bluetooth scanner.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] font-bold text-slate-400 uppercase">
                        <th className="py-2.5 px-4">#</th>
                        <th className="py-2.5 px-3">Item Description</th>
                        <th className="py-2.5 px-2 text-center">Rate</th>
                        <th className="py-2.5 px-3 text-center">Quantity</th>
                        <th className="py-2.5 px-3 text-right">Tax (GST)</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                        <th className="py-2.5 px-3 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cart.map((item, idx) => {
                        const tax = calculateItemTax(
                          item.unitPricePaise,
                          item.quantity,
                          item.discountPaise,
                          item.taxRatePercent,
                          businessState,
                          customerState
                        );

                        const sourceProduct = productById.get(item.productId);
                        const overStock = sourceProduct ? item.quantity > sourceProduct.stockQuantity : false;

                        return (
                          <tr key={item.productId} className="hover:bg-slate-50/50">
                            <td className="py-3 px-4 font-mono text-slate-500">{idx + 1}</td>
                            <td className="py-3 px-3 font-bold text-slate-900">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>{item.productName}</span>
                                {overStock && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                    Low stock ({sourceProduct?.stockQuantity})
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-mono text-slate-500 font-normal">
                                HSN: {item.hsnSacCode} · {item.taxRatePercent}% GST
                              </span>
                              <div className="mt-1.5">
                                {expandedSerialIds.includes(item.productId) ||
                                item.serialNumber ||
                                item.warrantyPeriod ? (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    <input
                                      type="text"
                                      aria-label={`Serial or IMEI for ${item.productName}`}
                                      placeholder="Serial / IMEI"
                                      value={item.serialNumber || ''}
                                      onChange={(e) =>
                                        updateItemSerial(item.productId, e.target.value)
                                      }
                                      className="h-8 px-2 text-xs rounded-lg border border-slate-300 bg-white w-32 font-mono text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                                    />
                                    <input
                                      type="text"
                                      aria-label={`Warranty period for ${item.productName}`}
                                      placeholder="Warranty"
                                      value={item.warrantyPeriod || ''}
                                      onChange={(e) =>
                                        updateItemWarranty(item.productId, e.target.value)
                                      }
                                      className="h-8 px-2 text-xs rounded-lg border border-slate-300 bg-white w-24 text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-hidden"
                                    />
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandSerial(item.productId)}
                                    className="text-[11px] text-blue-600 hover:underline font-medium cursor-pointer"
                                  >
                                    + Serial / Warranty
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-center font-mono tabular-nums font-medium text-slate-700">
                              {formatRupees(item.unitPricePaise)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white overflow-hidden shadow-2xs">
                                <button
                                  type="button"
                                  aria-label={`Decrease quantity for ${item.productName}`}
                                  onClick={() => updateQuantity(item.productId, -1)}
                                  className="p-2 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                                >
                                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <span className="w-8 text-center font-bold font-mono tabular-nums text-xs text-slate-900 select-none">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Increase quantity for ${item.productName}`}
                                  onClick={() => updateQuantity(item.productId, 1)}
                                  className="p-2 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              {formatRupees(tax.totalTaxPaise)}
                            </td>
                            <td className="py-3 px-3 text-right font-bold font-mono tabular-nums text-slate-900">
                              {formatRupees(tax.grandTotalPaise)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <button
                                type="button"
                                aria-label={`Remove ${item.productName} from bill`}
                                onClick={() => removeCartItem(item.productId)}
                                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick-Pick Popular Catalog Items */}
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              <span>Quick-Add Catalog</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {products.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleAddToCart(p)}
                  className="p-2.5 rounded-xl bg-white border border-slate-200/80 hover:border-blue-500 hover:bg-blue-50/50 text-left transition-all shadow-2xs group"
                >
                  <div className="font-bold text-xs text-slate-800 truncate group-hover:text-blue-600">
                    {p.name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <span className="font-mono font-black text-slate-900">
                      {formatRupees(p.salePrice)}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        p.stockQuantity <= 0
                          ? 'text-rose-600'
                          : p.stockQuantity <= (p.lowStockThreshold ?? 5)
                            ? 'text-amber-700'
                            : 'text-emerald-700'
                      }`}
                    >
                      {p.stockQuantity <= 0 ? 'Out of stock' : `Stock: ${p.stockQuantity}`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Pane: Sticky Settlement & Customer Selection (5 Columns) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="sticky top-4">
            <CardHeader className="py-3.5 px-5 border-b border-slate-100">
              <CardTitle className="text-sm">Invoice Summary &amp; Settlement</CardTitle>
            </CardHeader>

            <CardContent className="p-5 space-y-4 text-xs">
              {/* Customer Selector (MANDATORY) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <span>Customer / Billed To</span>
                    <span className="text-amber-700 text-[11px] font-bold">* Required</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPartyName('');
                      setNewPartyPhone('');
                      setNewPartyGstin('');
                      setNewPartyStateCode(businessState);
                      setNewPartyError('');
                      setIsAddPartyOpen(true);
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Customer</span>
                  </button>
                </div>

                {validationError && (
                  <div className="mb-2 p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span>{validationError}</span>
                  </div>
                )}

                {selectedParty ? (
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0 mr-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shrink-0">
                        {selectedParty.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate text-xs">
                          {selectedParty.name}
                        </div>
                        <div className="text-[11px] text-slate-600 truncate flex flex-wrap items-center gap-2 mt-0.5">
                          {selectedParty.phoneNumber && (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3" aria-hidden="true" />
                              {selectedParty.phoneNumber}
                            </span>
                          )}
                          {selectedParty.gstin && <span>GST: {selectedParty.gstin}</span>}
                          <span
                            className={
                              selectedParty.balance > 0
                                ? 'text-rose-600 font-bold'
                                : 'text-slate-400 font-medium'
                            }
                          >
                            Udhar: {formatRupees(selectedParty.balance)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPartyId('');
                        setPartySearchQuery('');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-100/50 shadow-2xs shrink-0 transition-colors"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div
                    className={`p-2.5 rounded-xl border ${
                      validationError
                        ? 'border-rose-300 bg-rose-50/40'
                        : 'border-amber-300 bg-amber-50/40'
                    } space-y-2`}
                  >
                    <div className="relative">
                      <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                        <Search className="w-3.5 h-3.5" />
                      </div>
                      <input
                        type="text"
                        placeholder="Search customer by name, phone..."
                        value={partySearchQuery}
                        onChange={(e) => {
                          setPartySearchQuery(e.target.value);
                          setValidationError(null);
                        }}
                        className="w-full h-8 pl-8 pr-2.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      />
                    </div>

                    <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                      {filteredParties.length === 0 ? (
                        <div className="p-3 text-center text-slate-400 text-[11px]">
                          <p>No customer found</p>
                          <button
                            type="button"
                            onClick={() => {
                              setNewPartyName(partySearchQuery);
                              setIsAddPartyOpen(true);
                            }}
                            className="mt-1 text-blue-600 font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>Create &quot;{partySearchQuery || 'Customer'}&quot;</span>
                          </button>
                        </div>
                      ) : (
                        filteredParties.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedPartyId(p.id);
                              setPartySearchQuery('');
                              setValidationError(null);
                            }}
                            className="w-full px-2.5 py-1.5 text-left hover:bg-blue-50 transition-colors flex items-center justify-between"
                          >
                            <div className="truncate">
                              <span className="font-bold text-slate-900 text-xs">{p.name}</span>
                              {p.phoneNumber && (
                                <span className="text-[10px] text-slate-500 ml-1.5 font-mono">
                                  ({p.phoneNumber})
                                </span>
                              )}
                            </div>
                            <span
                              className={`text-[10px] font-mono shrink-0 ml-2 ${
                                p.balance > 0 ? 'text-rose-600 font-bold' : 'text-slate-400'
                              }`}
                            >
                              Udhar: {formatRupees(p.balance)}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Bill Date */}
              <div>
                <label htmlFor="pos-invoice-date" className="font-semibold text-slate-700 mb-1.5 block">
                  Invoice Date
                </label>
                <input
                  id="pos-invoice-date"
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Price Calculation Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Subtotal:</span>
                  <span className="font-mono font-bold">{formatRupees(totals.subtotalPaise)}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>CGST (Central Tax):</span>
                  <span className="font-mono">{formatRupees(totals.cgstPaise)}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>SGST (State Tax):</span>
                  <span className="font-mono">{formatRupees(totals.sgstPaise)}</span>
                </div>

                {totals.igstPaise > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>IGST (Interstate):</span>
                    <span className="font-mono">{formatRupees(totals.igstPaise)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                  <label htmlFor="pos-discount" className="text-slate-700 font-medium">
                    Special Discount (₹):
                  </label>
                  <input
                    id="pos-discount"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={discountRupees}
                    onChange={(e) => setDiscountRupees(e.target.value)}
                    className="w-24 h-8 text-right px-2 rounded-lg bg-white border border-slate-300 text-xs font-mono tabular-nums font-bold focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {totals.roundOffPaise !== 0 && (
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>Round Off:</span>
                    <span className="font-mono">{formatRupees(totals.roundOffPaise)}</span>
                  </div>
                )}

                <div className="flex justify-between pt-2 border-t-2 border-slate-900 text-base font-black text-slate-900">
                  <span>Grand Total:</span>
                  <span className="font-mono text-blue-600 text-lg">
                    {formatRupees(totals.grandTotalPaise)}
                  </span>
                </div>
              </div>

              {/* Payment Mode */}
              <div>
                <span className="font-semibold text-slate-700 mb-1.5 block">Payment Mode</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="group" aria-label="Payment mode">
                  {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CREDIT'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={paymentMode === mode}
                      onClick={() => {
                        setPaymentMode(mode);
                        if (mode === 'CREDIT') {
                          setAmountPaidRupees('0.00');
                        }
                      }}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        paymentMode === mode
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {mode === 'CREDIT'
                          ? 'Udhar'
                          : mode === 'BANK_TRANSFER'
                            ? 'Bank'
                            : mode === 'CARD'
                              ? 'Card'
                              : mode}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount Paid (if Credit) */}
              {paymentMode === 'CREDIT' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5">
                  <label htmlFor="pos-credit-advance" className="font-bold text-amber-900 block">
                    Initial Advance Received (₹)
                  </label>
                  <input
                    id="pos-credit-advance"
                    type="number"
                    min="0"
                    max={(totals.grandTotalPaise / 100).toFixed(2)}
                    step="0.01"
                    value={amountPaidRupees}
                    onChange={(e) => setAmountPaidRupees(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-9 px-3 rounded-lg bg-white border border-amber-300 font-mono tabular-nums font-bold text-amber-900 text-xs focus:outline-hidden focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                  />
                  <div className="text-[11px] text-amber-800">
                    Remaining balance of{' '}
                    <strong>
                      {formatRupees(
                        Math.max(
                          0,
                          totals.grandTotalPaise -
                            Math.round((parseFloat(amountPaidRupees) || 0) * 100)
                        )
                      )}
                    </strong>{' '}
                    will be added to customer&apos;s Udhar ledger.
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <Button
                  className="w-full"
                  size="lg"
                  variant="primary"
                  isLoading={isSaving}
                  disabled={cart.length === 0}
                  onClick={() => handleSaveInvoice(false)}
                >
                  Save Invoice (F2)
                </Button>

                <Button
                  className="w-full"
                  size="md"
                  variant="outline"
                  leftIcon={<Printer className="w-4 h-4" />}
                  disabled={cart.length === 0 || isSaving}
                  onClick={() => handleSaveInvoice(true)}
                >
                  Save & Print A4 / Thermal (F9)
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modal 1: Inline Create Customer */}
      <Modal
        isOpen={isAddPartyOpen}
        onClose={() => setIsAddPartyOpen(false)}
        title="Add New Customer"
        description="Quickly register customer for this invoice"
        maxWidth="sm"
      >
        <form onSubmit={handleCreateCustomer} className="space-y-4">
          {newPartyError && (
            <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {newPartyError}
            </div>
          )}

          <Input
            label="Customer Name"
            placeholder="e.g. Ramesh Patel"
            value={newPartyName}
            onChange={(e) => setNewPartyName(e.target.value)}
            required
            autoFocus
          />

          <Input
            label="Phone Number"
            type="tel"
            placeholder="9876543210"
            value={newPartyPhone}
            onChange={(e) => setNewPartyPhone(e.target.value)}
          />

          <Input
            label="GSTIN (Optional)"
            maxLength={15}
            placeholder="24AAAAA0000A1Z5"
            value={newPartyGstin}
            onChange={(e) => {
              const val = e.target.value.toUpperCase();
              setNewPartyGstin(val);
              if (val.length >= 2 && /^\d{2}$/.test(val.slice(0, 2))) {
                setNewPartyStateCode(val.slice(0, 2));
              }
            }}
          />

          <div>
            <label htmlFor="pos-party-state" className="block text-xs font-semibold text-slate-700 mb-1.5">
              State (GST Place of Supply)
            </label>
            <select
              id="pos-party-state"
              value={newPartyStateCode}
              onChange={(e) => setNewPartyStateCode(e.target.value)}
              className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddPartyOpen(false)}
              disabled={isCreatingParty}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isCreatingParty}>
              Save &amp; Select
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Clear Cart */}
      <ConfirmDialog
        isOpen={isClearConfirmOpen}
        onClose={() => setIsClearConfirmOpen(false)}
        onConfirm={() => {
          setCart([]);
          setExpandedSerialIds([]);
          setIsClearConfirmOpen(false);
        }}
        title="Clear all items from cart?"
        description="This removes every item currently added to this draft bill. Saved invoices are unaffected."
        confirmLabel="Clear Cart"
        cancelLabel="Keep Items"
        variant="danger"
      />

      {/* Modal 2: Print Engine (A4 / 80mm / 58mm Thermal) */}
      <InvoicePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoice={savedInvoice}
        business={business}
        partyPhone={selectedParty?.phoneNumber}
      />
    </div>
  );
}

