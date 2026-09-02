import React, { useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../database/sqlite';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { getCurrentISODate } from '../../utils/dates';

import { apiClient } from '../../api/client';
import { isValidIndianPhone, isValidGSTIN, extractStateCodeFromGSTIN } from '../../utils/phone';

export const BusinessProfileScreen = ({ navigation }: any) => {
  const { activeBusiness, refreshBusiness, logout } = useAuth();

  // Local form state
  const [businessName, setBusinessName] = useState(activeBusiness?.businessName || '');
  const [phone, setPhone] = useState(activeBusiness?.phone || '');
  const [email, setEmail] = useState(activeBusiness?.email || '');
  const [gstin, setGstin] = useState(activeBusiness?.gstin || '');
  const [stateCode, setStateCode] = useState(activeBusiness?.stateCode || '24');
  const [upiId, setUpiId] = useState(activeBusiness?.upiId || '');
  const [bankName, setBankName] = useState(activeBusiness?.bankName || '');
  const [bankAccountNo, setBankAccountNo] = useState(activeBusiness?.bankAccountNo || '');
  const [bankIfsc, setBankIfsc] = useState(activeBusiness?.bankIfsc || '');
  const [address, setAddress] = useState(activeBusiness?.address || '');
  const [footerNote, setFooterNote] = useState(activeBusiness?.invoiceFooterNote || '');
  const [saving, setSaving] = useState(false);

  // Automatically update state code if user types a valid GSTIN
  const handleGstinChange = (text: string) => {
    setGstin(text);
    if (text.length >= 2) {
      const derivedState = extractStateCodeFromGSTIN(text);
      setStateCode(derivedState);
    }
  };

  // Save profile updates to local SQLite and sync with server
  const handleSave = async () => {
    if (!businessName.trim() || !phone.trim() || !activeBusiness?.id) {
      Alert.alert('Required', 'Business name and phone number are required.');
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
      setSaving(true);
      const now = getCurrentISODate();
      const payload = {
        businessName: businessName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        gstin: gstin.trim().toUpperCase() || null,
        stateCode: stateCode.trim() || '24',
        upiId: upiId.trim() || null,
        bankName: bankName.trim() || null,
        bankAccountNo: bankAccountNo.trim() || null,
        bankIfsc: bankIfsc.trim().toUpperCase() || null,
        address: address.trim() || null,
        invoiceFooterNote: footerNote.trim() || null,
      };

      // 1. Try updating cloud backend
      let isSynced = 0;
      try {
        await apiClient.put(`/business/${activeBusiness.id}`, payload);
        isSynced = 1;
      } catch (cloudErr) {
        console.warn('Could not sync business profile immediately, saved offline:', cloudErr);
      }

      // 2. Persist in local SQLite
      db.runSync(
        `UPDATE business_profile SET
          business_name = ?, phone = ?, email = ?, gstin = ?, state_code = ?,
          upi_id = ?, bank_name = ?, bank_account_no = ?, bank_ifsc = ?,
          address = ?, invoice_footer_note = ?, updated_at = ?, is_synced = ?
         WHERE id = ?`,
        [
          payload.businessName,
          payload.phone,
          payload.email,
          payload.gstin,
          payload.stateCode,
          payload.upiId,
          payload.bankName,
          payload.bankAccountNo,
          payload.bankIfsc,
          payload.address,
          payload.invoiceFooterNote,
          now,
          isSynced,
          activeBusiness.id,
        ]
      );

      refreshBusiness();
      Alert.alert('Saved', 'Business profile updated successfully.');
      navigation.goBack();
    } catch (err) {
      console.error('Failed to update business profile:', err);
      Alert.alert('Error', 'Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      {/* Top Header */}
      <View className="p-4 border-b border-slate-200 bg-white flex-row items-center justify-between">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#0f172a" />
        </TouchableOpacity>
        <Text className="text-base font-bold text-ink-primary">Store Settings</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {/* General Business Info */}
        <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-4">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-3">Shop Profile</Text>
          <Input label="Store / Business Name *" value={businessName} onChangeText={setBusinessName} />
          <Input label="Contact Phone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Input label="Billing Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Input label="GSTIN" value={gstin} onChangeText={handleGstinChange} autoCapitalize="characters" />
          <Input label="State Code" value={stateCode} onChangeText={setStateCode} keyboardType="number-pad" />
          <Input label="Store Address" value={address} onChangeText={setAddress} multiline />
        </View>

        {/* Banking & UPI Payment Info */}
        <View className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-4">
          <Text className="text-xs font-bold text-ink-secondary uppercase mb-3">Bank & UPI Settlement</Text>
          <Input label="UPI ID (for bill QR codes)" value={upiId} onChangeText={setUpiId} autoCapitalize="none" />
          <Input label="Bank Name" value={bankName} onChangeText={setBankName} />
          <Input label="Bank Account Number" value={bankAccountNo} onChangeText={setBankAccountNo} keyboardType="number-pad" />
          <Input label="Bank IFSC Code" value={bankIfsc} onChangeText={setBankIfsc} autoCapitalize="characters" />
          <Input label="Custom Invoice Footer Note" value={footerNote} onChangeText={setFooterNote} />
        </View>

        {/* Save & Sign Out Controls */}
        <View className="mb-4">
          <Button title="Save Profile Changes" onPress={handleSave} loading={saving} />
        </View>

        {/* Sync Diagnostics Navigation Button */}
        <TouchableOpacity
          onPress={() => navigation.navigate('SyncSettings')}
          className="bg-white border border-slate-200 p-3.5 rounded-xl items-center mb-3 flex-row justify-center active:opacity-75"
        >
          <Ionicons name="sync-outline" size={18} color="#0f172a" className="mr-2" />
          <Text className="text-sm font-bold text-ink-primary ml-2 uppercase">Sync Diagnostics</Text>
        </TouchableOpacity>

        {/* Sign Out Button */}
        <TouchableOpacity
          onPress={handleLogout}
          className="bg-rose-50 border border-rose-200 p-3.5 rounded-xl items-center mb-8 active:opacity-75"
        >
          <Text className="text-sm font-bold text-danger uppercase">Sign Out of Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};