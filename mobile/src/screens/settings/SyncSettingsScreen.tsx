import React from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSync } from '../../hooks/useSync';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../database/sqlite';
import { Button } from '../../components/common/Button';
import { SyncBadge } from '../../components/common/SyncBadge';

export const SyncSettingsScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const { syncStatus, pendingCount, triggerSync } = useSync();

  // Fetch breakdown of unsynced rows across all local tables
  const pendingBreakdown = {
    parties: db.getFirstSync<any>('SELECT COUNT(*) as c FROM parties WHERE is_synced = 0')?.c || 0,
    products: db.getFirstSync<any>('SELECT COUNT(*) as c FROM products WHERE is_synced = 0')?.c || 0,
    transactions: db.getFirstSync<any>('SELECT COUNT(*) as c FROM transactions WHERE is_synced = 0')?.c || 0,
    businessProfile: db.getFirstSync<any>('SELECT COUNT(*) as c FROM business_profile WHERE is_synced = 0')?.c || 0,
  };

  const handleManualSync = async () => {
    try {
      await triggerSync();
      Alert.alert('Sync Complete', 'Local ledger synchronized with cloud database.');
    } catch (e) {
      Alert.alert('Sync Failed', 'Could not reach sync server. Check network connection.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <Text className="text-base font-bold text-ink-primary">Cloud Sync Center</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* Status Card */}
        <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-4 items-center">
          <View className="mb-2">
            <SyncBadge status={syncStatus} pendingCount={pendingCount} />
          </View>
          <Text className="text-lg font-bold text-ink-primary mt-2">
            {pendingCount === 0 ? 'All Records Backed Up' : `${pendingCount} Local Changes Pending`}
          </Text>
          <Text className="text-xs text-ink-secondary text-center mt-1">
            Delta Sync pushes offline changes automatically when connected.
          </Text>
        </View>

        {/* Entity Breakdown */}
        <View className="bg-white p-4 rounded-xl border border-slate-200 mb-6">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-3">Unsynced Queue</Text>
          <View className="flex-row justify-between py-2 border-b border-slate-100">
            <Text className="text-sm text-ink-primary">Parties & Customers</Text>
            <Text className="text-sm font-bold text-ink-primary">{pendingBreakdown.parties}</Text>
          </View>
          <View className="flex-row justify-between py-2 border-b border-slate-100">
            <Text className="text-sm text-ink-primary">Products & Inventory</Text>
            <Text className="text-sm font-bold text-ink-primary">{pendingBreakdown.products}</Text>
          </View>
          <View className="flex-row justify-between py-2">
            <Text className="text-sm text-ink-primary">Sales & Expenses</Text>
            <Text className="text-sm font-bold text-ink-primary">{pendingBreakdown.transactions}</Text>
          </View>
        </View>

        <Button title="Force Sync Now" onPress={handleManualSync} loading={syncStatus === 'syncing'} />
      </ScrollView>
    </SafeAreaView>
  );
};