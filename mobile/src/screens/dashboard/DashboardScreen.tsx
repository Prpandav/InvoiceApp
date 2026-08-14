import React from 'react';
import { View, Text, SafeAreaView } from 'react-native';
import { SyncBadge } from '../../components/common/SyncBadge';

export const DashboardScreen = () => {
  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <View className="p-5 flex-row justify-between items-center border-b border-slate-200 bg-white">
        <View>
          <Text className="text-xl font-bold text-ink-primary">Dashboard</Text>
          <Text className="text-xs text-ink-secondary">Business Overview</Text>
        </View>
        <SyncBadge status="synced" />
      </View>
      <View className="flex-1 justify-center items-center p-6">
        <Text className="text-base font-semibold text-ink-secondary">Dashboard Metrics</Text>
      </View>
    </SafeAreaView>
  );
};