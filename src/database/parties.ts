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