import * as Crypto from 'expo-crypto';
import { db } from './db';

// One line item = one product sold within a bill
type LineItem = {
  productId: string;
  quantity: number;
  unitPriceInPaise: number;
  taxRatePercent: number;
};

export function createSale(partyId: string | null, items: LineItem[]) {
  const transactionId = Crypto.randomUUID();

  let subtotal = 0;
  let totalTax = 0;

  // Calculate totals across all line items first
  const itemRows = items.map((item) => {
    const lineSubtotal = item.unitPriceInPaise * item.quantity;
    const lineTax = Math.round(lineSubtotal * (item.taxRatePercent / 100));
    subtotal += lineSubtotal;
    totalTax += lineTax;
    return { ...item, lineSubtotal, lineTax };
  });

  const grandTotal = subtotal + totalTax;

  // Insert the transaction (the "bill" itself)
  db.runSync(
    `INSERT INTO transactions (id, transaction_type, party_id, subtotal, grand_total, status)
     VALUES (?, 'SALE', ?, ?, ?, 'UNPAID')`,
    [transactionId, partyId, subtotal, grandTotal]
  );

  // Insert each line item, linked to this transaction
  for (const item of itemRows) {
    const itemId = Crypto.randomUUID();
    db.runSync(
      `INSERT INTO transaction_items (id, transaction_id, product_id, quantity, unit_price, tax_amount, total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [itemId, transactionId, item.productId, item.quantity, item.unitPriceInPaise, item.lineTax, item.lineSubtotal + item.lineTax]
    );

    // Decrement stock for this product
    db.runSync(
      `UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?`,
      [item.quantity, item.productId]
    );
  }

  return transactionId;
}

export function getAllTransactions() {
  return db.getAllSync(`
    SELECT transactions.*, parties.name as party_name
    FROM transactions
    LEFT JOIN parties ON transactions.party_id = parties.id
    ORDER BY date DESC
  `);
}

// Fetches everything needed to render an invoice: the transaction itself,
// the customer's name/phone, and every line item with its product name
export function getTransactionWithItems(transactionId: string) {
  const transaction = db.getFirstSync(
    `SELECT transactions.*, parties.name as party_name, parties.phone_number as party_phone
     FROM transactions LEFT JOIN parties ON transactions.party_id = parties.id
     WHERE transactions.id = ?`,
    [transactionId]
  ) as any;

  const items = db.getAllSync(
    `SELECT transaction_items.*, products.name as product_name
     FROM transaction_items JOIN products ON transaction_items.product_id = products.id
     WHERE transaction_id = ?`,
    [transactionId]
  ) as any[];

  return { transaction, items };
}
export function getAllTransactionItems() {
  return db.getAllSync(`SELECT * FROM transaction_items`);
}