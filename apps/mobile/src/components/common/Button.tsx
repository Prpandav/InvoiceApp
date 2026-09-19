import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, View } from 'react-native';

export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'danger' | 'success' | 'outline' | 'whatsapp';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  className = '',
}) => {
  const sizeStyles = {
    sm: 'h-9 px-3 rounded-lg',
    md: 'h-12 px-4 rounded-xl',
    lg: 'h-14 px-6 rounded-2xl',
  };

  const textSizes = {
    sm: 'text-xs font-bold',
    md: 'text-sm font-bold',
    lg: 'text-base font-bold',
  };

  const variantStyles = {
    primary: 'bg-brand-600 active:bg-brand-700 shadow-sm',
    secondary: 'bg-slate-100 active:bg-slate-200 border border-slate-200/80',
    dark: 'bg-slate-900 active:bg-slate-800 shadow-sm',
    danger: 'bg-rose-600 active:bg-rose-700 shadow-sm',
    success: 'bg-emerald-600 active:bg-emerald-700 shadow-sm',
    outline: 'bg-transparent border border-slate-300 active:bg-slate-100',
    whatsapp: 'bg-[#25D366] active:bg-[#128C7E] shadow-sm',
  };

  const textStyles = {
    primary: 'text-white',
    secondary: 'text-slate-800',
    dark: 'text-white',
    danger: 'text-white',
    success: 'text-white',
    outline: 'text-slate-700',
    whatsapp: 'text-white',
  };

  const spinnerColors = {
    primary: '#FFFFFF',
    secondary: '#0F172A',
    dark: '#FFFFFF',
    danger: '#FFFFFF',
    success: '#FFFFFF',
    outline: '#0F172A',
    whatsapp: '#FFFFFF',
  };

  return (
    <TouchableOpacity
      className={`flex-row justify-center items-center ${sizeStyles[size]} ${variantStyles[variant]} ${
        disabled ? 'opacity-50' : 'active:scale-[0.98]'
      } ${className}`}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColors[variant]} />
      ) : (
        <View className="flex-row items-center justify-center shrink-1 px-1">
          {icon && iconPosition === 'left' && <View className="mr-1.5 shrink-0">{icon}</View>}
          <Text
            className={`${textSizes[size]} ${textStyles[variant]} shrink-1`}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {title}
          </Text>
          {icon && iconPosition === 'right' && <View className="ml-1.5 shrink-0">{icon}</View>}
        </View>
      )}
    </TouchableOpacity>
  );
};