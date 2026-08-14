import React, { useState } from 'react';
import { View, Text, SafeAreaView, ScrollView, Alert, TouchableOpacity } from 'react-native';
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
      // Once logged in, root navigator automatically routes to SetupBusiness if no business exists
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
    <SafeAreaView className="flex-1 bg-surface-canvas">
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} className="px-6 py-8">
        <View className="mb-8 items-center">
          <View className="w-14 h-14 bg-brand-600 rounded-2xl items-center justify-center mb-3 shadow-sm">
            <Text className="text-white font-bold text-2xl">IA</Text>
          </View>
          <Text className="text-2xl font-bold text-ink-primary">Create Your Account</Text>
          <Text className="text-ink-secondary text-sm mt-1 text-center">
            Set up your store and start billing in minutes
          </Text>
        </View>

        <View className="bg-surface-card p-6 rounded-2xl border border-slate-200 shadow-sm">
          <Input
            label="Full Name"
            placeholder="e.g. Rahul Sharma"
            value={name}
            onChangeText={setName}
          />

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
            <Button title="Create Account" onPress={handleRegister} loading={loading} />
          </View>
        </View>

        <View className="flex-row justify-center items-center mt-6">
          <Text className="text-sm text-ink-secondary">Already registered? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text className="text-brand-600 font-bold text-sm">Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};