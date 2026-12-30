import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/config';
import { initializeApiBaseUrl, setUnauthorizedHandler } from '../services/api';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../utils/formatters';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [apiUrl, setApiUrlState] = useState('');

  const clearSession = useCallback(async () => {
    await AsyncStorage.multiRemove([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER]);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  // Restore saved session on app start
  useEffect(() => {
    const bootstrapAuth = async () => {
      try {
        const resolvedUrl = await initializeApiBaseUrl();
        setApiUrlState(resolvedUrl);

        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.USER),
        ]);

        if (storedToken) {
          setToken(storedToken);
          if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
          // Verify token & fetch latest user profile from server
          try {
            const response = await authService.getMe();
            if (response?.success && response?.data?.user) {
              setUser(response.data.user);
              await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user));
            }
          } catch (err) {
            const status = err?.response?.status;
            if (status === 401 || status === 403) {
              await clearSession();
            }
            // If network is temporarily unreachable, keep cached session so user sees retry option
          }
        }
      } catch {
        await clearSession();
      } finally {
        // Brief minimum delay so splash branding looks intentional & polished
        setTimeout(() => {
          setIsInitializing(false);
        }, 1200);
      }
    };

    bootstrapAuth();
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    try {
      const response = await authService.login({ email: email.trim().toLowerCase(), password });
      if (!response?.success || !response?.data?.token) {
        throw new Error(response?.message || 'Login failed');
      }
      const { token: newToken, user: loggedInUser } = response.data;
      await AsyncStorage.setItem(STORAGE_KEYS.TOKEN, newToken);
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(loggedInUser));
      setToken(newToken);
      setUser(loggedInUser);
      return { success: true, user: loggedInUser, message: response.message };
    } catch (error) {
      return { success: false, message: getApiErrorMessage(error, 'Invalid email or password.') };
    }
  }, []);

  const register = useCallback(async (payload) => {
    try {
      const response = await authService.register(payload);
      return {
        success: true,
        message: response?.message || 'Registration submitted for admin approval.',
        user: response?.data?.user,
      };
    } catch (error) {
      return { success: false, message: getApiErrorMessage(error, 'Registration failed.') };
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const response = await authService.getMe();
      if (response?.success && response?.data?.user) {
        setUser(response.data.user);
        await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.data.user));
        return response.data.user;
      }
    } catch {
      // Ignore silently on background refresh
    }
    return null;
  }, []);

  const updateUserLocal = useCallback(async (updatedUser) => {
    setUser(updatedUser);
    if (updatedUser) {
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
    }
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isInitializing,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      apiUrl,
      setApiUrlState,
      login,
      register,
      logout,
      refreshUser,
      updateUserLocal,
    }),
    [user, token, isInitializing, apiUrl, login, register, logout, refreshUser, updateUserLocal]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
