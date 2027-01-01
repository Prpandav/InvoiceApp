import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PaymentMode } from '../../types/models';

interface PaymentSelectorProps {
  selectedMode: PaymentMode;
  onSelectMode: (mode: PaymentMode) => void;
}

export const PaymentSelector: React.FC<PaymentSelectorProps> = ({
  selectedMode,
  onSelectMode,
}) => {
  const options: { mode: PaymentMode; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
    { mode: 'CASH', icon: 'cash-outline', label: 'Cash' },
    { mode: 'UPI', icon: 'qr-code-outline', label: 'UPI' },
    { mode: 'CARD', icon: 'card-outline', label: 'Card' },
    { mode: 'BANK_TRANSFER', icon: 'business-outline', label: 'Bank' },
    { mode: 'CREDIT', icon: 'person-outline', label: 'Udhar' },
  ];

  return (
    <View className="mb-4">
      <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
        Payment Mode
      </Text>
      <View className="flex-row justify-between">
        {options.map(({ mode, icon, label }) => {
          const isSelected = selectedMode === mode;
          return (
            <TouchableOpacity
              key={mode}
              onPress={() => onSelectMode(mode)}
              activeOpacity={0.8}
              className={`flex-1 mx-0.5 py-2.5 px-1 rounded-xl border items-center justify-center min-w-0 ${
                isSelected
                  ? 'bg-slate-900 border-slate-900 shadow-xs'
                  : 'bg-white border-slate-200/90'
              }`}
            >
              <Ionicons
                name={icon}
                size={17}
                color={isSelected ? '#FFFFFF' : '#64748B'}
              />
              <Text
                className={`text-[11px] font-bold mt-1 ${
                  isSelected ? 'text-white' : 'text-slate-700'
                }`}
                numberOfLines={1}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};