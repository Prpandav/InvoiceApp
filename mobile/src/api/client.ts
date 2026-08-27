import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// 1. Magically extract the current Wi-Fi IP Expo is using
const debuggerHost = Constants.expoConfig?.hostUri; 
// This returns something like "192.168.1.15:8081"

// 2. Strip the port (8081) and keep just the IP address
const localIp = debuggerHost ? debuggerHost.split(':')[0] : 'localhost';

// 3. Build the development URL pointing to your backend port (5000)
const DEV_API_URL = `http://${localIp}:5000/api/v1`;

export const apiClient = axios.create({
  // Use production URL if it exists, otherwise use our dynamic local IP
  baseURL: process.env.EXPO_PUBLIC_API_URL || DEV_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.warn('Could not read auth token from SecureStore', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);