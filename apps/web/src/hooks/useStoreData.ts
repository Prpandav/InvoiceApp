'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  Party,
  Product,
  Transaction,
  TransactionItem,
  PaymentMode,
} from '@invoice/shared';

// Initial realistic seed data for fresh accounts
const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-101',
    businessId: 'default',
    name: 'Basmati Rice 5kg Royal Premium',
    hsnSacCode: '1006',
    unitOfMeasure: 'BAG',
    barcode: '8901234567890',
    salePrice: 54000, // ₹540.00
    purchasePrice: 42000, // ₹420.00
    taxRate: 5.0,
    stockQuantity: 42,
    lowStockThreshold: 10,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-102',
    businessId: 'default',
    name: 'Fortune Sunflower Oil 1L Pouch',
    hsnSacCode: '1512',
    unitOfMeasure: 'LTR',
    barcode: '8901234567891',
    salePrice: 14500, // ₹145.00
    purchasePrice: 12500, // ₹125.00
    taxRate: 5.0,
    stockQuantity: 18,
    lowStockThreshold: 15,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-103',
    businessId: 'default',
    name: 'Tata Salt Vacuum Evaporated 1kg',
    hsnSacCode: '2501',
    unitOfMeasure: 'PKT',
    barcode: '8901234567892',
    salePrice: 2800, // ₹28.00
    purchasePrice: 2200, // ₹22.00
    taxRate: 0.0,
    stockQuantity: 85,
    lowStockThreshold: 20,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-104',
    businessId: 'default',
    name: 'Aashirvaad Shudh Chakki Atta 10kg',
    hsnSacCode: '1101',
    unitOfMeasure: 'BAG',
    barcode: '8901234567893',
    salePrice: 46000, // ₹460.00
    purchasePrice: 39500, // ₹395.00
    taxRate: 5.0,
    stockQuantity: 4, // LOW STOCK!
    lowStockThreshold: 8,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-105',
    businessId: 'default',
    name: 'Cadbury Dairy Milk Silk 150g',
    hsnSacCode: '1806',
    unitOfMeasure: 'PCS',
    barcode: '8901234567894',
    salePrice: 17500, // ₹175.00
    purchasePrice: 14000, // ₹140.00
    taxRate: 18.0,
    stockQuantity: 32,
    lowStockThreshold: 10,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'prod-106',
    businessId: 'default',
    name: 'Dettol Antiseptic Liquid 550ml',
    hsnSacCode: '3004',
    unitOfMeasure: 'BTL',
    barcode: '8901234567895',
    salePrice: 24000, // ₹240.00
    purchasePrice: 19500, // ₹195.00
    taxRate: 12.0,
    stockQuantity: 2, // LOW STOCK!
    lowStockThreshold: 6,
    updatedAt: new Date().toISOString(),
  },
];

