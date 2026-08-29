import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, SafeAreaView, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Transaction } from '../../types/models';
import { transactionDao } from '../../database/dao/transactionDao';
import { useAuth } from '../../context/AuthContext';
import { formatRupees } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dates';
import { Badge } from '../../components/common/Badge';

type FilterType = 'ALL' | 'SALE' | 'EXPENSE';

export const InvoiceListScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [activeTab, setActiveTab] = useState<FilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadTransactions = useCallback(() => {
    if (activeBusiness?.id) {
      const data = transactionDao.getAll(activeBusiness.id, 'ALL');
      setAllTransactions(data);
    }
  }, [activeBusiness]);

  useFocusEffect(loadTransactions);

  // Filter by Tab (All / Sale / Expense) and Search query
  const filteredList = useMemo(() => {
    return allTransactions.filter((item) => {
      // Tab filter
      const matchesTab = activeTab === 'ALL' || item.transactionType === activeTab;

      // Search filter
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        (item.invoiceNumber && item.invoiceNumber.toLowerCase().includes(query)) ||
        (item.partyName && item.partyName.toLowerCase().includes(query)) ||
        (item.voidReason && item.voidReason.toLowerCase().includes(query));

      return matchesTab && matchesSearch;
    });
  }, [allTransactions, activeTab, searchQuery]);

  const salesCount = useMemo(
    () => allTransactions.filter((t) => t.transactionType === 'SALE').length,
    [allTransactions]
  );
  const expenseCount = useMemo(
    () => allTransactions.filter((t) => t.transactionType === 'EXPENSE').length,
    [allTransactions]
  );

  const renderItem = ({ item }: { item: Transaction }) => {
    const isExpense = item.transactionType === 'EXPENSE';

    return (
      <TouchableOpacity
        onPress={() => {
          if (!isExpense) {
            navigation.navigate('InvoiceDetail', { transactionId: item.id });
          }
        }}
        activeOpacity={isExpense ? 1 : 0.7}
        className="bg-white p-4 mb-2.5 rounded-xl border border-slate-200 shadow-sm"
      >
        <View className="flex-row justify-between items-start">
          <View className="flex-1 mr-2">
            <View className="flex-row items-center">
              <Ionicons
                name={isExpense ? 'arrow-up-circle' : 'receipt-outline'}
                size={18}
                color={isExpense ? '#e11d48' : '#2563eb'}
              />
              <Text className="text-sm font-bold text-ink-primary ml-1.5">
                {isExpense
                  ? item.voidReason || item.invoiceNumber || 'Business Expense'
                  : item.invoiceNumber || 'DRAFT INVOICE'}
              </Text>
            </View>

            <Text className="text-xs text-ink-secondary mt-1">
              {isExpense ? 'Direct Expense' : item.partyName || 'Walk-in Customer'} •{' '}
              {formatDisplayDate(item.date)}
            </Text>
          </View>

          <Text
            className={`text-base font-bold ${isExpense ? 'text-rose-600' : 'text-emerald-700'
              }`}
          >
            {isExpense ? `- ${formatRupees(item.grandTotal)}` : formatRupees(item.grandTotal)}
          </Text>
        </View>

        <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-slate-100">
          <Badge
            label={isExpense ? 'EXPENSE' : item.status}
            variant={
              isExpense
                ? 'warning'
                : item.status === 'PAID'
                  ? 'success'
                  : item.status === 'PARTIAL'
                    ? 'warning'
                    : 'danger'
            }
          />
          <Text className="text-xs font-semibold text-ink-secondary">
            Mode: {item.paymentMode}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row justify-between items-center">
        <View>
          <Text className="text-xl font-bold text-ink-primary">Transactions</Text>
          <Text className="text-xs text-ink-secondary">
            {salesCount} Sales • {expenseCount} Expenses
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('CreateInvoice')}
          className="bg-brand-600 px-3.5 py-2 rounded-xl flex-row items-center shadow-sm"
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text className="text-white font-bold text-xs ml-1">NEW BILL</Text>
        </TouchableOpacity>
      </View>

      {/* Segmented Filter Tabs */}
      <View className="flex-row bg-slate-100 p-1 mx-4 mt-3 rounded-xl border border-slate-200">
        <TouchableOpacity
          onPress={() => setActiveTab('ALL')}
          className={`flex-1 py-1.5 rounded-lg items-center ${activeTab === 'ALL' ? 'bg-white shadow-sm' : ''
            }`}
        >
          <Text
            className={`text-xs font-bold ${activeTab === 'ALL' ? 'text-brand-600' : 'text-ink-secondary'
              }`}
          >
            All ({allTransactions.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('SALE')}
          className={`flex-1 py-1.5 rounded-lg items-center ${activeTab === 'SALE' ? 'bg-white shadow-sm' : ''
            }`}
        >
          <Text
            className={`text-xs font-bold ${activeTab === 'SALE' ? 'text-brand-600' : 'text-ink-secondary'
              }`}
          >
            Sales ({salesCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('EXPENSE')}
          className={`flex-1 py-1.5 rounded-lg items-center ${activeTab === 'EXPENSE' ? 'bg-white shadow-sm' : ''
            }`}
        >
          <Text
            className={`text-xs font-bold ${activeTab === 'EXPENSE' ? 'text-rose-600' : 'text-ink-secondary'
              }`}
          >
            Expenses ({expenseCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      <View className="p-3 bg-white border-b border-slate-100 mt-2">
        <View className="flex-row items-center bg-slate-100 rounded-xl px-3 py-2">
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            placeholder="Search bills, customer, category..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-2 text-sm text-ink-primary"
            placeholderTextColor="#94a3b8"
          />
        </View>
      </View>

      {/* Transaction List */}
      <FlatList
        data={filteredList}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={
          <View className="p-10 items-center">
            <Ionicons name="receipt-outline" size={48} color="#cbd5e1" />
            <Text className="text-center text-ink-secondary mt-3 text-sm">
              No transactions found in this view.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};