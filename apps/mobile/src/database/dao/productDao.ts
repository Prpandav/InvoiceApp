import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Product } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';

export const productDao = {
  getAll: (businessId: string): Product[] => {
    const rows = db.getAllSync<any>(
      'SELECT * FROM products WHERE business_id = ? ORDER BY name ASC',
      [businessId]
    );

    return rows.map((r) => ({
      id: r.id,
      businessId: r.business_id,
      name: r.name,
      hsnSacCode: r.hsn_sac_code || '',
      unitOfMeasure: r.unit_of_measure || 'PCS',
      barcode: r.barcode || null,
      salePrice: Number(r.sale_price) || 0,
      purchasePrice: Number(r.purchase_price) || 0,
      taxRate: Number(r.tax_rate) || 0,
      stockQuantity: Number(r.stock_quantity) || 0,
      lowStockThreshold: Number(r.low_stock_threshold) || 0,
      updatedAt: r.updated_at,
      isSynced: r.is_synced,
    }));
  },

  getById: (id: string): Product | null => {
    const r = db.getFirstSync<any>('SELECT * FROM products WHERE id = ?', [id]);
    if (!r) return null;

    return {
      id: r.id,
      businessId: r.business_id,
      name: r.name,
      hsnSacCode: r.hsn_sac_code || '',
      unitOfMeasure: r.unit_of_measure || 'PCS',
      barcode: r.barcode || null,
      salePrice: Number(r.sale_price) || 0,
      purchasePrice: Number(r.purchase_price) || 0,
      taxRate: Number(r.tax_rate) || 0,
      stockQuantity: Number(r.stock_quantity) || 0,
      lowStockThreshold: Number(r.low_stock_threshold) || 0,
      updatedAt: r.updated_at,
      isSynced: r.is_synced,
    };
  },

  create: (product: Omit<Product, 'id' | 'isSynced' | 'updatedAt'>): Product => {
    const id = Crypto.randomUUID();
    const now = getCurrentISODate();

    const salePrice = Number(product.salePrice) || 0;
    const purchasePrice = Number(product.purchasePrice) || 0;
    const taxRate = Number(product.taxRate) || 0;
    const stockQuantity = Number(product.stockQuantity) || 0;
    const lowStockThreshold = Number(product.lowStockThreshold) || 0;

    db.runSync(
      `INSERT INTO products (
        id, business_id, name, hsn_sac_code, unit_of_measure, barcode, 
        sale_price, purchase_price, tax_rate, stock_quantity, low_stock_threshold, 
        updated_at, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        id,
        product.businessId,
        product.name,
        product.hsnSacCode || 'N/A',
        product.unitOfMeasure || 'PCS',
        product.barcode || null,
        salePrice,
        purchasePrice,
        taxRate,
        stockQuantity,
        lowStockThreshold,
        now,
      ]
    );

    return {
      ...product,
      id,
      salePrice,
      purchasePrice,
      taxRate,
      stockQuantity,
      lowStockThreshold,
      isSynced: 0,
      updatedAt: now,
    };
  },

  deductStock: (id: string, quantity: number) => {
    const qty = Number(quantity) || 0;
    db.runSync(
      `UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [qty, getCurrentISODate(), id]
    );
  },

  addStock: (id: string, quantity: number) => {
    const qty = Number(quantity) || 0;
    db.runSync(
      `UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [qty, getCurrentISODate(), id]
    );
  },

  update: (product: Product): void => {
    const now = getCurrentISODate();
    db.runSync(
      `UPDATE products SET
        name = ?, hsn_sac_code = ?, unit_of_measure = ?, barcode = ?,
        sale_price = ?, purchase_price = ?, tax_rate = ?,
        stock_quantity = ?, low_stock_threshold = ?, updated_at = ?, is_synced = 0
       WHERE id = ?`,
      [
        product.name.trim(),
        product.hsnSacCode || 'N/A',
        product.unitOfMeasure || 'PCS',
        product.barcode || null,
        Number(product.salePrice) || 0,
        Number(product.purchasePrice) || 0,
        Number(product.taxRate) || 0,
        Number(product.stockQuantity) || 0,
        Number(product.lowStockThreshold) || 5,
        now,
        product.id,
      ]
    );
  },

  delete: (id: string): void => {
    db.runSync(`DELETE FROM products WHERE id = ?`, [id]);
  },
};