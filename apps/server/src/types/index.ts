// server/src/types/index.ts

export interface JwtUserPayload {
  userId: string;
  email: string;
}

export interface SyncPushPayload {
  businessId: string;
  changes: {
    parties?: any[];
    products?: any[];
    transactions?: any[];
    transactionItems?: any[];
    priceLists?: any[];
    priceListEntries?: any[];
    invoiceSeries?: any[];
    warrantyClaims?: any[];
  };
}

export interface SyncPullResponse {
  success: boolean;
  serverTimestamp: string;
  data: {
    parties: any[];
    products: any[];
    transactions: any[];
    transactionItems: any[];
    priceLists?: any[];
    invoiceSeries?: any[];
    warrantyClaims?: any[];
  };
}