import React, { useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { extractStateCodeFromGSTIN, isValidIndianPhone, isValidGSTIN } from '../../utils/phone';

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

  const handleGstinChange = (text: string) => {
    setGstin(text);
    if (text.length >= 2) {
      const derivedState = extractStateCodeFromGSTIN(text);
      setStateCode(derivedState);
    }
  };

  const handleSaveBusiness = async () => {
    if (!businessName.trim() || !phone.trim()) {
      Alert.alert('Required Fields', 'Business name and phone number are required.');
      return;
    }

    if (!isValidIndianPhone(phone.trim())) {
      Alert.alert('Invalid Phone', 'Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (gstin.trim() && !isValidGSTIN(gstin.trim())) {
      Alert.alert('Invalid GSTIN', 'Please enter a valid 15-character GSTIN format (or leave blank).');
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
    <SafeAreaView className="flex-1 bg-surface-canvas" edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="mb-6">
          <View className="flex-row items-center bg-blue-50/80 px-3 py-1 rounded-full border border-blue-200/60 self-start mb-2">
            <Ionicons name="sparkles" size={12} color="#2563eb" />
            <Text className="text-[11px] font-bold text-blue-700 ml-1.5 uppercase tracking-wider">
              Step 1 of 1 • Store Setup
            </Text>
          </View>
          <Text className="text-2xl font-black text-slate-900 tracking-tight">Set Up Your Store</Text>
          <Text className="text-slate-500 text-sm mt-1 font-medium">
            These business details will appear on your GST invoices and thermal receipts.
          </Text>
        </View>

        {/* Form Card */}
        <View className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs mb-6">
          <Input
            label="Shop / Business Name *"
            placeholder="e.g. Mahadev Traders"
            value={businessName}
            onChangeText={setBusinessName}
            prefix={<Ionicons name="storefront-outline" size={18} color="#94A3B8" />}
          />

          <Input
            label="Phone Number *"
            placeholder="e.g. 9876543210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            prefix={<Ionicons name="call-outline" size={18} color="#94A3B8" />}
          />

          <Input
            label="Billing Email"
            placeholder="billing@shop.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            prefix={<Ionicons name="mail-outline" size={18} color="#94A3B8" />}
          />

          <Input
            label="GSTIN (Optional)"
            placeholder="24AAAAA0000A1Z5"
            value={gstin}
            onChangeText={handleGstinChange}
            autoCapitalize="characters"
            maxLength={15}
            prefix={<Ionicons name="document-text-outline" size={18} color="#94A3B8" />}
          />

          <Input
            label="GST State Code"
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
            prefix={<Ionicons name="qr-code-outline" size={18} color="#94A3B8" />}
          />

          <Input
            label="Shop Address"
            placeholder="Shop No. 4, Station Road, Anand"
            value={address}
            onChangeText={setAddress}
            multiline
          />

          <View className="mt-2">
            <Button
              title="Launch Billing Desk"
              size="lg"
              onPress={handleSaveBusiness}
              loading={loading}
              icon={<Ionicons name="rocket-outline" size={18} color="#fff" />}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};