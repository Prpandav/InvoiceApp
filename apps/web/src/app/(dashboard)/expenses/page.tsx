'use client';

import React, { useState, useMemo } from 'react';
import {
  Wallet,
  Plus,
  Search,
  Download,
  Tag,
  TrendingDown,
  Calendar,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { downloadCsv } from '@/lib/csv';
import { getLocalIsoDate, isSameLocalDate } from '@/lib/dates';
import {
  formatRupees,
  formatDisplayDate,
  PaymentMode,
} from '@invoice/shared';

const EXPENSE_CATEGORIES = [
  'Tea & Snacks',
  'Shop Rent',
  'Electricity',
  'Transport',
  'Staff Salary',
  'Maintenance',
  'Miscellaneous',
] as const;

export default function ExpensesPage() {
  const { business } = useAuth();
  const { transactions, addExpense } = useStoreData();
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Modal State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tea & Snacks');
  const [amountRupees, setAmountRupees] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // All Expense Transactions
  const expenseTransactions = useMemo(() => {
    return transactions.filter(
      (t) => t.transactionType === 'EXPENSE' && !t.isVoided
    );
  }, [transactions]);

  // Filtered expenses
  const filteredExpenses = useMemo(() => {
    return expenseTransactions.filter((t) => {
      const notesOrCategory = t.voidReason || '';
      const matchesCategory =
        selectedCategoryFilter === 'ALL'
          ? true
          : notesOrCategory.toLowerCase().startsWith(selectedCategoryFilter.toLowerCase());

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        notesOrCategory.toLowerCase().includes(q) ||
        (t.invoiceNumber && t.invoiceNumber.toLowerCase().includes(q)) ||
        (t.paymentMode && t.paymentMode.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [expenseTransactions, selectedCategoryFilter, searchQuery]);

  const paginatedExpenses = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredExpenses.slice(start, start + pageSize);
  }, [filteredExpenses, page, pageSize]);

  // Aggregate Metrics (local/IST safe)
  const todayIso = getLocalIsoDate();
  const thisMonthPrefix = todayIso.slice(0, 7);

  const todayExpensesPaise = useMemo(() => {
    return expenseTransactions
      .filter((t) => isSameLocalDate(t.date, todayIso))
      .reduce((sum, t) => sum + (t.grandTotal || 0), 0);
  }, [expenseTransactions, todayIso]);

  const monthExpensesPaise = useMemo(() => {
    return expenseTransactions
      .filter((t) => getLocalIsoDate(t.date).startsWith(thisMonthPrefix))
      .reduce((sum, t) => sum + (t.grandTotal || 0), 0);
  }, [expenseTransactions, thisMonthPrefix]);

  const topCategory = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    expenseTransactions.forEach((t) => {
      const raw = t.voidReason || 'Miscellaneous';
      const cat = raw.split(':')[0].trim();
      categoryTotals[cat] = (categoryTotals[cat] || 0) + t.grandTotal;
    });

    let maxCat = 'None';
    let maxTotal = 0;
    Object.entries(categoryTotals).forEach(([cat, total]) => {
      if (total > maxTotal) {
        maxCat = cat;
        maxTotal = total;
      }
    });

    return { category: maxCat, totalPaise: maxTotal };
  }, [expenseTransactions]);

  // Save Expense Handler
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const num = parseFloat(amountRupees);
    if (isNaN(num) || num <= 0) {
      setFormError('Please enter a valid amount.');
      return;
    }

    try {
      setIsSubmitting(true);
      const amountPaise = Math.round(num * 100);

      await addExpense({
        category: selectedCategory,
        amountPaise,
        paymentMode,
        notes: notes.trim() || undefined,
      });

      setIsRecordModalOpen(false);
      setAmountRupees('');
      setNotes('');
      setSelectedCategory('Tea & Snacks');
      setPaymentMode('CASH');
      toast.success('Expense recorded', `${selectedCategory} (${formatRupees(amountPaise)}) added.`);
    } catch (err) {
      console.error('Failed to record expense:', err);
      setFormError('Failed to record expense.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Export CSV (RFC 4180 + formula-injection safe)
  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) {
      toast.warning('Nothing to export', 'No expenses match the current filter.');
      return;
    }
    const headers = ['Date', 'Expense Ref #', 'Category / Description', 'Payment Mode', 'Amount (Rs)'];
    const rows = filteredExpenses.map((t) => [
      formatDisplayDate(t.date),
      t.invoiceNumber || t.id,
      t.voidReason || 'Expense',
      t.paymentMode || 'CASH',
      (t.grandTotal / 100).toFixed(2),
    ]);
    const safeName = (business?.businessName || 'Store').replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadCsv(`Expenses_${safeName}_${todayIso}.csv`, headers, rows);
    toast.success('Expenses exported', `${filteredExpenses.length} entries downloaded.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Wallet className="w-6 h-6 text-rose-600 dark:text-rose-400" />
            <span>Store Expenses</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track daily operating costs, utility bills, tea &amp; snacks, and staff salaries.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>
          <Button
            size="sm"
            variant="danger"
            leftIcon={<Plus className="w-4 h-4" aria-hidden="true" />}
            onClick={() => {
              setFormError('');
              setIsRecordModalOpen(true);
            }}
          >
            Record Expense
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Today&apos;s Expenses</span>
              <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <TrendingDown className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">
                {formatRupees(todayExpensesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              {expenseTransactions.filter((t) => isSameLocalDate(t.date, todayIso)).length} expense entries recorded today
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">This Month&apos;s Total</span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight tabular-nums">
                {formatRupees(monthExpensesPaise)}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
              Operating outflow for current month
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Top Spending Area</span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Tag className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {topCategory.category}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium tabular-nums">
              {topCategory.totalPaise > 0 ? formatRupees(topCategory.totalPaise) : 'No expenses'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => {
                setSelectedCategoryFilter('ALL');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedCategoryFilter === 'ALL'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All
            </button>
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategoryFilter(cat);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedCategoryFilter === cat
                    ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              aria-label="Search expenses"
              placeholder="Search expenses..."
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
                  <th className="px-6 py-3.5">Ref #</th>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Category &amp; Details</th>
                  <th className="px-6 py-3.5">Payment Mode</th>
                  <th className="px-6 py-3.5 text-right">Amount Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-slate-400">
                      <Wallet className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">No expenses found</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Record daily expenses to track your operating budget.
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedExpenses.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                      <td className="px-6 py-3.5 font-semibold font-mono text-rose-600 dark:text-rose-400">
                        {t.invoiceNumber || t.id}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDisplayDate(t.date)}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {t.voidReason || 'Expense'}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
                          {t.paymentMode}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupees(t.grandTotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filteredExpenses.length}
            onPageChange={setPage}
            onPageSizeChange={(next) => {
              setPageSize(next);
              setPage(1);
            }}
          />
        </CardContent>
      </Card>

      {/* Record Expense Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        title="Record Shop Expense"
        description="Log day-to-day operating expenses for cash reconciliation"
        maxWidth="md"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4 text-sm">
          {formError && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 font-medium">
              {formError}
            </div>
          )}

          {/* Category Pills Grid */}
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">
              Expense Category *
            </label>
            <div className="flex flex-wrap gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Amount */}
          <Input
            label="Amount Spent (₹)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amountRupees}
            onChange={(e) => setAmountRupees(e.target.value)}
            required
            autoFocus
          />

          {/* Payment Mode */}
          <div>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 block">Payment Mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Payment mode">
              {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={paymentMode === mode}
                  onClick={() => setPaymentMode(mode)}
                  className={`py-2 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    paymentMode === mode
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {mode === 'BANK_TRANSFER' ? 'Bank' : mode === 'CARD' ? 'Card' : mode}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <Input
            label="Notes / Reference (Optional)"
            placeholder="e.g. Afternoon tea with clients, shop electricity bill"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsRecordModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              isLoading={isSubmitting}
            >
              Save Expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

