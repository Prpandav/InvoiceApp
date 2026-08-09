import * as Crypto from 'expo-crypto';
import { db } from './db';

export function addParty(name: string, phoneNumber: string | null) {
  const id = Crypto.randomUUID();
  db.runSync(
    `INSERT INTO parties (id, name, phone_number) VALUES (?, ?, ?)`,
    [id, name, phoneNumber]
  );
  return id;
}

export function getAllParties() {
  return db.getAllSync(`SELECT * FROM parties`);
}

// Balance is computed live from unpaid sales, never stored directly —
// this is the "derived, not synced" pattern from your SRS's sync architecture
export function getPartyBalance(partyId: string) {
  const result = db.getFirstSync(
    `SELECT COALESCE(SUM(grand_total), 0) as balance FROM transactions
     WHERE party_id = ? AND status != 'PAID' AND transaction_type = 'SALE'`,
    [partyId]
  ) as any;
  return result.balance;
}

// Simplified for now: marks the oldest unpaid bill fully paid.
// Proper partial-payment tracking (paid_amount column) comes in a later phase.
export function markOldestUnpaidAsPaid(partyId: string) {
  const oldest = db.getFirstSync(
    `SELECT id FROM transactions WHERE party_id = ? AND status != 'PAID'
     AND transaction_type = 'SALE' ORDER BY date ASC LIMIT 1`,
    [partyId]
  ) as any;
  if (oldest) {
    db.runSync(`UPDATE transactions SET status = 'PAID' WHERE id = ?`, [oldest.id]);
  }
  return oldest;
}