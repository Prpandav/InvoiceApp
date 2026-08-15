import { db } from '../sqlite';
import * as Crypto from 'expo-crypto';
import { Party } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';

export const partyDao = {
  getAll: (businessId: string): Party[] => {
    return db.getAllSync<Party>(
      'SELECT * FROM parties WHERE business_id = ? ORDER BY name ASC',
      [businessId]
    );
  },

  getById: (id: string): Party | null => {
    return db.getFirstSync<Party>('SELECT * FROM parties WHERE id = ?', [id]);
  },

  create: (party: Omit<Party, 'id' | 'isSynced' | 'updatedAt'>): Party => {
    const id = Crypto.randomUUID();
    const now = getCurrentISODate();

    db.runSync(
      `INSERT INTO parties (id, business_id, name, phone_number, party_type, gstin, state_code, balance, address, updated_at, is_synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        id,
        party.businessId,
        party.name,
        party.phoneNumber || null,
        party.partyType,
        party.gstin || null,
        party.stateCode || '24',
        party.balance || 0,
        party.address || null,
        now,
      ]
    );

    return { ...party, id, isSynced: 0, updatedAt: now };
  },

  updateBalance: (id: string, amountPaise: number, isAddition: boolean) => {
    const operator = isAddition ? '+' : '-';
    db.runSync(
      `UPDATE parties SET balance = balance ${operator} ?, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [amountPaise, getCurrentISODate(), id]
    );
  },
};