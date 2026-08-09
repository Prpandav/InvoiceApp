import * as Crypto from 'expo-crypto';
import { db } from './db';

export function addProduct(name: string, salePriceRupees: number, taxRate: number) {
  const id = Crypto.randomUUID();
  const salePriceInPaise = Math.round(salePriceRupees * 100);

  db.runSync(
    `INSERT INTO products (id, name, sale_price, tax_rate) VALUES (?, ?, ?, ?)`,
    [id, name, salePriceInPaise, taxRate]
  );

  return id;
}

export function getAllProducts() {
  return db.getAllSync(`SELECT * FROM products`);
}