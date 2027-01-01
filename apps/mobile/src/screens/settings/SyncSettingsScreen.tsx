import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSync } from '../../hooks/useSync';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../database/sqlite';
import { Button } from '../../components/common/Button';
import { SyncBadge } from '../../components/common/SyncBadge';

export const SyncSettingsScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const { syncStatus, pendingCount, triggerSync } = useSync();

  const pendingBreakdown = {
    parties: db.getFirstSync<any>('SELECT COUNT(*) as c FROM parties WHERE is_synced = 0')?.c || 0,
    products: db.getFirstSync<any>('SELECT COUNT(*) as c FROM products WHERE is_synced = 0')?.c || 0,
    transactions: db.getFirstSync<any>('SELECT COUNT(*) as c FROM transactions WHERE is_synced = 0')?.c || 0,
    transactionItems: db.getFirstSync<any>('SELECT COUNT(*) as c FROM transaction_items WHERE is_synced = 0')?.c || 0,
    businessProfile: db.getFirstSync<any>('SELECT COUNT(*) as c FROM business_profile WHERE is_synced = 0')?.c || 0,
  };

  const handleManualSync = async () => {
    const ok = await triggerSync();
    if (ok) {
      Alert.alert('Sync Complete', 'Local ledger synchronized with cloud database.');
    } else {
      Alert.alert('Sync Failed', 'Could not reach sync server. Your data remains safe locally.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Header */}
      <View className="border-b border-slate-200/70 bg-white shadow-xs">
        <View className="w-full max-w-xl mx-auto px-4 py-3.5 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            className="p-1.5 bg-slate-100 rounded-xl mr-2"
          >
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text className="text-base font-black text-slate-900 tracking-tight">Cloud Sync Center</Text>
          <View className="w-8" />
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <ScrollView
          contentContainerStyle={{ padding: 16, width: '100%', alignItems: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-xl mx-auto">
            {/* Status Radar Card */}
            <View className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs mb-4 items-center">
              <View className="mb-2">
                <SyncBadge status={syncStatus} pendingCount={pendingCount} />
              </View>
              <Text className="text-xl font-black text-slate-900 mt-2 text-center">
                {pendingCount === 0 ? 'All Records Backed Up' : `${pendingCount} Local Changes Pending`}
              </Text>
              <Text className="text-xs text-slate-400 text-center mt-1 font-medium">
                Delta Sync pushes offline changes automatically when connected to your backend.
              </Text>
            </View>

            {/* Entity Breakdown Table */}
            <View className="bg-white p-5 rounded-3xl border border-slate-200/80 mb-6 shadow-xs">
              <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Offline Changes Queue
              </Text>
              <View className="flex-row justify-between py-2.5 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-700">Parties & Customers</Text>
                <Text className="text-sm font-black text-slate-900">{pendingBreakdown.parties}</Text>
              </View>
              <View className="flex-row justify-between py-2.5 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-700">Products & Inventory</Text>
                <Text className="text-sm font-black text-slate-900">{pendingBreakdown.products}</Text>
              </View>
              <View className="flex-row justify-between py-2.5 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-700">Invoices & Expenses</Text>
                <Text className="text-sm font-black text-slate-900">{pendingBreakdown.transactions}</Text>
              </View>
              <View className="flex-row justify-between py-2.5 border-b border-slate-100">
                <Text className="text-sm font-medium text-slate-700">Invoice Line Items</Text>
                <Text className="text-sm font-black text-slate-900">{pendingBreakdown.transactionItems}</Text>
              </View>
              <View className="flex-row justify-between py-2.5">
                <Text className="text-sm font-medium text-slate-700">Business Profile</Text>
                <Text className="text-sm font-black text-slate-900">{pendingBreakdown.businessProfile}</Text>
              </View>
            </View>

            <Button
              title="Force Sync With Server"
              icon={<Ionicons name="cloud-upload-outline" size={18} color="#fff" />}
              onPress={handleManualSync}
              loading={syncStatus === 'syncing'}
            />
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};