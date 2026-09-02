import React, { useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, Alert } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';

export const SetupBusinessScreen = () => {
  const { user, setBusiness } = useAuth();

  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(user?.email || '');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('24'); // 24 = Gujarat default
  const [upiId, setUpiId] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveBusiness = async () => {
    if (!businessName.trim() || !phone.trim()) {
      Alert.alert('Required Fields', 'Business name and phone number are required.');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        businessName: businessName.trim(),
        phone: phone.trim(),
        email: (email.trim() || user?.email || '').toLowerCase(),
        gstin: gstin.trim().toUpperCase() || null,
        stateCode: stateCode.trim() || '24',
        upiId: upiId.trim() || null,
        address: address.trim() || null,
      };

      const response = await apiClient.post('/business', payload);
      const createdBusiness = response.data?.business || response.data;

      setBusiness(createdBusiness);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Failed to save business profile. Please try again.';
      Alert.alert('Setup Error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="px-6 py-8">
        <View className="mb-6">
          <Text className="text-xs font-bold text-brand-600 uppercase tracking-widest mb-1">Step 1 of 1</Text>
          <Text className="text-2xl font-bold text-ink-primary">Set Up Business Profile</Text>
          <Text className="text-ink-secondary text-sm mt-1">
            These details appear on your printed GST tax invoices.
          </Text>
        </View>

        <View className="bg-surface-card p-6 rounded-2xl border border-slate-200 shadow-sm mb-6">
          <Input
            label="Shop / Business Name *"
            placeholder="e.g. Mahadev Traders"
            value={businessName}
            onChangeText={setBusinessName}
          />

          <Input
            label="Phone Number *"
            placeholder="e.g. 9876543210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Input
            label="Billing Email"
            placeholder="billing@shop.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Input
            label="GSTIN (Optional)"
            placeholder="24AAAAA0000A1Z5"
            value={gstin}
            onChangeText={setGstin}
            autoCapitalize="characters"
            maxLength={15}
          />

          <Input
            label="GST State Code (Default 24 - Gujarat)"
            placeholder="24"
            value={stateCode}
            onChangeText={setStateCode}
            keyboardType="number-pad"
            maxLength={2}
          />

          <Input
            label="UPI ID for Invoice QR Code"
            placeholder="shopname@okaxis"
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
          />

          <Input
            label="Shop Address"
            placeholder="Shop No. 4, Station Road, Anand"
            value={address}
            onChangeText={setAddress}
            multiline
          />

          <View className="mt-3">
            <Button title="Complete Setup & Launch" onPress={handleSaveBusiness} loading={loading} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};