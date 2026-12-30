import React, { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Plus, CalendarDays, X, MessageSquare } from 'lucide-react-native';
import { leaveService } from '../../services/leaveService';
import { useToast } from '../../context/ToastContext';
import {
  calculateDaysInclusive,
  formatDateShort,
  getApiErrorMessage,
  toDateKey,
} from '../../utils/formatters';
import {
  AppButton,
  AppInput,
  Card,
  DatePickerField,
  EmptyState,
  ErrorBanner,
  LoadingView,
  ScreenHeader,
  SelectField,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';
import { LEAVE_STATUS_OPTIONS, LEAVE_TYPES, LEAVE_TYPE_META } from '../../constants/options';

const EmployeeLeaveScreen = () => {
  const toast = useToast();
  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState({});
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Apply modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState(toDateKey(new Date()));
  const [endDate, setEndDate] = useState(toDateKey(new Date()));
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = useCallback(async (status = filterStatus, showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await leaveService.getMyLeaves({ status });
      if (res?.success) {
        setLeaves(res.data.leaves || []);
        setBalance(res.data.leaveBalance || {});
        setCounts(res.data.counts || {});
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load leave records.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterStatus]);

  useFocusEffect(
    useCallback(() => {
      fetchLeaves(filterStatus, false);
    }, [fetchLeaves, filterStatus])
  );

  const handleFilterChange = (status) => {
    setFilterStatus(status);
    fetchLeaves(status, false);
  };

  const requestedDays = calculateDaysInclusive(startDate, endDate);

  const handleApplyLeave = async () => {
    if (!leaveType) {
      toast.error('Select a leave type.');
      return;
    }
    if (requestedDays <= 0) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }
    if (reason.trim().length < 5) {
      toast.error('Please enter a reason (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await leaveService.apply({
        leaveType,
        startDate,
        endDate,
        reason: reason.trim(),
      });
      toast.success(res?.message || 'Leave application submitted!');
      setModalOpen(false);
      setReason('');
      await fetchLeaves(filterStatus, false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to submit leave application.'));
    } finally {
      setSubmitting(false);
    }
  };

  const balanceCards = LEAVE_TYPES.filter((t) => t !== 'Unpaid Leave').map((type) => {
    const meta = LEAVE_TYPE_META[type];
    return { type, short: meta.short, count: balance?.[meta.key] ?? 0, color: meta.color, bg: meta.bg };
  });

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Leave Management"
        subtitle="Track balances & apply for time off"
        variant="gradient"
        rightElement={
          <TouchableOpacity onPress={() => setModalOpen(true)} style={styles.addBtn}>
            <Plus size={20} color={COLORS.navy} />
          </TouchableOpacity>
        }
      />

      {loading && leaves.length === 0 ? (
        <LoadingView message="Loading leave history..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchLeaves(filterStatus, false);
              }}
              colors={[COLORS.primary]}
            />
          }
        >
          <ErrorBanner message={error} onRetry={() => fetchLeaves(filterStatus, true)} />

          {/* Balance Strip */}
          <Text style={styles.sectionTitle}>Available Leave Balance</Text>
          <View style={styles.balanceRow}>
            {balanceCards.map((item) => (
              <Card key={item.type} style={[styles.balCard, { borderTopWidth: 3, borderTopColor: item.color }]}>
                <Text style={[styles.balCount, { color: item.color }]}>{item.count}</Text>
                <Text style={styles.balShort}>{item.short}</Text>
                <Text style={styles.balName} numberOfLines={1}>
                  {item.type.replace(' Leave', '')}
                </Text>
              </Card>
            ))}
          </View>

          <AppButton
            title="Apply for Leave"
            icon={Plus}
            onPress={() => setModalOpen(true)}
            style={{ marginBottom: 18 }}
          />

          {/* Status Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            <View style={styles.chipRow}>
              {LEAVE_STATUS_OPTIONS.map((status) => {
                const active = status === filterStatus;
                const countKey = status.toLowerCase();
                return (
                  <TouchableOpacity
                    key={status}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => handleFilterChange(status)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {status} ({counts[countKey] ?? 0})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Leave Applications History */}
          {leaves.length === 0 ? (
            <Card>
              <EmptyState
                icon={CalendarDays}
                title="No Leave Applications"
                message="You don't have any leave requests matching this filter."
                actionLabel="Apply Now"
                onAction={() => setModalOpen(true)}
              />
            </Card>
          ) : (
            leaves.map((item) => {
              const meta = LEAVE_TYPE_META[item.leaveType] || { color: COLORS.primary, bg: COLORS.primarySoft };
              return (
                <Card key={item._id} style={styles.leaveCard}>
                  <View style={styles.leaveTop}>
                    <View style={[styles.typePill, { backgroundColor: meta.bg }]}>
                      <Text style={[styles.typePillText, { color: meta.color }]}>{item.leaveType}</Text>
                    </View>
                    <StatusBadge status={item.status} />
                  </View>

                  <View style={styles.dateRow}>
                    <CalendarDays size={15} color={COLORS.textSecondary} />
                    <Text style={styles.dateRange}>
                      {formatDateShort(item.startDate)} — {formatDateShort(item.endDate)}
                    </Text>
                    <View style={styles.daysBadge}>
                      <Text style={styles.daysText}>
                        {item.totalDays} day{item.totalDays > 1 ? 's' : ''}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.reasonText}>{item.reason}</Text>

                  {item.adminComment ? (
                    <View
                      style={[
                        styles.commentBox,
                        {
                          backgroundColor:
                            item.status === 'Rejected' ? COLORS.dangerSoft : COLORS.successSoft,
                        },
                      ]}
                    >
                      <MessageSquare
                        size={13}
                        color={item.status === 'Rejected' ? COLORS.dangerDark : COLORS.successDark}
                      />
                      <Text
                        style={[
                          styles.commentText,
                          {
                            color:
                              item.status === 'Rejected' ? COLORS.dangerDark : COLORS.successDark,
                          },
                        ]}
                      >
                        Admin: {item.adminComment}
                      </Text>
                    </View>
                  ) : null}

                  <Text style={styles.appliedText}>
                    Applied on {formatDateShort(item.appliedAt || item.createdAt)}
                  </Text>
                </Card>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Apply Leave Modal */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <View style={[styles.sheet, SHADOWS.lg]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Apply for Leave</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <SelectField
                label="Leave Type"
                value={leaveType}
                options={LEAVE_TYPES}
                onSelect={setLeaveType}
                required
              />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <DatePickerField
                    label="Start Date"
                    value={startDate}
                    onSelect={(d) => {
                      setStartDate(d);
                      if (endDate < d) setEndDate(d);
                    }}
                    required
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <DatePickerField
                    label="End Date"
                    value={endDate}
                    minDate={startDate}
                    onSelect={setEndDate}
                    required
                  />
                </View>
              </View>

              <View style={styles.durationBanner}>
                <Text style={styles.durationLabel}>Total Leave Duration</Text>
                <Text style={styles.durationVal}>
                  {requestedDays} Day{requestedDays !== 1 ? 's' : ''}
                </Text>
              </View>

              <AppInput
                label="Reason"
                value={reason}
                onChangeText={setReason}
                placeholder="Briefly describe the reason for leave..."
                multiline
                numberOfLines={3}
                required
              />

              <AppButton
                title="Submit Leave Request"
                onPress={handleApplyLeave}
                loading={submitting}
                size="lg"
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 30 },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  balanceRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  balCard: {
    flex: 1,
    padding: 10,
    alignItems: 'center',
  },
  balCount: {
    fontSize: FONT_SIZES.xxl - 2,
    fontWeight: '900',
  },
  balShort: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    marginTop: 1,
  },
  balName: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  leaveCard: { marginBottom: 12, padding: 15 },
  leaveTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  typePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  typePillText: { fontSize: FONT_SIZES.xs + 0.5, fontWeight: '800' },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 8,
  },
  dateRange: { fontSize: FONT_SIZES.base, fontWeight: '700', color: COLORS.text },
  daysBadge: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    marginLeft: 'auto',
  },
  daysText: { fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.textSecondary },
  reasonText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 9,
    borderRadius: RADIUS.sm,
    marginBottom: 8,
  },
  commentText: { flex: 1, fontSize: FONT_SIZES.xs + 0.5, fontWeight: '600' },
  appliedText: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: '500' },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    padding: 20,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: FONT_SIZES.xl, fontWeight: '800', color: COLORS.text },
  twoCol: { flexDirection: 'row', gap: 10 },
  durationBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.indigoSoft,
    padding: 12,
    borderRadius: RADIUS.md,
    marginBottom: 14,
  },
  durationLabel: { fontSize: FONT_SIZES.sm + 0.5, fontWeight: '600', color: COLORS.navy },
  durationVal: { fontSize: FONT_SIZES.base, fontWeight: '800', color: COLORS.indigo },
});

export default EmployeeLeaveScreen;
