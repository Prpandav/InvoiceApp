import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useSync } from '../../hooks/useSync';
import { db } from '../../database/sqlite';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { SyncBadge } from '../../components/common/SyncBadge';
import { Badge } from '../../components/common/Badge';

export const DashboardScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const { syncStatus, pendingCount, triggerSync, refreshPendingCount } = useSync();

  // Dashboard metric card values
  const [todaySales, setTodaySales] = useState(0);
  const [todayBillsCount, setTodayBillsCount] = useState(0);
  const [totalReceivables, setTotalReceivables] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [recentInvoices, setRecentInvoices] = useState<any[]>([]);

  // Query live financial metrics directly from SQLite
  const loadDashboardMetrics = useCallback(() => {
    if (!activeBusiness?.id) return;

    try {
      refreshPendingCount();

      // 1. Calculate today's gross sales & bills count
      const todayIso = new Date().toISOString().split('T')[0];
      const salesRow = db.getFirstSync<any>(
        `SELECT SUM(grand_total) as total, COUNT(id) as count 
         FROM transactions 
         WHERE business_id = ? AND transaction_type = 'SALE' AND is_voided = 0 AND date LIKE ?`,
        [activeBusiness.id, `${todayIso}%`]
      );
      setTodaySales(salesRow?.total || 0);
      setTodayBillsCount(salesRow?.count || 0);

      // 2. Sum outstanding customer credit balances
      const receivableRow = db.getFirstSync<any>(
        `SELECT SUM(balance) as total FROM parties WHERE business_id = ? AND balance > 0`,
        [activeBusiness.id]
      );
      setTotalReceivables(receivableRow?.total || 0);

      // 3. Count low inventory items
      const stockRow = db.getFirstSync<any>(
        `SELECT COUNT(id) as count FROM products WHERE business_id = ? AND stock_quantity <= low_stock_threshold`,
        [activeBusiness.id]
      );
      setLowStockCount(stockRow?.count || 0);

      // 4. Fetch recent 5 invoices
      const recents = db.getAllSync<any>(
        `SELECT t.*, p.name as partyName 
         FROM transactions t 
         LEFT JOIN parties p ON t.party_id = p.id 
         WHERE t.business_id = ? 
         ORDER BY t.date DESC LIMIT 5`,
        [activeBusiness.id]
      );
      setRecentInvoices(recents);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    }
  }, [activeBusiness, refreshPendingCount]);

  useFocusEffect(loadDashboardMetrics);

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Top Header Bar */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row justify-between items-center">
        <View className="flex-1 mr-3">
          <Text className="text-xl font-bold text-ink-primary" numberOfLines={1}>
            {activeBusiness?.businessName || 'My Business'}
          </Text>
          <Text className="text-xs text-ink-secondary">GSTIN: {activeBusiness?.gstin || 'Unregistered'}</Text>
        </View>

        <View className="flex-row items-center">
          <SyncBadge status={syncStatus} pendingCount={pendingCount} onPress={triggerSync} />
          <TouchableOpacity
            onPress={() => navigation.navigate('BusinessProfile')}
            className="ml-3 p-1.5 bg-slate-100 rounded-full"
          >
            <Ionicons name="settings-outline" size={20} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Today's Sales Primary Banner */}
        <View className="bg-brand-700 p-5 rounded-2xl shadow-sm mb-4">
          <Text className="text-xs font-bold text-brand-100 uppercase tracking-widest">Today's Sales</Text>
          <Text className="text-3xl font-bold text-white mt-1">{formatRupees(todaySales)}</Text>
          <Text className="text-xs text-brand-100 mt-2 font-medium">
            {todayBillsCount} {todayBillsCount === 1 ? 'invoice' : 'invoices'} created today
          </Text>
        </View>

        {/* Secondary KPI Cards */}
        <View className="flex-row justify-between mb-4">
          {/* Outstanding Receivables */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Parties')}
            className="flex-1 mr-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm"
          >
            <Text className="text-xs font-bold text-ink-secondary uppercase">To Receive</Text>
            <Text className="text-lg font-bold text-danger mt-1">{formatRupees(totalReceivables)}</Text>
            <Text className="text-xs text-ink-secondary mt-1">Pending customer credit</Text>
          </TouchableOpacity>

          {/* Low Stock Counter */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Inventory')}
            className="flex-1 ml-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm"
          >
            <Text className="text-xs font-bold text-ink-secondary uppercase">Low Stock</Text>
            <Text className={`text-lg font-bold mt-1 ${lowStockCount > 0 ? 'text-amber-600' : 'text-success'}`}>
              {lowStockCount} {lowStockCount === 1 ? 'Item' : 'Items'}
            </Text>
            <Text className="text-xs text-ink-secondary mt-1">Below minimum threshold</Text>
          </TouchableOpacity>
        </View>

        {/* Rapid POS Actions Bar */}
        <View className="bg-white p-4 rounded-xl border border-slate-200 mb-6">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-3">Quick Actions</Text>
          <View className="flex-row justify-between">
            <TouchableOpacity
              onPress={() => navigation.navigate('CreateInvoice')}
              className="flex-1 mr-2 bg-brand-50 border border-brand-200 py-3 rounded-xl items-center active:opacity-75"
            >
              <Ionicons name="receipt" size={20} color="#2563eb" />
              <Text className="text-xs font-bold text-brand-700 mt-1">New Bill</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('Inventory')}
              className="flex-1 mx-1 bg-slate-50 border border-slate-200 py-3 rounded-xl items-center active:opacity-75"
            >
              <Ionicons name="cube-outline" size={20} color="#0f172a" />
              <Text className="text-xs font-bold text-ink-primary mt-1">Items</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('Parties')}
              className="flex-1 ml-2 bg-slate-50 border border-slate-200 py-3 rounded-xl items-center active:opacity-75"
            >
              <Ionicons name="people-outline" size={20} color="#0f172a" />
              <Text className="text-xs font-bold text-ink-primary mt-1">Parties</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Invoices List */}
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-xs font-bold text-ink-secondary uppercase">Recent Bills</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Invoices')}>
            <Text className="text-xs font-bold text-brand-600">View All</Text>
          </TouchableOpacity>
        </View>

        {recentInvoices.length === 0 ? (
          <View className="p-8 bg-white rounded-xl border border-slate-200 items-center">
            <Ionicons name="receipt-outline" size={32} color="#94a3b8" />
            <Text className="text-xs text-ink-secondary mt-2">No invoices recorded today.</Text>
          </View>
        ) : (
          recentInvoices.map((inv) => (
            <TouchableOpacity
              key={inv.id}
              onPress={() => navigation.navigate('InvoiceDetail', { transactionId: inv.id })}
              className="bg-white p-3 mb-2 rounded-xl border border-slate-200 flex-row justify-between items-center active:bg-slate-50"
            >
              <View className="flex-1 mr-2">
                <Text className="text-sm font-bold text-ink-primary">{inv.invoice_number || 'DRAFT'}</Text>
                <Text className="text-xs text-ink-secondary mt-0.5">
                  {inv.partyName || 'Walk-in'} • {formatDisplayDate(inv.date)}
                </Text>
              </View>
              <View className="items-end">
                <Text className="text-sm font-bold text-ink-primary">{formatRupees(inv.grand_total)}</Text>
                <View className="mt-1">
                  <Badge label={inv.status} variant={inv.status === 'PAID' ? 'success' : 'danger'} />
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};