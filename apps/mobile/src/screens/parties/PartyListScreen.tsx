import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TouchableOpacity, Modal, TextInput, Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Party } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { useAuth } from '../../hooks/useAuth';
import { formatRupees } from '../../utils/currency';
import { Badge } from '../../components/common/Badge';
import { PartyForm } from '../../components/forms/PartyForm';

type FilterType = 'ALL' | 'DUE' | 'CUSTOMER' | 'SUPPLIER';

export const PartyListScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [isModalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('ALL');

  const loadParties = useCallback(() => {
    if (activeBusiness?.id) {
      const data = partyDao.getAll(activeBusiness.id);
      setParties(data);
    }
  }, [activeBusiness]);

  useFocusEffect(loadParties);

  const filteredParties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return parties.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        Boolean(p.phoneNumber && p.phoneNumber.includes(searchQuery.trim())) ||
        Boolean(p.gstin && p.gstin.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (activeFilter === 'DUE') return p.balance > 0;
      if (activeFilter === 'CUSTOMER') return p.partyType === 'CUSTOMER' || p.partyType === 'BOTH';
      if (activeFilter === 'SUPPLIER') return p.partyType === 'SUPPLIER' || p.partyType === 'BOTH';
      return true;
    });
  }, [parties, searchQuery, activeFilter]);

  const totalReceivable = useMemo(() => {
    return parties.reduce((acc, p) => (p.balance > 0 ? acc + p.balance : acc), 0);
  }, [parties]);

  const renderItem = ({ item }: { item: Party }) => {
    const isDue = item.balance > 0;
    const initials = item.name.slice(0, 2).toUpperCase();

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('PartyLedger', { partyId: item.id })}
        activeOpacity={0.75}
        className="bg-white p-3.5 mb-2.5 rounded-2xl border border-slate-200/80 flex-row justify-between items-center shadow-xs"
      >
        <View className="flex-row items-center flex-1 min-w-0 mr-3">
          <View
            className={`w-11 h-11 rounded-2xl items-center justify-center mr-3 border shrink-0 ${
              isDue ? 'bg-rose-50 border-rose-100' : 'bg-blue-50 border-blue-100'
            }`}
          >
            <Text
              className={`font-black text-sm ${
                isDue ? 'text-rose-700' : 'text-blue-700'
              }`}
            >
              {initials}
            </Text>
          </View>

          <View className="flex-1 min-w-0">
            <View className="flex-row items-center">
              <Text className="text-sm font-bold text-slate-900 mr-2 flex-1 shrink-1" numberOfLines={1}>
                {item.name}
              </Text>
              <View className="shrink-0">
                <Badge
                  label={
                    item.partyType === 'BOTH'
                      ? 'Both'
                      : item.partyType === 'CUSTOMER'
                        ? 'Customer'
                        : 'Supplier'
                  }
                  size="sm"
                  variant={item.partyType === 'SUPPLIER' ? 'warning' : 'brand'}
                  showDot={false}
                />
              </View>
            </View>
            <View className="flex-row items-center mt-0.5">
              {item.phoneNumber && (
                <Ionicons name="call-outline" size={11} color="#64748b" style={{ marginRight: 4 }} />
              )}
              <Text className="text-xs text-slate-500 font-medium" numberOfLines={1}>
                {item.phoneNumber ? item.phoneNumber : 'No phone number'}
              </Text>
            </View>
          </View>
        </View>

        <View className="items-end shrink-0 ml-2">
          <Text
            className={`text-base font-black ${
              isDue ? 'text-rose-600' : item.balance < 0 ? 'text-emerald-600' : 'text-slate-500'
            }`}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {formatRupees(Math.abs(item.balance))}
          </Text>
          <Text className="text-[10px] font-bold text-slate-400 uppercase mt-0.5">
            {isDue ? 'Udhar to Get' : item.balance < 0 ? 'To Pay' : 'Settled'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      {/* Header */}
      <View className="border-b border-slate-200/70 bg-white shadow-xs">
        <View className="w-full max-w-6xl mx-auto px-5 py-3.5 flex-row justify-between items-center">
          <View className="flex-1 min-w-0 mr-2">
            <Text className="text-xl font-black text-slate-900 tracking-tight" numberOfLines={1}>Khata / Parties</Text>
            <Text className="text-xs text-slate-500 font-medium mt-0.5" numberOfLines={1}>
              {parties.length} Contacts • Total Udhar: {formatRupees(totalReceivable)}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            activeOpacity={0.85}
            className="bg-brand-600 active:bg-brand-700 px-3.5 py-2.5 rounded-xl flex-row items-center shadow-sm shrink-0"
          >
            <Ionicons name="person-add" size={16} color="#fff" />
            <Text className="text-white font-bold text-xs ml-1.5 tracking-wide">ADD CONTACT</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <View className="w-full max-w-6xl mx-auto flex-1">
          {/* Controls Bar (Filter + Search) */}
          <View className="px-4 pt-3 flex-col md:flex-row md:items-center md:justify-between gap-2.5">
            <View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="flex-row"
              >
                {[
                  { key: 'ALL', label: `All (${parties.length})` },
                  { key: 'DUE', label: 'Pending Udhar' },
                  { key: 'CUSTOMER', label: 'Customers' },
                  { key: 'SUPPLIER', label: 'Suppliers' },
                ].map(({ key, label }) => {
                  const isSelected = activeFilter === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={() => setActiveFilter(key as FilterType)}
                      activeOpacity={0.8}
                      className={`px-3.5 py-2 mr-2 rounded-xl border ${
                        isSelected
                          ? 'bg-slate-900 border-slate-900 shadow-xs'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-white' : 'text-slate-600'
                        }`}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Search Input */}
            <View className="flex-1 md:max-w-sm">
              <View className="flex-row items-center bg-white border border-slate-200/80 rounded-xl px-3 h-10 shadow-xs">
                <Ionicons name="search" size={16} color="#94A3B8" />
                <TextInput
                  placeholder="Search party by name, phone or GSTIN..."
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

          {/* List */}
          <FlatList
            data={filteredParties}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 100 }}
            ListEmptyComponent={
              <View className="p-12 items-center bg-white rounded-3xl mx-4 mt-4 border border-dashed border-slate-200">
                <View className="w-12 h-12 rounded-2xl bg-blue-50 items-center justify-center mb-2">
                  <Ionicons name="people-outline" size={24} color="#2563eb" />
                </View>
                <Text className="text-sm font-bold text-slate-800">No Contacts Found</Text>
                <Text className="text-xs text-slate-400 text-center mt-1">
                  Tap "ADD CONTACT" to save a customer or supplier.
                </Text>
              </View>
            }
          />
        </View>
      </View>

      <Modal visible={isModalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <PartyForm
          onClose={() => setModalVisible(false)}
          onSuccess={() => {
            setModalVisible(false);
            loadParties();
          }}
        />
      </Modal>
    </SafeAreaView>
  );
};