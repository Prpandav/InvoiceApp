import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Modal, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Party, Transaction } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { transactionDao } from '../../database/dao/transactionDao';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { RecordPaymentModal } from '../../components/forms/RecordPaymentModal';

export const PartyLedgerScreen = ({ route, navigation }: any) => {
  const { partyId } = route.params;
  const [party, setParty] = useState<Party | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);

  const loadData = useCallback(() => {
    const partyData = partyDao.getById(partyId);
    setParty(partyData);

    const historyData = transactionDao.getByPartyId(partyId);
    setHistory(historyData);
  }, [partyId]);

  useFocusEffect(loadData);

  if (!party) return null;

  const isDue = party.balance > 0;

  const renderHistoryItem = ({ item }: { item: Transaction }) => {
    const isPaymentIn = item.transactionType === 'PAYMENT_IN';

    return (
      <TouchableOpacity
        onPress={() => {
          if (!isPaymentIn) {
            navigation.navigate('InvoiceDetail', { transactionId: item.id });
          }
        }}
        activeOpacity={isPaymentIn ? 1 : 0.7}
        className="bg-white p-3.5 mb-2 rounded-xl border border-slate-200 flex-row justify-between items-center"
      >
        <View className="flex-1 mr-2">
          <View className="flex-row items-center">
            <Ionicons
              name={isPaymentIn ? 'arrow-down-circle' : 'receipt-outline'}
              size={18}
              color={isPaymentIn ? '#059669' : '#2563eb'}
            />
            <Text className="text-sm font-bold text-ink-primary ml-1.5">
              {isPaymentIn
                ? item.voidReason || item.invoiceNumber || 'Payment In'
                : item.invoiceNumber || 'Sale Invoice'}
            </Text>
          </View>
          <Text className="text-xs text-ink-secondary mt-0.5">
            {formatDisplayDate(item.date)} • Mode: {item.paymentMode}
          </Text>
        </View>

        <View className="items-end">
          <Text
            className={`text-sm font-bold ${isPaymentIn ? 'text-emerald-600' : 'text-ink-primary'
              }`}
          >
            {isPaymentIn ? `+ ${formatRupees(item.grandTotal)}` : formatRupees(item.grandTotal)}
          </Text>
          <Text className="text-[10px] uppercase font-bold text-ink-secondary">
            {isPaymentIn ? 'Received' : item.status}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-bold text-ink-primary" numberOfLines={1}>
            {party.name}
          </Text>
          <Text className="text-xs text-ink-secondary">{party.phoneNumber || 'No phone'}</Text>
        </View>
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        renderItem={renderHistoryItem}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          /* Balance Card Header */
          <View className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm items-center mb-5">
            <Text className="text-xs font-semibold text-ink-secondary mb-1 uppercase tracking-wider">
              Net Outstanding Balance
            </Text>
            <Text className={`text-3xl font-bold ${isDue ? 'text-rose-600' : 'text-emerald-600'}`}>
              {formatRupees(Math.abs(party.balance))}
            </Text>
            <Text className="text-xs text-ink-secondary mt-1">
              {isDue ? 'Customer owes you' : party.balance < 0 ? 'You owe customer' : 'All Settled'}
            </Text>

            <TouchableOpacity
              onPress={() => setPaymentModalVisible(true)}
              className="mt-4 bg-emerald-50 border border-emerald-200 px-6 py-2.5 rounded-xl flex-row items-center active:bg-emerald-100"
            >
              <Ionicons name="cash-outline" size={18} color="#059669" />
              <Text className="ml-1.5 font-bold text-xs text-emerald-800 uppercase">
                Receive Payment
              </Text>
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <View className="p-10 items-center">
            <Ionicons name="document-text-outline" size={40} color="#cbd5e1" />
            <Text className="text-center text-ink-secondary mt-2 text-xs">
              No bills or payment history for this customer.
            </Text>
          </View>
        }
      />

      <Modal visible={isPaymentModalVisible} animationType="slide" transparent>
        <RecordPaymentModal
          partyId={party.id}
          partyName={party.name}
          onClose={() => setPaymentModalVisible(false)}
          onSuccess={() => {
            setPaymentModalVisible(false);
            loadData();
          }}
        />
      </Modal>
    </SafeAreaView>
  );
};