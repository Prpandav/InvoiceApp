export type PartyType = 'CUSTOMER' | 'SUPPLIER' | 'BOTH';

export type TransactionType =
  | 'SALE'
  | 'PURCHASE'
  | 'EXPENSE'
  | 'PAYMENT_IN'
  | 'PAYMENT_OUT'
  | 'CREDIT_NOTE'
  | 'DEBIT_NOTE'
  | 'ESTIMATE';

export type PaymentMode = 'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'CREDIT';

export type TransactionStatus = 'PAID' | 'UNPAID' | 'PARTIAL';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  businessName: string;
  phone: string;
  email: string;
  gstin?: string | null;
  stateCode: string;
  upiId?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  bankIfsc?: string | null;
  address?: string | null;
  logoUri?: string | null;
  invoiceFooterNote?: string | null;
  updatedAt?: string;
  isSynced?: number;
}

export interface Party {
  id: string;
  businessId: string;
  name: string;
  phoneNumber?: string | null;
  partyType: PartyType;
  gstin?: string | null;
  stateCode?: string | null;
  balance: number; // in paise
  address?: string | null;
  updatedAt?: string;
  isSynced?: number;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  hsnSacCode: string;
  unitOfMeasure: string;
  barcode?: string | null;
  salePrice: number; // in paise
  purchasePrice: number; // in paise
  taxRate: number; // percentage (e.g. 18.0)
  stockQuantity: number;
  lowStockThreshold: number;
  updatedAt?: string;
  isSynced?: number;
}

export interface TransactionItem {
  id: string;
  transactionId: string;
  productId?: string | null;
  productName?: string;
  hsnSacCode?: string;
  serialNumber?: string | null;
  warrantyPeriod?: string | null;
  quantity: number;
  unitPrice: number; // in paise
  discountAmount: number; // in paise
  taxAmount: number; // in paise
  total: number; // in paise
  updatedAt?: string;
  isSynced?: number;
}

export interface SettlementRecord {
  amount: number; // in paise
  paymentMode: PaymentMode;
  date: string;
}

export interface Transaction {
  id: string;
  businessId: string;
  transactionType: TransactionType;
  invoiceNumber?: string | null;
  referenceTransactionId?: string | null;
  partyId?: string | null;
  partyName?: string;
  placeOfSupplyStateCode?: string | null;
  date: string;
  subtotal: number; // in paise
  discountAmount: number; // in paise
  cgstAmount: number; // in paise
  sgstAmount: number; // in paise
  igstAmount: number; // in paise
  roundOffAmount: number; // in paise
  grandTotal: number; // in paise
  paidAmount: number; // in paise
  paymentMode: PaymentMode;
  status: TransactionStatus;
  isVoided: number;
  voidReason?: string | null;
  settlements?: SettlementRecord[];
  idempotencyKey?: string | null;
  items?: TransactionItem[];
  updatedAt?: string;
  isSynced?: number;
}

