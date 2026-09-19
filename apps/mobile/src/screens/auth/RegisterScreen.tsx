import React, { useState } from 'react';
import { View, Text, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';

interface RegisterScreenProps {
  navigation: any;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ navigation }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Validation Error', 'All fields are required.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters long.');
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.post('/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      const { token, user } = response.data;
      await login(token, user);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Registration failed. Please try again.';
      Alert.alert('Signup Error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas" edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}
        className="px-4 py-8"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-md mx-auto">
          {/* Brand Header */}
          <View className="mb-8 items-center">
            <View className="w-16 h-16 bg-slate-900 rounded-3xl items-center justify-center mb-4 shadow-xl shadow-slate-900/30 border border-slate-800">
              <Ionicons name="storefront" size={30} color="#38bdf8" />
            </View>
            <Text className="text-2xl font-black text-slate-900 tracking-tight">Create Merchant Account</Text>
            <Text className="text-slate-500 text-sm mt-1 text-center font-medium">
              Start billing, tracking stock & managing Khata in minutes
            </Text>

            <View className="mt-3 flex-row items-center bg-blue-50/80 px-3 py-1 rounded-full border border-blue-200/60">
              <Ionicons name="shield-checkmark" size={13} color="#2563eb" />
              <Text className="text-[11px] font-bold text-blue-700 ml-1.5 uppercase tracking-wider">
                Instant Cloud Setup
              </Text>
            </View>
          </View>

          {/* Form Card */}
          <View className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200/90 shadow-sm">
            <Input
              label="Full Name"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChangeText={setName}
              prefix={<Ionicons name="person-outline" size={18} color="#94A3B8" />}
            />

            <Input
              label="Email Address"
              placeholder="owner@business.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              prefix={<Ionicons name="mail-outline" size={18} color="#94A3B8" />}
            />

            <Input
              label="Password (min 6 characters)"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              prefix={<Ionicons name="lock-closed-outline" size={18} color="#94A3B8" />}
              suffix={
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} activeOpacity={0.7}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              }
            />

            <View className="mt-3">
              <Button
                title="Create Account & Continue"
                size="lg"
                onPress={handleRegister}
                loading={loading}
                icon={<Ionicons name="arrow-forward" size={18} color="#fff" />}
                iconPosition="right"
              />
            </View>
          </View>

          {/* Switch to Login */}
          <View className="flex-row justify-center items-center mt-6">
            <Text className="text-sm text-slate-500 font-medium">Already registered? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} activeOpacity={0.7}>
              <Text className="text-brand-600 font-bold text-sm">Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};