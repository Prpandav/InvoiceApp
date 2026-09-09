import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../hooks/useAuth';
import { formatThermalReceiptText } from '../../services/thermalPrinter';

export const PrintPreviewScreen = ({ route, navigation }: any) => {
  const { transactionId } = route.params;
  const { activeBusiness } = useAuth();
  const [receiptText, setReceiptText] = useState('');

  const loadReceipt = useCallback(() => {
    if (!activeBusiness) return;
    const res = transactionDao.getByIdWithItems(transactionId);
    if (res) {
      const text = formatThermalReceiptText({
        business: activeBusiness,
        transaction: res.transaction,
        items: res.items,
      });
      setReceiptText(text);
    }
  }, [transactionId, activeBusiness]);

  useFocusEffect(loadReceipt);

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Top bar */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <Text className="text-base font-bold text-ink-primary">Thermal 58mm Preview</Text>
        <View style={{ width: 24 }} />
      </View>

      <View className="flex-1 bg-surface-canvas">
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {/* Receipt Paper Container */}
          <View className="bg-white p-5 rounded-lg border border-slate-300 shadow-sm">
            <Text
              style={{ fontFamily: 'monospace' }}
              className="text-xs text-ink-primary leading-5"
            >
              {receiptText}
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};