import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}) => {
  const baseStyle = "h-12 rounded-xl flex-row justify-center items-center px-4 active:opacity-80";
  
  const variantStyles = {
    primary: "bg-brand-600",
    secondary: "bg-surface-muted border border-slate-200",
    danger: "bg-danger",
  };

  const textStyles = {
    primary: "text-white font-semibold text-base",
    secondary: "text-ink-primary font-semibold text-base",
    danger: "text-white font-semibold text-base",
  };

  return (
    <TouchableOpacity
      className={`${baseStyle} ${variantStyles[variant]} ${disabled ? 'opacity-50' : ''}`}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? '#0F172A' : '#FFFFFF'} />
      ) : (
        <Text className={textStyles[variant]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};