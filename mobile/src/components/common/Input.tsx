import React from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({ label, error, ...props }) => {
  return (
    <View className="mb-4">
      <Text className="text-xs font-semibold text-ink-secondary mb-1.5 uppercase tracking-wider">
        {label}
      </Text>
      <TextInput
        className={`h-12 bg-white border ${
          error ? 'border-danger' : 'border-slate-200'
        } rounded-xl px-3.5 text-base text-ink-primary`}
        placeholderTextColor="#94A3B8"
        {...props}
      />
      {error ? <Text className="text-danger text-xs mt-1 font-medium">{error}</Text> : null}
    </View>
  );
};