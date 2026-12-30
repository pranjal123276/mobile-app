import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';

const AppButton = ({
  title,
  onPress,
  variant = 'primary', // primary | secondary | outline | danger | success | ghost
  size = 'md', // sm | md | lg
  loading = false,
  disabled = false,
  icon: Icon = null,
  iconPosition = 'left',
  fullWidth = true,
  style,
  textStyle,
}) => {
  const isDisabled = disabled || loading;

  const variantStyles = {
    primary: { bg: COLORS.primary, border: COLORS.primary, text: COLORS.white, shadow: true },
    secondary: { bg: COLORS.indigoSoft, border: COLORS.indigoSoft, text: COLORS.indigo, shadow: false },
    outline: { bg: COLORS.white, border: COLORS.border, text: COLORS.text, shadow: false },
    danger: { bg: COLORS.danger, border: COLORS.danger, text: COLORS.white, shadow: true },
    success: { bg: COLORS.success, border: COLORS.success, text: COLORS.white, shadow: true },
    ghost: { bg: 'transparent', border: 'transparent', text: COLORS.primary, shadow: false },
  }[variant] || { bg: COLORS.primary, border: COLORS.primary, text: COLORS.white, shadow: true };

  const sizeStyles = {
    sm: { paddingVertical: 8, paddingHorizontal: 14, fontSize: FONT_SIZES.sm, iconSize: 15, radius: RADIUS.sm },
    md: { paddingVertical: 13, paddingHorizontal: 18, fontSize: FONT_SIZES.base, iconSize: 18, radius: RADIUS.md },
    lg: { paddingVertical: 15, paddingHorizontal: 22, fontSize: FONT_SIZES.base + 1, iconSize: 20, radius: RADIUS.lg },
  }[size];

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.base,
        {
          backgroundColor: variantStyles.bg,
          borderColor: variantStyles.border,
          paddingVertical: sizeStyles.paddingVertical,
          paddingHorizontal: sizeStyles.paddingHorizontal,
          borderRadius: sizeStyles.radius,
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        variantStyles.shadow && !isDisabled && SHADOWS.sm,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantStyles.text} />
      ) : (
        <View style={styles.content}>
          {Icon && iconPosition === 'left' && <Icon size={sizeStyles.iconSize} color={variantStyles.text} />}
          <Text style={[styles.text, { color: variantStyles.text, fontSize: sizeStyles.fontSize }, textStyle]}>
            {title}
          </Text>
          {Icon && iconPosition === 'right' && <Icon size={sizeStyles.iconSize} color={variantStyles.text} />}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

export default AppButton;
