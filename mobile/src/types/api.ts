import { User, BusinessProfile, Party, Product, Transaction, TransactionItem } from './models';

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface BusinessListResponse {
  businesses: BusinessProfile[];
}

export interface BusinessCreateResponse {
  message: string;
  business: BusinessProfile;
}

export interface SyncPushPayload {
  businessId: string;
  changes: {
    parties?: Party[];
    products?: Product[];
    transactions?: Transaction[];
    transactionItems?: TransactionItem[];
  };
}

export interface SyncPushResponse {
  status: string;
  syncedIds: Record<string, string[]>;
  serverTimestamp: string;
}

export interface SyncPullResponse {
  status: string;
  data: {
    parties: Party[];
    products: Product[];
    transactions: Transaction[];
    transactionItems: TransactionItem[];
  };
  serverTimestamp: string;
}