import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface KeypadProps {
  onKeyPress: (char: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
}

export const Keypad: React.FC<KeypadProps> = ({
  onKeyPress,
  onBackspace,
  onClear,
  onSubmit,
  submitLabel = 'Done',
}) => {
  const keys = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['.', '0', '00'],
  ];

  return (
    <View className="bg-surface-canvas p-2 border-t border-slate-200">
      {/* Quick Add row */}
      <View className="flex-row justify-between mb-2">
        {['+50', '+100', '+500', '+1000'].map((amt) => (
          <TouchableOpacity
            key={amt}
            onPress={() => onKeyPress(amt)}
            className="flex-1 mx-1 h-9 bg-brand-50 border border-blue-200 rounded-lg justify-center items-center active:opacity-70"
          >
            <Text className="text-xs font-bold text-brand-700">{amt}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Main NumPad */}
      {keys.map((row, rIdx) => (
        <View key={rIdx} className="flex-row justify-between mb-1.5">
          {row.map((k) => (
            <TouchableOpacity
              key={k}
              onPress={() => onKeyPress(k)}
              className="flex-1 mx-1 h-14 bg-white border border-slate-200 rounded-xl justify-center items-center shadow-sm active:bg-slate-100"
            >
              <Text className="text-xl font-bold text-ink-primary">{k}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      {/* Bottom Action Row */}
      <View className="flex-row justify-between mt-1">
        <TouchableOpacity
          onPress={onClear}
          className="flex-1 mx-1 h-12 bg-slate-200 rounded-xl justify-center items-center active:bg-slate-300"
        >
          <Text className="text-sm font-bold text-ink-secondary">CLEAR</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onBackspace}
          className="flex-1 mx-1 h-12 bg-slate-200 rounded-xl justify-center items-center active:bg-slate-300"
        >
          <Ionicons name="backspace-outline" size={22} color="#475569" />
        </TouchableOpacity>

        {onSubmit && (
          <TouchableOpacity
            onPress={onSubmit}
            className="flex-1 mx-1 h-12 bg-brand-600 rounded-xl justify-center items-center active:opacity-80"
          >
            <Text className="text-sm font-bold text-white uppercase">{submitLabel}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};