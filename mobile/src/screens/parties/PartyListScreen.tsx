import React from 'react';
import { View, Text, SafeAreaView } from 'react-native';

export const PartyListScreen = () => {
  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <View className="p-5 border-b border-slate-200 bg-white">
        <Text className="text-xl font-bold text-ink-primary">Parties & Ledgers</Text>
        <Text className="text-xs text-ink-secondary">Customers and Suppliers</Text>
      </View>
      <View className="flex-1 justify-center items-center p-6">
        <Text className="text-base font-semibold text-ink-secondary">Party Ledger List</Text>
      </View>
    </SafeAreaView>
  );
};