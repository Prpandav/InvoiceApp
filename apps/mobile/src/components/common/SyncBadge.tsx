import React from 'react';
import { TouchableOpacity, Text, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export type SyncState = 'synced' | 'pending' | 'syncing' | 'offline';

interface SyncBadgeProps {
  status: SyncState;
  pendingCount?: number;
  onPress?: () => void;
}

export const SyncBadge: React.FC<SyncBadgeProps> = ({
  status,
  pendingCount = 0,
  onPress,
}) => {
  if (status === 'syncing') {
    return (
      <View className="flex-row items-center bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
        <ActivityIndicator size="small" color="#2563eb" />
        <Text className="text-xs font-bold text-blue-700 ml-1.5">Syncing...</Text>
      </View>
    );
  }

  if (status === 'pending' && pendingCount > 0) {
    return (
      <TouchableOpacity
        onPress={onPress}
        className="flex-row items-center bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full active:opacity-75"
      >
        <Ionicons name="cloud-upload-outline" size={14} color="#d97706" />
        <Text className="text-xs font-bold text-amber-700 ml-1">
          {pendingCount} unsynced
        </Text>
      </TouchableOpacity>
    );
  }

  if (status === 'offline') {
    return (
      <View className="flex-row items-center bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
        <Ionicons name="cloud-offline-outline" size={14} color="#64748b" />
        <Text className="text-xs font-medium text-slate-600 ml-1">Offline</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      className="flex-row items-center bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full active:opacity-75"
    >
      <Ionicons name="checkmark-circle" size={14} color="#059669" />
      <Text className="text-xs font-bold text-emerald-700 ml-1">Synced</Text>
    </TouchableOpacity>
  );
};