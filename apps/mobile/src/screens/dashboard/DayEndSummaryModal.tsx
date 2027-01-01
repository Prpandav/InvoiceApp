import React, { useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Share,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../database/sqlite';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Button } from '../../components/common/Button';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const DayEndSummaryModal: React.FC<Props> = ({ visible, onClose }) => {
  const { activeBusiness } = useAuth();
  const todayIso = new Date().toISOString().split('T')[0];

  // Compute all metrics atomically from local SQLite
  const summary = useMemo(() => {
    if (!activeBusiness?.id || !visible) {
      return {
        grossSales: 0,
        billsCount: 0,
        cashInflow: 0,
        upiInflow: 0,
        otherInflow: 0,
        totalCollected: 0,
        newUdharGiven: 0,
        udharRecovered: 0,
        cashExpenses: 0,
        totalExpenses: 0,
        netCashInDrawer: 0,
      };
    }

    const bId = activeBusiness.id;
    const dateParam = `${todayIso}%`;

    // 1. Gross Sales Revenue & Count
    const salesRow = db.getFirstSync<{ total: number; count: number }>(
      `SELECT SUM(grand_total) as total, COUNT(id) as count 
       FROM transactions 
       WHERE business_id = ? AND transaction_type = 'SALE' AND is_voided = 0 AND date LIKE ?`,
      [bId, dateParam]
    );
    const grossSales = Number(salesRow?.total) || 0;
    const billsCount = Number(salesRow?.count) || 0;

    // 2. Cash Inflows (Initial Cash Downpayments + Cash Settlements & Khata Inflows)
    const cashRow = db.getFirstSync<{ total: number }>(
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
          WHERE t.business_id = ? AND t.transaction_type = 'SALE' AND t.payment_mode = 'CASH' AND t.is_voided = 0 AND t.date LIKE ?
        ), 0)
        +
        COALESCE((
          SELECT SUM(paid_amount)
          FROM transactions
          WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' AND payment_mode = 'CASH' AND is_voided = 0 AND date LIKE ?
        ), 0)
      ) as total`,
      [bId, dateParam, bId, dateParam]
    );
    const cashInflow = Number(cashRow?.total) || 0;

    // 3. UPI / Digital Inflows (Initial UPI Downpayments + UPI Settlements)
    const upiRow = db.getFirstSync<{ total: number }>(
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
          WHERE t.business_id = ? AND t.transaction_type = 'SALE' AND t.payment_mode = 'UPI' AND t.is_voided = 0 AND t.date LIKE ?
        ), 0)
        +
        COALESCE((
          SELECT SUM(paid_amount)
          FROM transactions
          WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' AND payment_mode = 'UPI' AND is_voided = 0 AND date LIKE ?
        ), 0)
      ) as total`,
      [bId, dateParam, bId, dateParam]
    );
    const upiInflow = Number(upiRow?.total) || 0;

    // 4. Other Digital Inflows (Card, Bank Transfer)
    const otherRow = db.getFirstSync<{ total: number }>(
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
          WHERE t.business_id = ? AND t.transaction_type = 'SALE' AND t.payment_mode IN ('CARD', 'BANK_TRANSFER') AND t.is_voided = 0 AND t.date LIKE ?
        ), 0)
        +
        COALESCE((
          SELECT SUM(paid_amount)
          FROM transactions
          WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' AND payment_mode IN ('CARD', 'BANK_TRANSFER') AND is_voided = 0 AND date LIKE ?
        ), 0)
      ) as total`,
      [bId, dateParam, bId, dateParam]
    );
    const otherInflow = Number(otherRow?.total) || 0;

    // 5. New Udhar Given Today (Unpaid balance at point of sale on today's bills)
    const udharGivenRow = db.getFirstSync<{ total: number }>(
      `SELECT SUM(t.grand_total - (t.paid_amount - COALESCE(p.settled, 0))) as total 
       FROM transactions t
       LEFT JOIN (
         SELECT reference_transaction_id, SUM(paid_amount) as settled
         FROM transactions
         WHERE transaction_type = 'PAYMENT_IN' AND is_voided = 0 AND reference_transaction_id IS NOT NULL
         GROUP BY reference_transaction_id
       ) p ON t.id = p.reference_transaction_id
       WHERE t.business_id = ? AND t.transaction_type = 'SALE' 
         AND (t.grand_total - (t.paid_amount - COALESCE(p.settled, 0))) > 0 
         AND t.is_voided = 0 AND t.date LIKE ?`,
      [bId, dateParam]
    );
    const newUdharGiven = Number(udharGivenRow?.total) || 0;

    // 6. Udhar / Khata Collected Today
    const udharRecRow = db.getFirstSync<{ total: number }>(
      `SELECT SUM(paid_amount) as total 
       FROM transactions 
       WHERE business_id = ? AND transaction_type = 'PAYMENT_IN' 
         AND is_voided = 0 AND date LIKE ?`,
      [bId, dateParam]
    );
    const udharRecovered = Number(udharRecRow?.total) || 0;

    // 7. Cash Expenses (Outflow from cash register)
    const cashExpRow = db.getFirstSync<{ total: number }>(
      `SELECT SUM(grand_total) as total 
       FROM transactions 
       WHERE business_id = ? AND payment_mode = 'CASH' 
         AND transaction_type = 'EXPENSE' AND is_voided = 0 AND date LIKE ?`,
      [bId, dateParam]
    );
    const cashExpenses = Number(cashExpRow?.total) || 0;

    // 8. Total Expenses Across All Modes
    const totalExpRow = db.getFirstSync<{ total: number }>(
      `SELECT SUM(grand_total) as total 
       FROM transactions 
       WHERE business_id = ? AND transaction_type = 'EXPENSE' 
         AND is_voided = 0 AND date LIKE ?`,
      [bId, dateParam]
    );
    const totalExpenses = Number(totalExpRow?.total) || 0;

    // Net Calculations
    const totalCollected = cashInflow + upiInflow + otherInflow;
    const netCashInDrawer = Math.max(0, cashInflow - cashExpenses);

    return {
      grossSales,
      billsCount,
      cashInflow,
      upiInflow,
      otherInflow,
      totalCollected,
      newUdharGiven,
      udharRecovered,
      cashExpenses,
      totalExpenses,
      netCashInDrawer,
    };
  }, [activeBusiness, visible, todayIso]);

  // Share Daily Summary via WhatsApp / SMS
  const handleShareSummary = async () => {
    try {
      const message = `📊 *DAY-END SUMMARY REPORT*