const INITIAL_PARTIES: Party[] = [
  {
    id: 'party-201',
    businessId: 'default',
    name: 'Ketan Shah (Super Mart)',
    phoneNumber: '9876543210',
    partyType: 'CUSTOMER',
    gstin: '24ABCDE1234F1Z5',
    stateCode: '24',
    balance: 1450000, // ₹14,500 Udhar
    address: 'Block B, Navrangpura, Ahmedabad, Gujarat',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'party-202',
    businessId: 'default',
    name: 'Priya Sharma (Retail)',
    phoneNumber: '9823456789',
    partyType: 'CUSTOMER',
    gstin: null,
    stateCode: '24',
    balance: 320000, // ₹3,200 Udhar
    address: 'Flat 402, Satellite Road, Ahmedabad',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'party-203',
    businessId: 'default',
    name: 'Gujarat Agro Wholesale Suppliers',
    phoneNumber: '9426011223',
    partyType: 'SUPPLIER',
    gstin: '24XYZAB5678C1Z2',
    stateCode: '24',
    balance: -4500000, // ₹45,000 Payable to supplier
    address: 'GIDC Industrial Estate, Naroda, Ahmedabad',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'party-204',
    businessId: 'default',
    name: 'Amit Patel',
    phoneNumber: '9909988776',
    partyType: 'CUSTOMER',
    gstin: null,
    stateCode: '24',
    balance: 0,
    address: 'Vastrapur, Ahmedabad',
    updatedAt: new Date().toISOString(),
  },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'txn-301',
    businessId: 'default',
    transactionType: 'SALE',
    invoiceNumber: 'INV-2026-0089',
    partyId: 'party-201',
    partyName: 'Ketan Shah (Super Mart)',
    date: new Date().toISOString(),
    subtotal: 514285, // ₹5,142.85
    discountAmount: 0,
    cgstAmount: 12857,
    sgstAmount: 12857,
    igstAmount: 0,
    roundOffAmount: 1,
    grandTotal: 540000, // ₹5,400.00
    paidAmount: 540000,
    paymentMode: 'UPI',
    status: 'PAID',
    isVoided: 0,
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'item-401',
        transactionId: 'txn-301',
        productId: 'prod-101',
        productName: 'Basmati Rice 5kg Royal Premium',
        hsnSacCode: '1006',
        quantity: 10,
        unitPrice: 51429,
        discountAmount: 0,
        taxAmount: 25714,
        total: 540000,
      },
    ],
  },
  {
    id: 'txn-302',
    businessId: 'default',
    transactionType: 'SALE',
    invoiceNumber: 'INV-2026-0088',
    partyId: 'party-202',
    partyName: 'Priya Sharma (Retail)',
    date: new Date(Date.now() - 3600000 * 4).toISOString(),
    subtotal: 304762,
    discountAmount: 0,
    cgstAmount: 7619,
    sgstAmount: 7619,
    igstAmount: 0,
    roundOffAmount: 0,
    grandTotal: 320000, // ₹3,200.00
    paidAmount: 0,
    paymentMode: 'CREDIT',
    status: 'UNPAID',
    isVoided: 0,
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'item-402',
        transactionId: 'txn-302',
        productId: 'prod-102',
        productName: 'Fortune Sunflower Oil 1L Pouch',
        hsnSacCode: '1512',
        quantity: 22,
        unitPrice: 13810,
        discountAmount: 0,
        taxAmount: 15238,
        total: 320000,
      },
    ],
  },
  {
    id: 'txn-303',
    businessId: 'default',
    transactionType: 'SALE',
    invoiceNumber: 'INV-2026-0087',
    partyId: 'party-204',
    partyName: 'Amit Patel',
    date: new Date(Date.now() - 86400000).toISOString(),
    subtotal: 148305,
    discountAmount: 0,
    cgstAmount: 13347,
    sgstAmount: 13347,
    igstAmount: 0,
    roundOffAmount: 1,
    grandTotal: 175000, // ₹1,750.00
    paidAmount: 175000,
    paymentMode: 'CASH',
    status: 'PAID',
    isVoided: 0,
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'item-403',
        transactionId: 'txn-303',
        productId: 'prod-105',
        productName: 'Cadbury Dairy Milk Silk 150g',
        hsnSacCode: '1806',
        quantity: 10,
        unitPrice: 14831,
        discountAmount: 0,
        taxAmount: 26695,
        total: 175000,
      },
    ],
  },
  {
    id: 'txn-304',
    businessId: 'default',
    transactionType: 'SALE',
    invoiceNumber: 'INV-2026-0086',
    partyId: 'party-201',
    partyName: 'Ketan Shah (Super Mart)',
    date: new Date(Date.now() - 86400000 * 2).toISOString(),
    subtotal: 920000,
    discountAmount: 0,
    cgstAmount: 23000,
    sgstAmount: 23000,
    igstAmount: 0,
    roundOffAmount: 0,
    grandTotal: 966000, // ₹9,660.00
    paidAmount: 500000,
    paymentMode: 'CREDIT',
    status: 'PARTIAL',
    isVoided: 0,
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: 'item-404',
        transactionId: 'txn-304',
        productId: 'prod-104',
        productName: 'Aashirvaad Shudh Chakki Atta 10kg',
        hsnSacCode: '1101',
        quantity: 21,
        unitPrice: 43810,
        discountAmount: 0,
        taxAmount: 46000,
        total: 966000,
      },
    ],
  },
];

