import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction, TransactionItem } from '../../types/models';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../hooks/useAuth';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Badge } from '../../components/common/Badge';
import { printInvoiceDirect, shareInvoicePdf } from '../../services/pdfGenerator';

export const InvoiceDetailScreen = ({ route, navigation }: any) => {
  const { transactionId } = route.params;
  const { activeBusiness } = useAuth();

  // Hold transaction header and line items state
  const [record, setRecord] = useState<{ transaction: Transaction; items: TransactionItem[] } | null>(null);

  // Reload data from SQLite when screen is focused
  const loadData = useCallback(() => {
    const res = transactionDao.getByIdWithItems(transactionId);
    setRecord(res);
  }, [transactionId]);

  useFocusEffect(loadData);

  if (!record || !activeBusiness) return null;

  const { transaction, items } = record;

  // Trigger system A4 print dialog
  const handlePrint = async () => {
    try {
      await printInvoiceDirect({ business: activeBusiness, transaction, items });
    } catch (err) {
      Alert.alert('Print Error', 'Could not open print preview.');
    }
  };

  // Open native share sheet with PDF
  const handleShare = async () => {
    try {
      await shareInvoicePdf({ business: activeBusiness, transaction, items });
    } catch (err) {
      Alert.alert('Share Error', 'Could not export invoice PDF.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header navigation bar */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <TouchableOpacity onPress={() => navigation.goBack()} className="p-1">
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <Text className="text-base font-bold text-ink-primary">
          {transaction.invoiceNumber || 'Invoice Details'}
        </Text>
        <TouchableOpacity onPress={handleShare} className="p-1">
          <Ionicons name="share-social-outline" size={22} color="#2563eb" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Status and grand total card */}
        <View className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-4">
          <View className="flex-row justify-between items-center">
            <View>
              <Text className="text-xs text-ink-secondary">Total Billed</Text>
              <Text className="text-2xl font-bold text-ink-primary mt-0.5">
                {formatRupees(transaction.grandTotal)}
              </Text>
            </View>
            <Badge
              label={transaction.status}
              variant={transaction.status === 'PAID' ? 'success' : 'danger'}
            />
          </View>
          <View className="mt-3 pt-3 border-t border-slate-100 flex-row justify-between">
            <Text className="text-xs text-ink-secondary">
              Date: {formatDisplayDate(transaction.date)}
            </Text>
            <Text className="text-xs font-semibold text-ink-primary">
              Mode: {transaction.paymentMode}
            </Text>
          </View>
        </View>

        {/* Customer profile card */}
        <View className="bg-white p-4 rounded-xl border border-slate-200 mb-4">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-1">Customer</Text>
          <Text className="text-base font-bold text-ink-primary">
            {transaction.partyName || 'Walk-in Customer'}
          </Text>
          <Text className="text-xs text-ink-secondary mt-0.5">
            Place of Supply: State {transaction.placeOfSupplyStateCode || activeBusiness.stateCode}
          </Text>
        </View>

        {/* Itemized line items list */}
        <View className="bg-white p-4 rounded-xl border border-slate-200 mb-4">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-3">Line Items</Text>
          {items.map((it, idx) => (
            <View
              key={it.id}
              className={`py-2 flex-row justify-between ${
                idx !== items.length - 1 ? 'border-b border-slate-100' : ''
              }`}
            >
              <View className="flex-1 pr-2">
                <Text className="text-sm font-bold text-ink-primary">{it.productName}</Text>
                <Text className="text-xs text-ink-secondary">
                  {it.quantity} units x {formatRupees(it.unitPrice)}
                </Text>
              </View>
              <Text className="text-sm font-bold text-ink-primary">{formatRupees(it.total)}</Text>
            </View>
          ))}
        </View>

        {/* Tax breakdown summary */}
        <View className="bg-white p-4 rounded-xl border border-slate-200 mb-6">
          <View className="flex-row justify-between py-1">
            <Text className="text-xs text-ink-secondary">Taxable Subtotal</Text>
            <Text className="text-xs font-medium text-ink-primary">{formatRupees(transaction.subtotal)}</Text>
          </View>
          {transaction.cgstAmount > 0 && (
            <View className="flex-row justify-between py-1">
              <Text className="text-xs text-ink-secondary">CGST</Text>
              <Text className="text-xs font-medium text-ink-primary">{formatRupees(transaction.cgstAmount)}</Text>
            </View>
          )}
          {transaction.sgstAmount > 0 && (
            <View className="flex-row justify-between py-1">
              <Text className="text-xs text-ink-secondary">SGST</Text>
              <Text className="text-xs font-medium text-ink-primary">{formatRupees(transaction.sgstAmount)}</Text>
            </View>
          )}
          {transaction.igstAmount > 0 && (
            <View className="flex-row justify-between py-1">
              <Text className="text-xs text-ink-secondary">IGST</Text>
              <Text className="text-xs font-medium text-ink-primary">{formatRupees(transaction.igstAmount)}</Text>
            </View>
          )}
          <View className="flex-row justify-between pt-2 mt-2 border-t border-slate-200">
            <Text className="text-sm font-bold text-ink-primary">Grand Total</Text>
            <Text className="text-base font-bold text-brand-600">{formatRupees(transaction.grandTotal)}</Text>
          </View>
        </View>

        {/* Hardware print action buttons */}
        <View className="flex-row justify-between mb-8">
          <TouchableOpacity
            onPress={() => navigation.navigate('PrintPreview', { transactionId })}
            className="flex-1 mr-2 bg-slate-100 border border-slate-300 py-3 rounded-xl items-center"
          >
            <Text className="font-bold text-xs text-ink-primary uppercase">Thermal Receipt</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handlePrint}
            className="flex-1 ml-2 bg-brand-600 py-3 rounded-xl items-center"
          >
            <Text className="font-bold text-xs text-white uppercase">A4 PDF Print</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};