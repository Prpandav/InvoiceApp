import React, { useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { PartyType } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { useAuth } from '../../hooks/useAuth';
import { parseRupeesToPaise } from '../../utils/currency';

interface PartyFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const PartyForm: React.FC<PartyFormProps> = ({ onClose, onSuccess }) => {
  const { activeBusiness } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<PartyType>('CUSTOMER');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('24');
  const [openingBalance, setOpeningBalance] = useState('');
  const [address, setAddress] = useState('');

  const handleSave = () => {
    if (!name.trim() || !activeBusiness?.id) {
      Alert.alert('Required', 'Party name is required.');
      return;
    }

    try {
      partyDao.create({
        businessId: activeBusiness.id,
        name: name.trim(),
        phoneNumber: phone.trim() || null,
        partyType: type,
        gstin: gstin.trim() || null,
        stateCode: stateCode.trim() || '24',
        balance: parseRupeesToPaise(openingBalance),
        address: address.trim() || null,
      });
      onSuccess();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to save party.');
    }
  };

  return (
    <View className="flex-1 bg-surface-canvas mt-10 rounded-t-3xl overflow-hidden shadow-lg">
      <View className="flex-row justify-between items-center p-5 bg-white border-b border-slate-200">
        <Text className="text-lg font-bold text-ink-primary">Add New Party</Text>
        <Button title="Close" variant="secondary" onPress={onClose} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        
        {/* Type Selector */}
        <View className="flex-row mb-5">
          {['CUSTOMER', 'SUPPLIER'].map((t) => (
            <Button
              key={t}
              title={t}
              variant={type === t ? 'primary' : 'secondary'}
              onPress={() => setType(t as PartyType)}
            />
          ))}
        </View>

        <Input label="Party Name *" placeholder="e.g. Rahul Sharma" value={name} onChangeText={setName} />
        <Input label="Phone Number" placeholder="e.g. 9876543210" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Input label="GSTIN (Optional)" placeholder="24AAAAA..." value={gstin} onChangeText={setGstin} autoCapitalize="characters" />
        <Input label="State Code" placeholder="24" value={stateCode} onChangeText={setStateCode} keyboardType="number-pad" />
        <Input label="Opening Balance (₹)" placeholder="0.00" value={openingBalance} onChangeText={setOpeningBalance} keyboardType="numeric" />
        <Input label="Address" placeholder="Full address" value={address} onChangeText={setAddress} multiline />

        <View className="mt-4 pb-10">
          <Button title="Save Party" onPress={handleSave} />
        </View>
      </ScrollView>
    </View>
  );
};