export function useStoreData() {
  const { business } = useAuth();
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [parties, setParties] = useState<Party[]>(INITIAL_PARTIES);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Load from local storage cache or initialize
  useEffect(() => {
    try {
      const cachedProducts = localStorage.getItem('invoice_store_products');
      const cachedParties = localStorage.getItem('invoice_store_parties');
      const cachedTxns = localStorage.getItem('invoice_store_transactions');

      if (cachedProducts) setProducts(JSON.parse(cachedProducts));
      if (cachedParties) setParties(JSON.parse(cachedParties));
      if (cachedTxns) setTransactions(JSON.parse(cachedTxns));
    } catch (e) {
      console.error('Storage parse error:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save to local cache on changes
  useEffect(() => {
    if (products.length > 0) localStorage.setItem('invoice_store_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    if (parties.length > 0) localStorage.setItem('invoice_store_parties', JSON.stringify(parties));
  }, [parties]);

  useEffect(() => {
    if (transactions.length > 0) localStorage.setItem('invoice_store_transactions', JSON.stringify(transactions));
  }, [transactions]);

  // Pull fresh data from server
  const fetchServerData = useCallback(async () => {
    if (!business?.id) return;
    try {
      setIsSyncing(true);
      const res = await api.get(`/sync/pull?businessId=${business.id}`);
      if (res.data?.success && res.data?.data) {
        const { products: sProducts, parties: sParties, transactions: sTxns } = res.data.data;
        if (sProducts && sProducts.length > 0) setProducts(sProducts);
        if (sParties && sParties.length > 0) setParties(sParties);
        if (sTxns && sTxns.length > 0) setTransactions(sTxns);
      }
    } catch (err) {
      console.warn('Sync pull offline or not reachable, using local storage cache:', err);
    } finally {
      setIsSyncing(false);
    }
  }, [business?.id]);

  useEffect(() => {
    fetchServerData();
  }, [fetchServerData]);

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

    // PAYMENT_IN reduces customer balance (they paid you).
    // PAYMENT_OUT reduces supplier payable (you paid them).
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

    // Create a transaction record for this payment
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

    const updatedTxn: Transaction = {
      ...txn,
      paidAmount: newPaidAmount,
      status: newStatus,
      paymentMode,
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

    // Also record a PAYMENT_IN audit record
    const paymentAuditTxn: Transaction = {
      id: 'txn-' + Date.now(),
      businessId: business?.id || 'default',
      transactionType: 'PAYMENT_IN',
      referenceTransactionId: txn.id,
      partyId: txn.partyId,
      partyName: txn.partyName,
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
      voidReason: `Settlement for invoice ${txn.invoiceNumber || txn.id}`,
      updatedAt: new Date().toISOString(),
    };

    setTransactions((prev) => [paymentAuditTxn, ...prev]);

    if (business?.id) {
      try {
        const changes: Record<string, unknown> = {
          transactions: [updatedTxn, paymentAuditTxn],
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
          changes: {
            transactions: [expenseTxn],
          },
        });
      } catch (err) {
        console.warn('Expense queued for sync:', err);
      }
    }

    return expenseTxn;
  };

  // Add a new transaction (Invoice / Bill)
  const addTransaction = async (
    txnData: Omit<Transaction, 'id' | 'businessId' | 'updatedAt'>,
    items: TransactionItem[]
  ) => {
    const id = 'txn-' + Date.now();
    const newTxn: Transaction = {
      ...txnData,
      id,
      businessId: business?.id || 'default',
      updatedAt: new Date().toISOString(),
      items: items.map((it, idx) => ({
        ...it,
        id: it.id || `item-${Date.now()}-${idx}`,
        transactionId: id,
        updatedAt: new Date().toISOString(),
      })),
    };

    // 1. Update transactions
    setTransactions((prev) => [newTxn, ...prev]);

    // 2. Deduct inventory stock for sold items
    const updatedProducts: Product[] = [];
    if (newTxn.transactionType === 'SALE') {
      setProducts((prev) =>
        prev.map((p) => {
          const matchingItem = items.find((it) => it.productId === p.id || it.productName === p.name);
          if (matchingItem) {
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

  return {
    products,
    parties,
    transactions,
    isLoading,
    isSyncing,
    addProduct,
    updateProduct,
    addParty,
    recordPayment,
    settleInvoice,
    voidTransaction,
    addExpense,
    addTransaction,
    refresh: fetchServerData,
  };
}
