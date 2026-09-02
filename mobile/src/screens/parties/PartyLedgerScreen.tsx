import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, Modal, FlatList, Alert, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Party, Transaction, PartyType } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { transactionDao } from '../../database/dao/transactionDao';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { isValidIndianPhone, isValidGSTIN, extractStateCodeFromGSTIN } from '../../utils/phone';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { RecordPaymentModal } from '../../components/forms/RecordPaymentModal';

export const PartyLedgerScreen = ({ route, navigation }: any) => {
  const { partyId } = route.params;
  const [party, setParty] = useState<Party | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);

  // Edit Party Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editType, setEditType] = useState<PartyType>('CUSTOMER');
  const [editGstin, setEditGstin] = useState('');
  const [editStateCode, setEditStateCode] = useState('24');
  const [editAddress, setEditAddress] = useState('');

  const loadData = useCallback(() => {
    const partyData = partyDao.getById(partyId);
    setParty(partyData);
    if (partyData) {
      setEditName(partyData.name);
      setEditPhone(partyData.phoneNumber || '');
      setEditType(partyData.partyType);
      setEditGstin(partyData.gstin || '');
      setEditStateCode(partyData.stateCode || '24');
      setEditAddress(partyData.address || '');
    }

    const historyData = transactionDao.getByPartyId(partyId);
    setHistory(historyData);
  }, [partyId]);

  useFocusEffect(loadData);

  if (!party) return null;

  const isDue = party.balance > 0;

  const handleGstinChange = (text: string) => {
    setEditGstin(text);
    if (text.length >= 2) {
      const derived = extractStateCodeFromGSTIN(text);
      setEditStateCode(derived);
    }
  };

  const handleUpdate = () => {
    if (!editName.trim()) {
      Alert.alert('Required', 'Party name is required.');
      return;
    }

    if (editPhone.trim() && !isValidIndianPhone(editPhone.trim())) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit Indian mobile number (or leave blank).');
      return;
    }

    if (editGstin.trim() && !isValidGSTIN(editGstin.trim())) {
      Alert.alert('Invalid GSTIN', 'Please enter a valid 15-character GSTIN format (or leave blank).');
      return;
    }

    try {
      partyDao.update({
        ...party,
        name: editName.trim(),
        phoneNumber: editPhone.trim() || null,
        partyType: editType,
        gstin: editGstin.trim().toUpperCase() || null,
        stateCode: editStateCode.trim() || '24',
        address: editAddress.trim() || null,
      });

      setEditModalVisible(false);
      loadData();
      Alert.alert('Updated', 'Party details updated successfully.');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update party details.');
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Party',
      `Are you sure you want to delete "${party.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              partyDao.delete(party.id);
              Alert.alert('Deleted', 'Party removed.');
              navigation.goBack();
            } catch (err) {
              console.error(err);
              Alert.alert('Error', 'Failed to delete party.');
            }
          },
        },
      ]
    );
  };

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
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 mr-2">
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

        <View className="flex-row">
          <TouchableOpacity
            onPress={() => setEditModalVisible(true)}
            className="p-2 mr-1 bg-slate-100 rounded-lg"
          >
            <Ionicons name="pencil" size={18} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleDelete}
            className="p-2 bg-rose-50 rounded-lg"
          >
            <Ionicons name="trash-outline" size={18} color="#e11d48" />
          </TouchableOpacity>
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

      {/* Record Payment Modal */}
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

      {/* Edit Party Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white p-5 rounded-t-3xl max-h-[85%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-ink-primary">Edit Party</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Input label="Party Name *" value={editName} onChangeText={setEditName} />
              <Input label="Phone Number" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
              <Input label="GSTIN" value={editGstin} onChangeText={handleGstinChange} autoCapitalize="characters" />
              <Input label="State Code" value={editStateCode} onChangeText={setEditStateCode} keyboardType="number-pad" />
              <Input label="Address" value={editAddress} onChangeText={setEditAddress} multiline />

              <View className="mt-4 pb-6">
                <Button title="Save Changes" onPress={handleUpdate} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};