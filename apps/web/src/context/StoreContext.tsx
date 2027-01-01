'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  Party,
  Product,
  Transaction,
  TransactionItem,
  PaymentMode,
  SettlementRecord,
} from '@invoice/shared';

interface StoreContextType {
  products: Product[];
  parties: Party[];
  transactions: Transaction[];
  isLoading: boolean;
  isSyncing: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  addProduct: (productData: Omit<Product, 'id' | 'businessId' | 'updatedAt'>) => Promise<Product>;
  updateProduct: (id: string, productData: Partial<Product>) => Promise<void>;
  addParty: (partyData: Omit<Party, 'id' | 'businessId' | 'updatedAt'>) => Promise<Party>;
  recordPayment: (
    partyId: string,
    amountPaise: number,
    type: 'PAYMENT_IN' | 'PAYMENT_OUT',
    paymentMode?: PaymentMode,
    notes?: string
  ) => Promise<Transaction | undefined>;
  settleInvoice: (
    transactionId: string,
    amountPaise: number,
    paymentMode?: PaymentMode
  ) => Promise<void>;
  voidTransaction: (transactionId: string, voidReason: string) => Promise<void>;
  addExpense: (params: {
    category: string;
    amountPaise: number;
    paymentMode: PaymentMode;
    notes?: string;
  }) => Promise<Transaction>;
  addTransaction: (
    txnData: Partial<Transaction>,
    items: Partial<TransactionItem>[]
  ) => Promise<Transaction>;
  refresh: () => Promise<void>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { business } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Track currently active business ID to avoid race conditions when switching accounts
  const activeBusinessIdRef = useRef<string | null>(null);

  // Business-scoped storage key helpers
  const getStorageKey = useCallback((key: string, bId: string) => {
    return `invoice_store_${bId}_${key}`;
  }, []);

  // Fetch fresh data from backend
  const fetchServerData = useCallback(async (bId?: string) => {
    const targetBusinessId = bId || business?.id;
    if (!targetBusinessId) return;

    try {
      setIsSyncing(true);
      const res = await api.get(`/sync/pull?businessId=${targetBusinessId}`);
      if (res.data?.success && res.data?.data) {
        // Only update if this request matches the currently active business
        if (activeBusinessIdRef.current === targetBusinessId) {
          const {
            products: sProducts,
            parties: sParties,
            transactions: sTxns,
            transactionItems: sItems,
          } = res.data.data;
          const newProducts: Product[] = sProducts || [];
          const newParties: Party[] = sParties || [];
          const rawTxns: Transaction[] = sTxns || [];
          const rawItems: TransactionItem[] = sItems || [];

          const partyMap = new Map<string, Party>();
          newParties.forEach((p) => partyMap.set(p.id, p));

          const productMap = new Map<string, Product>();
          newProducts.forEach((p) => productMap.set(p.id, p));

          // Group pulled line items by transactionId and hydrate UI display fields
          const itemsByTxn = new Map<string, TransactionItem[]>();
          rawItems.forEach((item) => {
            const product = item.productId ? productMap.get(item.productId) : undefined;
            const hydrated: TransactionItem = {
              ...item,
              productName: item.productName || product?.name || 'Item',
              hsnSacCode: item.hsnSacCode || product?.hsnSacCode || '',
            };
            const list = itemsByTxn.get(item.transactionId) || [];
            list.push(hydrated);
            itemsByTxn.set(item.transactionId, list);
          });

          const newTxns: Transaction[] = rawTxns.map((t) => {
            let parsedSettlements: SettlementRecord[] = [];
            if (Array.isArray(t.settlements)) {
              parsedSettlements = t.settlements;
            } else if (typeof t.settlements === 'string') {
              try {
                const parsed = JSON.parse(t.settlements);
                if (Array.isArray(parsed)) parsedSettlements = parsed;
              } catch {
                parsedSettlements = [];
              }
            }
            const party = t.partyId ? partyMap.get(t.partyId) : undefined;
            return {
              ...t,
              partyName: t.partyName || party?.name || undefined,
              items: itemsByTxn.get(t.id) || t.items || [],
              settlements: parsedSettlements,
            };
          });

          setProducts(newProducts);
          setParties(newParties);
          setTransactions(newTxns);
          setSyncError(null);
          setLastSyncedAt(new Date().toISOString());

          // Update business-scoped cache
          try {
            localStorage.setItem(getStorageKey('products', targetBusinessId), JSON.stringify(newProducts));
            localStorage.setItem(getStorageKey('parties', targetBusinessId), JSON.stringify(newParties));
            localStorage.setItem(getStorageKey('transactions', targetBusinessId), JSON.stringify(newTxns));
          } catch {
            // LocalStorage might be full or blocked
          }
        }
      }
    } catch (err) {
      console.warn('Sync pull offline or unreachable, using local cache:', err);
      setSyncError('Offline or server unreachable');
    } finally {
      setIsSyncing(false);
      setIsLoading(false);
    }
  }, [business?.id, getStorageKey]);

