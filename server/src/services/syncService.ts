import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const processBatchSync = async (businessId: string, changes: any) => {
  const syncedIds = {
    parties: [] as string[],
    products: [] as string[],
    transactions: [] as string[],
    transactionItems: [] as string[],
  };

  // Run everything inside a secure Prisma Transaction
  await prisma.$transaction(async (tx) => {
    
    // 1. Upsert Parties (Customers/Suppliers)
    if (changes.parties?.length) {
      for (const party of changes.parties) {
        await tx.party.upsert({
          where: { id: party.id },
          update: { ...party, businessId, isSynced: 1 },
          create: { ...party, businessId, isSynced: 1 },
        });
        syncedIds.parties.push(party.id);
      }
    }

    // 2. Upsert Products
    if (changes.products?.length) {
      for (const product of changes.products) {
        await tx.product.upsert({
          where: { id: product.id },
          update: { ...product, businessId, isSynced: 1 },
          create: { ...product, businessId, isSynced: 1 },
        });
        syncedIds.products.push(product.id);
      }
    }

    // 3. Upsert Transactions (Invoices/Purchases)
    if (changes.transactions?.length) {
      for (const txn of changes.transactions) {
        await tx.transaction.upsert({
          where: { id: txn.id },
          update: { ...txn, businessId, isSynced: 1 },
          create: { ...txn, businessId, isSynced: 1 },
        });
        syncedIds.transactions.push(txn.id);
      }
    }

    // 4. Upsert Transaction Items
    if (changes.transactionItems?.length) {
      for (const item of changes.transactionItems) {
        await tx.transactionItem.upsert({
          where: { id: item.id },
          update: { ...item, isSynced: 1 },
          create: { ...item, isSynced: 1 },
        });
        syncedIds.transactionItems.push(item.id);
      }
    }
  });

  return syncedIds;
};

export const pullSyncData = async (businessId: string) => {
  const parties = await prisma.party.findMany({ where: { businessId } });
  const products = await prisma.product.findMany({ where: { businessId } });
  const transactions = await prisma.transaction.findMany({ where: { businessId } });
  
  // Fetch all items belonging to this business's transactions
  const transactionItems = await prisma.transactionItem.findMany({
    where: { 
      transaction: { businessId } 
    }
  });

  return {
    parties,
    products,
    transactions,
    transactionItems,
  };
};