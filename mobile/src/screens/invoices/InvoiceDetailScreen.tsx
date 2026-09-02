import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction, TransactionItem, PaymentMode } from '../../types/models';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../context/AuthContext';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Badge } from '../../components/common/Badge';
import { printInvoiceDirect, shareInvoicePdf } from '../../services/pdfGenerator';
import { Button } from '../../components/common/Button';

export const InvoiceDetailScreen = ({ route, navigation }: any) => {
  const { transactionId } = route.params;
  const { activeBusiness } = useAuth();

  const [record, setRecord] = useState<{ transaction: Transaction; items: TransactionItem[] } | null>(null);

  // Settlement Modal State
  const [payModalVisible, setPayModalVisible] = useState(false);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payMode, setPayMode] = useState<PaymentMode>('CASH');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Void Invoice State
  const [voidModalVisible, setVoidModalVisible] = useState(false);
  const [voidReasonInput, setVoidReasonInput] = useState('');
  const [isVoiding, setIsVoiding] = useState(false);

  const loadData = useCallback(() => {
    const res = transactionDao.getByIdWithItems(transactionId);
    setRecord(res);
  }, [transactionId]);

  useFocusEffect(loadData);

  if (!record || !activeBusiness) return null;

  const { transaction, items } = record;
  const isVoided = Boolean(transaction.isVoided);
  const pendingPaise = Math.max(0, transaction.grandTotal - transaction.paidAmount);
  const isUnsettled = !isVoided && transaction.status !== 'PAID' && pendingPaise > 0;

  const openPaymentModal = () => {
    setPayAmountInput((pendingPaise / 100).toString());
    setPayMode('CASH');
    setPayModalVisible(true);
  };

  const handleRecordPayment = () => {
    const enteredRupees = parseFloat(payAmountInput);
    if (isNaN(enteredRupees) || enteredRupees <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount.');
      return;
    }

    const amountPaise = Math.round(enteredRupees * 100);
    if (amountPaise > pendingPaise) {
      Alert.alert('Amount Exceeded', `Cannot collect more than the pending amount (${formatRupees(pendingPaise)}).`);
      return;
    }

    try {
      setIsSubmitting(true);
      transactionDao.recordInvoicePayment({
        transactionId: transaction.id,
        amountPaise,
        paymentMode: payMode,
      });
      setPayModalVisible(false);
      loadData();
      Alert.alert('Payment Recorded', `Successfully collected ${formatRupees(amountPaise)}!`);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not record payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVoidInvoice = () => {
    if (!voidReasonInput.trim()) {
      Alert.alert('Reason Required', 'Please provide a cancellation reason.');
      return;
    }

    Alert.alert(
      'Void Invoice',
      'Are you sure you want to void this invoice? All inventory stock will be returned and customer balances reversed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Void Bill',
          style: 'destructive',
          onPress: () => {
            try {
              setIsVoiding(true);
              transactionDao.voidInvoice(transaction.id, voidReasonInput.trim());
              setVoidModalVisible(false);
              loadData();
              Alert.alert('Invoice Voided', 'Invoice cancelled and stock restored to inventory.');
            } catch (err: any) {
              console.error(err);
              Alert.alert('Error', err.message || 'Could not void invoice.');
            } finally {
              setIsVoiding(false);
            }
          },
        },
      ]
    );
  };

  const handlePrint = async () => {
    try {
      await printInvoiceDirect({ business: activeBusiness, transaction, items });
    } catch (err) {
      Alert.alert('Print Error', 'Could not open print preview.');
    }
  };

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
        {/* Voided Alert Banner */}
        {isVoided && (
          <View className="bg-rose-50 border border-rose-300 p-4 rounded-2xl mb-4">
            <View className="flex-row items-center mb-1">
              <Ionicons name="alert-circle" size={20} color="#e11d48" />
              <Text className="text-sm font-bold text-rose-700 ml-1.5 uppercase">This Invoice is Voided</Text>
            </View>
            <Text className="text-xs text-rose-600">
              Reason: {transaction.voidReason || 'Cancelled by merchant'}
            </Text>
          </View>
        )}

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
              label={isVoided ? 'VOIDED' : transaction.status}
              variant={
                isVoided
                  ? 'danger'
                  : transaction.status === 'PAID'
                    ? 'success'
                    : transaction.status === 'PARTIAL'
                      ? 'warning'
                      : 'danger'
              }
            />
          </View>

          {/* Paid vs Remaining Breakdown */}
          <View className="mt-3 pt-3 border-t border-slate-100 flex-row justify-between items-center">
            <View>
              <Text className="text-xs text-ink-secondary">Paid Amount</Text>
              <Text className="text-sm font-bold text-emerald-700">
                {formatRupees(transaction.paidAmount)}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-xs text-ink-secondary">Balance Due</Text>
              <Text className={`text-sm font-bold ${pendingPaise > 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                {formatRupees(pendingPaise)}
              </Text>
            </View>
          </View>

          <View className="mt-2 pt-2 border-t border-slate-100 flex-row justify-between">
            <Text className="text-xs text-ink-secondary">
              Date: {formatDisplayDate(transaction.date)}
            </Text>
            <Text className="text-xs font-semibold text-ink-primary">
              Mode: {transaction.paymentMode}
            </Text>
          </View>
        </View>

        {/* Record Payment Banner for Pending Udhar */}
        {isUnsettled && (
          <TouchableOpacity
            onPress={openPaymentModal}
            className="bg-emerald-600 p-4 rounded-2xl mb-4 flex-row justify-between items-center shadow-sm active:bg-emerald-700"
          >
            <View>
              <Text className="text-xs font-bold text-emerald-100 uppercase">Udhar Settlement</Text>
              <Text className="text-base font-bold text-white mt-0.5">
                Collect {formatRupees(pendingPaise)}
              </Text>
            </View>
            <View className="bg-white/20 px-3 py-1.5 rounded-lg flex-row items-center">
              <Ionicons name="cash-outline" size={16} color="#fff" />
              <Text className="text-xs font-bold text-white ml-1">Receive</Text>
            </View>
          </TouchableOpacity>
        )}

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
              className={`py-2 flex-row justify-between ${idx !== items.length - 1 ? 'border-b border-slate-100' : ''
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
        <View className="flex-row justify-between mb-4">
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

        {/* Void Invoice Action Button */}
        {!isVoided && (
          <TouchableOpacity
            onPress={() => {
              setVoidReasonInput('');
              setVoidModalVisible(true);
            }}
            className="bg-rose-50 border border-rose-200 py-3 rounded-xl items-center mb-8 flex-row justify-center active:bg-rose-100"
          >
            <Ionicons name="close-circle-outline" size={18} color="#e11d48" />
            <Text className="font-bold text-xs text-rose-600 uppercase ml-1.5">Void / Cancel Invoice</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Record Payment Modal */}
      <Modal visible={payModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-ink-primary">Record Payment</Text>
              <TouchableOpacity onPress={() => setPayModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs text-ink-secondary mb-1">Enter Amount Received (₹)</Text>
            <TextInput
              value={payAmountInput}
              onChangeText={setPayAmountInput}
              keyboardType="numeric"
              placeholder="0.00"
              className="border border-slate-300 rounded-xl p-3 text-lg font-bold text-ink-primary mb-4 bg-slate-50"
            />

            <Text className="text-xs text-ink-secondary mb-2">Payment Mode</Text>
            <View className="flex-row justify-between mb-6">
              {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as PaymentMode[]).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setPayMode(mode)}
                  className={`flex-1 mx-1 py-2 rounded-lg items-center border ${payMode === mode
                      ? 'bg-brand-50 border-brand-600'
                      : 'bg-white border-slate-200'
                    }`}
                >
                  <Text
                    className={`text-xs font-bold ${payMode === mode ? 'text-brand-600' : 'text-ink-secondary'
                      }`}
                  >
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Button
              title="Confirm Payment Collection"
              onPress={handleRecordPayment}
              loading={isSubmitting}
            />
          </View>
        </View>
      </Modal>

      {/* Void Invoice Confirmation Modal */}
      <Modal visible={voidModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-bold text-rose-700">Void / Cancel Invoice</Text>
              <TouchableOpacity onPress={() => setVoidModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs text-ink-secondary mb-3">
              Cancelling this invoice will restore line items back into product inventory and reverse any outstanding credit from the customer's Khata ledger.
            </Text>

            <Text className="text-xs font-bold text-ink-secondary mb-1">Cancellation Reason *</Text>
            <TextInput
              value={voidReasonInput}
              onChangeText={setVoidReasonInput}
              placeholder="e.g. Customer returned items / entered in error"
              className="border border-slate-300 rounded-xl p-3 text-sm text-ink-primary mb-5 bg-slate-50"
            />

            <Button
              title="Confirm Void Invoice"
              variant="danger"
              onPress={handleVoidInvoice}
              loading={isVoiding}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};