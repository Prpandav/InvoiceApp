import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

  const filteredList = useMemo(() => {
    return allTransactions.filter((item) => {
      // Never mix PAYMENT_IN ghost rows into the Bills tab list (Rule 2 parity with Web)
      const isSaleOrExpense =
        item.transactionType === 'SALE' || item.transactionType === 'EXPENSE';
      const matchesTab =
        activeTab === 'ALL' ? isSaleOrExpense : item.transactionType === activeTab;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        Boolean(item.invoiceNumber && item.invoiceNumber.toLowerCase().includes(query)) ||
        Boolean(item.partyName && item.partyName.toLowerCase().includes(query)) ||
        Boolean(item.voidReason && item.voidReason.toLowerCase().includes(query));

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
        activeOpacity={isExpense ? 1 : 0.75}
        className="bg-white p-3.5 mb-2.5 rounded-2xl border border-slate-200/80 shadow-xs"
      >
        <View className="flex-row justify-between items-start">
          <View className="flex-row items-center flex-1 min-w-0 mr-2">
            <View
              className={`w-10 h-10 rounded-xl items-center justify-center mr-3 shrink-0 ${
                isExpense ? 'bg-rose-50 border border-rose-100' : 'bg-blue-50 border border-blue-100'
              }`}
            >
              <Ionicons
                name={isExpense ? 'wallet-outline' : 'receipt-outline'}
                size={18}
                color={isExpense ? '#e11d48' : '#2563eb'}
              />
            </View>

            <View className="flex-1 min-w-0">
              <View className="flex-row items-center">
                <Text className="text-sm font-bold text-slate-900 mr-2 flex-1 shrink-1" numberOfLines={1}>
                  {isExpense
                    ? item.voidReason || item.invoiceNumber || 'Business Expense'
                    : item.invoiceNumber || 'DRAFT'}
                </Text>
                <View className="shrink-0">
                  <Badge
                    label={isExpense ? 'EXPENSE' : item.status}
                    size="sm"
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
                </View>
              </View>

              <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1} ellipsizeMode="tail">
                {isExpense ? 'Direct Cash Expense' : item.partyName || 'Customer'} •{' '}
                {formatDisplayDate(item.date)}
              </Text>
            </View>
          </View>

          <View className="items-end shrink-0 ml-2">
            <Text
              className={`text-sm font-black ${isExpense ? 'text-rose-600' : 'text-slate-900'}`}
              numberOfLines={1}
            >
              {isExpense ? `- ${formatRupees(item.grandTotal)}` : formatRupees(item.grandTotal)}
            </Text>
            <Text className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
              {item.paymentMode === 'BANK_TRANSFER' ? 'BANK' : item.paymentMode}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View className="w-full bg-white border-b border-slate-200/70 shadow-xs">
        <View className="w-full max-w-6xl mx-auto px-4 md:px-6 py-3.5 flex-row justify-between items-center">
          <View className="flex-1 min-w-0 mr-2">
            <Text className="text-xl font-black text-slate-900 tracking-tight" numberOfLines={1}>Transactions</Text>
            <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1}>
              {salesCount} Sales • {expenseCount} Expenses
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('CreateInvoice')}
            activeOpacity={0.85}
            className="bg-brand-600 active:bg-brand-700 hover:bg-brand-700 px-3.5 py-2.5 rounded-xl flex-row items-center shadow-sm shrink-0 transition-colors"
          >
            <Ionicons name="add" size={17} color="#fff" />
            <Text className="text-white font-bold text-xs ml-1 tracking-wide">NEW BILL</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <View className="w-full max-w-6xl flex-1">
          {/* Segmented Filter Pills & Search in Responsive Toolbar */}
          <View className="flex-col md:flex-row md:items-center md:justify-between px-4 mt-3 mb-1">
            <View className="flex-row bg-slate-200/60 p-1 rounded-2xl mb-2 md:mb-0 md:w-80">
              {(['ALL', 'SALE', 'EXPENSE'] as FilterType[]).map((tab) => {
                const isSelected = activeTab === tab;
                const label =
                  tab === 'ALL'
                    ? `All (${allTransactions.length})`
                    : tab === 'SALE'
                    ? `Sales (${salesCount})`
                    : `Expenses (${expenseCount})`;

                return (
                  <TouchableOpacity
                    key={tab}
                    onPress={() => setActiveTab(tab)}
                    activeOpacity={0.8}
                    className={`flex-1 py-2 px-1 rounded-xl items-center justify-center min-w-0 ${
                      isSelected ? 'bg-white shadow-xs' : ''
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isSelected ? 'text-slate-900' : 'text-slate-500'
                      }`}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Search Input */}
            <View className="md:w-96">
              <View className="flex-row items-center bg-white border border-slate-200/80 rounded-xl px-3 h-11 shadow-xs">
                <Ionicons name="search" size={16} color="#94A3B8" />
                <TextInput
                  placeholder="Search bills, customer, category..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  className="flex-1 ml-2 text-sm text-slate-900 font-medium"
                  placeholderTextColor="#94A3B8"
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>

          {/* Transaction List */}
          <FlatList
            data={filteredList}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, paddingBottom: 24 }}
            ListEmptyComponent={
              <View className="p-12 items-center bg-white rounded-3xl mx-4 mt-4 border border-dashed border-slate-200">
                <View className="w-12 h-12 rounded-2xl bg-blue-50 items-center justify-center mb-2">
                  <Ionicons name="receipt-outline" size={24} color="#2563eb" />
                </View>
                <Text className="text-sm font-bold text-slate-800">No Transactions Found</Text>
                <Text className="text-xs text-slate-400 text-center mt-1">
                  Try changing the search query or tab filter.
                </Text>
              </View>
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
};