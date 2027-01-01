import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  Alert,
  ScrollView,
  Linking,
  Share,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Party, Transaction, PartyType } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../context/AuthContext';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { isValidIndianPhone, isValidGSTIN, extractStateCodeFromGSTIN } from '../../utils/phone';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { RecordPaymentModal } from '../../components/forms/RecordPaymentModal';

export const PartyLedgerScreen = ({ route, navigation }: any) => {
  const { partyId } = route.params;
  const { activeBusiness } = useAuth();
  const [party, setParty] = useState<Party | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [isPaymentModalVisible, setPaymentModalVisible] = useState(false);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);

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

  const handleCall = () => {
    if (party.phoneNumber) {
      Linking.openURL(`tel:${party.phoneNumber}`);
    } else {
      Alert.alert('No Phone', 'This party does not have a phone number saved.');
    }
  };

  const handleWhatsAppReminder = async () => {
    const balanceText = formatRupees(Math.abs(party.balance));
    const storeName = activeBusiness?.businessName || 'our store';
    const message = `Namaste ${party.name}, this is a gentle reminder from ${storeName} regarding your outstanding balance of ${balanceText}. Please clear it at your earliest convenience. Thank you!`;

    try {
      if (party.phoneNumber) {
        const cleanPhone = party.phoneNumber.replace(/[^0-9]/g, '');
        const phoneWithCountry = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const url = `whatsapp://send?phone=${phoneWithCountry}&text=${encodeURIComponent(message)}`;
        const canOpen = await Linking.canOpenURL(url);
        if (canOpen) {
          await Linking.openURL(url);
          return;
        }
      }
      // Fallback to system share
      await Share.share({ message });
    } catch (err) {
      Alert.alert('Reminder Error', 'Could not open WhatsApp reminder.');
    }
  };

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
    setDeleteConfirmVisible(true);
  };

  const confirmDelete = () => {
    try {
      partyDao.delete(party.id);
      setDeleteConfirmVisible(false);
      navigation.goBack();
    } catch (err) {
      console.error(err);
      if (Platform.OS === 'web') {
        window.alert('Failed to delete party.');
      } else {
        Alert.alert('Error', 'Failed to delete party.');
      }
    }
  };

  const renderHistoryItem = ({ item }: { item: Transaction }) => {
    const isPaymentIn = item.transactionType === 'PAYMENT_IN';

    return (
      <View className={`mb-3 flex-row ${isPaymentIn ? 'justify-start' : 'justify-end'}`}>
        <TouchableOpacity
          onPress={() => {
            if (!isPaymentIn) {
              navigation.navigate('InvoiceDetail', { transactionId: item.id });
            }
          }}
          activeOpacity={isPaymentIn ? 1 : 0.75}
          className={`max-w-[85%] p-3.5 rounded-2xl border shadow-xs ${
            isPaymentIn
              ? 'bg-emerald-50/80 border-emerald-200/80 rounded-tl-sm'
              : 'bg-white border-slate-200/90 rounded-tr-sm'
          }`}
        >
          <View className="flex-row items-center justify-between mb-1">
            <View className="flex-row items-center mr-2 flex-1 min-w-0">
              <Ionicons
                name={isPaymentIn ? 'arrow-down-circle' : 'receipt-outline'}
                size={16}
                color={isPaymentIn ? '#059669' : '#2563eb'}
              />
              <Text
                className={`text-xs font-bold ml-1.5 flex-1 shrink-1 ${
                  isPaymentIn ? 'text-emerald-900' : 'text-slate-900'
                }`}
                numberOfLines={1}
              >
                {isPaymentIn
                  ? 'Payment Received (Jama)'
                  : item.invoiceNumber || 'Sale Invoice (Udhar)'}
              </Text>
            </View>
            <Text className="text-[10px] text-slate-400 font-medium shrink-0 ml-1">
              {formatDisplayDate(item.date)}
            </Text>
          </View>

          <View className="flex-row justify-between items-baseline mt-1">
            <Text
              className={`text-lg font-black shrink-1 mr-2 ${
                isPaymentIn ? 'text-emerald-700' : 'text-slate-900'
              }`}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {isPaymentIn ? `+ ${formatRupees(item.grandTotal)}` : formatRupees(item.grandTotal)}
            </Text>
            <Text className="text-[10px] font-bold text-slate-400 uppercase shrink-0">
              Mode: {item.paymentMode}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Header */}
      <View className="border-b border-slate-200/70 bg-white shadow-xs">
        <View className="w-full max-w-4xl mx-auto px-4 py-3.5 flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 min-w-0 mr-2">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
              className="p-1.5 bg-slate-100 rounded-xl mr-2.5 shrink-0"
            >
              <Ionicons name="arrow-back" size={20} color="#0f172a" />
            </TouchableOpacity>
            <View className="flex-1 min-w-0">
              <Text className="text-base font-black text-slate-900 tracking-tight" numberOfLines={1}>
                {party.name}
              </Text>
              <Text className="text-xs text-slate-500 font-medium" numberOfLines={1}>
                {party.phoneNumber ? `📞 ${party.phoneNumber}` : 'No phone'}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center shrink-0">
            <TouchableOpacity
              onPress={() => setEditModalVisible(true)}
              activeOpacity={0.7}
              className="p-2 bg-slate-100 rounded-xl mr-2"
            >
              <Ionicons name="pencil" size={17} color="#2563eb" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDelete}
              activeOpacity={0.7}
              className="p-2 bg-rose-50 rounded-xl"
            >
              <Ionicons name="trash-outline" size={17} color="#e11d48" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas flex-col">
        <View className="flex-1 w-full max-w-4xl mx-auto">
          <FlatList
            data={history}
            keyExtractor={(item) => item.id}
            renderItem={renderHistoryItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
            ListHeaderComponent={
              <View className="mb-4">
                {/* Net Balance Hero Card */}
                <View className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs items-center mb-3">
                  <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                    Net Outstanding Balance
                  </Text>
                  <Text
                    className={`text-3xl font-black tracking-tight ${
                      isDue ? 'text-rose-600' : party.balance < 0 ? 'text-emerald-600' : 'text-slate-800'
                    }`}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {formatRupees(Math.abs(party.balance))}
                  </Text>
                  <Text className="text-xs font-semibold text-slate-500 mt-1" numberOfLines={1}>
                    {isDue ? 'Customer owes you' : party.balance < 0 ? 'You owe customer' : 'Account Settled'}
                  </Text>

                  {/* Action Buttons: Call & WhatsApp Reminder */}
                  <View className="flex-row mt-4 w-full justify-between gap-2">
                    <TouchableOpacity
                      onPress={handleCall}
                      activeOpacity={0.75}
                      className="flex-1 min-w-0 bg-slate-100 active:bg-slate-200 py-3 px-2 rounded-2xl flex-row items-center justify-center border border-slate-200/70"
                    >
                      <Ionicons name="call-outline" size={16} color="#0F172A" />
                      <Text className="font-bold text-xs text-slate-900 ml-1.5 uppercase" numberOfLines={1}>
                        Call
                      </Text>
                    </TouchableOpacity>

                    {isDue && (
                      <TouchableOpacity
                        onPress={handleWhatsAppReminder}
                        activeOpacity={0.75}
                        className="flex-1 min-w-0 bg-emerald-50 active:bg-emerald-100 py-3 px-2 rounded-2xl flex-row items-center justify-center border border-emerald-200/80"
                      >
                        <Ionicons name="logo-whatsapp" size={16} color="#059669" />
                        <Text
                          className="font-bold text-xs text-emerald-800 ml-1.5 uppercase shrink-1"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                        >
                          Send Reminder
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Transaction Timeline Divider */}
                <View className="flex-row items-center my-2">
                  <View className="flex-1 h-[1px] bg-slate-200/80" />
                  <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 shrink-0">
                    Ledger Activity
                  </Text>
                  <View className="flex-1 h-[1px] bg-slate-200/80" />
                </View>
              </View>
            }
            ListEmptyComponent={
              <View className="p-10 items-center bg-white rounded-3xl border border-dashed border-slate-200 mt-2">
                <Ionicons name="document-text-outline" size={40} color="#cbd5e1" />
                <Text className="text-center text-slate-400 font-medium mt-2 text-xs">
                  No transactions recorded with this party yet.
                </Text>
              </View>
            }
          />
        </View>

        {/* Pinned Bottom Dock: Receive Payment & New Bill */}
        <View className="w-full bg-white/95 border-t border-slate-200/80 p-3.5 shadow-lg" style={{ flexShrink: 0 }}>
          <View className="w-full max-w-4xl mx-auto flex-row items-center justify-between">
            <View className="flex-1 mr-2">
              <Button
                title="Receive Payment"
                variant="success"
                icon={<Ionicons name="cash-outline" size={18} color="#fff" />}
                onPress={() => setPaymentModalVisible(true)}
              />
            </View>
            <View className="flex-1 ml-2">
              <Button
                title="+ New Bill"
                variant="dark"
                icon={<Ionicons name="receipt-outline" size={18} color="#fff" />}
                onPress={() => navigation.navigate('CreateInvoice', { partyId: party.id })}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Delete Confirmation Modal */}
      <Modal visible={deleteConfirmVisible} animationType="fade" transparent onRequestClose={() => setDeleteConfirmVisible(false)}>
        <View className="flex-1 justify-center items-center bg-black/60 p-4">
          <View className="bg-white p-6 rounded-3xl w-full max-w-sm shadow-2xl items-center">
            <View className="w-12 h-12 rounded-2xl bg-rose-100 items-center justify-center mb-3">
              <Ionicons name="trash" size={24} color="#e11d48" />
            </View>
            <Text className="text-lg font-black text-slate-900 text-center mb-1">
              Delete Contact?
            </Text>
            <Text className="text-xs text-slate-500 text-center mb-6 leading-relaxed">
              Are you sure you want to delete <Text className="font-bold text-slate-800">"{party.name}"</Text>? All ledger activity associated with this contact may be affected. This action cannot be undone.
            </Text>
            <View className="flex-row w-full justify-between items-center">
              <View className="flex-1 mr-2">
                <Button
                  title="Cancel"
                  variant="secondary"
                  onPress={() => setDeleteConfirmVisible(false)}
                />
              </View>
              <View className="flex-1 ml-2">
                <Button
                  title="Delete"
                  variant="danger"
                  onPress={confirmDelete}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Record Payment Modal */}
      <Modal visible={isPaymentModalVisible} animationType="slide" transparent onRequestClose={() => setPaymentModalVisible(false)}>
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
      <Modal visible={editModalVisible} animationType="slide" transparent onRequestClose={() => setEditModalVisible(false)}>
        <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6">
          <View
            className="bg-white p-5 md:p-6 rounded-t-3xl md:rounded-3xl w-full md:max-w-lg shadow-2xl overflow-hidden flex-col"
            style={{ height: '85%', maxHeight: 720 }}
          >
            <View className="flex-row justify-between items-center mb-4" style={{ flexShrink: 0 }}>
              <Text className="text-lg font-black text-slate-900 tracking-tight">Edit Contact</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)} className="p-1">
                <Ionicons name="close-circle" size={24} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView className="flex-1" style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              <Input label="Contact Name *" value={editName} onChangeText={setEditName} />
              <Input label="Phone Number" value={editPhone} onChangeText={setEditPhone} keyboardType="phone-pad" />
              <Input label="GSTIN" value={editGstin} onChangeText={handleGstinChange} autoCapitalize="characters" />
              <Input label="State Code" value={editStateCode} onChangeText={setEditStateCode} keyboardType="number-pad" />
              <Input label="Address" value={editAddress} onChangeText={setEditAddress} multiline />

              <View className="mt-2 pb-6">
                <Button title="Save Changes" onPress={handleUpdate} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};