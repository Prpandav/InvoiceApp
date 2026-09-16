import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { transactionDao } from '../../database/dao/transactionDao';
import { PaymentMode } from '../../types/models';
import { Button } from '../common/Button';

interface Props {
  partyId: string;
  partyName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const RecordPaymentModal: React.FC<Props> = ({
  partyId,
  partyName,
  onClose,
  onSuccess,
}) => {
  const { activeBusiness } = useAuth();
  const [amountInput, setAmountInput] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = () => {
    const rupees = parseFloat(amountInput);
    if (isNaN(rupees) || rupees <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount.');
      return;
    }
    if (!activeBusiness?.id) return;

    try {
      setLoading(true);
      const amountPaise = Math.round(rupees * 100);

      transactionDao.recordPartyPayment({
        businessId: activeBusiness.id,
        partyId,
        amountPaise,
        paymentMode,
        notes: notes.trim() || undefined,
      });

      onSuccess();
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not record party payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6"
    >
      <View
        className="bg-white p-5 md:p-6 rounded-t-3xl md:rounded-3xl w-full md:max-w-md shadow-2xl overflow-hidden flex-col"
        style={{ height: '80%', maxHeight: 540 }}
      >
        <ScrollView className="flex-1" style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View className="flex-row justify-between items-center mb-4" style={{ flexShrink: 0 }}>
          <View className="flex-1 min-w-0 mr-2">
            <Text className="text-lg font-bold text-ink-primary" numberOfLines={1}>Receive Payment</Text>
            <Text className="text-xs text-ink-secondary" numberOfLines={1}>{partyName}</Text>
          </View>
          <TouchableOpacity onPress={onClose} className="shrink-0 p-1">
            <Ionicons name="close-circle" size={24} color="#64748b" />
          </TouchableOpacity>
        </View>

        <Text className="text-xs text-ink-secondary mb-1">Amount Received (₹)</Text>
        <TextInput
          value={amountInput}
          onChangeText={setAmountInput}
          keyboardType="numeric"
          placeholder="0.00"
          className="border border-slate-300 rounded-xl p-3 text-lg font-bold text-ink-primary mb-3 bg-slate-50"
        />

        <Text className="text-xs text-ink-secondary mb-1">Notes (Optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="e.g. Partial cash clearance"
          className="border border-slate-200 rounded-xl p-2.5 text-sm text-ink-primary mb-4"
        />

        <Text className="text-xs text-ink-secondary mb-2">Payment Mode</Text>
        <View className="flex-row justify-between mb-6 gap-1.5">
          {(['CASH', 'UPI', 'BANK_TRANSFER'] as PaymentMode[]).map((mode) => (
            <TouchableOpacity
              key={mode}
              onPress={() => setPaymentMode(mode)}
              className={`flex-1 min-w-0 py-2 px-1 rounded-lg items-center border ${paymentMode === mode
                  ? 'bg-brand-50 border-brand-600'
                  : 'bg-white border-slate-200'
                }`}
            >
              <Text
                className={`text-xs font-bold ${paymentMode === mode ? 'text-brand-600' : 'text-ink-secondary'
                  }`}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {mode === 'BANK_TRANSFER' ? 'BANK' : mode}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button title="Save Payment In" onPress={handleSave} loading={loading} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};