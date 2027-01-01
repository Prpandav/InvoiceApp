import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../database/sqlite';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { getCurrentISODate } from '../../utils/dates';
import { apiClient } from '../../api/client';
import { isValidIndianPhone, isValidGSTIN, extractStateCodeFromGSTIN } from '../../utils/phone';

export const BusinessProfileScreen = ({ navigation }: any) => {
  const { activeBusiness, refreshBusiness, logout } = useAuth();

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
  const [logoUri, setLogoUri] = useState<string | null>(activeBusiness?.logoUri || null);
  const [footerNote, setFooterNote] = useState(activeBusiness?.invoiceFooterNote || '');
  const [saving, setSaving] = useState(false);

  const handleGstinChange = (text: string) => {
    setGstin(text);
    if (text.length >= 2) {
      const derivedState = extractStateCodeFromGSTIN(text);
      setStateCode(derivedState);
    }
  };

  const handlePickLogo = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Denied', 'Permission to access gallery is required to upload a logo.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setLogoUri(result.assets[0].uri);
      }
    } catch (err) {
      console.error('Error picking logo image:', err);
      Alert.alert('Error', 'Failed to pick image from gallery.');
    }
  };

  const handleRemoveLogo = () => {
    setLogoUri(null);
  };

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
        logoUri: logoUri || null,
        invoiceFooterNote: footerNote.trim() || null,
      };

      // Offline-first: persist to local SQLite immediately so saving never blocks offline
      db.runSync(
        `UPDATE business_profile SET
          business_name = ?, phone = ?, email = ?, gstin = ?, state_code = ?,
          upi_id = ?, bank_name = ?, bank_account_no = ?, bank_ifsc = ?,
          address = ?, logo_uri = ?, invoice_footer_note = ?, updated_at = ?, is_synced = 0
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
          payload.logoUri,
          payload.invoiceFooterNote,
          now,
          activeBusiness.id,
        ]
      );

      refreshBusiness();

      // Best-effort background cloud push
      apiClient
        .put(`/business/${activeBusiness.id}`, payload)
        .then(() => {
          db.runSync('UPDATE business_profile SET is_synced = 1 WHERE id = ?', [activeBusiness.id]);
        })
        .catch((cloudErr) => {
          console.warn('Business profile saved locally, queued for sync:', cloudErr);
        });

      Alert.alert('Saved', 'Business profile updated locally and syncing to cloud.');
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
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Header */}
      <View className="border-b border-slate-200/70 bg-white shadow-xs">
        <View className="w-full max-w-3xl mx-auto px-4 py-3.5 flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            className="p-1.5 bg-slate-100 rounded-xl mr-2"
          >
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
          <Text className="text-base font-black text-slate-900 tracking-tight">Store Settings</Text>
          <View className="w-8" />
        </View>
      </View>

      <View className="flex-1 bg-surface-canvas items-center">
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', alignItems: 'center' }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-3xl mx-auto">
            {/* Brand Logo Upload Card */}
            <View className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs mb-4 items-center">
              <View className="flex-row items-center mb-3 self-start">
                <View className="w-8 h-8 rounded-xl bg-purple-50 items-center justify-center mr-2.5">
                  <Ionicons name="image-outline" size={17} color="#7c3aed" />
                </View>
                <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Brand Logo / Store Photo
                </Text>
              </View>

              <View className="items-center my-2">
                {logoUri ? (
                  <View className="relative">
                    <View className="w-24 h-24 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden items-center justify-center">
                      <Image
                        source={{ uri: logoUri }}
                        className="w-full h-full"
                        resizeMode="contain"
                      />
                    </View>
                    <TouchableOpacity
                      onPress={handleRemoveLogo}
                      className="absolute -top-2 -right-2 bg-rose-600 rounded-full p-1.5 shadow-sm z-10"
                    >
                      <Ionicons name="close" size={12} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={handlePickLogo}
                    activeOpacity={0.8}
                    className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 items-center justify-center"
                  >
                    <Ionicons name="cloud-upload-outline" size={30} color="#94a3b8" />
                    <Text className="text-[11px] font-bold text-slate-400 mt-1">Upload</Text>
                  </TouchableOpacity>
                )}

                <View className="flex-row mt-3 gap-2">
                  <TouchableOpacity
                    onPress={handlePickLogo}
                    activeOpacity={0.75}
                    className="bg-brand-50 border border-brand-200 px-3.5 py-2 rounded-xl flex-row items-center"
                  >
                    <Ionicons name="images-outline" size={15} color="#2563eb" />
                    <Text className="text-xs font-bold text-brand-600 ml-1.5">
                      {logoUri ? 'Change Logo' : 'Choose from Gallery'}
                    </Text>
                  </TouchableOpacity>
                  {logoUri && (
                    <TouchableOpacity
                      onPress={handleRemoveLogo}
                      activeOpacity={0.75}
                      className="bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl flex-row items-center"
                    >
                      <Ionicons name="trash-outline" size={15} color="#e11d48" />
                      <Text className="text-xs font-bold text-rose-600 ml-1.5">Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <Text className="text-[11px] text-slate-400 text-center mt-2 px-4">
                  Your logo will appear automatically on all digital receipts, thermal slips, and exported PDF invoices.
                </Text>
              </View>
            </View>

            {/* Shop Profile Section */}
            <View className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs mb-4">
              <View className="flex-row items-center mb-3">
                <View className="w-8 h-8 rounded-xl bg-blue-50 items-center justify-center mr-2.5">
                  <Ionicons name="storefront-outline" size={17} color="#2563eb" />
                </View>
                <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Business Profile
                </Text>
              </View>

              <Input label="Store / Business Name *" value={businessName} onChangeText={setBusinessName} />
              <View className="flex-col md:flex-row md:gap-3">
                <View className="flex-1">
                  <Input label="Contact Phone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                </View>
                <View className="flex-1">
                  <Input label="Billing Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
                </View>
              </View>

              <View className="flex-col md:flex-row md:gap-3">
                <View className="flex-1">
                  <Input label="GSTIN" value={gstin} onChangeText={handleGstinChange} autoCapitalize="characters" />
                </View>
                <View className="flex-1">
                  <Input label="State Code" value={stateCode} onChangeText={setStateCode} keyboardType="number-pad" />
                </View>
              </View>

              <Input label="Store Address" value={address} onChangeText={setAddress} multiline />
            </View>

            {/* Banking & Settlement Section */}
            <View className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs mb-4">
              <View className="flex-row items-center mb-3">
                <View className="w-8 h-8 rounded-xl bg-emerald-50 items-center justify-center mr-2.5">
                  <Ionicons name="card-outline" size={17} color="#059669" />
                </View>
                <Text className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Bank & UPI Settlement
                </Text>
              </View>

              <Input label="UPI ID (for bill QR code)" value={upiId} onChangeText={setUpiId} autoCapitalize="none" />
              <View className="flex-col md:flex-row md:gap-3">
                <View className="flex-1">
                  <Input label="Bank Name" value={bankName} onChangeText={setBankName} />
                </View>
                <View className="flex-1">
                  <Input label="Bank Account Number" value={bankAccountNo} onChangeText={setBankAccountNo} keyboardType="number-pad" />
                </View>
              </View>

              <Input label="Bank IFSC Code" value={bankIfsc} onChangeText={setBankIfsc} autoCapitalize="characters" />
              <Input label="Custom Invoice Footer Note" value={footerNote} onChangeText={setFooterNote} />
            </View>

            {/* Save Button */}
            <View className="mb-3">
              <Button title="Save Profile Changes" onPress={handleSave} loading={saving} />
            </View>

            {/* Sync Center Navigation */}
            <TouchableOpacity
              onPress={() => navigation.navigate('SyncSettings')}
              activeOpacity={0.75}
              className="bg-white border border-slate-200/80 p-4 rounded-2xl items-center mb-3 flex-row justify-center shadow-xs"
            >
              <Ionicons name="sync-outline" size={18} color="#0f172a" />
              <Text className="text-xs font-bold text-slate-900 ml-2 uppercase tracking-wide">
                Cloud Sync Diagnostics
              </Text>
            </TouchableOpacity>

            {/* Sign Out Button */}
            <TouchableOpacity
              onPress={handleLogout}
              activeOpacity={0.75}
              className="bg-rose-50/70 border border-rose-200/70 p-4 rounded-2xl items-center mb-6 flex-row justify-center"
            >
              <Ionicons name="log-out-outline" size={18} color="#e11d48" />
              <Text className="text-xs font-bold text-rose-600 ml-2 uppercase tracking-wide">
                Sign Out of Account
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};