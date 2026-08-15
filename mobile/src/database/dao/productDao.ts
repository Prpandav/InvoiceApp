import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Product } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';

export const productDao = {
  getAll: (businessId: string): Product[] => {
    return db.getAllSync<Product>(
      'SELECT * FROM products WHERE business_id = ? ORDER BY name ASC',
      [businessId]
    );
  },

  getById: (id: string): Product | null => {
    return db.getFirstSync<Product>('SELECT * FROM products WHERE id = ?', [id]);
  },

  create: (product: Omit<Product, 'id' | 'isSynced' | 'updatedAt'>): Product => {
    const id = Crypto.randomUUID();
    const now = getCurrentISODate();

    db.runSync(
      `INSERT INTO products (id, business_id, name, hsn_sac_code, unit_of_measure, barcode, sale_price, purchase_price, tax_rate, stock_quantity, low_stock_threshold, updated_at, is_synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        id,
        product.businessId,
        product.name,
        product.hsnSacCode,
        product.unitOfMeasure,
        product.barcode || null,
        product.salePrice,
        product.purchasePrice,
        product.taxRate,
        product.stockQuantity,
        product.lowStockThreshold,
        now,
      ]
    );

    return { ...product, id, isSynced: 0, updatedAt: now };
  },

  deductStock: (id: string, quantity: number) => {
    db.runSync(
      `UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [quantity, getCurrentISODate(), id]
    );
  },
};