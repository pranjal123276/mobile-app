import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDefaultApiUrl, STORAGE_KEYS } from '../constants/config';

let currentBaseUrl = getDefaultApiUrl();
let onUnauthorizedCallback = null;

const api = axios.create({
  baseURL: currentBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const setUnauthorizedHandler = (cb) => {
  onUnauthorizedCallback = cb;
};

export const initializeApiBaseUrl = async () => {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.API_URL);
    if (saved && saved.trim()) {
      currentBaseUrl = saved.trim().replace(/\/+$/, '');
      api.defaults.baseURL = currentBaseUrl;
    }
  } catch {
    // Use default
  }
  return currentBaseUrl;
};

export const setApiBaseUrl = async (newUrl) => {
  const cleaned = String(newUrl || '').trim().replace(/\/+$/, '');
  const normalized = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  currentBaseUrl = normalized;
  api.defaults.baseURL = normalized;
  await AsyncStorage.setItem(STORAGE_KEYS.API_URL, normalized);
  return normalized;
};

export const resetApiBaseUrl = async () => {
  currentBaseUrl = getDefaultApiUrl();
  api.defaults.baseURL = currentBaseUrl;
  await AsyncStorage.removeItem(STORAGE_KEYS.API_URL);
  return currentBaseUrl;
};

export const getApiBaseUrl = () => currentBaseUrl;

// Attach JWT Bearer token to every request
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired/invalid tokens globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(error);
  }
);

export default api;
