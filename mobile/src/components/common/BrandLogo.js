import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Briefcase } from 'lucide-react-native';
import { COLORS, GRADIENTS, SHADOWS } from '../../constants/theme';

const BrandLogo = ({ size = 64, showLabel = false, light = false }) => (
  <View style={styles.wrap}>
    <LinearGradient
      colors={light ? ['#FFFFFF', '#E0E7FF'] : GRADIENTS.indigo}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size * 0.28 },
        SHADOWS.md,
      ]}
    >
      <Briefcase size={size * 0.48} color={light ? COLORS.navy : COLORS.white} strokeWidth={2.2} />
    </LinearGradient>
    {showLabel && (
      <View style={styles.labelWrap}>
        <Text style={[styles.brandName, light && { color: COLORS.white }]}>WorkPulse</Text>
        <Text style={[styles.brandSub, light && { color: 'rgba(255,255,255,0.78)' }]}>
          ENTERPRISE HRMS
        </Text>
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    alignItems: 'center',
    marginTop: 12,
  },
  brandName: {
    fontSize: 28,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.6,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.indigo,
    letterSpacing: 2.2,
    marginTop: 3,
  },
});

export default BrandLogo;
