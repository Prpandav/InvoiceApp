import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useSync } from '../../hooks/useSync';
import { db } from '../../database/sqlite';
import { transactionDao } from '../../database/dao/transactionDao';
import { Transaction } from '../../types/models';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { SyncBadge } from '../../components/common/SyncBadge';
import { Badge } from '../../components/common/Badge';
import { ExpenseForm } from '../../components/forms/ExpenseForm';
import { DayEndSummaryModal } from './DayEndSummaryModal';

export const DashboardScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const { syncStatus, pendingCount, triggerSync, refreshPendingCount } = useSync();

  const [refreshing, setRefreshing] = useState(false);
  const [todaySales, setTodaySales] = useState(0);
  const [todayBillsCount, setTodayBillsCount] = useState(0);
  const [todayCollections, setTodayCollections] = useState(0);
  const [totalReceivables, setTotalReceivables] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [recentInvoices, setRecentInvoices] = useState<Transaction[]>([]);

  // Modal Dialog States
  const [expenseModalVisible, setExpenseModalVisible] = useState(false);
  const [zReportVisible, setZReportVisible] = useState(false);

  const loadDashboardMetrics = useCallback(() => {
    if (!activeBusiness?.id) return;

    try {
      refreshPendingCount();
      const todayIso = new Date().toISOString().split('T')[0];

      // 1. Today's Total Billed Sales & Count
      const salesRow = db.getFirstSync<{ total: number; count: number }>(
        `SELECT SUM(grand_total) as total, COUNT(id) as count 
         FROM transactions 
         WHERE business_id = ? AND transaction_type = 'SALE' AND is_voided = 0 AND date LIKE ?`,
        [activeBusiness.id, `${todayIso}%`]
      );
      setTodaySales(Number(salesRow?.total) || 0);
      setTodayBillsCount(Number(salesRow?.count) || 0);

      // 2. Today's Actual Collected Inflow (Initial POS Downpayments + Settlement/Khata Inflows)
      const collectionRow = db.getFirstSync<{ total: number }>(
        `SELECT (
          COALESCE((
            SELECT SUM(t.paid_amount - COALESCE(p.settled, 0))
            FROM transactions t
            LEFT JOIN (
              SELECT reference_transaction_id, SUM(paid_amount) as settled
              FROM transactions
              WHERE transaction_type = 'PAYMENT_IN' AND is_voided = 0 AND reference_transaction_id IS NOT NULL
              GROUP BY reference_transaction_id
            ) p ON t.id = p.reference_transaction_id
            WHERE t.business_id = ? AND t.transaction_type = 'SALE' AND t.is_voided = 0 AND t.date LIKE ?
          ), 0)
          +
          COALESCE((
            SELECT SUM(paid_amount)
            FROM transactions
            WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' AND is_voided = 0 AND date LIKE ?
          ), 0)
        ) as total`,
        [activeBusiness.id, `${todayIso}%`, activeBusiness.id, `${todayIso}%`]
      );
      setTodayCollections(Number(collectionRow?.total) || 0);

      // 3. Total Outstanding Udhar to Collect
      const receivableRow = db.getFirstSync<{ total: number }>(
        `SELECT SUM(balance) as total FROM parties WHERE business_id = ? AND balance > 0`,
        [activeBusiness.id]
      );
      setTotalReceivables(Number(receivableRow?.total) || 0);

      // 4. Low Stock Inventory Count
      const stockRow = db.getFirstSync<{ count: number }>(
        `SELECT COUNT(id) as count FROM products 
         WHERE business_id = ? AND stock_quantity <= low_stock_threshold`,
        [activeBusiness.id]
      );
      setLowStockCount(Number(stockRow?.count) || 0);

      // 5. Recent Sales Invoices (Using DAO for proper camelCase mapping and number parsing)
      const salesList = transactionDao.getAll(activeBusiness.id, 'SALE');
      setRecentInvoices(salesList.slice(0, 5));
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    }
  }, [activeBusiness, refreshPendingCount]);

  useFocusEffect(loadDashboardMetrics);

  const onRefresh = async () => {
    setRefreshing(true);
    loadDashboardMetrics();
    setRefreshing(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      {/* App Bar */}
      <View className="px-5 py-4 bg-white border-b border-slate-200 flex-row justify-between items-center shadow-xs">
        <View className="flex-1 mr-3">
          <Text className="text-xl font-black text-slate-900 tracking-tight" numberOfLines={1}>
            {activeBusiness?.businessName || 'Billing Desk'}
          </Text>
          <View className="flex-row items-center mt-0.5">
            <View className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
            <Text className="text-xs font-semibold text-slate-500">
              GSTIN: {activeBusiness?.gstin || 'Unregistered'}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center space-x-2">
          <SyncBadge status={syncStatus} pendingCount={pendingCount} onPress={triggerSync} />
          <TouchableOpacity
            onPress={() => navigation.navigate('BusinessProfile')}
            className="p-2.5 bg-slate-100 active:bg-slate-200 rounded-xl"
          >
            <Ionicons name="settings-sharp" size={18} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />}
      >
        {/* Main Sales Hero Card */}
        <View className="bg-gradient-to-r from-blue-600 to-indigo-700 bg-blue-600 rounded-3xl p-5 shadow-lg shadow-blue-500/20 mb-4 text-white">
          <View className="flex-row justify-between items-center mb-1">
            <Text className="text-xs font-bold text-blue-200 uppercase tracking-wider">
              Today's Total Sales
            </Text>
            <View className="bg-white/20 px-2.5 py-0.5 rounded-full">
              <Text className="text-[11px] font-bold text-white">
                {todayBillsCount} {todayBillsCount === 1 ? 'Bill' : 'Bills'}
              </Text>
            </View>
          </View>

          <Text className="text-3xl font-black text-white tracking-tight mt-1">
            {formatRupees(todaySales)}
          </Text>

          <View className="mt-4 pt-3 border-t border-white/15 flex-row justify-between items-center">
            <Text className="text-xs font-medium text-blue-100">
              Cash & UPI Collected Today
            </Text>
            <Text className="text-sm font-black text-emerald-300">
              {formatRupees(todayCollections)}
            </Text>
          </View>
        </View>

        {/* Quick KPI Status Cards */}
        <View className="flex-row justify-between mb-5">
          {/* Outstanding Udhar */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Parties')}
            activeOpacity={0.8}
            className="flex-1 mr-2 bg-white p-4 rounded-2xl border border-rose-100 shadow-xs active:bg-rose-50/40"
          >
            <View className="flex-row justify-between items-center">
              <Text className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                To Receive
              </Text>
              <View className="w-6 h-6 rounded-lg bg-rose-50 items-center justify-center">
                <Ionicons name="alert-circle" size={14} color="#e11d48" />
              </View>
            </View>
            <Text className="text-lg font-black text-rose-600 mt-1">
              {formatRupees(totalReceivables)}
            </Text>
            <Text className="text-[10px] font-semibold text-slate-400 mt-0.5">
              Customer Khata balance
            </Text>
          </TouchableOpacity>

          {/* Low Stock Alerts */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Inventory')}
            activeOpacity={0.8}
            className="flex-1 ml-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs active:bg-slate-50"
          >
            <View className="flex-row justify-between items-center">
              <Text className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Low Stock
              </Text>
              <View
                className={`w-6 h-6 rounded-lg items-center justify-center ${lowStockCount > 0 ? 'bg-amber-50' : 'bg-emerald-50'
                  }`}
              >
                <Ionicons
                  name={lowStockCount > 0 ? 'warning' : 'checkmark-circle'}
                  size={14}
                  color={lowStockCount > 0 ? '#d97706' : '#059669'}
                />
              </View>
            </View>
            <Text
              className={`text-lg font-black mt-1 ${lowStockCount > 0 ? 'text-amber-600' : 'text-emerald-600'
                }`}
            >
              {lowStockCount} {lowStockCount === 1 ? 'Item' : 'Items'}
            </Text>
            <Text className="text-[10px] font-semibold text-slate-400 mt-0.5">
              {lowStockCount > 0 ? 'Needs reordering' : 'Inventory healthy'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Action Center */}
        <View className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs mb-5">
          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
            Quick Actions
          </Text>

          <View className="flex-row justify-between mb-2.5">
            <TouchableOpacity
              onPress={() => navigation.navigate('CreateInvoice')}
              activeOpacity={0.8}
              className="flex-1 mr-2 bg-blue-50/80 border border-blue-200/80 py-3.5 rounded-xl items-center flex-row justify-center active:bg-blue-100"
            >
              <Ionicons name="receipt" size={18} color="#2563eb" />
              <Text className="text-xs font-black text-blue-700 ml-1.5 uppercase">New Bill</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate('Parties')}
              activeOpacity={0.8}
              className="flex-1 ml-2 bg-slate-50 border border-slate-200 py-3.5 rounded-xl items-center flex-row justify-center active:bg-slate-100"
            >
              <Ionicons name="people" size={18} color="#0f172a" />
              <Text className="text-xs font-black text-slate-800 ml-1.5 uppercase">Parties</Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-between">
            <TouchableOpacity
              onPress={() => setExpenseModalVisible(true)}
              activeOpacity={0.8}
              className="flex-1 mr-2 bg-rose-50/80 border border-rose-200/80 py-3.5 rounded-xl items-center flex-row justify-center active:bg-rose-100"
            >
              <Ionicons name="wallet" size={18} color="#e11d48" />
              <Text className="text-xs font-black text-rose-700 ml-1.5 uppercase">Add Expense</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setZReportVisible(true)}
              activeOpacity={0.8}
              className="flex-1 ml-2 bg-emerald-50/80 border border-emerald-200/80 py-3.5 rounded-xl items-center flex-row justify-center active:bg-emerald-100"
            >
              <Ionicons name="analytics" size={18} color="#059669" />
              <Text className="text-xs font-black text-emerald-700 ml-1.5 uppercase">Day End</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Invoices Feed */}
        <View className="flex-row justify-between items-center mb-3 px-1">
          <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Recent Invoices
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Invoices')}>
            <Text className="text-xs font-bold text-blue-600">View All</Text>
          </TouchableOpacity>
        </View>

        {recentInvoices.length === 0 ? (
          <View className="p-8 border border-dashed border-slate-200 rounded-2xl items-center bg-white justify-center">
            <View className="w-12 h-12 rounded-full bg-blue-50 items-center justify-center mb-2">
              <Ionicons name="receipt-outline" size={24} color="#3b82f6" />
            </View>
            <Text className="text-sm font-bold text-slate-800">No Invoices Yet</Text>
            <Text className="text-xs text-slate-400 text-center mt-1">
              Tap "NEW BILL" to create your first GST invoice.
            </Text>
          </View>
        ) : (
          recentInvoices.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => navigation.navigate('InvoiceDetail', { transactionId: item.id })}
              activeOpacity={0.7}
              className="bg-white p-4 mb-2.5 rounded-2xl border border-slate-200 shadow-xs active:bg-slate-50"
            >
              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-3">
                  <View className="flex-row items-center">
                    <Text className="text-sm font-black text-slate-900">
                      {item.invoiceNumber || 'INV-DRAFT'}
                    </Text>
                    <View className="ml-2">
                      <Badge
                        label={item.status}
                        variant={
                          item.status === 'PAID'
                            ? 'success'
                            : item.status === 'PARTIAL'
                              ? 'warning'
                              : 'danger'
                        }
                      />
                    </View>
                  </View>

                  <Text className="text-xs font-semibold text-slate-500 mt-1" numberOfLines={1}>
                    {item.partyName || 'Walk-in Customer'} • {formatDisplayDate(item.date)}
                  </Text>
                </View>

                <View className="items-end">
                  <Text className="text-base font-black text-slate-900">
                    {formatRupees(item.grandTotal)}
                  </Text>
                  <Text className="text-[10px] font-bold text-slate-400 mt-0.5">
                    {item.paymentMode}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Expense Modal */}
      <Modal visible={expenseModalVisible} animationType="slide" transparent>
        <ExpenseForm
          onClose={() => setExpenseModalVisible(false)}
          onSuccess={() => {
            setExpenseModalVisible(false);
            loadDashboardMetrics();
          }}
        />
      </Modal>

      {/* Day-End Summary Modal */}
      <DayEndSummaryModal visible={zReportVisible} onClose={() => setZReportVisible(false)} />
    </SafeAreaView>
  );
};