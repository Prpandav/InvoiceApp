import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, ActivityIndicator, Text } from 'react-native';
import { initDatabase } from './src/database/sqlite';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthProvider } from './src/context/AuthContext';
import { NativeWindStyleSheet } from 'nativewind';

// Ensure NativeWind outputs React Native style objects across both Mobile and Web
NativeWindStyleSheet.setOutput({
  default: 'native',
});

export default function App() {
  const [dbReady, setDbReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const prepare = async () => {
      try {
        await initDatabase();
        setDbReady(true);
      } catch (err: any) {
        console.error('Database initialization failed:', err);
        setError(err.message || 'Could not load local database');
      }
    };
    prepare();
  }, []);

  if (error) {
    return (
      <View className="flex-1 justify-center items-center p-6 bg-surface-canvas">
        <Text className="text-danger font-bold text-lg mb-2">Database Error</Text>
        <Text className="text-ink-secondary text-center text-sm">{error}</Text>
      </View>
    );
  }

  if (!dbReady) {
    return (
      <View className="flex-1 justify-center items-center bg-surface-canvas">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}