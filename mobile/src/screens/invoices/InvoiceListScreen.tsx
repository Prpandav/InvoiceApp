import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction } from '../../types/models';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../hooks/useAuth';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Badge } from '../../components/common/Badge';

export const InvoiceListScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const [invoices, setInvoices] = useState<Transaction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const loadInvoices = useCallback(() => {
    if (activeBusiness?.id) {
      const data = transactionDao.getAll(activeBusiness.id);
      setInvoices(data);
    }
  }, [activeBusiness]);

  useFocusEffect(loadInvoices);

  // Filter invoices by number or customer name
  const filtered = invoices.filter(
    (inv) =>
      (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (inv.partyName && inv.partyName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const renderItem = ({ item }: { item: Transaction }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('InvoiceDetail', { transactionId: item.id })}
      className="bg-white p-4 mb-2.5 rounded-xl border border-slate-200 shadow-sm active:bg-slate-50"
    >
      <View className="flex-row justify-between items-start">
        <View className="flex-1">
          <Text className="text-sm font-bold text-ink-primary">
            {item.invoiceNumber || 'DRAFT INVOICE'}
          </Text>
          <Text className="text-xs text-ink-secondary mt-0.5">
            {item.partyName || 'Walk-in Customer'} • {formatDisplayDate(item.date)}
          </Text>
        </View>
        <Text className="text-base font-bold text-ink-primary">
          {formatRupees(item.grandTotal)}
        </Text>
      </View>

      <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-slate-100">
        <Badge
          label={item.status}
          variant={item.status === 'PAID' ? 'success' : item.status === 'PARTIAL' ? 'warning' : 'danger'}
        />
        <Text className="text-xs font-semibold text-ink-secondary">Mode: {item.paymentMode}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header bar */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row justify-between items-center">
        <View>
          <Text className="text-xl font-bold text-ink-primary">Invoices</Text>
          <Text className="text-xs text-ink-secondary">{invoices.length} total bills</Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('CreateInvoice')}
          className="bg-brand-600 px-3.5 py-2 rounded-xl flex-row items-center shadow-sm"
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text className="text-white font-bold text-xs ml-1">NEW BILL</Text>
        </TouchableOpacity>
      </View>

      {/* Search Filter input */}
      <View className="p-3 bg-white border-b border-slate-100">
        <View className="flex-row items-center bg-slate-100 rounded-xl px-3 py-2">
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            placeholder="Search by invoice # or customer..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-2 text-sm text-ink-primary"
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View className="p-10 items-center">
            <Ionicons name="receipt-outline" size={48} color="#cbd5e1" />
            <Text className="text-center text-ink-secondary mt-3 text-sm">
              No invoices created yet. Tap "NEW BILL" to start!
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};