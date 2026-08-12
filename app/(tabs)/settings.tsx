import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { apiPost, apiGet } from '../../src/api/client';
import { getAllDataForSync, applyRestoredData } from '../../src/database/sync';

export default function SettingsScreen() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'enterEmail' | 'enterCode' | 'loggedIn'>('enterEmail');
  const [loading, setLoading] = useState(false);

  async function handleSendCode() {
    if (!email.trim()) return Alert.alert('Enter your email first');
    setLoading(true);
    const result = await apiPost('/api/auth/send-otp', { email: email.trim() }, false);
    setLoading(false);
    if (result.status === 'ok') {
      setStep('enterCode');
    } else {
      Alert.alert('Error', result.message || 'Could not send code');
    }
  }

  async function handleVerifyCode() {
    setLoading(true);
    const result = await apiPost('/api/auth/verify-otp', { email: email.trim(), code: code.trim() }, false);
    setLoading(false);
    if (result.status === 'ok' && result.token) {
      await SecureStore.setItemAsync('jwt_token', result.token);
      await SecureStore.setItemAsync('user_email', email.trim());
      setStep('loggedIn');
      Alert.alert('Success', 'Cloud backup enabled');
    } else {
      Alert.alert('Error', result.message || 'Invalid code');
    }
  }

  async function handleSyncNow() {
    setLoading(true);
    const data = getAllDataForSync();
    const result = await apiPost('/api/sync', data, true);
    setLoading(false);
    Alert.alert(result.status === 'ok' ? 'Synced' : 'Error', result.message);
  }

  async function handleRestore() {
    setLoading(true);
    const result = await apiGet('/api/restore', true);
    setLoading(false);
    if (result.status === 'ok') {
      applyRestoredData(result);
      Alert.alert('Restored', 'Your data has been restored from the cloud');
    } else {
      Alert.alert('Error', result.message || 'Restore failed');
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Settings</Text>
      <Text style={styles.subheading}>Cloud Backup (Optional)</Text>

      {step === 'enterEmail' && (
        <>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#888"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TouchableOpacity style={styles.button} onPress={handleSendCode} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Sending...' : 'Send Code'}</Text>
          </TouchableOpacity>
        </>
      )}

      {step === 'enterCode' && (
        <>
          <Text style={styles.infoText}>Check {email} for your code</Text>
          <TextInput
            style={styles.input}
            placeholder="6-digit code"
            placeholderTextColor="#888"
            keyboardType="numeric"
            value={code}
            onChangeText={setCode}
          />
          <TouchableOpacity style={styles.button} onPress={handleVerifyCode} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Verifying...' : 'Verify & Enable Backup'}</Text>
          </TouchableOpacity>
        </>
      )}

      {step === 'loggedIn' && (
        <>
          <Text style={styles.infoText}>Cloud backup enabled for {email}</Text>
          <TouchableOpacity style={styles.button} onPress={handleSyncNow} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Syncing...' : 'Sync Now'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.buttonSecondary} onPress={handleRestore} disabled={loading}>
            <Text style={styles.buttonText}>{loading ? 'Restoring...' : 'Restore From Cloud'}</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60, backgroundColor: '#fff' },
  heading: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, color: '#000' },
  subheading: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#000' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 12, color: '#000' },
  button: { backgroundColor: '#2a7', padding: 14, borderRadius: 8, alignItems: 'center', marginBottom: 8, minHeight: 48, justifyContent: 'center' },
  buttonSecondary: { backgroundColor: '#666', padding: 14, borderRadius: 8, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  buttonText: { color: 'white', fontWeight: 'bold' },
  infoText: { color: '#555', marginBottom: 12 },
});