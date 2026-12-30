import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft } from 'lucide-react-native';
import { COLORS, FONT_SIZES, GRADIENTS } from '../../constants/theme';

const ScreenHeader = ({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightElement = null,
  variant = 'solid', // solid | gradient
}) => {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, 12) + 8;

  if (variant === 'gradient') {
    return (
      <LinearGradient
        colors={GRADIENTS.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.container, { paddingTop: topPad }]}
      >
        <View style={styles.row}>
          {showBack ? (
            <TouchableOpacity onPress={onBack} style={styles.backBtnDark}>
              <ArrowLeft size={20} color={COLORS.white} />
            </TouchableOpacity>
          ) : null}
          <View style={styles.textWrap}>
            <Text style={[styles.title, { color: COLORS.white }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: 'rgba(255,255,255,0.8)' }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {rightElement}
        </View>
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.container, styles.solidBorder, { paddingTop: topPad }]}>
      <View style={styles.row}>
        {showBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtnLight}>
            <ArrowLeft size={20} color={COLORS.text} />
          </TouchableOpacity>
        ) : null}
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightElement}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: COLORS.white,
  },
  solidBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtnLight: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnDark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
});

export default ScreenHeader;
