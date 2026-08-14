import React from 'react';
import { View, Text } from 'react-native';

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'neutral' | 'brand';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'neutral' }) => {
  const containerVariants = {
    success: 'bg-emerald-50 border-emerald-200',
    danger: 'bg-rose-50 border-rose-200',
    warning: 'bg-amber-50 border-amber-200',
    neutral: 'bg-slate-100 border-slate-200',
    brand: 'bg-blue-50 border-blue-200',
  };

  const textVariants = {
    success: 'text-emerald-700',
    danger: 'text-rose-700',
    warning: 'text-amber-700',
    neutral: 'text-slate-700',
    brand: 'text-blue-700',
  };

  return (
    <View className={`px-2.5 py-0.5 rounded-full border self-start ${containerVariants[variant]}`}>
      <Text className={`text-xs font-bold uppercase tracking-wider ${textVariants[variant]}`}>
        {label}
      </Text>
    </View>
  );
};