import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { BrandLogo } from '../../components/common';
import { COLORS, GRADIENTS } from '../../constants/theme';
import { APP_INFO } from '../../constants/config';

const SplashScreen = () => {
  const scaleAnim = useRef(new Animated.Value(0.82)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, damping: 14, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 550, useNativeDriver: true }),
    ]).start();
  }, [scaleAnim, fadeAnim]);

  return (
    <LinearGradient colors={GRADIENTS.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />

      <Animated.View style={[styles.center, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <BrandLogo size={88} showLabel light />
        <Text style={styles.tagline}>People • Attendance • Leave Management</Text>
      </Animated.View>

      <View style={styles.footer}>
        <ActivityIndicator size="small" color="rgba(255,255,255,0.85)" />
        <Text style={styles.version}>Version {APP_INFO.version}</Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleOne: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -60,
    right: -70,
  },
  circleTwo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -40,
    left: -60,
  },
  center: {
    alignItems: 'center',
  },
  tagline: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13.5,
    fontWeight: '500',
    marginTop: 14,
    letterSpacing: 0.4,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    alignItems: 'center',
    gap: 10,
  },
  version: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default SplashScreen;
