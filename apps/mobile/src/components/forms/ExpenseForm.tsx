import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { PaymentMode } from '../../types/models';
import { expenseDao } from '../../database/dao/expenseDao';
import { useAuth } from '../../hooks/useAuth';
import { parseRupeesToPaise } from '../../utils/currency';

interface ExpenseFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const EXPENSE_CATEGORIES = ['Tea & Snacks', 'Shop Rent', 'Electricity', 'Transport', 'Staff Salary', 'Maintenance', 'Miscellaneous'];

export const ExpenseForm: React.FC<ExpenseFormProps> = ({ onClose, onSuccess }) => {
  const { activeBusiness } = useAuth();

  // Local state for expense fields
  const [selectedCategory, setSelectedCategory] = useState('Tea & Snacks');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');

  // Validate and commit expense to local SQLite
  const handleSave = () => {
    if (!amount || !activeBusiness?.id) {
      Alert.alert('Required', 'Please enter an expense amount.');
      return;
    }

    try {
      expenseDao.create({
        businessId: activeBusiness.id,
        category: selectedCategory,
        amountPaise: parseRupeesToPaise(amount),
        paymentMode,
        notes: notes.trim() || undefined,
      });

      onSuccess();
    } catch (err) {
      console.error('Failed to record expense:', err);
      Alert.alert('Error', 'Could not record expense.');
    }
  };

  return (
    <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6">
      <View
        className="w-full md:max-w-lg bg-surface-canvas rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl flex-col"
        style={{ height: '85%', maxHeight: 680 }}
      >
        {/* Modal Header */}
        <View className="flex-row justify-between items-center p-5 bg-white border-b border-slate-200" style={{ flexShrink: 0 }}>
          <Text className="text-lg font-bold text-ink-primary flex-1 min-w-0 mr-2" numberOfLines={1}>
            Record Shop Expense
          </Text>
          <Button title="Close" variant="secondary" onPress={onClose} size="sm" />
        </View>

        <ScrollView
          className="flex-1"
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Category Pills Grid */}
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-2">Expense Category</Text>
          <View className="flex-row flex-wrap mb-4">
            {EXPENSE_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setSelectedCategory(cat)}
                  className={`mr-2 mb-2 px-3.5 py-2 rounded-xl border ${
                    isSelected ? 'bg-brand-600 border-brand-600' : 'bg-white border-slate-200'
                  }`}
                >
                  <Text className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-ink-primary'}`}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Amount Input */}
          <Input
            label="Amount Spent (₹) *"
            placeholder="0.00"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />

          {/* Payment Mode Selector */}
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-2">Paid Via</Text>
          <View className="flex-row mb-4 gap-1.5">
            {(['CASH', 'UPI', 'BANK_TRANSFER'] as PaymentMode[]).map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setPaymentMode(mode)}
                className={`flex-1 min-w-0 py-2.5 px-1 rounded-xl border items-center ${
                  paymentMode === mode ? 'bg-brand-600 border-brand-600' : 'bg-white border-slate-200'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${paymentMode === mode ? 'text-white' : 'text-ink-primary'}`}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {mode === 'BANK_TRANSFER' ? 'BANK' : mode}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Notes / Vendor Name"
            placeholder="e.g. Paid cash to delivery boy"
            value={notes}
            onChangeText={setNotes}
          />

          <View className="mt-4 pb-8">
            <Button title="Save Expense" onPress={handleSave} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
};