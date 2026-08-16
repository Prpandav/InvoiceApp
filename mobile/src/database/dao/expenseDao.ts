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
    return db.getAllSync<Transaction>(
      `SELECT * FROM transactions 
       WHERE business_id = ? AND transaction_type = 'EXPENSE' AND is_voided = 0 
       ORDER BY date DESC`,
      [businessId]
    );
  },

  // Sum total expenses recorded on the current calendar day
  getTodayTotal: (businessId: string): number => {
    const todayIso = new Date().toISOString().split('T')[0];
    const row = db.getFirstSync<{ total: number }>(
      `SELECT SUM(grand_total) as total FROM transactions 
       WHERE business_id = ? AND transaction_type = 'EXPENSE' AND is_voided = 0 AND date LIKE ?`,
      [businessId, `${todayIso}%`]
    );
    return row?.total || 0;
  },

  // Save new expense transaction in local SQLite
  create: (params: CreateExpenseParams): string => {
    const id = Crypto.randomUUID();
    const now = getCurrentISODate();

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
        params.amountPaise,
        params.amountPaise,
        params.amountPaise,
        params.paymentMode,
        params.notes ? `${params.category}: ${params.notes}` : params.category,
        now,
      ]
    );

    return id;
  },
};