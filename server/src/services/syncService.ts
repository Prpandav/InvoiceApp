import { prisma } from '../config/database';

export const processBatchSync = async (businessId: string, changes: any) => {
  const syncedIds: Record<string, string[]> = {
    parties: [], products: [], transactions: [], transactionItems: [],
    priceLists: [], priceListEntries: [], invoiceSeries: [], warrantyClaims: []
  };

  await prisma.$transaction(async (tx) => {
    // 1. Core Master Data
    for (const p of changes.parties || []) {
      await tx.party.upsert({ where: { id: p.id }, update: { ...p, businessId, isSynced: 1 }, create: { ...p, businessId, isSynced: 1 } });
      syncedIds.parties.push(p.id);
    }
    for (const p of changes.products || []) {
      await tx.product.upsert({ where: { id: p.id }, update: { ...p, businessId, isSynced: 1 }, create: { ...p, businessId, isSynced: 1 } });
      syncedIds.products.push(p.id);
    }

    // 2. Pricing & Sequences (SRS v2.0 additions)
    for (const pl of changes.priceLists || []) {
      await tx.priceList.upsert({ where: { id: pl.id }, update: { ...pl, businessId }, create: { ...pl, businessId } });
      syncedIds.priceLists.push(pl.id);
    }
    for (const ple of changes.priceListEntries || []) {
      await tx.productPriceListEntry.upsert({ where: { id: ple.id }, update: { ...ple }, create: { ...ple } });
      syncedIds.priceListEntries.push(ple.id);
    }
    for (const series of changes.invoiceSeries || []) {
      await tx.invoiceSeries.upsert({ where: { id: series.id }, update: { ...series, businessId }, create: { ...series, businessId } });
      syncedIds.invoiceSeries.push(series.id);
    }

    // 3. Transactions & Items
    for (const txn of changes.transactions || []) {
      await tx.transaction.upsert({ where: { id: txn.id }, update: { ...txn, businessId, isSynced: 1 }, create: { ...txn, businessId, isSynced: 1 } });
      syncedIds.transactions.push(txn.id);
    }
    for (const item of changes.transactionItems || []) {
      await tx.transactionItem.upsert({ where: { id: item.id }, update: { ...item, isSynced: 1 }, create: { ...item, isSynced: 1 } });
      syncedIds.transactionItems.push(item.id);
    }
    
    // 4. Warranty (SRS v2.0 addition)
    for (const claim of changes.warrantyClaims || []) {
      await tx.warrantyClaim.upsert({ where: { id: claim.id }, update: { ...claim, isSynced: 1 }, create: { ...claim, isSynced: 1 } });
      syncedIds.warrantyClaims.push(claim.id);
    }
  });

  return syncedIds;
};

export const pullSyncData = async (businessId: string) => {
  return {
    parties: await prisma.party.findMany({ where: { businessId } }),
    products: await prisma.product.findMany({ where: { businessId } }),
    priceLists: await prisma.priceList.findMany({ where: { businessId }, include: { entries: true } }),
    invoiceSeries: await prisma.invoiceSeries.findMany({ where: { businessId } }),
    transactions: await prisma.transaction.findMany({ where: { businessId } }),
    transactionItems: await prisma.transactionItem.findMany({ where: { transaction: { businessId } } }),
    warrantyClaims: await prisma.warrantyClaim.findMany({ where: { transactionItem: { transaction: { businessId } } } })
  };
};