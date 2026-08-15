import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { PaymentMode } from '../../types/models';

interface PaymentSelectorProps {
  selectedMode: PaymentMode;
  onSelectMode: (mode: PaymentMode) => void;
}

export const PaymentSelector: React.FC<PaymentSelectorProps> = ({
  selectedMode,
  onSelectMode,
}) => {
  const modes: PaymentMode[] = ['CASH', 'UPI', 'CARD', 'CREDIT'];

  return (
    <View className="mb-4">
      <Text className="text-xs font-bold text-ink-secondary uppercase tracking-wider mb-2">
        Payment Mode
      </Text>
      <View className="flex-row justify-between">
        {modes.map((mode) => {
          const isSelected = selectedMode === mode;
          return (
            <TouchableOpacity
              key={mode}
              onPress={() => onSelectMode(mode)}
              className={`flex-1 mx-1 py-2.5 rounded-xl border items-center justify-center ${
                isSelected
                  ? 'bg-brand-600 border-brand-600 shadow-sm'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  isSelected ? 'text-white' : 'text-ink-primary'
                }`}
              >
                {mode}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};