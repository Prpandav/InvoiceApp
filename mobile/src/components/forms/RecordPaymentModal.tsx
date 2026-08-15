import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { partyDao } from '../../database/dao/partyDao';
import { parseRupeesToPaise } from '../../utils/currency';

interface RecordPaymentModalProps {
  partyId: string;
  partyName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({ partyId, partyName, onClose, onSuccess }) => {
  const [amount, setAmount] = useState('');

  const handleSave = () => {
    if (!amount) {
      Alert.alert('Required', 'Please enter an amount.');
      return;
    }
    try {
      const amountPaise = parseRupeesToPaise(amount);
      // If customer is paying us, their balance (what they owe) decreases.
      partyDao.updateBalance(partyId, amountPaise, false);
      onSuccess();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to record payment.');
    }
  };

  return (
    <View className="flex-1 justify-end bg-black/50">
      <View className="bg-white p-6 rounded-t-3xl shadow-lg">
        <Text className="text-lg font-bold text-ink-primary mb-1">Record Payment</Text>
        <Text className="text-sm text-ink-secondary mb-5">Received from {partyName}</Text>

        <Input 
          label="Amount Received (₹)" 
          placeholder="0.00" 
          value={amount} 
          onChangeText={setAmount} 
          keyboardType="numeric" 
        />

        <View className="mt-4 flex-row justify-between">
          <View className="flex-1 mr-2">
            <Button title="Cancel" variant="secondary" onPress={onClose} />
          </View>
          <View className="flex-1 ml-2">
            <Button title="Save Payment" onPress={handleSave} />
          </View>
        </View>
      </View>
    </View>
  );
};