🏢 *${activeBusiness?.businessName || 'Store'}*
📅 Date: ${formatDisplayDate(new Date().toISOString())}
───────────────────────
💰 *Total Billed Sales:* ${formatRupees(summary.grossSales)} (${summary.billsCount} Bills)
💵 *Actual Collected:* ${formatRupees(summary.totalCollected)}
   • Cash Inflow: ${formatRupees(summary.cashInflow)}
   • UPI / Online: ${formatRupees(summary.upiInflow)}
   • Card / Bank: ${formatRupees(summary.otherInflow)}
───────────────────────
🤝 *Udhar Movement:*
   • New Udhar Given: ${formatRupees(summary.newUdharGiven)}
   • Old Udhar Recovered: ${formatRupees(summary.udharRecovered)}
───────────────────────
📉 *Total Expenses:* -${formatRupees(summary.totalExpenses)}
   • Cash Expenses Out: -${formatRupees(summary.cashExpenses)}
───────────────────────
🏦 *EXPECTED CASH IN DRAWER:*
👉 *${formatRupees(summary.netCashInDrawer)}*`;

      await Share.share({ message });
    } catch (error) {
      Alert.alert('Share Error', 'Could not share summary.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6">
        <View
          className="bg-slate-50 rounded-t-3xl md:rounded-3xl w-full md:max-w-xl p-5 md:p-6 shadow-2xl overflow-hidden flex-col"
          style={{ height: '85%', maxHeight: 720 }}
        >
          {/* Header */}
          <View className="flex-row justify-between items-center pb-3 border-b border-slate-200" style={{ flexShrink: 0 }}>
            <View className="flex-1 min-w-0 mr-2">
              <Text className="text-xl font-black text-slate-900 tracking-tight" numberOfLines={1}>
                Day-End Z-Report
              </Text>
              <Text className="text-xs font-semibold text-slate-500" numberOfLines={1}>
                {formatDisplayDate(new Date().toISOString())} • Daily Reconciliation
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} className="p-1 shrink-0">
              <Ionicons name="close-circle" size={26} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="flex-1"
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 14 }}
          >
            {/* Net Cash In Drawer Hero Card */}
            <View className="bg-slate-900 rounded-2xl p-5 shadow-lg mb-4 border border-slate-800">
              <View className="flex-row items-center justify-between mb-1">
                <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex-1 min-w-0 mr-2" numberOfLines={1}>
                  Expected Cash In Drawer
                </Text>
                <View className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              </View>
              <Text
                className="text-3xl font-black text-white mt-1"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatRupees(summary.netCashInDrawer)}
              </Text>
              <Text className="text-[11px] text-slate-400 mt-1">
                Physical Cash = Cash Sales + Cash Recovered - Cash Out
              </Text>
            </View>

            {/* Sales & Billing Breakdown */}
            <View className="bg-white p-4 rounded-2xl border border-slate-200/80 mb-3 shadow-xs">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Billed Sales Summary
              </Text>
              <View className="flex-row justify-between items-center py-2 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Total Billed Revenue</Text>
                <Text className="text-sm font-black text-slate-900 shrink-0">
                  {formatRupees(summary.grossSales)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Total Invoices Created</Text>
                <Text className="text-sm font-bold text-slate-900 shrink-0">
                  {summary.billsCount} {summary.billsCount === 1 ? 'Bill' : 'Bills'}
                </Text>
              </View>
            </View>

            {/* Inflows / Collection Breakdown */}
            <View className="bg-white p-4 rounded-2xl border border-slate-200/80 mb-3 shadow-xs">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Payment Inflows (Money In)
              </Text>
              <View className="flex-row justify-between items-center py-2 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Cash Received</Text>
                <Text className="text-sm font-bold text-emerald-600 shrink-0">
                  {formatRupees(summary.cashInflow)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center py-2 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>UPI / QR Codes</Text>
                <Text className="text-sm font-bold text-blue-600 shrink-0">
                  {formatRupees(summary.upiInflow)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center py-2 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Card / Bank Transfers</Text>
                <Text className="text-sm font-bold text-indigo-600 shrink-0">
                  {formatRupees(summary.otherInflow)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center pt-2.5">
                <Text className="text-sm font-black text-slate-900 flex-1 min-w-0 mr-2" numberOfLines={1}>Total Collections</Text>
                <Text className="text-base font-black text-emerald-600 shrink-0">
                  {formatRupees(summary.totalCollected)}
                </Text>
              </View>
            </View>

            {/* Udhar (Credit) Movement */}
            <View className="bg-white p-4 rounded-2xl border border-slate-200/80 mb-3 shadow-xs">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Udhar Movement
              </Text>
              <View className="flex-row justify-between items-center py-2 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>New Udhar Given Today</Text>
                <Text className="text-sm font-bold text-rose-600 shrink-0">
                  + {formatRupees(summary.newUdharGiven)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Old Udhar Recovered Today</Text>
                <Text className="text-sm font-bold text-emerald-600 shrink-0">
                  - {formatRupees(summary.udharRecovered)}
                </Text>
              </View>
            </View>

            {/* Outflows / Expenses */}
            <View className="bg-white p-4 rounded-2xl border border-slate-200/80 mb-5 shadow-xs">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                Expenses (Cash Out)
              </Text>
              <View className="flex-row justify-between items-center py-2 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Cash Register Outflow</Text>
                <Text className="text-sm font-bold text-rose-600 shrink-0">
                  - {formatRupees(summary.cashExpenses)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center py-2">
                <Text className="text-sm font-medium text-slate-600 flex-1 min-w-0 mr-2" numberOfLines={1}>Total Expenses (All Modes)</Text>
                <Text className="text-sm font-bold text-rose-600 shrink-0">
                  - {formatRupees(summary.totalExpenses)}
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View className="flex-row gap-2">
              <View className="flex-1 min-w-0">
                <Button
                  title="Share Report"
                  variant="whatsapp"
                  icon={<Ionicons name="logo-whatsapp" size={18} color="#fff" />}
                  onPress={handleShareSummary}
                />
              </View>
              <View className="flex-1 min-w-0">
                <Button title="Close" variant="secondary" onPress={onClose} />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};