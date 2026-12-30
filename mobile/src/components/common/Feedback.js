import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { COLORS, FONT_SIZES, RADIUS } from '../../constants/theme';
import AppButton from './AppButton';

export const LoadingView = ({ message = 'Loading...' }) => (
  <View style={styles.center}>
    <ActivityIndicator size="large" color={COLORS.primary} />
    <Text style={styles.loadingText}>{message}</Text>
  </View>
);

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  message = 'There are no records to display right now.',
  actionLabel,
  onAction,
}) => (
  <View style={styles.emptyWrap}>
    <View style={styles.emptyIcon}>
      <Icon size={32} color={COLORS.primary} />
    </View>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyMessage}>{message}</Text>
    {actionLabel && onAction && (
      <AppButton title={actionLabel} onPress={onAction} size="sm" fullWidth={false} style={{ marginTop: 14 }} />
    )}
  </View>
);

export const ErrorBanner = ({ message, onRetry }) => {
  if (!message) return null;
  return (
    <View style={styles.errorBanner}>
      <AlertCircle size={18} color={COLORS.dangerDark} />
      <Text style={styles.errorBannerText}>{message}</Text>
      {onRetry && (
        <AppButton
          title="Retry"
          onPress={onRetry}
          variant="outline"
          size="sm"
          fullWidth={false}
          style={{ borderColor: COLORS.danger, paddingVertical: 5, paddingHorizontal: 10 }}
          textStyle={{ color: COLORS.dangerDark, fontSize: 12 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: FONT_SIZES.sm + 0.5,
    color: COLORS.dangerDark,
    fontWeight: '500',
  },
});
