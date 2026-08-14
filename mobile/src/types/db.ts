export interface BusinessProfileRow {
  id: string;
  user_id: string;
  business_name: string;
  phone: string;
  email: string;
  gstin: string | null;
  state_code: string;
  upi_id: string | null;
  bank_name: string | null;
  bank_account_no: string | null;
  bank_ifsc: string | null;
  address: string | null;
  logo_uri: string | null;
  invoice_footer_note: string | null;
  updated_at: string;
  is_synced: number;
}

export interface PartyRow {
  id: string;
  business_id: string;
  name: string;
  phone_number: string | null;
  party_type: string;
  gstin: string | null;
  state_code: string | null;
  balance: number;
  address: string | null;
  updated_at: string;
  is_synced: number;
}

export interface ProductRow {
  id: string;
  business_id: string;
  name: string;
  hsn_sac_code: string;
  unit_of_measure: string;
  barcode: string | null;
  sale_price: number;
  purchase_price: number;
  tax_rate: number;
  stock_quantity: number;
  low_stock_threshold: number;
  updated_at: string;
  is_synced: number;
}

export interface TransactionRow {
  id: string;
  business_id: string;
  transaction_type: string;
  invoice_number: string | null;
  reference_transaction_id: string | null;
  party_id: string | null;
  place_of_supply_state_code: string | null;
  date: string;
  subtotal: number;
  discount_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  round_off_amount: number;
  grand_total: number;
  paid_amount: number;
  payment_mode: string;
  status: string;
  is_voided: number;
  void_reason: string | null;
  idempotency_key: string | null;
  updated_at: string;
  is_synced: number;
}

export interface TransactionItemRow {
  id: string;
  transaction_id: string;
  product_id: string | null;
  serial_number: string | null;
  warranty_period: string | null;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  tax_amount: number;
  total: number;
  updated_at: string;
  is_synced: number;
}