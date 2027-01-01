import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Image,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction, TransactionItem, PaymentMode } from '../../types/models';
import { transactionDao } from '../../database/dao/transactionDao';
import { partyDao } from '../../database/dao/partyDao';
import { useAuth } from '../../context/AuthContext';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Badge } from '../../components/common/Badge';
import { printInvoiceDirect, shareInvoicePdf, formatInvoiceWhatsAppText } from '../../services/pdfGenerator';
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

  const handleShareWhatsApp = async () => {
    try {
      const party = transaction.partyId ? partyDao.getById(transaction.partyId) : null;
      const partyPhone = party?.phoneNumber || '';
      const message = formatInvoiceWhatsAppText({ business: activeBusiness, transaction, items });

      if (Platform.OS === 'web') {
        const cleanPhone = partyPhone.replace(/[^0-9]/g, '');
        const phoneWithCountry = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const url = phoneWithCountry
          ? `https://wa.me/${phoneWithCountry}?text=${encodeURIComponent(message)}`
          : `https://wa.me/?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
        return;
      }

      // Native mobile
      if (partyPhone) {
        const cleanPhone = partyPhone.replace(/[^0-9]/g, '');
        const phoneWithCountry = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const nativeUrl = `whatsapp://send?phone=${phoneWithCountry}&text=${encodeURIComponent(message)}`;
        const canOpen = await Linking.canOpenURL(nativeUrl);
        if (canOpen) {
          await Linking.openURL(nativeUrl);
          return;
        }
      }

      // Fallback on mobile: system share sheet with PDF
      await shareInvoicePdf({ business: activeBusiness, transaction, items });
    } catch (err) {
      console.error('WhatsApp share error:', err);
      if (Platform.OS === 'web') {
        window.alert('Could not open WhatsApp.');
      } else {
        Alert.alert('Share Error', 'Could not open WhatsApp.');
      }
    }
  };

  const handleShare = async () => {
    try {
      if (Platform.OS === 'web') {
        await handleShareWhatsApp();
        return;
      }
      await shareInvoicePdf({ business: activeBusiness, transaction, items });
    } catch (err) {
      Alert.alert('Share Error', 'Could not export invoice PDF.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Header */}
      <View className="w-full bg-white border-b border-slate-200/70 shadow-xs">
        <View className="w-full max-w-4xl mx-auto px-4 md:px-6 py-3.5 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            className="p-1.5 bg-slate-100 active:bg-slate-200 rounded-xl"
          >
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {transaction.invoiceNumber || 'Tax Invoice'}
          </Text>
          <TouchableOpacity
            onPress={handleShare}
            activeOpacity={0.7}
            className="p-1.5 bg-blue-50 active:bg-blue-100 rounded-xl"
          >
            <Ionicons name="share-social-outline" size={19} color="#2563eb" />
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas flex-col">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 24, width: '100%', alignItems: 'center' }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-4xl mx-auto">
        {/* Voided Alert Banner */}
        {isVoided && (
          <View className="bg-rose-50 border border-rose-300 p-4 rounded-2xl mb-4 shadow-xs">
            <View className="flex-row items-center mb-1">
              <Ionicons name="alert-circle" size={20} color="#e11d48" />
              <Text className="text-sm font-black text-rose-700 ml-2 uppercase tracking-wide">
                Invoice Voided
              </Text>
            </View>
            <Text className="text-xs text-rose-600 font-medium">
              Reason: {transaction.voidReason || 'Cancelled by merchant'}
            </Text>
          </View>
        )}

        {/* Digital Receipt Slip Container */}
        <View className="bg-white rounded-3xl border border-slate-200/80 shadow-md overflow-hidden mb-4">
          {/* Shop Header Slip Section */}
          <View className="p-5 items-center bg-slate-50/60 border-b border-dashed border-slate-200">
            {activeBusiness.logoUri ? (
              <View className="w-16 h-16 rounded-2xl mb-2.5 bg-white border border-slate-200/80 overflow-hidden items-center justify-center">
                <Image
                  source={{ uri: activeBusiness.logoUri }}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </View>
            ) : null}
            <Text className="text-lg font-black text-slate-900 tracking-tight text-center">
              {activeBusiness.businessName}
            </Text>
            {activeBusiness.address && (
              <Text className="text-xs text-slate-500 text-center mt-0.5">{activeBusiness.address}</Text>
            )}
            <View className="flex-row items-center mt-1.5 flex-wrap justify-center">
              {activeBusiness.gstin && (
                <Text className="text-[11px] font-bold text-slate-600 mr-2">
                  GSTIN: {activeBusiness.gstin}
                </Text>
              )}
              {activeBusiness.phone && (
                <Text className="text-[11px] text-slate-500">Ph: {activeBusiness.phone}</Text>
              )}
            </View>
          </View>

          {/* Bill Meta & Status Bar */}
          <View className="p-5 border-b border-slate-100">
            <View className="flex-row justify-between items-start mb-3">
              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Invoice Number
                </Text>
                <Text className="text-base font-black text-slate-900 mt-0.5" numberOfLines={1}>
                  {transaction.invoiceNumber || 'BILL'}
                </Text>
                <Text className="text-xs text-slate-500 mt-0.5" numberOfLines={1}>
                  {formatDisplayDate(transaction.date)}
                </Text>
              </View>

              <View className="shrink-0">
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
            </View>

            {/* Customer Details Pill */}
            <View className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 flex-row justify-between items-center">
              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Billed To
                </Text>
                <Text className="text-xs font-bold text-slate-900 mt-0.5" numberOfLines={1}>
                  {transaction.partyName || 'Customer'}
                </Text>
              </View>
              <Text className="text-[11px] text-slate-500 font-medium shrink-0">
                State: {transaction.placeOfSupplyStateCode || activeBusiness.stateCode}
              </Text>
            </View>
          </View>

          {/* Line Items Table */}
          <View className="p-5 border-b border-dashed border-slate-200">
            <View className="flex-row justify-between pb-2 mb-2 border-b border-slate-100">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider flex-1 min-w-0">
                Item Description
              </Text>
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider text-right shrink-0 ml-2">
                Amount
              </Text>
            </View>

            {items.map((it, idx) => (
              <View
                key={it.id}
                className={`py-2.5 flex-row justify-between items-center ${
                  idx !== items.length - 1 ? 'border-b border-slate-50' : ''
                }`}
              >
                <View className="flex-1 min-w-0 pr-2">
                  <Text className="text-sm font-bold text-slate-900" numberOfLines={2}>{it.productName}</Text>
                  <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1}>
                    {it.quantity} x {formatRupees(it.unitPrice)}
                  </Text>
                </View>
                <Text className="text-sm font-black text-slate-900 shrink-0 ml-2">{formatRupees(it.total)}</Text>
              </View>
            ))}
          </View>

          {/* Tax & Total Summary */}
          <View className="p-5 bg-slate-50/40">
            <View className="flex-row justify-between py-1">
              <Text className="text-xs text-slate-500 font-medium">Taxable Subtotal</Text>
              <Text className="text-xs font-semibold text-slate-800">
                {formatRupees(transaction.subtotal)}
              </Text>
            </View>

            {transaction.cgstAmount > 0 && (
              <View className="flex-row justify-between py-1">
                <Text className="text-xs text-slate-500 font-medium">CGST</Text>
                <Text className="text-xs font-semibold text-slate-800">
                  {formatRupees(transaction.cgstAmount)}
                </Text>
              </View>
            )}

            {transaction.sgstAmount > 0 && (
              <View className="flex-row justify-between py-1">
                <Text className="text-xs text-slate-500 font-medium">SGST</Text>
                <Text className="text-xs font-semibold text-slate-800">
                  {formatRupees(transaction.sgstAmount)}
                </Text>
              </View>
            )}

            {transaction.igstAmount > 0 && (
              <View className="flex-row justify-between py-1">
                <Text className="text-xs text-slate-500 font-medium">IGST</Text>
                <Text className="text-xs font-semibold text-slate-800">
                  {formatRupees(transaction.igstAmount)}
                </Text>
              </View>
            )}

            <View className="flex-row justify-between pt-3 mt-2 border-t border-slate-200 items-center">
              <Text className="text-base font-black text-slate-900">Grand Total</Text>
              <Text
                className="text-2xl font-black text-slate-900 shrink-0 ml-2"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {formatRupees(transaction.grandTotal)}
              </Text>
            </View>

            {/* Payment Balance Split */}
            <View className="mt-3 pt-3 border-t border-slate-200 flex-row justify-between items-center">
              <View className="flex-1 min-w-0 mr-2">
                <Text className="text-[10px] font-bold text-slate-400 uppercase" numberOfLines={1}>Paid via {transaction.paymentMode}</Text>
                <Text className="text-sm font-black text-emerald-600" numberOfLines={1}>{formatRupees(transaction.paidAmount)}</Text>
              </View>

              <View className="items-end shrink-0 ml-2">
                <Text className="text-[10px] font-bold text-slate-400 uppercase">Balance Due</Text>
                <Text className={`text-sm font-black ${pendingPaise > 0 ? 'text-rose-600' : 'text-slate-700'}`} numberOfLines={1}>
                  {formatRupees(pendingPaise)}
                </Text>
              </View>
            </View>

            {/* Footer Note */}
            {activeBusiness.invoiceFooterNote && (
              <Text className="text-center text-[11px] text-slate-400 mt-4 italic">
                "{activeBusiness.invoiceFooterNote}"
              </Text>
            )}
          </View>
        </View>

        {/* Record Payment Banner for Pending Udhar */}
        {isUnsettled && (
          <TouchableOpacity
            onPress={openPaymentModal}
            activeOpacity={0.85}
            className="bg-emerald-600 active:bg-emerald-700 p-4 rounded-2xl mb-4 flex-row justify-between items-center shadow-sm"
          >
            <View className="flex-1 min-w-0 mr-2">
              <Text className="text-xs font-bold text-emerald-100 uppercase tracking-wide" numberOfLines={1}>
                Udhar Pending Collection
              </Text>
              <Text className="text-lg font-black text-white mt-0.5" numberOfLines={1} adjustsFontSizeToFit>
                Collect {formatRupees(pendingPaise)}
              </Text>
            </View>
            <View className="bg-white/20 px-3 py-2 rounded-xl flex-row items-center shrink-0">
              <Ionicons name="cash-outline" size={16} color="#fff" />
              <Text className="text-xs font-bold text-white ml-1.5 uppercase">Record Payment</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Hardware Print Options Row */}
        <View className="flex-row justify-between mb-3">
          <TouchableOpacity
            onPress={() => navigation.navigate('PrintPreview', { transactionId })}
            activeOpacity={0.75}
            className="flex-1 mr-2 bg-slate-900 active:bg-slate-800 py-3.5 rounded-2xl items-center flex-row justify-center shadow-xs"
          >
            <Ionicons name="print-outline" size={17} color="#fff" />
            <Text className="font-bold text-xs text-white uppercase ml-1.5">Thermal Print</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePrint}
            activeOpacity={0.75}
            className="flex-1 ml-2 bg-white active:bg-slate-50 border border-slate-200/90 py-3.5 rounded-2xl items-center flex-row justify-center shadow-xs"
          >
            <Ionicons name="document-text-outline" size={17} color="#0F172A" />
            <Text className="font-bold text-xs text-slate-900 uppercase ml-1.5">A4 PDF</Text>
          </TouchableOpacity>
        </View>

        {/* Void Invoice Action Button */}
        {!isVoided && (
          <TouchableOpacity
            onPress={() => {
              setVoidReasonInput('');
              setVoidModalVisible(true);
            }}
            activeOpacity={0.75}
            className="bg-rose-50/80 border border-rose-200/80 py-3.5 rounded-2xl items-center flex-row justify-center active:bg-rose-100"
          >
            <Ionicons name="close-circle-outline" size={17} color="#e11d48" />
            <Text className="font-bold text-xs text-rose-600 uppercase ml-1.5">Void / Cancel Bill</Text>
          </TouchableOpacity>
        )}
          </View>
        </ScrollView>

        {/* Pinned Bottom WhatsApp Share Dock */}
        <View className="w-full bg-white/95 border-t border-slate-200/80 p-3.5 shadow-lg" style={{ flexShrink: 0 }}>
          <View className="w-full max-w-4xl mx-auto">
            <Button
              title="Share Bill On WhatsApp"
              variant="whatsapp"
              icon={<Ionicons name="logo-whatsapp" size={19} color="#fff" />}
              onPress={handleShareWhatsApp}
            />
          </View>
        </View>
      </View>

      {/* Record Payment Modal */}
      <Modal visible={payModalVisible} animationType="slide" transparent onRequestClose={() => setPayModalVisible(false)}>
        <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-4">
          <View className="bg-white p-5 rounded-t-3xl md:rounded-3xl md:max-w-md w-full shadow-2xl">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-black text-slate-900">Record Payment</Text>
              <TouchableOpacity onPress={() => setPayModalVisible(false)} className="p-1">
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
              Enter Amount Received (₹)
            </Text>
            <TextInput
              value={payAmountInput}
              onChangeText={setPayAmountInput}
              keyboardType="numeric"
              placeholder="0.00"
              className="border border-slate-200 rounded-xl p-3 text-xl font-black text-slate-900 mb-4 bg-slate-50"
            />

            <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Payment Mode</Text>
            <View className="flex-row justify-between mb-6 gap-1">
              {(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER'] as PaymentMode[]).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setPayMode(mode)}
                  activeOpacity={0.8}
                  className={`flex-1 py-2.5 rounded-xl items-center border ${
                    payMode === mode
                      ? 'bg-brand-50 border-brand-600'
                      : 'bg-white border-slate-200/80'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      payMode === mode ? 'text-brand-600' : 'text-slate-600'
                    }`}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {mode === 'BANK_TRANSFER' ? 'BANK' : mode}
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
      <Modal visible={voidModalVisible} animationType="slide" transparent onRequestClose={() => setVoidModalVisible(false)}>
        <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-4">
          <View className="bg-white p-5 rounded-t-3xl md:rounded-3xl md:max-w-md w-full shadow-2xl">
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-black text-rose-600">Void / Cancel Invoice</Text>
              <TouchableOpacity onPress={() => setVoidModalVisible(false)} className="p-1">
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs text-slate-500 mb-3">
              Cancelling this invoice will restore line items back into product inventory and reverse any outstanding credit from the customer's Khata ledger.
            </Text>

            <Text className="text-xs font-bold text-slate-500 mb-1 uppercase">Cancellation Reason *</Text>
            <TextInput
              value={voidReasonInput}
              onChangeText={setVoidReasonInput}
              placeholder="e.g. Customer returned goods / entered in error"
              className="border border-slate-200 rounded-xl p-3 text-sm font-medium text-slate-900 mb-5 bg-slate-50"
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