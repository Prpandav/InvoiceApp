import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { Party, PartyType } from '../../types/models';
import { partyDao } from '../../database/dao/partyDao';
import { useAuth } from '../../hooks/useAuth';
import { parseRupeesToPaise } from '../../utils/currency';
import { isValidIndianPhone, isValidGSTIN, extractStateCodeFromGSTIN } from '../../utils/phone';

interface PartyFormProps {
  onClose: () => void;
  onSuccess?: (createdParty?: Party) => void;
  defaultType?: PartyType;
}

export const PartyForm: React.FC<PartyFormProps> = ({ onClose, onSuccess, defaultType = 'CUSTOMER' }) => {
  const { activeBusiness } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [type, setType] = useState<PartyType>(defaultType);
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState(activeBusiness?.stateCode || '24');
  const [openingBalance, setOpeningBalance] = useState('');
  const [address, setAddress] = useState('');

  const handleGstinChange = (text: string) => {
    setGstin(text);
    if (text.length >= 2) {
      const derived = extractStateCodeFromGSTIN(text);
      setStateCode(derived);
    }
  };

  const handleSave = () => {
    if (!name.trim() || !activeBusiness?.id) {
      Alert.alert('Required', 'Party name is required.');
      return;
    }

    if (phone.trim() && !isValidIndianPhone(phone.trim())) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit Indian mobile number (or leave blank).');
      return;
    }

    if (gstin.trim() && !isValidGSTIN(gstin.trim())) {
      Alert.alert('Invalid GSTIN', 'Please enter a valid 15-character GSTIN format (or leave blank).');
      return;
    }

    try {
      const created = partyDao.create({
        businessId: activeBusiness.id,
        name: name.trim(),
        phoneNumber: phone.trim() || null,
        partyType: type,
        gstin: gstin.trim().toUpperCase() || null,
        stateCode: stateCode.trim() || activeBusiness.stateCode || '24',
        balance: parseRupeesToPaise(openingBalance),
        address: address.trim() || null,
      });
      onSuccess?.(created);
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to save party.');
    }
  };

  return (
    <View className="flex-1 justify-end md:justify-center md:items-center bg-black/60 p-0 md:p-6">
      <View
        className="w-full md:max-w-lg bg-surface-canvas rounded-t-3xl md:rounded-3xl overflow-hidden shadow-2xl flex-col"
        style={{ height: '85%', maxHeight: 720 }}
      >
        <View className="flex-row justify-between items-center p-5 bg-white border-b border-slate-200" style={{ flexShrink: 0 }}>
          <Text className="text-lg font-bold text-ink-primary flex-1 min-w-0 mr-2" numberOfLines={1}>
            {type === 'SUPPLIER' ? 'Add New Supplier' : 'Add New Customer'}
          </Text>
          <Button title="Close" variant="secondary" onPress={onClose} size="sm" />
        </View>
        <ScrollView
          className="flex-1"
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Type Selector */}
          <View className="flex-row mb-5 gap-2">
            {['CUSTOMER', 'SUPPLIER'].map((t) => (
              <View key={t} className="flex-1 min-w-0">
                <Button
                  title={t}
                  variant={type === t ? 'primary' : 'secondary'}
                  onPress={() => setType(t as PartyType)}
                  size="sm"
                />
              </View>
            ))}
          </View>

          <Input label="Party Name *" placeholder="e.g. Rahul Sharma" value={name} onChangeText={setName} />
          <Input label="Phone Number" placeholder="e.g. 9876543210" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label="GSTIN (Optional)" placeholder="24AAAAA..." value={gstin} onChangeText={handleGstinChange} autoCapitalize="characters" />
          <Input label="State Code" placeholder="24" value={stateCode} onChangeText={setStateCode} keyboardType="number-pad" />
          <Input label="Opening Balance (₹)" placeholder="0.00" value={openingBalance} onChangeText={setOpeningBalance} keyboardType="numeric" />
          <Input label="Address" placeholder="Full address" value={address} onChangeText={setAddress} multiline />

          <View className="mt-4 pb-10">
            <Button title="Save Party" onPress={handleSave} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
};