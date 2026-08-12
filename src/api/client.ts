import * as SecureStore from 'expo-secure-store';

// Replace this with YOUR computer's IP from `ipconfig` — must match exactly,
// and your phone + computer must be on the same WiFi network.
const API_BASE_URL = 'http://192.168.1.23:3000';

export async function apiPost(path: string, body: any, useAuth = false) {
  const headers: any = { 'Content-Type': 'application/json' };
  if (useAuth) {
    const token = await SecureStore.getItemAsync('jwt_token');
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  return response.json();
}

export async function apiGet(path: string, useAuth = true) {
  const headers: any = {};
  if (useAuth) {
    const token = await SecureStore.getItemAsync('jwt_token');
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE_URL}${path}`, { headers });
  return response.json();
}