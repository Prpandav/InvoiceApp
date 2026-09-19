import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Party } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';

export const partyDao = {
  getAll: (businessId: string): Party[] => {
    const rows = db.getAllSync<any>(
      'SELECT * FROM parties WHERE business_id = ? ORDER BY name ASC',
      [businessId]
    );

    return rows.map((r: any) => ({
      id: r.id,
      businessId: r.business_id,
      name: r.name,
      phoneNumber: r.phone_number || '',
      partyType: r.party_type || 'CUSTOMER',
      gstin: r.gstin || null,
      stateCode: r.state_code || '24',
      balance: Number(r.balance) || 0,
      address: r.address || null,
      updatedAt: r.updated_at,
      isSynced: r.is_synced,
    }));
  },

  getById: (id: string): Party | null => {
    const r = db.getFirstSync<any>('SELECT * FROM parties WHERE id = ?', [id]);
    if (!r) return null;

    return {
      id: r.id,
      businessId: r.business_id,
      name: r.name,
      phoneNumber: r.phone_number || '',
      partyType: r.party_type || 'CUSTOMER',
      gstin: r.gstin || null,
      stateCode: r.state_code || '24',
      balance: Number(r.balance) || 0,
      address: r.address || null,
      updatedAt: r.updated_at,
      isSynced: r.is_synced,
    };
  },

  create: (party: Omit<Party, 'id' | 'isSynced' | 'updatedAt'>): Party => {
    const id = Crypto.randomUUID();
    const now = getCurrentISODate();
    const balance = Number(party.balance) || 0;

    db.runSync(
      `INSERT INTO parties (
        id, business_id, name, phone_number, party_type, gstin, state_code, balance, address, updated_at, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        id,
        party.businessId,
        party.name,
        party.phoneNumber || null,
        party.partyType || 'CUSTOMER',
        party.gstin || null,
        party.stateCode || '24',
        balance,
        party.address || null,
        now,
      ]
    );

    return { ...party, id, balance, isSynced: 0, updatedAt: now };
  },

  updateBalance: (id: string, amountPaise: number, isAddition: boolean) => {
    const amount = Number(amountPaise) || 0;
    const operator = isAddition ? '+' : '-';
    db.runSync(
      `UPDATE parties SET balance = balance ${operator} ?, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [amount, getCurrentISODate(), id]
    );
  },

  update: (party: Party): void => {
    const now = getCurrentISODate();
    db.runSync(
      `UPDATE parties SET
        name = ?, phone_number = ?, party_type = ?, gstin = ?,
        state_code = ?, address = ?, updated_at = ?, is_synced = 0
       WHERE id = ?`,
      [
        party.name.trim(),
        party.phoneNumber || null,
        party.partyType || 'CUSTOMER',
        party.gstin || null,
        party.stateCode || '24',
        party.address || null,
        now,
        party.id,
      ]
    );
  },

  delete: (id: string): void => {
    db.runSync(`DELETE FROM parties WHERE id = ?`, [id]);
  },
};