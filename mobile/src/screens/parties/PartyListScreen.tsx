import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, SafeAreaView, FlatList, TouchableOpacity, Modal, TextInput, Linking } from 'react-native';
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
    return parties.filter((p) => {
      const matchesFilter =
        activeFilter === 'ALL'
          ? true
          : activeFilter === 'DUE'
          ? p.balance > 0
          : p.partyType === activeFilter;

      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        p.name.toLowerCase().includes(q) ||
        (p.phoneNumber && p.phoneNumber.includes(q)) ||
        (p.gstin && p.gstin.toLowerCase().includes(q));

      return matchesFilter && matchesSearch;
    });
  }, [parties, activeFilter, searchQuery]);

  const totalReceivable = useMemo(() => {
    return parties
      .filter((p) => p.balance > 0)
      .reduce((acc, p) => acc + p.balance, 0);
  }, [parties]);

  const renderItem = ({ item }: { item: Party }) => {
    const isDue = item.balance > 0;
    const initials = item.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('PartyLedger', { partyId: item.id })}
        activeOpacity={0.75}
        className="bg-white p-3.5 mb-2.5 rounded-2xl border border-slate-200/80 flex-row justify-between items-center shadow-xs"
      >
        <View className="flex-row items-center flex-1 mr-3">
          <View
            className={`w-11 h-11 rounded-2xl items-center justify-center mr-3 border ${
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

          <View className="flex-1">
            <View className="flex-row items-center">
              <Text className="text-sm font-bold text-slate-900 mr-2" numberOfLines={1}>
                {item.name}
              </Text>
              <Badge
                label={item.partyType === 'CUSTOMER' ? 'Customer' : 'Supplier'}
                size="sm"
                variant={item.partyType === 'CUSTOMER' ? 'brand' : 'warning'}
                showDot={false}
              />
            </View>
            <Text className="text-xs text-slate-500 font-medium mt-0.5">
              {item.phoneNumber ? `📞 ${item.phoneNumber}` : 'No phone number'}
            </Text>
          </View>
        </View>

        <View className="items-end">
          <Text
            className={`text-base font-black ${
              isDue ? 'text-rose-600' : item.balance < 0 ? 'text-emerald-600' : 'text-slate-500'
            }`}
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
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Header */}
      <View className="px-5 py-3.5 border-b border-slate-200/70 bg-white flex-row justify-between items-center shadow-xs">
        <View>
          <Text className="text-xl font-black text-slate-900 tracking-tight">Khata / Parties</Text>
          <Text className="text-xs text-slate-500 font-medium mt-0.5">
            {parties.length} Contacts • Total Udhar: {formatRupees(totalReceivable)}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
          className="bg-brand-600 active:bg-brand-700 px-3.5 py-2.5 rounded-xl flex-row items-center shadow-sm"
        >
          <Ionicons name="person-add" size={16} color="#fff" />
          <Text className="text-white font-bold text-xs ml-1.5 tracking-wide">ADD CONTACT</Text>
        </TouchableOpacity>
      </View>

      {/* Segmented Filter Pills */}
      <View className="flex-row bg-slate-200/60 p-1 mx-4 mt-3 rounded-2xl">
        {[
          { key: 'ALL', label: 'All' },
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
              className={`flex-1 py-2 rounded-xl items-center justify-center ${
                isSelected ? 'bg-white shadow-xs' : ''
              }`}
            >
              <Text
                className={`text-xs font-bold ${
                  isSelected ? 'text-slate-900' : 'text-slate-500'
                }`}
              >
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Search Input */}
      <View className="px-4 py-2.5">
        <View className="flex-row items-center bg-white border border-slate-200/80 rounded-xl px-3 h-11 shadow-xs">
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

      {/* List */}
      <FlatList
        data={filteredParties}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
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

      <Modal visible={isModalVisible} animationType="slide" transparent>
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