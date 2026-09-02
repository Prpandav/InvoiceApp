import React, { useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { apiClient } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';

interface LoginScreenProps {
  navigation: any;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Validation Error', 'Please enter your email and password.');
      return;
    }

    try {
      setLoading(true);
      const response = await apiClient.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      const { token, user, business } = response.data;
      await login(token, user, business);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Unable to log in. Please check your credentials or network.';
      Alert.alert('Login Failed', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} className="px-6 py-8">
        <View className="mb-8 items-center">
          <View className="w-14 h-14 bg-brand-600 rounded-2xl items-center justify-center mb-3 shadow-sm">
            <Text className="text-white font-bold text-2xl">IA</Text>
          </View>
          <Text className="text-2xl font-bold text-ink-primary">Sign in to InvoiceApp</Text>
          <Text className="text-ink-secondary text-sm mt-1 text-center">
            Fast GST billing, party ledgers & offline sync
          </Text>
        </View>

        <View className="bg-surface-card p-6 rounded-2xl border border-slate-200 shadow-sm">
          <Input
            label="Email Address"
            placeholder="owner@business.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Input
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <View className="mt-3">
            <Button title="Sign In" onPress={handleLogin} loading={loading} />
          </View>
        </View>

        <View className="flex-row justify-center items-center mt-6">
          <Text className="text-sm text-ink-secondary">New to InvoiceApp? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text className="text-brand-600 font-bold text-sm">Create Account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};