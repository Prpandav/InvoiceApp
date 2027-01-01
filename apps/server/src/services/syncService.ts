import { prisma } from '../config/database';

const ALLOWED_PAYMENT_MODES = new Set(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CREDIT']);

function sanitizeSettlements(raw: unknown): Array<{ amount: number; paymentMode: string; date: string }> {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return [];
    }
  }
  return list
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === 'object')
    .map((entry) => {
      const amount = Number(entry.amount);
      const mode = String(entry.paymentMode || 'CASH').toUpperCase();
      const dateStr = typeof entry.date === 'string' && !Number.isNaN(Date.parse(entry.date))
        ? new Date(entry.date).toISOString()
        : new Date().toISOString();
      return {
        amount: Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0,
        paymentMode: ALLOWED_PAYMENT_MODES.has(mode) ? mode : 'CASH',
        date: dateStr,
      };
    })
    .filter((s) => s.amount > 0);
}

export const processBatchSync = async (businessId: string, changes: any) => {
  const syncedIds: Record<string, string[]> = {
    parties: [],
    products: [],
    transactions: [],
    transactionItems: [],
    priceLists: [],
    priceListEntries: [],
    invoiceSeries: [],
    warrantyClaims: [],
  };

  await prisma.$transaction(async (tx: any) => {
    // 1. Parties (Sanitized & Khata Balance Synced)
    for (const p of changes.parties || []) {
      // Security: Prevent cross-tenant entity overwrite
      const existing = await tx.party.findUnique({
        where: { id: p.id },
        select: { businessId: true },
      });
      if (existing && existing.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant party update rejected. ID: ${p.id}, Target Business: ${businessId}`);
        continue;
      }

      const partyData = {
        name: p.name,
        phoneNumber: p.phoneNumber || p.phone || null,
        gstin: p.gstin || null,
        address: p.address || null,
        partyType: p.partyType || 'CUSTOMER',
        stateCode: p.stateCode || '24',
        balance: Number(p.balance) || 0,
        businessId,
        isSynced: 1,
        updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      };

      await tx.party.upsert({
        where: { id: p.id },
        update: partyData,
        create: { id: p.id, ...partyData },
      });
      syncedIds.parties.push(p.id);
    }

    // 2. Products (Sanitized Inventory & Prices)
    for (const p of changes.products || []) {
      // Security: Prevent cross-tenant entity overwrite
      const existing = await tx.product.findUnique({
        where: { id: p.id },
        select: { businessId: true },
      });
      if (existing && existing.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant product update rejected. ID: ${p.id}, Target Business: ${businessId}`);
        continue;
      }

      const productData = {
        name: p.name,
        hsnSacCode: p.hsnSacCode || p.hsnCode || 'N/A',
        unitOfMeasure: p.unitOfMeasure || 'PCS',
        barcode: p.barcode || null,
        salePrice: Number(p.salePrice ?? p.sellingPrice ?? 0),
        purchasePrice: Number(p.purchasePrice ?? 0),
        taxRate: Number(p.taxRate ?? 0),
        stockQuantity: Number(p.stockQuantity ?? 0),
        lowStockThreshold: Number(p.lowStockThreshold ?? 5),
        businessId,
        isSynced: 1,
        updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      };

      await tx.product.upsert({
        where: { id: p.id },
        update: productData,
        create: { id: p.id, ...productData },
      });
      syncedIds.products.push(p.id);
    }

    // 3. Transactions (Explicitly whitelisted - strips mobile joined fields like partyName)
    for (const txn of changes.transactions || []) {
      // Security: Prevent cross-tenant entity overwrite
      const existing = await tx.transaction.findUnique({
        where: { id: txn.id },
        select: { businessId: true },
      });
      if (existing && existing.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant transaction update rejected. ID: ${txn.id}, Target Business: ${businessId}`);
        continue;
      }

      // Security: Ensure linked party belongs to this business when provided
      let safePartyId: string | null = txn.partyId || null;
      if (safePartyId) {
        const partyRef = await tx.party.findUnique({
          where: { id: safePartyId },
          select: { businessId: true },
        });
        if (!partyRef || partyRef.businessId !== businessId) {
          console.warn(`[SECURITY ALERT] Transaction partyId cross-tenant or missing. Party: ${safePartyId}, Business: ${businessId}`);
          safePartyId = null;
        }
      }

      const transactionData = {
        businessId,
        transactionType: txn.transactionType || 'SALE',
        invoiceNumber: txn.invoiceNumber || null,
        referenceTransactionId: txn.referenceTransactionId || null,
        partyId: safePartyId,
        placeOfSupplyStateCode: txn.placeOfSupplyStateCode || null,
        date: txn.date ? new Date(txn.date) : new Date(),
        subtotal: Number(txn.subtotal) || 0,
        discountAmount: Number(txn.discountAmount) || 0,
        cgstAmount: Number(txn.cgstAmount) || 0,
        sgstAmount: Number(txn.sgstAmount) || 0,
        igstAmount: Number(txn.igstAmount) || 0,
        roundOffAmount: Number(txn.roundOffAmount) || 0,
        grandTotal: Number(txn.grandTotal) || 0,
        paidAmount: Number(txn.paidAmount) || 0,
        paymentMode: txn.paymentMode || 'CASH',
        status: txn.status || 'PAID',
        isVoided: Number(txn.isVoided) || 0,
        voidReason: txn.voidReason || null,
        settlements: sanitizeSettlements(txn.settlements),
        idempotencyKey: txn.idempotencyKey || null,
        isSynced: 1,
        updatedAt: txn.updatedAt ? new Date(txn.updatedAt) : new Date(),
      };

      await tx.transaction.upsert({
        where: { id: txn.id },
        update: transactionData,
        create: { id: txn.id, ...transactionData },
      });
      syncedIds.transactions.push(txn.id);
    }

    // 4. Line Items (Explicitly whitelisted - strips productName & hsnSacCode)
    for (const item of changes.transactionItems || []) {
      // Security: Ensure parent transaction belongs to this business
      const parentTxn = await tx.transaction.findUnique({
        where: { id: item.transactionId },
        select: { businessId: true },
      });
      if (!parentTxn || parentTxn.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] TransactionItem parent transaction missing or cross-tenant. Item ID: ${item.id}`);
        continue;
      }

      const existing = await tx.transactionItem.findUnique({
        where: { id: item.id },
        select: { transaction: { select: { businessId: true } } },
      });
      if (existing && existing.transaction.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant transaction item update rejected. ID: ${item.id}`);
        continue;
      }

      // Security: Ensure linked product belongs to this business when provided
      let safeProductId: string | null = item.productId || null;
      if (safeProductId) {
        const prodRef = await tx.product.findUnique({
          where: { id: safeProductId },
          select: { businessId: true },
        });
        if (!prodRef || prodRef.businessId !== businessId) {
          console.warn(`[SECURITY ALERT] TransactionItem productId cross-tenant or missing. Product: ${safeProductId}, Business: ${businessId}`);
          safeProductId = null;
        }
      }

      const itemData = {
        transactionId: item.transactionId,
        productId: safeProductId,
        serialNumber: item.serialNumber || null,
        warrantyPeriod: item.warrantyPeriod || null,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        discountAmount: Number(item.discountAmount) || 0,
        taxAmount: Number(item.taxAmount) || 0,
        total: Number(item.total) || 0,
        isSynced: 1,
        updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
      };

      await tx.transactionItem.upsert({
        where: { id: item.id },
        update: itemData,
        create: { id: item.id, ...itemData },
      });
      syncedIds.transactionItems.push(item.id);
    }

    // 5. Price Lists & Sequence Numbers
    for (const pl of changes.priceLists || []) {
      // Security: Prevent cross-tenant entity overwrite
      const existing = await tx.priceList.findUnique({
        where: { id: pl.id },
        select: { businessId: true },
      });
      if (existing && existing.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant price list update rejected. ID: ${pl.id}`);
        continue;
      }

      const plData = {
        name: pl.name,
        isDefault: Number(pl.isDefault) || 0,
        businessId,
      };
      await tx.priceList.upsert({
        where: { id: pl.id },
        update: plData,
        create: { id: pl.id, ...plData },
      });
      syncedIds.priceLists.push(pl.id);
    }

    for (const ple of changes.priceListEntries || []) {
      // Security: Ensure parent price list and linked product belong to this business
      const parentPriceList = await tx.priceList.findUnique({
        where: { id: ple.priceListId },
        select: { businessId: true },
      });
      if (!parentPriceList || parentPriceList.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] PriceListEntry parent price list missing or cross-tenant. ID: ${ple.id}`);
        continue;
      }

      const productRef = await tx.product.findUnique({
        where: { id: ple.productId },
        select: { businessId: true },
      });
      if (!productRef || productRef.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] PriceListEntry product missing or cross-tenant. Product: ${ple.productId}`);
        continue;
      }

      const existingEntry = await tx.productPriceListEntry.findUnique({
        where: { id: ple.id },
        select: { priceList: { select: { businessId: true } } },
      });
      if (existingEntry && existingEntry.priceList.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant price list entry update rejected. ID: ${ple.id}`);
        continue;
      }

      const pleData = {
        productId: ple.productId,
        priceListId: ple.priceListId,
        price: Number(ple.price) || 0,
      };
      await tx.productPriceListEntry.upsert({
        where: { id: ple.id },
        update: pleData,
        create: { id: ple.id, ...pleData },
      });
      syncedIds.priceListEntries.push(ple.id);
    }

    for (const series of changes.invoiceSeries || []) {
      // Security: Prevent cross-tenant entity overwrite
      const existing = await tx.invoiceSeries.findUnique({
        where: { id: series.id },
        select: { businessId: true },
      });
      if (existing && existing.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant invoice series update rejected. ID: ${series.id}`);
        continue;
      }

      const seriesData = {
        prefix: series.prefix || 'INV',
        financialYear: series.financialYear,
        lastNumber: Number(series.lastNumber) || 0,
        businessId,
      };
      await tx.invoiceSeries.upsert({
        where: { id: series.id },
        update: seriesData,
        create: { id: series.id, ...seriesData },
      });
      syncedIds.invoiceSeries.push(series.id);
    }

    // 6. Warranty Claims
    for (const claim of changes.warrantyClaims || []) {
      // Security: Ensure parent item belongs to this business
      const parentItem = await tx.transactionItem.findUnique({
        where: { id: claim.originalTransactionItemId },
        select: { transaction: { select: { businessId: true } } },
      });
      if (!parentItem || parentItem.transaction.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] WarrantyClaim parent item missing or cross-tenant. ID: ${claim.id}`);
        continue;
      }

      const existingClaim = await tx.warrantyClaim.findUnique({
        where: { id: claim.id },
        select: { transactionItem: { select: { transaction: { select: { businessId: true } } } } },
      });
      if (existingClaim && existingClaim.transactionItem.transaction.businessId !== businessId) {
        console.warn(`[SECURITY ALERT] Cross-tenant warranty claim update rejected. ID: ${claim.id}`);
        continue;
      }

      let safeCreditNoteId: string | null = claim.linkedCreditNoteId || null;
      if (safeCreditNoteId) {
        const creditTxn = await tx.transaction.findUnique({
          where: { id: safeCreditNoteId },
          select: { businessId: true },
        });
        if (!creditTxn || creditTxn.businessId !== businessId) {
          console.warn(`[SECURITY ALERT] WarrantyClaim linkedCreditNoteId cross-tenant or missing. ID: ${safeCreditNoteId}`);
          safeCreditNoteId = null;
        }
      }

      const claimData = {
        originalTransactionItemId: claim.originalTransactionItemId,
        claimDate: claim.claimDate ? new Date(claim.claimDate) : new Date(),
        resolution: claim.resolution || 'PENDING',
        linkedCreditNoteId: safeCreditNoteId,
        notes: claim.notes || null,
        isSynced: 1,
        updatedAt: claim.updatedAt ? new Date(claim.updatedAt) : new Date(),
      };
      await tx.warrantyClaim.upsert({
        where: { id: claim.id },
        update: claimData,
        create: { id: claim.id, ...claimData },
      });
      syncedIds.warrantyClaims.push(claim.id);
    }
  });

  return syncedIds;
};

export const pullSyncData = async (businessId: string, since?: string) => {
  const dateFilter = since ? { updatedAt: { gt: new Date(since) } } : {};

  const [
    parties,
    products,
    transactions,
    transactionItems,
    warrantyClaims,
    priceLists,
    invoiceSeries,
  ] = await Promise.all([
    prisma.party.findMany({
      where: { businessId, ...dateFilter },
    }),
    prisma.product.findMany({
      where: { businessId, ...dateFilter },
    }),
    prisma.transaction.findMany({
      where: { businessId, ...dateFilter },
    }),
    prisma.transactionItem.findMany({
      where: { transaction: { businessId }, ...dateFilter },
    }),
    prisma.warrantyClaim.findMany({
      where: { transactionItem: { transaction: { businessId } }, ...dateFilter },
    }),
    prisma.priceList.findMany({
      where: { businessId },
      include: { entries: true },
    }),
    prisma.invoiceSeries.findMany({
      where: { businessId },
    }),
  ]);

  return {
    parties,
    products,
    transactions,
    transactionItems,
    warrantyClaims,
    priceLists,
    invoiceSeries,
  };
};