'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Phone,
  MapPin,
  Share2,
  Download,
  Receipt,
  PlusCircle,
  MinusCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useStoreData } from '@/hooks/useStoreData';
import { useAuth } from '@/context/AuthContext';
import { downloadCsv } from '@/lib/csv';
import { buildWhatsAppUrl, getLocalIsoDate } from '@/lib/dates';
import { INDIAN_STATES } from '@/lib/indianStates';
import {
  formatRupees,
  formatDisplayDate,
  PartyType,
  PaymentMode,
} from '@invoice/shared';

export default function PartiesPage() {
  const { business } = useAuth();
  const { parties, transactions, addParty, recordPayment } = useStoreData();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'CUSTOMER' | 'SUPPLIER'>('CUSTOMER');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');

  // Modals
  const [isAddPartyOpen, setIsAddPartyOpen] = useState(false);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<'PAYMENT_IN' | 'PAYMENT_OUT'>('PAYMENT_IN');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [paymentAmountRupees, setPaymentAmountRupees] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Add Party Form State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGstin, setNewGstin] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newStateCode, setNewStateCode] = useState(business?.stateCode || '24');
  const [newPartyType, setNewPartyType] = useState<PartyType>('CUSTOMER');
  const [isSavingParty, setIsSavingParty] = useState(false);
  const [partyError, setPartyError] = useState('');

  // Filter parties by active tab and search query
  const filteredParties = useMemo(() => {
    return parties.filter((p) => {
      const matchesType =
        activeTab === 'CUSTOMER'
          ? p.partyType === 'CUSTOMER' || p.partyType === 'BOTH'
          : p.partyType === 'SUPPLIER' || p.partyType === 'BOTH';

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.phoneNumber && p.phoneNumber.includes(q)) ||
        (p.gstin && p.gstin.toLowerCase().includes(q));

      return matchesType && matchesSearch;
    });
  }, [parties, activeTab, searchQuery]);

  // Selected party object
  const selectedParty = useMemo(() => {
    if (!selectedPartyId && filteredParties.length > 0) {
      return filteredParties[0];
    }
    return parties.find((p) => p.id === selectedPartyId) || filteredParties[0] || null;
  }, [selectedPartyId, parties, filteredParties]);

  // Transactions linked to selected party
  const partyTransactions = useMemo(() => {
    if (!selectedParty) return [];
    return transactions.filter(
      (t) => t.partyId === selectedParty.id || t.partyName === selectedParty.name
    );
  }, [selectedParty, transactions]);

  // Handle Add Party
  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setPartyError('Contact name is required.');
      return;
    }

    try {
      setIsSavingParty(true);
      setPartyError('');

      const created = await addParty({
        name: newName.trim(),
        phoneNumber: newPhone.trim() || null,
        gstin: newGstin.trim().toUpperCase() || null,
        address: newAddress.trim() || null,
        stateCode: newStateCode.trim() || '24',
        partyType: newPartyType,
        balance: 0,
      });

      setSelectedPartyId(created.id);
      setIsAddPartyOpen(false);
      setNewName('');
      setNewPhone('');
      setNewGstin('');
      setNewAddress('');
      toast.success('Contact added', `${created.name} added to Khata ledger.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create contact.';
      setPartyError(msg);
    } finally {
      setIsSavingParty(false);
    }
  };

  // Handle Record Payment
  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty) return;
    setPaymentError('');

    const num = parseFloat(paymentAmountRupees);
    if (isNaN(num) || num <= 0) {
      setPaymentError('Please enter a valid amount greater than ₹0.');
      return;
    }

    try {
      setIsSavingPayment(true);
      const amountPaise = Math.round(num * 100);
      await recordPayment(selectedParty.id, amountPaise, paymentType, paymentMode, paymentNotes);
      setIsRecordPaymentOpen(false);
      setPaymentAmountRupees('');
      setPaymentNotes('');
      setPaymentMode('CASH');
      toast.success(
        paymentType === 'PAYMENT_IN' ? 'Payment received' : 'Udhar recorded',
        `${formatRupees(amountPaise)} logged for ${selectedParty.name}.`
      );
    } catch (err) {
      console.error('Failed to record payment:', err);
      setPaymentError('Failed to record entry. Please try again.');
    } finally {
      setIsSavingPayment(false);
    }
  };

  // WhatsApp Reminder Link
  const handleSendReminder = () => {
    if (!selectedParty || !selectedParty.phoneNumber) return;
    const storeName = business?.businessName || 'Our Store';
    const balanceStr = formatRupees(Math.abs(selectedParty.balance));
    const msg = `Namaste ${selectedParty.name} ji,\nThis is a friendly reminder from *${storeName}* regarding your pending ledger balance of *${balanceStr}*.\nKindly clear at your earliest convenience. Thank you!`;
    window.open(buildWhatsAppUrl(selectedParty.phoneNumber, msg), '_blank', 'noopener,noreferrer');
  };

  // Export Statement CSV (RFC 4180 + formula-injection safe)
  const handleExportStatement = () => {
    if (!selectedParty) return;
    const headers = ['Date', 'Bill / Ref #', 'Type', 'Debit / Bill (Rs)', 'Credit / Paid (Rs)', 'Status'];
    const rows = partyTransactions.map((t) => [
      formatDisplayDate(t.date),
      t.invoiceNumber || t.id,
      t.transactionType,
      (t.grandTotal / 100).toFixed(2),
      (t.paidAmount / 100).toFixed(2),
      t.isVoided ? 'VOIDED' : t.status,
    ]);
    const safeName = selectedParty.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    downloadCsv(`Statement_${safeName}_${getLocalIsoDate()}.csv`, headers, rows);
    toast.success('Statement exported', `${partyTransactions.length} entries downloaded.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Khata &amp; Contact Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Single-entry Udhar tracking, customer credit limits, and WhatsApp payment reminders.
          </p>
        </div>
        <Button
          size="sm"
          variant="primary"
          leftIcon={<UserPlus className="w-4 h-4" aria-hidden="true" />}
          onClick={() => {
            setPartyError('');
            setNewStateCode(business?.stateCode || '24');
            setNewPartyType(activeTab);
            setIsAddPartyOpen(true);
          }}
        >
          Add New Contact
        </Button>
      </div>

      {/* Master-Detail Split Screen Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane (Master Contact Directory): 5 Cols */}
        <div className="lg:col-span-5 space-y-4">
          <Card>
            {/* Tab Controls & Search */}
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('CUSTOMER')}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'CUSTOMER'
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Customers ({parties.filter((p) => p.partyType === 'CUSTOMER' || p.partyType === 'BOTH').length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('SUPPLIER')}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'SUPPLIER'
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Suppliers ({parties.filter((p) => p.partyType === 'SUPPLIER' || p.partyType === 'BOTH').length})
                </button>
              </div>

              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search contacts by name or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all"
                />
              </div>
            </div>

            {/* Scrollable Party Directory List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-160 overflow-y-auto">
              {filteredParties.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <Users className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No contacts found</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Click &apos;+ Add New Contact&apos; to create one.
                  </p>
                </div>
              ) : (
                filteredParties.map((p) => {
                  const isSelected = selectedParty?.id === p.id;
                  const hasUdhar = p.balance > 0;
                  const hasCredit = p.balance < 0;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedPartyId(p.id)}
                      className={`w-full text-left p-4 cursor-pointer transition-all flex items-center justify-between gap-3 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-blue-950/50 border-l-4 border-blue-600 dark:border-blue-400'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 border-l-4 border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Avatar Initials */}
                        <div className="w-10 h-10 rounded-xl bg-linear-to-tr from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 border border-slate-300/60 dark:border-slate-600/80 flex items-center justify-center font-semibold text-xs text-slate-700 dark:text-slate-200 shrink-0">
                          {p.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                            <Phone className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                            <span className="truncate">{p.phoneNumber || 'No phone'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Running Balance */}
                      <div className="text-right shrink-0">
                        <div
                          className={`text-sm font-semibold tabular-nums ${
                            hasUdhar
                              ? 'text-rose-600 dark:text-rose-400'
                              : hasCredit
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatRupees(Math.abs(p.balance))}
                        </div>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          {hasUdhar
                            ? activeTab === 'SUPPLIER' && p.partyType === 'SUPPLIER'
                              ? 'Due'
                              : 'You get'
                            : hasCredit
                              ? 'Advance'
                              : 'Settled'}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Right Pane (Detail Ledger View): 7 Cols */}
        <div className="lg:col-span-7 space-y-4">
          {selectedParty ? (
            <>
              {/* Selected Party Header Card */}
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-semibold text-base shadow-md shadow-blue-500/20">
                      {selectedParty.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <CardTitle className="text-xl font-bold">{selectedParty.name}</CardTitle>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="info">{selectedParty.partyType}</Badge>
                        {selectedParty.gstin && (
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-medium">
                            GST: {selectedParty.gstin}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedParty.phoneNumber && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Share2 className="w-4 h-4 text-emerald-600" />}
                        onClick={handleSendReminder}
                      >
                        WhatsApp
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Download className="w-4 h-4" />}
                      onClick={handleExportStatement}
                    >
                      Statement
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Address & Meta */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/70 flex items-start gap-2.5">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                          Phone Number
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-100 font-mono mt-0.5 block">
                          {selectedParty.phoneNumber || 'Not registered'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/70 flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                          Billing Address
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-100 truncate block mt-0.5">
                          {selectedParty.address || 'Standard Address'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Prominent Balance Banner */}
                  <div
                    className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      selectedParty.balance > 0
                        ? 'bg-rose-50/70 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200'
                        : selectedParty.balance < 0
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider block opacity-80">
                        {selectedParty.balance > 0
                          ? 'Net Outstanding Udhar (Receivable)'
                          : selectedParty.balance < 0
                          ? 'Net Advance Received'
                          : 'Settled Balance'}
                      </span>
                      <span className="text-3xl font-bold tabular-nums tracking-tight mt-1 block">
                        {formatRupees(Math.abs(selectedParty.balance))}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <Button
                        size="md"
                        variant="primary"
                        leftIcon={<PlusCircle className="w-4 h-4" />}
                        onClick={() => {
                          setPaymentType('PAYMENT_IN');
                          setIsRecordPaymentOpen(true);
                        }}
                      >
                        Record Payment
                      </Button>
                      <Button
                        size="md"
                        variant="outline"
                        leftIcon={<MinusCircle className="w-4 h-4" />}
                        onClick={() => {
                          setPaymentType('PAYMENT_OUT');
                          setIsRecordPaymentOpen(true);
                        }}
                      >
                        Give Udhar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Transaction Activity Ledger */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <Receipt className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <CardTitle className="text-base">Ledger Activity &amp; History</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Reference / Bill #</th>
                          <th className="py-3 px-4">Type</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {partyTransactions.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-10 text-center text-sm text-slate-400">
                              No prior transactions on record for this contact.
                            </td>
                          </tr>
                        ) : (
                          partyTransactions.map((txn) => (
                            <tr key={txn.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors">
                              <td className="py-3.5 px-4 font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                {formatDisplayDate(txn.date)}
                              </td>
                              <td className="py-3.5 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                                {txn.invoiceNumber || txn.id}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-xs font-medium text-slate-700 dark:text-slate-300">
                                  {txn.transactionType}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <Badge
                                  variant={
                                    txn.status === 'PAID'
                                      ? 'success'
                                      : txn.status === 'PARTIAL'
                                      ? 'warning'
                                      : 'danger'
                                  }
                                >
                                  {txn.status}
                                </Badge>
                              </td>
                              <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                                {formatRupees(txn.grandTotal)}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="p-12 text-center text-slate-400">
              <Users className="w-10 h-10 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <h3 className="text-base font-semibold text-slate-700 dark:text-slate-300">Select a Contact</h3>
              <p className="text-sm text-slate-400 mt-1">
                Choose a customer or supplier from the list on the left to review their ledger.
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Modal 1: Add New Contact */}
      <Modal
        isOpen={isAddPartyOpen}
        onClose={() => setIsAddPartyOpen(false)}
        title="Add New Business Contact"
        description="Add a customer or vendor to your Khata ledger"
        maxWidth="md"
      >
        <form onSubmit={handleCreateParty} className="space-y-4">
          {partyError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-700 dark:text-rose-300 font-medium">
              {partyError}
            </div>
          )}

          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">
              Contact Classification
            </span>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Contact classification">
              {(
                [
                  { value: 'CUSTOMER', label: 'Customer', active: 'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' },
                  { value: 'SUPPLIER', label: 'Supplier', active: 'border-indigo-600 dark:border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300' },
                  { value: 'BOTH', label: 'Both', active: 'border-slate-900 dark:border-slate-400 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={newPartyType === opt.value}
                  onClick={() => setNewPartyType(opt.value)}
                  className={`py-2 px-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
                    newPartyType === opt.value
                      ? opt.active
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <Input
            label="Full Name / Trade Name"
            placeholder="e.g. Ramesh Patel or Shreeji Mart"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Phone Number"
              type="tel"
              placeholder="9876543210"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />
            <Input
              label="GSTIN (Optional)"
              placeholder="24AAAAA0000A1Z5"
              maxLength={15}
              value={newGstin}
              onChange={(e) => {
                const val = e.target.value.toUpperCase();
                setNewGstin(val);
                if (val.length >= 2 && /^\d{2}$/.test(val.slice(0, 2))) {
                  setNewStateCode(val.slice(0, 2));
                }
              }}
            />
          </div>

          <div>
            <label htmlFor="party-state-code" className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">
              State (for CGST/SGST vs IGST)
            </label>
            <select
              id="party-state-code"
              value={newStateCode}
              onChange={(e) => setNewStateCode(e.target.value)}
              className="w-full h-10 px-3 text-sm rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
            >
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Address"
            placeholder="Street address, City, Pincode"
            value={newAddress}
            onChange={(e) => setNewAddress(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddPartyOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSavingParty}
            >
              Save Contact
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Record Payment / Give Credit */}
      <Modal
        isOpen={isRecordPaymentOpen}
        onClose={() => setIsRecordPaymentOpen(false)}
        title={paymentType === 'PAYMENT_IN' ? 'Record Payment In (Jama)' : 'Give Udhar / Debit (Naam)'}
        description={`Transaction entry for ${selectedParty?.name}`}
        maxWidth="sm"
      >
        <form onSubmit={handleSavePayment} className="space-y-4">
          {paymentError && (
            <div role="alert" className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-sm text-rose-700 dark:text-rose-300 font-medium">
              {paymentError}
            </div>
          )}

          <Input
            label="Amount (₹)"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={paymentAmountRupees}
            onChange={(e) => setPaymentAmountRupees(e.target.value)}
            autoFocus
            required
          />

          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Payment Mode</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label="Payment mode">
              {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={paymentMode === mode}
                  onClick={() => setPaymentMode(mode)}
                  className={`py-2 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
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

          <Input
            label="Payment Notes / Reference"
            placeholder="e.g. GPay UPI ref #829182, Cash in hand"
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsRecordPaymentOpen(false)}
              disabled={isSavingPayment}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isSavingPayment}
            >
              Confirm Entry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
