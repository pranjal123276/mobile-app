import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react-native';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, { toValue: -100, duration: 220, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => setToast(null));
  }, [translateY, opacity]);

  const showToast = useCallback(
    (message, type = 'info', duration = 3200) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ message, type });
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 18 }),
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
      timerRef.current = setTimeout(hideToast, duration);
    },
    [translateY, opacity, hideToast]
  );

  useEffect(() => () => timerRef.current && clearTimeout(timerRef.current), []);

  const toastApi = {
    show: showToast,
    success: (msg, dur) => showToast(msg, 'success', dur),
    error: (msg, dur) => showToast(msg, 'error', dur),
    info: (msg, dur) => showToast(msg, 'info', dur),
  };

  const styleMap = {
    success: { bg: '#065F46', icon: CheckCircle2, iconColor: '#6EE7B7' },
    error: { bg: '#991B1B', icon: AlertCircle, iconColor: '#FCA5A5' },
    info: { bg: '#1E3A8A', icon: Info, iconColor: '#93C5FD' },
  };
  const cfg = toast ? styleMap[toast.type] || styleMap.info : null;
  const IconComp = cfg?.icon;

  return (
    <ToastContext.Provider value={toastApi}>
      {children}
      {toast && cfg && (
        <Animated.View
          style={[
            styles.wrapper,
            { top: Math.max(insets.top, 12) + 8, transform: [{ translateY }], opacity },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.toast, { backgroundColor: cfg.bg }]}>
            <IconComp size={20} color={cfg.iconColor} />
            <Text style={styles.text} numberOfLines={3}>
              {toast.message}
            </Text>
            <TouchableOpacity onPress={hideToast} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={18} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    ...SHADOWS.lg,
  },
  text: {
    flex: 1,
    color: COLORS.white,
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
});
