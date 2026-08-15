import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Party } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { formatRupees } from '../../utils/currency';
import { RecordPaymentModal } from '../../components/forms/RecordPaymentModal';

export const PartyLedgerScreen = ({ route, navigation }: any) => {
  const { partyId } = route.params;
  const [party, setParty] = useState<Party | null>(null);
  const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);

  const loadParty = useCallback(() => {
    const data = partyDao.getById(partyId);
    setParty(data);
  }, [partyId]);

  useFocusEffect(loadParty);

  if (!party) return null;

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="p-5 border-b border-slate-200 bg-white flex-row items-center">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <View>
          <Text className="text-xl font-bold text-ink-primary">{party.name}</Text>
          <Text className="text-xs text-ink-secondary">{party.phoneNumber || 'No phone'}</Text>
        </View>
      </View>

      {/* Balance Card */}
      <View className="p-5 m-5 bg-white rounded-2xl border border-slate-200 shadow-sm items-center">
        <Text className="text-sm font-semibold text-ink-secondary mb-1">Net Balance</Text>
        <Text className={`text-3xl font-bold ${party.balance > 0 ? 'text-danger' : 'text-success'}`}>
          {formatRupees(Math.abs(party.balance))}
        </Text>
        <Text className="text-xs text-ink-secondary mt-1">
          {party.balance > 0 ? 'Customer owes you' : party.balance < 0 ? 'You owe customer' : 'All Settled'}
        </Text>

        <TouchableOpacity 
          onPress={() => setPaymentModalVisible(true)}
          className="mt-5 bg-brand-50 border border-brand-200 px-6 py-3 rounded-xl flex-row items-center"
        >
          <Ionicons name="cash-outline" size={20} color="#2563eb" />
          <Text className="ml-2 font-bold text-brand-700">Record Payment</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={isPaymentModalVisible} animationType="fade" transparent>
        <RecordPaymentModal 
          partyId={party.id}
          partyName={party.name}
          onClose={() => setPaymentModalVisible(false)}
          onSuccess={() => { setPaymentModalVisible(false); loadParty(); }}
        />
      </Modal>
    </SafeAreaView>
  );
};