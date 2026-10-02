'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { InvoicePrintModal } from '@/components/invoice/InvoicePrintModal';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import {
  formatRupees,
  calculateItemTax,
  Product,
  Transaction,
  TransactionItem,
  PaymentMode,
  TransactionStatus,
} from '@invoice/shared';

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

  // Search & Cart State
  const [productSearch, setProductSearch] = useState('');
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [expandedSerialIdxs, setExpandedSerialIdxs] = useState<number[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Invoice Settlement State
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [invoiceNumber] = useState(`INV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [discountRupees, setDiscountRupees] = useState<string>('0');
  const [amountPaidRupees, setAmountPaidRupees] = useState<string>('');

  // Modals
  const [isAddPartyOpen, setIsAddPartyOpen] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyPhone, setNewPartyPhone] = useState('');
  const [newPartyGstin, setNewPartyGstin] = useState('');

  // Print Modal State
  const [savedInvoice, setSavedInvoice] = useState<Transaction | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successBanner, setSuccessBanner] = useState(false);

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

  // Serial & warranty item helpers
  const toggleExpandSerial = (idx: number) => {
    setExpandedSerialIdxs((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const updateItemSerial = (idx: number, val: string) => {
    setCart((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], serialNumber: val };
      return copy;
    });
  };

  const updateItemWarranty = (idx: number, val: string) => {
    setCart((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], warrantyPeriod: val };
      return copy;
    });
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
          (p.hsnSacCode && p.hsnSacCode.includes(q))
      )
      .slice(0, 6);
  }, [products, productSearch]);

  // Add product to cart
  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.productId === product.id);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx].quantity += 1;
        return copy;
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

  // Keyboard Shortcuts: F2 to Save, F9 to Save & Print
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        handleSaveInvoice(false);
      } else if (e.key === 'F9') {
        e.preventDefault();
        handleSaveInvoice(true);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  });

  // Modify cart quantity
  const updateQuantity = (idx: number, delta: number) => {
    setCart((prev) => {
      const copy = [...prev];
      const newQty = copy[idx].quantity + delta;
      if (newQty <= 0) {
        return copy.filter((_, i) => i !== idx);
      }
      copy[idx].quantity = newQty;
      return copy;
    });
  };

  const removeCartItem = (idx: number) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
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

    const flatDiscountPaise = Math.round((parseFloat(discountRupees) || 0) * 100);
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
      roundOffPaise,
      grandTotalPaise: finalGrandTotalPaise,
    };
  }, [cart, discountRupees, businessState, customerState]);

  // Synchronize default amount paid with grand total
  useEffect(() => {
    if (!amountPaidRupees || paymentMode !== 'CREDIT') {
      setAmountPaidRupees((totals.grandTotalPaise / 100).toFixed(2));
    }
  }, [totals.grandTotalPaise, paymentMode, amountPaidRupees]);

  // Save invoice handler
  const handleSaveInvoice = async (openPrint: boolean) => {
    setValidationError(null);

    if (!selectedPartyId || !selectedParty) {
      setValidationError('Customer is required. Please select or add a customer to generate this bill.');
      alert('Customer Required: Please select or add a customer to generate this bill.');
      return;
    }

    if (cart.length === 0) {
      alert('Please add at least one item to the invoice.');
      return;
    }

    try {
      setIsSaving(true);

      const paidPaise =
        paymentMode === 'CREDIT'
          ? Math.round((parseFloat(amountPaidRupees) || 0) * 100)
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

      const newTxn = await addTransaction(
        {
          transactionType: 'SALE',
          invoiceNumber,
          partyId: selectedParty.id,
          partyName: selectedParty.name,
          placeOfSupplyStateCode: customerState,
          date: new Date(invoiceDate).toISOString(),
          subtotal: totals.subtotalPaise,
          discountAmount: Math.round((parseFloat(discountRupees) || 0) * 100),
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

      if (openPrint) {
        setIsPrintModalOpen(true);
      }
    } catch (err) {
      console.error('Invoice creation error:', err);
      alert('Failed to save invoice. Please check parameters.');
    } finally {
      setIsSaving(false);
    }
  };

  // Reset for next invoice
  const handleResetForNext = () => {
    setCart([]);
    setSelectedPartyId('');
    setPartySearchQuery('');
    setValidationError(null);
    setExpandedSerialIdxs([]);
    setDiscountRupees('0');
    setSuccessBanner(false);
    setSavedInvoice(null);
    searchInputRef.current?.focus();
  };

  // Create new customer inline
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartyName.trim()) return;

    const created = await addParty({
      name: newPartyName.trim(),
      phoneNumber: newPartyPhone.trim() || null,
      gstin: newPartyGstin.trim().toUpperCase() || null,
      partyType: 'CUSTOMER',
      stateCode: businessState,
      balance: 0,
    });

    setSelectedPartyId(created.id);
    setPartySearchQuery('');
    setValidationError(null);
    setIsAddPartyOpen(false);
    setNewPartyName('');
    setNewPartyPhone('');
    setNewPartyGstin('');
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 transition-colors text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>POS Billing Terminal</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold">
                {invoiceNumber}
              </span>
            </h1>
            <p className="text-[11px] text-slate-500">
              High-speed retail invoicing with barcode support & multi-device sync
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden md:inline text-slate-400 font-mono text-[11px]">
            Shortcuts: <kbd className="bg-slate-100 px-1.5 py-0.5 rounded border">F2</kbd> Save |{' '}
            <kbd className="bg-slate-100 px-1.5 py-0.5 rounded border">F9</kbd> Save & Print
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
                placeholder="Scan barcode or type item title, HSN... (Press Enter to add)"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full h-11 pl-10 pr-4 text-xs rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-xs transition-all font-medium"
              />
            </div>

            {/* Autocomplete Dropdown */}
            {searchResults.length > 0 && (
              <div className="absolute top-12 left-0 right-0 z-30 bg-white rounded-xl shadow-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
                {searchResults.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => handleAddToCart(p)}
                    className="p-3 hover:bg-blue-50 cursor-pointer transition-colors flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        HSN: {p.hsnSacCode} | Stock: {p.stockQuantity} {p.unitOfMeasure} | GST: {p.taxRate}%
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-slate-900 font-mono text-sm">
                        {formatRupees(p.salePrice)}
                      </span>
                    </div>
                  </div>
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
                  onClick={() => setCart([])}
                  className="text-[11px] font-bold text-rose-600 hover:underline"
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

                        return (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-3 px-4 font-mono text-slate-400">{idx + 1}</td>
                            <td className="py-3 px-3 font-bold text-slate-900">
                              <div>{item.productName}</div>
                              <span className="text-[10px] font-mono text-slate-400 font-normal">
                                HSN: {item.hsnSacCode} | {item.taxRatePercent}% GST
                              </span>
                              <div className="mt-1">
                                {expandedSerialIdxs.includes(idx) || item.serialNumber || item.warrantyPeriod ? (
                                  <div className="flex items-center gap-1.5 pt-0.5">
                                    <input
                                      type="text"
                                      placeholder="Serial / IMEI"
                                      value={item.serialNumber || ''}
                                      onChange={(e) => updateItemSerial(idx, e.target.value)}
                                      className="h-5 px-1.5 text-[10px] rounded border border-slate-200 bg-white w-24 font-mono text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Warranty"
                                      value={item.warrantyPeriod || ''}
                                      onChange={(e) => updateItemWarranty(idx, e.target.value)}
                                      className="h-5 px-1.5 text-[10px] rounded border border-slate-200 bg-white w-20 text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-hidden"
                                    />
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandSerial(idx)}
                                    className="text-[10px] text-blue-600 hover:underline font-medium"
                                  >
                                    + Serial / Warranty
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-center font-mono font-medium text-slate-600">
                              {formatRupees(item.unitPricePaise)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden shadow-2xs">
                                <button
                                  onClick={() => updateQuantity(idx, -1)}
                                  className="p-1 hover:bg-slate-100 text-slate-600 transition-colors"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-8 text-center font-bold font-mono text-xs text-slate-900 select-none">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => updateQuantity(idx, 1)}
                                  className="p-1 hover:bg-slate-100 text-slate-600 transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right font-mono text-slate-500">
                              {formatRupees(tax.totalTaxPaise)}
                            </td>
                            <td className="py-3 px-3 text-right font-black font-mono text-slate-900">
                              {formatRupees(tax.grandTotalPaise)}
                            </td>
                            <td className="py-3 px-3 text-center">
                              <button
                                onClick={() => removeCartItem(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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
                    <span className="text-[10px] text-emerald-600 font-semibold">
                      Stock: {p.stockQuantity}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Pane: Sticky Settlement & Customer Selection (5 Columns) */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="sticky top-20">
            <CardHeader className="py-3.5 px-5 border-b border-slate-100">
              <CardTitle className="text-sm">Invoice Summary & Settlement</CardTitle>
            </CardHeader>

            <CardContent className="p-5 space-y-4 text-xs">
              {/* Customer Selector (MANDATORY) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-slate-800 flex items-center gap-1">
                    <span>Customer / Billed To</span>
                    <span className="text-amber-600 text-[11px] font-bold">* Required</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPartyName('');
                      setNewPartyPhone('');
                      setNewPartyGstin('');
                      setIsAddPartyOpen(true);
                    }}
                    className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>+ New Customer</span>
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
                        <div className="text-[11px] text-slate-500 truncate flex items-center gap-2 mt-0.5">
                          {selectedParty.phoneNumber && <span>📞 {selectedParty.phoneNumber}</span>}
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
                <label className="font-semibold text-slate-700 mb-1.5 block">Invoice Date</label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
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
                  <span className="text-slate-600">Special Discount (₹):</span>
                  <input
                    type="number"
                    step="1"
                    placeholder="0"
                    value={discountRupees}
                    onChange={(e) => setDiscountRupees(e.target.value)}
                    className="w-24 h-7 text-right px-2 rounded-lg bg-white border border-slate-200 text-xs font-mono font-bold"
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
                <label className="font-semibold text-slate-700 mb-1.5 block">Payment Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['CASH', 'UPI', 'CREDIT'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 ${
                        paymentMode === mode
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>{mode === 'CREDIT' ? 'Udhar' : mode}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount Paid (if Credit) */}
              {paymentMode === 'CREDIT' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5">
                  <label className="font-bold text-amber-900 block">Initial Cash Received (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={amountPaidRupees}
                    onChange={(e) => setAmountPaidRupees(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-9 px-3 rounded-lg bg-white border border-amber-300 font-mono font-bold text-amber-900 text-xs"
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
          <Input
            label="Customer Name *"
            placeholder="e.g. Ramesh Patel"
            value={newPartyName}
            onChange={(e) => setNewPartyName(e.target.value)}
            required
            autoFocus
          />

          <Input
            label="Phone Number"
            placeholder="9876543210"
            value={newPartyPhone}
            onChange={(e) => setNewPartyPhone(e.target.value)}
          />

          <Input
            label="GSTIN (Optional)"
            placeholder="24AAAAA0000A1Z5"
            value={newPartyGstin}
            onChange={(e) => setNewPartyGstin(e.target.value.toUpperCase())}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddPartyOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save & Select
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Print Engine (A4 / 58mm Thermal) */}
      <InvoicePrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        invoice={savedInvoice}
        business={business}
      />
    </div>
  );
}

