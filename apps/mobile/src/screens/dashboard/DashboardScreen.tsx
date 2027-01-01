import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { MetricCard } from '../../components/common/MetricCard';
import { ExpenseForm } from '../../components/forms/ExpenseForm';
import { DayEndSummaryModal } from './DayEndSummaryModal';

export const DashboardScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const { syncStatus, pendingCount, triggerSync, refreshPendingCount } = useSync();

  const [refreshing, setRefreshing] = useState(false);
  const [todaySales, setTodaySales] = useState(0);
  const [todayBillsCount, setTodayBillsCount] = useState(0);
  const [todayCollections, setTodayCollections] = useState(0);
  const [todayCash, setTodayCash] = useState(0);
  const [todayUpi, setTodayUpi] = useState(0);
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
      const nowDate = new Date();
      const todayIso = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;

      // 1. Today's Total Billed Sales & Count
      const salesRow = db.getFirstSync<{ total: number; count: number }>(
        `SELECT SUM(grand_total) as total, COUNT(id) as count 
         FROM transactions 
         WHERE business_id = ? AND transaction_type = 'SALE' AND is_voided = 0 AND date LIKE ?`,
        [activeBusiness.id, `${todayIso}%`]
      );
      setTodaySales(Number(salesRow?.total) || 0);
      setTodayBillsCount(Number(salesRow?.count) || 0);

      // 2. Today's Actual Collected Inflow & Cash/UPI Breakdown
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

      const splitRow = db.getFirstSync<{ cash: number; upi: number }>(
        `SELECT 
          (
            COALESCE((
              SELECT SUM(t.paid_amount - COALESCE(p.settled, 0))
              FROM transactions t
              LEFT JOIN (
                SELECT reference_transaction_id, SUM(paid_amount) as settled
                FROM transactions
                WHERE transaction_type = 'PAYMENT_IN' AND is_voided = 0 AND reference_transaction_id IS NOT NULL
                GROUP BY reference_transaction_id
              ) p ON t.id = p.reference_transaction_id
              WHERE t.business_id = ? AND t.transaction_type = 'SALE' AND t.payment_mode = 'CASH' AND t.is_voided = 0 AND t.date LIKE ?
            ), 0)
            +
            COALESCE((
              SELECT SUM(paid_amount)
              FROM transactions
              WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' AND payment_mode = 'CASH' AND is_voided = 0 AND date LIKE ?
            ), 0)
          ) as cash,
          (
            COALESCE((
              SELECT SUM(t.paid_amount - COALESCE(p.settled, 0))
              FROM transactions t
              LEFT JOIN (
                SELECT reference_transaction_id, SUM(paid_amount) as settled
                FROM transactions
                WHERE transaction_type = 'PAYMENT_IN' AND is_voided = 0 AND reference_transaction_id IS NOT NULL
                GROUP BY reference_transaction_id
              ) p ON t.id = p.reference_transaction_id
              WHERE t.business_id = ? AND t.transaction_type = 'SALE' AND t.payment_mode = 'UPI' AND t.is_voided = 0 AND t.date LIKE ?
            ), 0)
            +
            COALESCE((
              SELECT SUM(paid_amount)
              FROM transactions
              WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' AND payment_mode = 'UPI' AND is_voided = 0 AND date LIKE ?
            ), 0)
          ) as upi`,
        [
          activeBusiness.id, `${todayIso}%`, activeBusiness.id, `${todayIso}%`,
          activeBusiness.id, `${todayIso}%`, activeBusiness.id, `${todayIso}%`
        ]
      );
      setTodayCash(Number(splitRow?.cash) || 0);
      setTodayUpi(Number(splitRow?.upi) || 0);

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

      // 5. Recent Sales Invoices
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
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* Top App Bar */}
      <View className="w-full bg-white border-b border-slate-200/70 shadow-xs">
        <View className="w-full max-w-6xl mx-auto px-4 md:px-6 py-3.5 flex-row justify-between items-center">
          <View className="flex-row items-center flex-1 mr-3 min-w-0">
            {activeBusiness?.logoUri ? (
              <View className="w-10 h-10 rounded-xl mr-2.5 bg-slate-50 border border-slate-200 overflow-hidden items-center justify-center shrink-0">
                <Image
                  source={{ uri: activeBusiness.logoUri }}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </View>
            ) : null}
            <View className="flex-1 min-w-0">
              <Text className="text-lg font-black text-slate-900 tracking-tight" numberOfLines={1}>
                {activeBusiness?.businessName || 'Billing Desk'}
              </Text>
              <View className="flex-row items-center mt-0.5">
                <View className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 shrink-0" />
                <Text className="text-xs font-medium text-slate-500" numberOfLines={1}>
                  GST: {activeBusiness?.gstin || 'Unregistered'}
                </Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center space-x-2">
            <SyncBadge status={syncStatus} pendingCount={pendingCount} onPress={triggerSync} />
            <TouchableOpacity
              onPress={() => navigation.navigate('BusinessProfile')}
              activeOpacity={0.7}
              className="p-2.5 bg-slate-100 active:bg-slate-200 rounded-xl ml-2"
            >
              <Ionicons name="settings-outline" size={19} color="#334155" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas">
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40, alignItems: 'center' }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />}
        >
          <View className="w-full max-w-6xl mx-auto">
        {/* Responsive FinTech Overview Grid */}
        <View className="flex-col lg:flex-row lg:space-x-4 mb-4">
          {/* Deep Slate Hero Card: Inflow & Cash Drawer */}
          <View className="lg:w-5/12 bg-slate-900 rounded-3xl p-5 md:p-6 shadow-xl shadow-slate-900/30 mb-4 lg:mb-0 border border-slate-800 justify-between">
            <View>
              <View className="flex-row justify-between items-center mb-2">
                <View className="flex-row items-center">
                  <View className="w-2 h-2 rounded-full bg-emerald-400 mr-2" />
                  <Text className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Today's Collections
                  </Text>
                </View>
                <View className="bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700/60">
                  <Text className="text-[11px] font-bold text-slate-300">
                    {todayBillsCount} {todayBillsCount === 1 ? 'Bill' : 'Bills'}
                  </Text>
                </View>
              </View>

              <Text
                className="text-3xl font-black text-white tracking-tight mt-1"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
              >
                {formatRupees(todayCollections)}
              </Text>
            </View>

            {/* Cash & UPI Inflow Pills */}
            <View className="mt-4 pt-3 border-t border-slate-800/90 flex-row justify-between">
              <View className="flex-1 mr-1.5 bg-slate-800/70 p-2.5 rounded-xl border border-slate-700/40 flex-row items-center min-w-0">
                <View className="w-7 h-7 rounded-lg bg-emerald-500/20 items-center justify-center mr-2 shrink-0">
                  <Ionicons name="cash-outline" size={15} color="#34d399" />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-[10px] font-semibold text-slate-400 uppercase" numberOfLines={1}>Cash In</Text>
                  <Text className="text-xs font-bold text-emerald-400" numberOfLines={1} adjustsFontSizeToFit>{formatRupees(todayCash)}</Text>
                </View>
              </View>

              <View className="flex-1 ml-1.5 bg-slate-800/70 p-2.5 rounded-xl border border-slate-700/40 flex-row items-center min-w-0">
                <View className="w-7 h-7 rounded-lg bg-blue-500/20 items-center justify-center mr-2 shrink-0">
                  <Ionicons name="qr-code-outline" size={15} color="#60a5fa" />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-[10px] font-semibold text-slate-400 uppercase" numberOfLines={1}>UPI / QR</Text>
                  <Text className="text-xs font-bold text-blue-400" numberOfLines={1} adjustsFontSizeToFit>{formatRupees(todayUpi)}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Right Section: Actions & Metrics */}
          <View className="lg:w-7/12 flex-col justify-between">
            {/* Primary Action Dock */}
            <View className="flex-row justify-between mb-4">
              <TouchableOpacity
                onPress={() => navigation.navigate('CreateInvoice')}
                activeOpacity={0.85}
                className="flex-1 mr-1.5 bg-brand-600 active:bg-brand-700 h-12 rounded-2xl px-2 py-3 flex-row items-center justify-center shadow-sm shadow-blue-500/20"
              >
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-bold text-xs ml-1.5 tracking-wide shrink" numberOfLines={1} ellipsizeMode="tail">
                  NEW BILL
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setZReportVisible(true)}
                activeOpacity={0.85}
                className="flex-1 ml-1.5 bg-white active:bg-slate-50 border border-slate-200/90 h-12 rounded-2xl px-2 py-3 flex-row items-center justify-center shadow-sm"
              >
                <Ionicons name="analytics-outline" size={18} color="#0F172A" />
                <Text className="text-slate-900 font-bold text-xs ml-1.5 tracking-wide shrink" numberOfLines={1} ellipsizeMode="tail">
                  DAY SUMMARY
                </Text>
              </TouchableOpacity>
            </View>

            {/* Metric Cards Grid */}
            <View className="flex-row justify-between">
              <MetricCard
                title="Total Billed"
                value={formatRupees(todaySales)}
                subtitle={`${todayBillsCount} total orders today`}
                icon="cart-outline"
                iconColor="#2563EB"
                iconBg="bg-blue-50"
                className="flex-1 mr-2"
              />

              <MetricCard
                title="To Receive"
                value={formatRupees(totalReceivables)}
                subtitle="Customer Khata Udhar"
                icon="alert-circle-outline"
                iconColor="#E11D48"
                iconBg="bg-rose-50"
                className="flex-1 ml-2"
                onPress={() => navigation.navigate('Parties')}
              />
            </View>
          </View>
        </View>

        {/* Low Stock Banner Ticker */}
        {lowStockCount > 0 && (
          <TouchableOpacity
            onPress={() => navigation.navigate('Inventory')}
            activeOpacity={0.8}
            className="bg-amber-50 border border-amber-200/90 p-3.5 rounded-2xl mb-4 flex-row items-center justify-between"
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-8 h-8 rounded-xl bg-amber-100 items-center justify-center mr-2.5">
                <Ionicons name="warning" size={16} color="#d97706" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-bold text-amber-900">
                  {lowStockCount} {lowStockCount === 1 ? 'item is' : 'items are'} running low
                </Text>
                <Text className="text-[11px] text-amber-700">Tap to review stock levels and reorder</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#d97706" />
          </TouchableOpacity>
        )}

        {/* Secondary Quick Action Chips */}
        <View className="flex-row justify-between mb-5">
          <TouchableOpacity
            onPress={() => setExpenseModalVisible(true)}
            activeOpacity={0.75}
            className="flex-1 mr-2 bg-white border border-slate-200/80 p-3 rounded-xl flex-row items-center justify-center shadow-xs"
          >
            <Ionicons name="wallet-outline" size={16} color="#E11D48" />
            <Text className="text-xs font-bold text-slate-800 ml-1.5">+ Add Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Parties')}
            activeOpacity={0.75}
            className="flex-1 ml-2 bg-white border border-slate-200/80 p-3 rounded-xl flex-row items-center justify-center shadow-xs"
          >
            <Ionicons name="people-outline" size={16} color="#2563EB" />
            <Text className="text-xs font-bold text-slate-800 ml-1.5">Customer Khata</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Invoices Feed */}
        <View className="flex-row justify-between items-center mb-3 px-0.5">
          <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Recent Invoices
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Invoices')}>
            <Text className="text-xs font-bold text-brand-600">View All →</Text>
          </TouchableOpacity>
        </View>

        {recentInvoices.length === 0 ? (
          <View className="p-8 border border-dashed border-slate-200 rounded-3xl items-center bg-white justify-center">
            <View className="w-12 h-12 rounded-2xl bg-blue-50 items-center justify-center mb-2.5">
              <Ionicons name="receipt-outline" size={24} color="#2563eb" />
            </View>
            <Text className="text-sm font-bold text-slate-800">No Invoices Created Yet</Text>
            <Text className="text-xs text-slate-400 text-center mt-1">
              Tap &quot;NEW BILL&quot; above to issue your first invoice.
            </Text>
          </View>
        ) : (
          recentInvoices.map((item) => {
            const initials = (item.partyName || 'Customer')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase()
              .slice(0, 2);

            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => navigation.navigate('InvoiceDetail', { transactionId: item.id })}
                activeOpacity={0.75}
                className="bg-white p-3.5 mb-2.5 rounded-2xl border border-slate-200/80 shadow-xs flex-row justify-between items-center"
              >
                <View className="flex-row items-center flex-1 min-w-0 mr-2">
                  <View className="w-10 h-10 rounded-xl bg-slate-100 items-center justify-center mr-3 border border-slate-200/50 shrink-0">
                    <Text className="text-xs font-black text-slate-700">{initials}</Text>
                  </View>
                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center">
                      <Text className="text-sm font-bold text-slate-900 mr-2 flex-1 shrink" numberOfLines={1}>
                        {item.invoiceNumber || 'BILL'}
                      </Text>
                      <View className="shrink-0">
                        <Badge
                          label={item.status}
                          size="sm"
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
                    <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1} ellipsizeMode="tail">
                      {item.partyName || 'Customer'} • {formatDisplayDate(item.date)}
                    </Text>
                  </View>
                </View>

                <View className="items-end shrink-0 ml-2">
                  <Text className="text-sm font-black text-slate-900">
                    {formatRupees(item.grandTotal)}
                  </Text>
                  <Text className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
                    {item.paymentMode === 'BANK_TRANSFER' ? 'BANK' : item.paymentMode}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
          </View>
        </ScrollView>
      </View>

      {/* Expense Modal */}
      <Modal visible={expenseModalVisible} animationType="slide" transparent onRequestClose={() => setExpenseModalVisible(false)}>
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