  // Handle business change / initial mount
  useEffect(() => {
    const currentId = business?.id;
    activeBusinessIdRef.current = currentId || null;

    if (!currentId) {
      // If no business profile yet, reset state to empty
      setProducts([]);
      setParties([]);
      setTransactions([]);
      setIsLoading(false);
      return;
    }

    // 1. Try reading business-scoped local cache for instant 0ms screen paint
    let hasCachedData = false;
    try {
      const cachedProducts = localStorage.getItem(getStorageKey('products', currentId));
      const cachedParties = localStorage.getItem(getStorageKey('parties', currentId));
      const cachedTxns = localStorage.getItem(getStorageKey('transactions', currentId));

      if (cachedProducts || cachedParties || cachedTxns) {
        if (cachedProducts) setProducts(JSON.parse(cachedProducts));
        if (cachedParties) setParties(JSON.parse(cachedParties));
        if (cachedTxns) setTransactions(JSON.parse(cachedTxns));
        hasCachedData = true;
        setIsLoading(false);
      }
    } catch (err) {
      console.warn('Error reading scoped cache:', err);
    }

    if (!hasCachedData) {
      setIsLoading(true);
    }

    // 2. Fetch fresh data from server in the background
    fetchServerData(currentId);
  }, [business?.id, fetchServerData, getStorageKey]);

  // Persist to business-scoped cache whenever data changes
  useEffect(() => {
    if (!business?.id) return;
    try {
      localStorage.setItem(getStorageKey('products', business.id), JSON.stringify(products));
    } catch {}
  }, [products, business?.id, getStorageKey]);

  useEffect(() => {
    if (!business?.id) return;
    try {
      localStorage.setItem(getStorageKey('parties', business.id), JSON.stringify(parties));
    } catch {}
  }, [parties, business?.id, getStorageKey]);

  useEffect(() => {
    if (!business?.id) return;
    try {
      localStorage.setItem(getStorageKey('transactions', business.id), JSON.stringify(transactions));
    } catch {}
  }, [transactions, business?.id, getStorageKey]);

  // Add a new product
  const addProduct = async (productData: Omit<Product, 'id' | 'businessId' | 'updatedAt'>) => {
    const id = 'prod-' + Date.now();
    const newProduct: Product = {
      ...productData,
      id,
      businessId: business?.id || 'default',
      updatedAt: new Date().toISOString(),
    };

    setProducts((prev) => [newProduct, ...prev]);

    if (business?.id) {
      try {
        await api.post('/sync/push', {
          businessId: business.id,
          changes: { products: [newProduct] },
        });
      } catch (err) {
        console.warn('Product queued for background sync:', err);
      }
    }
    return newProduct;
  };

