import { db } from './db';

export function getTodaysSalesTotal() {
  const result = db.getFirstSync(
    `SELECT COALESCE(SUM(grand_total), 0) as total FROM transactions
     WHERE transaction_type = 'SALE' AND date(date) = date('now')`
  ) as any;
  return result.total;
}

export function getTotalUdharToCollect() {
  const result = db.getFirstSync(
    `SELECT COALESCE(SUM(grand_total), 0) as total FROM transactions
     WHERE transaction_type = 'SALE' AND status != 'PAID'`
  ) as any;
  return result.total;
}

export function getLast7DaysRevenue() {
  return db.getAllSync(`
    SELECT date(date) as day, SUM(grand_total) as total FROM transactions
    WHERE transaction_type = 'SALE' AND date >= date('now', '-6 days')
    GROUP BY day ORDER BY day ASC
  `) as any[];
}