import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MetricCardProps {
  title: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  subtitle?: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  onPress?: () => void;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  icon,
  iconColor = '#2563EB',
  iconBg = 'bg-blue-50',
  subtitle,
  trend,
  onPress,
  className = '',
}) => {
  const content = (
    <>
      <View className="flex-row items-center justify-between mb-3">
        <View className={`w-9 h-9 rounded-xl items-center justify-center ${iconBg}`}>
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
        {trend && (
          <View
            className={`flex-row items-center px-2 py-0.5 rounded-full ${
              trend.isPositive ? 'bg-emerald-50' : 'bg-rose-50'
            }`}
          >
            <Ionicons
              name={trend.isPositive ? 'trending-up' : 'trending-down'}
              size={12}
              color={trend.isPositive ? '#059669' : '#E11D48'}
            />
            <Text
              className={`text-[10px] font-bold ml-1 ${
                trend.isPositive ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {trend.value}
            </Text>
          </View>
        )}
      </View>

      <Text className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1" numberOfLines={1}>
        {title}
      </Text>
      <Text
        className="text-lg font-black text-slate-900 tracking-tight"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {value}
      </Text>
      {subtitle && (
        <Text className="text-[11px] font-medium text-slate-400 mt-1" numberOfLines={1} ellipsizeMode="tail">
          {subtitle}
        </Text>
      )}
    </>
  );

  const containerClasses = `bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-xs ${className}`;

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.75}
        className={containerClasses}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return <View className={containerClasses}>{content}</View>;
};

