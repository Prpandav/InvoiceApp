import React from 'react';
import { View, Text, SafeAreaView } from 'react-native';

export const InvoiceListScreen = () => {
  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <View className="p-5 border-b border-slate-200 bg-white">
        <Text className="text-xl font-bold text-ink-primary">Sales & Invoices</Text>
        <Text className="text-xs text-ink-secondary">Billing history and tax receipts</Text>
      </View>
      <View className="flex-1 justify-center items-center p-6">
        <Text className="text-base font-semibold text-ink-secondary">Invoice Records (Phase 5)</Text>
      </View>
    </SafeAreaView>
  );
};