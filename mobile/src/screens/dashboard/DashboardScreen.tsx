import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useSync } from '../../hooks/useSync';
import { db } from '../../database/sqlite';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { SyncBadge } from '../../components/common/SyncBadge';
import { Badge } from '../../components/common/Badge';
import { ExpenseForm } from '../../components/forms/ExpenseForm';
import { DayEndSummaryModal } from './DayEndSummaryModal';
import { Modal } from 'react-native'; // Missing import added

export const DashboardScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const { syncStatus, pendingCount, triggerSync, refreshPendingCount } = useSync();

  const [todaySales, setTodaySales] = useState(0);
  const [todayBillsCount, setTodayBillsCount] = useState(0);
  const [totalReceivables, setTotalReceivables] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [recentInvoices, setRecentInvoices] = useState<any[]>([]);

  // Modal States
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [zReportVisible, setZReportVisible] = useState(false);

  const loadDashboardMetrics = useCallback(() => {
    if (!activeBusiness?.id) return;
    try {
      refreshPendingCount();
      const todayIso = new Date().toISOString().split('T')[0];

      const salesRow = db.getFirstSync<any>(
        `SELECT SUM(grand_total) as total, COUNT(id) as count FROM transactions WHERE business_id = ? AND transaction_type = 'SALE' AND is_voided = 0 AND date LIKE ?`,
        [activeBusiness.id, `${todayIso}%`]
      );
      setTodaySales(salesRow?.total || 0);
      setTodayBillsCount(salesRow?.count || 0);

      const receivableRow = db.getFirstSync<any>(
        `SELECT SUM(balance) as total FROM parties WHERE business_id = ? AND balance > 0`,
        [activeBusiness.id]
      );
      setTotalReceivables(receivableRow?.total || 0);

      const stockRow = db.getFirstSync<any>(
        `SELECT COUNT(id) as count FROM products WHERE business_id = ? AND stock_quantity <= low_stock_threshold`,
        [activeBusiness.id]
      );
      setLowStockCount(stockRow?.count || 0);

      const recents = db.getAllSync<any>(
        `SELECT t.*, p.name as partyName FROM transactions t LEFT JOIN parties p ON t.party_id = p.id WHERE t.business_id = ? ORDER BY t.date DESC LIMIT 5`,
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
      <View className="p-4 border-b border-slate-200 bg-white flex-row justify-between items-center">
        <View className="flex-1 mr-3">
          <Text className="text-xl font-bold text-ink-primary" numberOfLines={1}>
            {activeBusiness?.businessName || 'My Business'}
          </Text>
          <Text className="text-xs text-ink-secondary">GSTIN: {activeBusiness?.gstin || 'Unregistered'}</Text>
        </View>
        <View className="flex-row items-center">
          <SyncBadge status={syncStatus} pendingCount={pendingCount} onPress={triggerSync} />
          <TouchableOpacity onPress={() => navigation.navigate('BusinessProfile')} className="ml-3 p-1.5 bg-slate-100 rounded-full">
            <Ionicons name="settings-outline" size={20} color="#0f172a" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View className="bg-brand-700 p-5 rounded-2xl shadow-sm mb-4">
          <Text className="text-xs font-bold text-brand-100 uppercase tracking-widest">Today's Sales</Text>
          <Text className="text-3xl font-bold text-white mt-1">{formatRupees(todaySales)}</Text>
        </View>

        <View className="flex-row justify-between mb-4">
          <TouchableOpacity onPress={() => navigation.navigate('Parties')} className="flex-1 mr-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <Text className="text-xs font-bold text-ink-secondary uppercase">To Receive</Text>
            <Text className="text-lg font-bold text-danger mt-1">{formatRupees(totalReceivables)}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Inventory')} className="flex-1 ml-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <Text className="text-xs font-bold text-ink-secondary uppercase">Low Stock</Text>
            <Text className={`text-lg font-bold mt-1 ${lowStockCount > 0 ? 'text-amber-600' : 'text-success'}`}>{lowStockCount} Items</Text>
          </TouchableOpacity>
        </View>

        {/* Updated Quick Actions with Expense and Z-Report */}
        <View className="bg-white p-4 rounded-xl border border-slate-200 mb-6">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-3">Quick Actions</Text>

          <View className="flex-row justify-between mb-3">
            <TouchableOpacity onPress={() => navigation.navigate('CreateInvoice')} className="flex-1 mr-2 bg-brand-50 border border-brand-200 py-3 rounded-xl items-center active:opacity-75">
              <Ionicons name="receipt" size={20} color="#2563eb" />
              <Text className="text-xs font-bold text-brand-700 mt-1">New Bill</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Parties')} className="flex-1 ml-2 bg-slate-50 border border-slate-200 py-3 rounded-xl items-center active:opacity-75">
              <Ionicons name="people-outline" size={20} color="#0f172a" />
              <Text className="text-xs font-bold text-ink-primary mt-1">Parties</Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-between">
            <TouchableOpacity onPress={() => setExpenseModalVisible(true)} className="flex-1 mr-2 bg-rose-50 border border-rose-200 py-3 rounded-xl items-center active:opacity-75">
              <Ionicons name="cash-outline" size={20} color="#e11d48" />
              <Text className="text-xs font-bold text-rose-700 mt-1">Add Expense</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setZReportVisible(true)} className="flex-1 ml-2 bg-emerald-50 border border-emerald-200 py-3 rounded-xl items-center active:opacity-75">
              <Ionicons name="calculator-outline" size={20} color="#059669" />
              <Text className="text-xs font-bold text-emerald-700 mt-1">Day End</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ... Recent Invoices list remains identical ... */}
      </ScrollView>

      {/* Modals Wired Up */}
      <Modal visible={expenseModalVisible} animationType="slide" transparent>
        <ExpenseForm onClose={() => setExpenseModalVisible(false)} onSuccess={() => { setExpenseModalVisible(false); loadDashboardMetrics(); }} />
      </Modal>

      <DayEndSummaryModal visible={zReportVisible} onClose={() => setZReportVisible(false)} />
    </SafeAreaView>
  );
};