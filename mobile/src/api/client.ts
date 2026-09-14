import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// Function to resolve the backend API URL dynamically across USB (ADB) and Wi-Fi
function getBaseUrl(): string {
  // 1. If explicit environment variable is set, use it
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 2. Try extracting host from Expo runtime constants
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants.linkingUri ? Constants.linkingUri.replace(/^exp:\/\//, '').replace(/\/.*$/, '') : null);

  if (hostUri) {
    const host = hostUri.split(':')[0];
    // If host is a real LAN IP (not localhost), use it
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:5000/api/v1`;
    }
  }

  // 3. Warning for release builds if missing
  if (!__DEV__) {
    console.warn('[NETWORK WARNING] EXPO_PUBLIC_API_URL is not set in production build. Falling back to localhost.');
  }

  // 4. Fallback to computer's local Wi-Fi IP (works over same Wi-Fi and USB)
  return 'http://localhost:5000/api/v1';
}

const BASE_URL = getBaseUrl();
if (__DEV__) {
  console.log(`[API Client Initialized] Backend Target: ${BASE_URL}`);
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      if (__DEV__) console.warn('Could not read auth token from SecureStore', e);
    }
    if (__DEV__) {
      console.log(`[API Request] ${config.method?.toUpperCase()} ${config.baseURL || ''}${config.url}`);
    }
    return config;
  },
  (error) => {
    if (__DEV__) console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    if (__DEV__) {
      console.log(`[API Response] ${response.status} ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    if (__DEV__) {
      const method = error.config?.method?.toUpperCase() || 'HTTP';
      const url = `${error.config?.baseURL || ''}${error.config?.url || ''}`;
      const status = error.response?.status;
      const msg = error.response?.data?.error || error.message;

      console.warn(`[API Failure] ${method} ${url} -> ${status ? `Status ${status}: ` : ''}${msg}`);
    }
    return Promise.reject(error);
  }
);