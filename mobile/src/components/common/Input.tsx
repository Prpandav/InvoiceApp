import React, { useState } from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  containerClassName?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  prefix,
  suffix,
  containerClassName = 'mb-4',
  multiline = false,
  onFocus,
  onBlur,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View className={containerClassName}>
      {label && (
        <Text className="text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">
          {label}
        </Text>
      )}
      <View
        className={`flex-row items-center bg-white border rounded-xl px-3.5 ${
          error
            ? 'border-rose-500 bg-rose-50/20'
            : isFocused
            ? 'border-brand-600 bg-white shadow-xs'
            : 'border-slate-200/90'
        } ${multiline ? 'min-h-[84px] py-2.5 items-start' : 'h-12'}`}
      >
        {prefix && <View className="mr-2 justify-center">{prefix}</View>}
        <TextInput
          className="flex-1 text-base text-slate-900 font-medium"
          placeholderTextColor="#94A3B8"
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {suffix && <View className="ml-2 justify-center">{suffix}</View>}
      </View>
      {error ? <Text className="text-rose-600 text-xs mt-1 font-semibold">{error}</Text> : null}
    </View>
  );
};