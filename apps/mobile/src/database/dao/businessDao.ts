import { db } from '../sqlite';
import { BusinessProfile } from '../../types/models';
import { getCurrentISODate } from '../../utils/dates';

export const businessDao = {
  // Fetch active business profile record from local database
  getActiveProfile: (): BusinessProfile | null => {
    const row = db.getFirstSync<any>(
      'SELECT * FROM business_profile ORDER BY updated_at DESC LIMIT 1'
    );
    if (!row) return null;

    return {
      id: row.id,
      userId: row.user_id,
      businessName: row.business_name,
      phone: row.phone,
      email: row.email,
      gstin: row.gstin,
      stateCode: row.state_code,
      upiId: row.upi_id,
      bankName: row.bank_name,
      bankAccountNo: row.bank_account_no,
      bankIfsc: row.bank_ifsc,
      address: row.address,
      logoUri: row.logo_uri,
      invoiceFooterNote: row.invoice_footer_note,
      updatedAt: row.updated_at,
      isSynced: row.is_synced,
    };
  },

  // Upsert profile when updating store settings locally
  saveProfile: (profile: BusinessProfile): void => {
    const now = getCurrentISODate();
    db.runSync(
      `INSERT OR REPLACE INTO business_profile (
        id, user_id, business_name, phone, email, gstin, state_code,
        upi_id, bank_name, bank_account_no, bank_ifsc, address,
        logo_uri, invoice_footer_note, updated_at, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        profile.id,
        profile.userId,
        profile.businessName,
        profile.phone,
        profile.email,
        profile.gstin || null,
        profile.stateCode || '24',
        profile.upiId || null,
        profile.bankName || null,
        profile.bankAccountNo || null,
        profile.bankIfsc || null,
        profile.address || null,
        profile.logoUri || null,
        profile.invoiceFooterNote || 'Thank you for your business!',
        now,
      ]
    );
  },
};