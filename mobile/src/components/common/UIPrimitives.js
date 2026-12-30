import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';
import { getInitials, getStatusTheme } from '../../utils/formatters';

export const Card = ({ children, style, onPress, padded = true }) => {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      activeOpacity={onPress ? 0.85 : 1}
      onPress={onPress}
      style={[styles.card, padded && styles.padded, SHADOWS.sm, style]}
    >
      {children}
    </Container>
  );
};

export const StatCard = ({
  label,
  value,
  subtext,
  icon: Icon,
  color = COLORS.primary,
  bgColor = COLORS.primarySoft,
  style,
  onPress,
}) => {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      activeOpacity={onPress ? 0.85 : 1}
      onPress={onPress}
      style={[styles.statCard, SHADOWS.sm, style]}
    >
      <View style={styles.statTop}>
        <View style={[styles.statIconWrap, { backgroundColor: bgColor }]}>
          {Icon && <Icon size={18} color={color} />}
        </View>
        <Text style={styles.statValue} numberOfLines={1}>
          {value}
        </Text>
      </View>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
      {subtext ? (
        <Text style={styles.statSubtext} numberOfLines={1}>
          {subtext}
        </Text>
      ) : null}
    </Container>
  );
};

export const StatusBadge = ({ status, style }) => {
  const theme = getStatusTheme(status);
  return (
    <View style={[styles.badge, { backgroundColor: theme.bg }, style]}>
      <View style={[styles.dot, { backgroundColor: theme.dot }]} />
      <Text style={[styles.badgeText, { color: theme.text }]}>{status || 'Unknown'}</Text>
    </View>
  );
};

export const Avatar = ({ name, size = 46, color = COLORS.primary, bgColor = COLORS.primarySoft, style }) => (
  <View
    style={[
      styles.avatar,
      { width: size, height: size, borderRadius: size / 2, backgroundColor: bgColor },
      style,
    ]}
  >
    <Text style={[styles.avatarText, { fontSize: size * 0.36, color }]}>{getInitials(name)}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  padded: {
    padding: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    minWidth: 140,
  },
  statTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: FONT_SIZES.xxl - 2,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  statSubtext: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontWeight: '800',
  },
});