  // Update existing product
  const updateProduct = async (id: string, productData: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...productData, updatedAt: new Date().toISOString() } : p))
    );

    if (business?.id) {
      const updated = products.find((p) => p.id === id);
      if (updated) {
        try {
          await api.post('/sync/push', {
            businessId: business.id,
            changes: { products: [{ ...updated, ...productData, updatedAt: new Date().toISOString() }] },
          });
        } catch (err) {
          console.warn('Product update queued for sync:', err);
        }
      }
    }
  };

  // Add a new contact/party
  const addParty = async (partyData: Omit<Party, 'id' | 'businessId' | 'updatedAt'>) => {
    const id = 'party-' + Date.now();
    const newParty: Party = {
      ...partyData,
      id,
      businessId: business?.id || 'default',
      updatedAt: new Date().toISOString(),
    };

    setParties((prev) => [newParty, ...prev]);

    if (business?.id) {
      try {
        await api.post('/sync/push', {
          businessId: business.id,
          changes: { parties: [newParty] },
        });
      } catch (err) {
        console.warn('Party queued for background sync:', err);
      }
    }
    return newParty;
  };

  // Record a payment entry for a party (Udhar / Jama)
  const recordPayment = async (
    partyId: string,
    amountPaise: number,
    type: 'PAYMENT_IN' | 'PAYMENT_OUT',
    paymentMode: PaymentMode = 'CASH',
    notes?: string
  ) => {
    const party = parties.find((p) => p.id === partyId);
    if (!party) return;

    const balanceAdjustment = type === 'PAYMENT_IN' ? -amountPaise : amountPaise;
    const newBalance = party.balance + balanceAdjustment;

    const updatedParty: Party = {
      ...party,
      balance: newBalance,
      updatedAt: new Date().toISOString(),
    };

    setParties((prev) =>
      prev.map((p) => (p.id === partyId ? updatedParty : p))
    );

    const paymentTxn: Transaction = {
      id: 'txn-' + Date.now(),
      businessId: business?.id || 'default',
      transactionType: type,
      partyId,
      partyName: party.name,
      invoiceNumber: `PAY-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString(),
      subtotal: amountPaise,
      discountAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      roundOffAmount: 0,
      grandTotal: amountPaise,
      paidAmount: amountPaise,
      paymentMode,
      status: 'PAID',
      isVoided: 0,
      voidReason: notes || null,
      updatedAt: new Date().toISOString(),
    };

    setTransactions((prev) => [paymentTxn, ...prev]);

    if (business?.id) {
      try {
        await api.post('/sync/push', {
          businessId: business.id,
          changes: {
            parties: [updatedParty],
            transactions: [paymentTxn],
          },
        });
      } catch (err) {
        console.warn('Payment queued for sync:', err);
      }
    }
    return paymentTxn;
  };

  // Settle an unpaid/partial invoice
  const settleInvoice = async (
    transactionId: string,
    amountPaise: number,
    paymentMode: PaymentMode = 'CASH'
  ) => {
    const txn = transactions.find((t) => t.id === transactionId);
    if (!txn) return;

    const newPaidAmount = Math.min(txn.grandTotal, (txn.paidAmount || 0) + amountPaise);
    const newStatus = newPaidAmount >= txn.grandTotal ? 'PAID' : 'PARTIAL';

    const newSettlement: SettlementRecord = {
      amount: amountPaise,
      paymentMode,
      date: new Date().toISOString(),
    };

    const updatedTxn: Transaction = {
      ...txn,
      paidAmount: newPaidAmount,
      status: newStatus,
      paymentMode,
      settlements: [...(txn.settlements || []), newSettlement],
      updatedAt: new Date().toISOString(),
    };

    setTransactions((prev) =>
      prev.map((t) => (t.id === transactionId ? updatedTxn : t))
    );

    let updatedParty: Party | null = null;
    if (txn.partyId) {
      const party = parties.find((p) => p.id === txn.partyId);
      if (party) {
        updatedParty = {
          ...party,
          balance: Math.max(0, party.balance - amountPaise),
          updatedAt: new Date().toISOString(),
        };
        setParties((prev) =>
          prev.map((p) => (p.id === txn.partyId ? (updatedParty as Party) : p))
        );
      }
    }

    if (business?.id) {
      try {
        const changes: Record<string, unknown> = {
          transactions: [updatedTxn],
        };
        if (updatedParty) changes.parties = [updatedParty];
        await api.post('/sync/push', {
          businessId: business.id,
          changes,
        });
      } catch (err) {
        console.warn('Settlement queued for sync:', err);
      }
    }
  };

  // Void/Cancel an invoice with stock restoration
  const voidTransaction = async (transactionId: string, voidReason: string) => {
    const txn = transactions.find((t) => t.id === transactionId);
    if (!txn || txn.isVoided) return;

    const updatedTxn: Transaction = {
      ...txn,
      isVoided: 1,
      voidReason,
      updatedAt: new Date().toISOString(),
    };

    setTransactions((prev) =>
      prev.map((t) => (t.id === transactionId ? updatedTxn : t))
    );

    // 1. Restore product inventory
    const updatedProducts: Product[] = [];
    if (txn.items && txn.items.length > 0) {
      setProducts((prev) =>
        prev.map((p) => {
          const item = txn.items?.find((it) => it.productId === p.id || it.productName === p.name);
          if (item) {
            const restored = {
              ...p,
              stockQuantity: p.stockQuantity + item.quantity,
              updatedAt: new Date().toISOString(),
            };
            updatedProducts.push(restored);
            return restored;
          }
          return p;
        })
      );
    }

    // 2. Reverse customer balance if credit / unpaid
    let updatedParty: Party | null = null;
    const unpaidAmount = txn.grandTotal - (txn.paidAmount || 0);
    if (txn.partyId && unpaidAmount > 0) {
      const party = parties.find((p) => p.id === txn.partyId);
      if (party) {
        updatedParty = {
          ...party,
          balance: Math.max(0, party.balance - unpaidAmount),
          updatedAt: new Date().toISOString(),
        };
        setParties((prev) =>
          prev.map((p) => (p.id === txn.partyId ? (updatedParty as Party) : p))
        );
      }
    }

    if (business?.id) {
      try {
        const changes: Record<string, unknown> = {
          transactions: [updatedTxn],
        };
        if (updatedProducts.length > 0) changes.products = updatedProducts;
        if (updatedParty) changes.parties = [updatedParty];

        await api.post('/sync/push', {
          businessId: business.id,
          changes,
        });
      } catch (err) {
        console.warn('Void transaction queued for sync:', err);
      }
    }
  };

  // Record a shop expense
  const addExpense = async (params: {
    category: string;
    amountPaise: number;
    paymentMode: PaymentMode;
    notes?: string;
  }) => {
    const id = 'txn-' + Date.now();
    const expenseTxn: Transaction = {
      id,
      businessId: business?.id || 'default',
      transactionType: 'EXPENSE',
      invoiceNumber: `EXP-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString(),
      subtotal: params.amountPaise,
      discountAmount: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      roundOffAmount: 0,
      grandTotal: params.amountPaise,
      paidAmount: params.amountPaise,
      paymentMode: params.paymentMode,
      status: 'PAID',
      isVoided: 0,
      voidReason: params.notes ? `${params.category}: ${params.notes}` : params.category,
      updatedAt: new Date().toISOString(),
    };

    setTransactions((prev) => [expenseTxn, ...prev]);

    if (business?.id) {
      try {
        await api.post('/sync/push', {
          businessId: business.id,
          changes: { transactions: [expenseTxn] },
        });
      } catch (err) {
        console.warn('Expense queued for sync:', err);
      }
    }
    return expenseTxn;
  };

  // Save new POS sale / bill
  const addTransaction = async (
    txnData: Partial<Transaction>,
    items: Partial<TransactionItem>[]
  ) => {
    const id = 'txn-' + Date.now();
    const newTxn: Transaction = {
      id,
      businessId: business?.id || 'default',
      transactionType: txnData.transactionType || 'SALE',
      invoiceNumber: txnData.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`,
      partyId: txnData.partyId,
      partyName: txnData.partyName,
      placeOfSupplyStateCode: txnData.placeOfSupplyStateCode,
      date: txnData.date || new Date().toISOString(),
      subtotal: txnData.subtotal || 0,
      discountAmount: txnData.discountAmount || 0,
      cgstAmount: txnData.cgstAmount || 0,
      sgstAmount: txnData.sgstAmount || 0,
      igstAmount: txnData.igstAmount || 0,
      roundOffAmount: txnData.roundOffAmount || 0,
      grandTotal: txnData.grandTotal || 0,
      paidAmount: txnData.paidAmount || 0,
      paymentMode: txnData.paymentMode || 'CASH',
      status: txnData.status || 'PAID',
      isVoided: 0,
      updatedAt: new Date().toISOString(),
      items: items.map((it, idx) => ({
        id: it.id || `item-${Date.now()}-${idx}`,
        transactionId: id,
        productId: it.productId,
        productName: it.productName || 'Unknown Product',
        hsnSacCode: it.hsnSacCode || '',
        quantity: it.quantity || 1,
        unitPrice: it.unitPrice || 0,
        discountAmount: it.discountAmount || 0,
        taxAmount: it.taxAmount || 0,
        total: it.total || 0,
        serialNumber: it.serialNumber || null,
        warrantyPeriod: it.warrantyPeriod || null,
        updatedAt: new Date().toISOString(),
      })),
    };

    // 1. Update transactions in memory
    setTransactions((prev) => [newTxn, ...prev]);

    // 2. Deduct inventory stock for sold items
    const updatedProducts: Product[] = [];
    if (newTxn.transactionType === 'SALE') {
      setProducts((prev) =>
        prev.map((p) => {
          const matchingItem = items.find((it) => it.productId === p.id || it.productName === p.name);
          if (matchingItem && matchingItem.quantity) {
            const updated = {
              ...p,
              stockQuantity: Math.max(0, p.stockQuantity - matchingItem.quantity),
              updatedAt: new Date().toISOString(),
            };
            updatedProducts.push(updated);
            return updated;
          }
          return p;
        })
      );
    }

    // 3. Update customer balance if credit / unpaid
    let updatedParty: Party | null = null;
    const pendingAmountPaise = newTxn.grandTotal - (newTxn.paidAmount || 0);
    if (newTxn.partyId && pendingAmountPaise > 0) {
      const party = parties.find((p) => p.id === newTxn.partyId);
      if (party) {
        updatedParty = {
          ...party,
          balance: party.balance + pendingAmountPaise,
          updatedAt: new Date().toISOString(),
        };
        setParties((prev) =>
          prev.map((p) => (p.id === newTxn.partyId ? (updatedParty as Party) : p))
        );
      }
    }

    // 4. Push to server
    if (business?.id) {
      try {
        const changes: Record<string, unknown> = {
          transactions: [newTxn],
          transactionItems: newTxn.items,
        };
        if (updatedProducts.length > 0) changes.products = updatedProducts;
        if (updatedParty) changes.parties = [updatedParty];

        await api.post('/sync/push', {
          businessId: business.id,
          changes,
        });
      } catch (err) {
        console.warn('Invoice queued for background sync:', err);
      }
    }

    return newTxn;
  };

  const refresh = useCallback(async () => {
    await fetchServerData();
  }, [fetchServerData]);

  const contextValue = useMemo(
    () => ({
      products,
      parties,
      transactions,
      isLoading,
      isSyncing,
      syncError,
      lastSyncedAt,
      addProduct,
      updateProduct,
      addParty,
      recordPayment,
      settleInvoice,
      voidTransaction,
      addExpense,
      addTransaction,
      refresh,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, parties, transactions, isLoading, isSyncing, syncError, lastSyncedAt, refresh]
  );

  return (
    <StoreContext.Provider value={contextValue}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStoreContext() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStoreContext must be used within a StoreProvider');
  }
  return context;
}
