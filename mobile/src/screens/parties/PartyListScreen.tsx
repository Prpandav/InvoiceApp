import React, { useState, useCallback } from 'react';
import { View, Text, SafeAreaView, FlatList, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Party } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { useAuth } from '../../hooks/useAuth';
import { formatRupees } from '../../utils/currency';
import { Badge } from '../../components/common/Badge';
import { PartyForm } from '../../components/forms/PartyForm';

export const PartyListScreen = ({ navigation }: any) => {
  const { activeBusiness } = useAuth();
  const [parties, setParties] = useState<Party[]>([]);
  const [isModalVisible, setModalVisible] = useState(false);

  const loadParties = useCallback(() => {
    if (activeBusiness?.id) {
      const data = partyDao.getAll(activeBusiness.id);
      setParties(data);
    }
  }, [activeBusiness]);

  useFocusEffect(loadParties);

  const renderItem = ({ item }: { item: Party }) => (
    <TouchableOpacity 
      onPress={() => navigation.navigate('PartyLedger', { partyId: item.id })}
      className="bg-white p-4 mb-2 rounded-xl border border-slate-200 flex-row justify-between items-center active:bg-slate-50"
    >
      <View>
        <Text className="text-base font-bold text-ink-primary">{item.name}</Text>
        <Text className="text-xs text-ink-secondary mt-1">{item.phoneNumber || 'No phone'}</Text>
        <View className="mt-2">
          <Badge label={item.partyType} variant={item.partyType === 'CUSTOMER' ? 'brand' : 'warning'} />
        </View>
      </View>
      <View className="items-end">
        <Text className={`text-base font-bold ${item.balance > 0 ? 'text-danger' : 'text-success'}`}>
          {formatRupees(Math.abs(item.balance))}
        </Text>
        <Text className="text-xs text-ink-secondary mt-1">
          {item.balance > 0 ? 'To Receive' : item.balance < 0 ? 'To Pay' : 'Settled'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <View className="p-5 border-b border-slate-200 bg-white flex-row justify-between items-center">
        <View>
          <Text className="text-xl font-bold text-ink-primary">Parties</Text>
          <Text className="text-xs text-ink-secondary">{parties.length} Contacts</Text>
        </View>
        <TouchableOpacity onPress={() => setModalVisible(true)} className="bg-brand-600 p-2.5 rounded-full">
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={parties}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={<Text className="text-center text-ink-secondary mt-10">No parties found. Add one!</Text>}
      />

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <PartyForm 
          onClose={() => setModalVisible(false)} 
          onSuccess={() => { setModalVisible(false); loadParties(); }} 
        />
      </Modal>
    </SafeAreaView>
  );
};