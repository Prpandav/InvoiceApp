import React from 'react';
import { View, Text } from 'react-native';

export type BadgeVariant = 'success' | 'danger' | 'warning' | 'neutral' | 'brand';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  showDot?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  showDot = true,
  size = 'md',
  className = '',
}) => {
  const containerVariants = {
    success: 'bg-emerald-50 border-emerald-200/80',
    danger: 'bg-rose-50 border-rose-200/80',
    warning: 'bg-amber-50 border-amber-200/80',
    neutral: 'bg-slate-100 border-slate-200/80',
    brand: 'bg-blue-50 border-blue-200/80',
  };

  const textVariants = {
    success: 'text-emerald-700',
    danger: 'text-rose-700',
    warning: 'text-amber-700',
    neutral: 'text-slate-700',
    brand: 'text-blue-700',
  };

  const dotVariants = {
    success: 'bg-emerald-500',
    danger: 'bg-rose-500',
    warning: 'bg-amber-500',
    neutral: 'bg-slate-400',
    brand: 'bg-blue-500',
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5',
    md: 'px-2.5 py-1',
  };

  const textSizes = {
    sm: 'text-[10px] tracking-wider',
    md: 'text-xs tracking-wider',
  };

  return (
    <View
      className={`flex-row items-center rounded-full border self-start shrink-0 ${sizeStyles[size]} ${containerVariants[variant]} ${className}`}
    >
      {showDot && (
        <View className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotVariants[variant]}`} />
      )}
      <Text className={`font-bold uppercase ${textSizes[size]} ${textVariants[variant]}`}>
        {label}
      </Text>
    </View>
  );
};