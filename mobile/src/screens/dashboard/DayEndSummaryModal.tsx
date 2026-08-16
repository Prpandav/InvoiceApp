import React, { useMemo } from 'react';
import { View, Text, Modal, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../../database/sqlite';
import { useAuth } from '../../hooks/useAuth';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Button } from '../../components/common/Button';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

interface DayEndSummaryModalProps {
  visible: boolean;
  onClose: () => void;
}

export const DayEndSummaryModal: React.FC<DayEndSummaryModalProps> = ({ visible, onClose }) => {
  const { activeBusiness } = useAuth();
  const todayIso = new Date().toISOString().split('T')[0];

  // Aggregate all payment modes and expenses for the current day
  const summary = useMemo(() => {
    if (!activeBusiness?.id) return { cashSales: 0, upiSales: 0, creditSales: 0, expenses: 0, totalSales: 0, netCashInHand: 0 };

    // Query sales grouped by payment mode
    const sales = db.getAllSync<any>(
      `SELECT payment_mode, SUM(grand_total) as total 
       FROM transactions 
       WHERE business_id = ? AND transaction_type = 'SALE' AND is_voided = 0 AND date LIKE ?
       GROUP BY payment_mode`,
      [activeBusiness.id, `${todayIso}%`]
    );

    let cashSales = 0;
    let upiSales = 0;
    let creditSales = 0;

    sales.forEach((s: any) => {
      if (s.payment_mode === 'CASH') cashSales += s.total;
      else if (s.payment_mode === 'UPI') upiSales += s.total;
      else if (s.payment_mode === 'CREDIT') creditSales += s.total;
    });

    // Query daily expenses
    const expRow = db.getFirstSync<any>(
      `SELECT SUM(grand_total) as total FROM transactions 
       WHERE business_id = ? AND transaction_type = 'EXPENSE' AND is_voided = 0 AND date LIKE ?`,
      [activeBusiness.id, `${todayIso}%`]
    );
    const expenses = expRow?.total || 0;
    const totalSales = cashSales + upiSales + creditSales;
    const netCashInHand = Math.max(0, cashSales - expenses);

    return { cashSales, upiSales, creditSales, expenses, totalSales, netCashInHand };
  }, [activeBusiness, todayIso, visible]);

  // Generate and export Day-End report
  const handleShareReport = async () => {
    try {
      const html = `
        <html>
        <body style="font-family: sans-serif; padding: 20px; color: #0f172a;">
          <h2 style="margin: 0; color: #1e3a8a;">${activeBusiness?.businessName}</h2>
          <h3>DAY-END REGISTER SUMMARY (Z-REPORT)</h3>
          <div>Date: ${formatDisplayDate(new Date().toISOString())}</div>
          <hr/>
          <p><strong>Total Gross Sales:</strong> ${formatRupees(summary.totalSales)}</p>
          <p>Cash Collections: ${formatRupees(summary.cashSales)}</p>
          <p>UPI Collections: ${formatRupees(summary.upiSales)}</p>
          <p>Credit / Udhar Sales: ${formatRupees(summary.creditSales)}</p>
          <p>Daily Shop Expenses: -${formatRupees(summary.expenses)}</p>
          <hr/>
          <h3>Net Cash in Drawer: ${formatRupees(summary.netCashInHand)}</h3>
        </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: '.pdf' });
      }
    } catch (e) {
      Alert.alert('Error', 'Could not generate day-end statement.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/50">
        <View className="bg-white p-6 rounded-t-3xl max-h-[85%]">
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View>
              <Text className="text-lg font-bold text-ink-primary">Day-End Register Summary</Text>
              <Text className="text-xs text-ink-secondary">{formatDisplayDate(new Date().toISOString())}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close-circle" size={24} color="#64748b" />
            </TouchableOpacity>
          </View>

          <ScrollView className="mb-4">
            {/* Net Cash Card */}
            <View className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl mb-4">
              <Text className="text-xs font-bold text-emerald-800 uppercase">Estimated Cash in Drawer</Text>
              <Text className="text-2xl font-bold text-emerald-700 mt-1">{formatRupees(summary.netCashInHand)}</Text>
              <Text className="text-xs text-emerald-600 mt-0.5">Total Cash sales minus today's expenses</Text>
            </View>

            {/* Metrics Breakdown */}
            <View className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-4">
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-ink-secondary">Cash Inflow</Text>
                <Text className="text-sm font-bold text-ink-primary">{formatRupees(summary.cashSales)}</Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-ink-secondary">UPI Digital Payments</Text>
                <Text className="text-sm font-bold text-ink-primary">{formatRupees(summary.upiSales)}</Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-ink-secondary">Credit / Udhar Given</Text>
                <Text className="text-sm font-bold text-amber-600">{formatRupees(summary.creditSales)}</Text>
              </View>
              <View className="flex-row justify-between py-1.5 border-t border-slate-200 mt-1 pt-2">
                <Text className="text-sm text-danger">Shop Expenses Deducted</Text>
                <Text className="text-sm font-bold text-danger">-{formatRupees(summary.expenses)}</Text>
              </View>
            </View>
          </ScrollView>

          <Button title="Share / Print Day Summary" onPress={handleShareReport} />
        </View>
      </View>
    </Modal>
  );
};