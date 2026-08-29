import { prisma } from '../config/database';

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

  await prisma.$transaction(async (tx) => {
    // 1. Parties (Sanitized & Khata Balance Synced)
    for (const p of changes.parties || []) {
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
      const transactionData = {
        businessId,
        transactionType: txn.transactionType || 'SALE',
        invoiceNumber: txn.invoiceNumber || null,
        referenceTransactionId: txn.referenceTransactionId || null,
        partyId: txn.partyId || null,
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
      const itemData = {
        transactionId: item.transactionId,
        productId: item.productId || null,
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
      const claimData = {
        originalTransactionItemId: claim.originalTransactionItemId,
        claimDate: claim.claimDate ? new Date(claim.claimDate) : new Date(),
        resolution: claim.resolution || 'PENDING',
        linkedCreditNoteId: claim.linkedCreditNoteId || null,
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