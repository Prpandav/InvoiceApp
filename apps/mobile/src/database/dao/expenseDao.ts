import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Transaction, PaymentMode } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';

export interface CreateExpenseParams {
  businessId: string;
  category: string;
  amountPaise: number;
  paymentMode: PaymentMode;
  notes?: string;
}

export const expenseDao = {
  // Retrieve all expense records for the active business
  getAll: (businessId: string): Transaction[] => {
    const rows = db.getAllSync<any>(
      `SELECT * FROM transactions 
       WHERE business_id = ? AND transaction_type = 'EXPENSE' AND is_voided = 0 
       ORDER BY date DESC`,
      [businessId]
    );

    return rows.map((r: any) => ({
      id: r.id,
      businessId: r.business_id,
      transactionType: r.transaction_type,
      invoiceNumber: r.invoice_number,
      referenceTransactionId: r.reference_transaction_id,
      partyId: r.party_id,
      placeOfSupplyStateCode: r.place_of_supply_state_code,
      date: r.date,
      subtotal: Number(r.subtotal) || 0,
      discountAmount: Number(r.discount_amount) || 0,
      cgstAmount: Number(r.cgst_amount) || 0,
      sgstAmount: Number(r.sgst_amount) || 0,
      igstAmount: Number(r.igst_amount) || 0,
      roundOffAmount: Number(r.round_off_amount) || 0,
      grandTotal: Number(r.grand_total) || 0,
      paidAmount: Number(r.paid_amount) || 0,
      paymentMode: r.payment_mode,
      status: r.status,
      isVoided: r.is_voided,
      voidReason: r.void_reason,
      updatedAt: r.updated_at,
      isSynced: r.is_synced,
    }));
  },

  // Sum total expenses recorded on the current calendar day
  getTodayTotal: (businessId: string): number => {
    const todayIso = new Date().toISOString().split('T')[0];
    const row = db.getFirstSync<{ total: number }>(
      `SELECT SUM(grand_total) as total FROM transactions 
       WHERE business_id = ? AND transaction_type = 'EXPENSE' AND is_voided = 0 AND date LIKE ?`,
      [businessId, `${todayIso}%`]
    );
    return Number(row?.total) || 0;
  },

  // Save new expense transaction in local SQLite
  create: (params: CreateExpenseParams): string => {
    const id = Crypto.randomUUID();
    const now = getCurrentISODate();
    const amount = Number(params.amountPaise) || 0;

    db.runSync(
      `INSERT INTO transactions (
        id, business_id, transaction_type, invoice_number, place_of_supply_state_code,
        date, subtotal, discount_amount, cgst_amount, sgst_amount, igst_amount,
        round_off_amount, grand_total, paid_amount, payment_mode, status,
        is_voided, void_reason, updated_at, is_synced
      ) VALUES (?, ?, 'EXPENSE', ?, '24', ?, ?, 0, 0, 0, 0, 0, ?, ?, ?, 'PAID', 0, ?, ?, 0)`,
      [
        id,
        params.businessId,
        `EXP-${Date.now().toString().slice(-6)}`,
        now,
        amount,
        amount,
        amount,
        params.paymentMode || 'CASH',
        params.notes ? `${params.category}: ${params.notes}` : params.category,
        now,
      ]
    );

    return id;
  },
};