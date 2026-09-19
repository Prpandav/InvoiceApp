import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../hooks/useAuth';
import { formatThermalReceiptText } from '../../services/thermalPrinter';
import { printThermalReceiptOnWeb } from '../../services/pdfGenerator';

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

  const handlePrint = async () => {
    if (!receiptText) return;
    try {
      if (Platform.OS === 'web') {
        printThermalReceiptOnWeb(receiptText);
        return;
      }
      const html = `<html><body style="font-family: monospace; font-size: 12px; white-space: pre-wrap; margin: 0; padding: 10px;">${receiptText}</body></html>`;
      await Print.printAsync({ html });
    } catch (err) {
      Alert.alert('Print Error', 'Could not print receipt.');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Top bar */}
      <View className="border-b border-slate-200/80 bg-white">
        <View className="w-full max-w-md mx-auto p-4 flex-row items-center justify-between">
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} className="p-1 rounded-xl bg-slate-100">
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text className="text-base font-black text-slate-900 tracking-tight">Thermal 58mm Preview</Text>
          <TouchableOpacity
            onPress={handlePrint}
            activeOpacity={0.7}
            className="p-1.5 bg-slate-900 active:bg-slate-800 rounded-xl flex-row items-center px-2.5 shadow-xs"
          >
            <Ionicons name="print-outline" size={15} color="#fff" />
            <Text className="text-white text-xs font-bold ml-1 uppercase">Print</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <ScrollView contentContainerStyle={{ padding: 16, width: '100%', alignItems: 'center' }}>
          {/* Receipt Paper Container */}
          <View className="w-full max-w-md bg-white p-6 rounded-2xl border border-slate-200 shadow-md">
            <Text
              style={{ fontFamily: 'monospace' }}
              className="text-xs text-ink-primary leading-5 select-text"
            >
              {receiptText}
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};