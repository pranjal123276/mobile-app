import React, { useCallback, useState } from 'react';
import {
  FlatList,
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
import { CalendarDays, CheckCircle2, XCircle, MessageSquare, X } from 'lucide-react-native';
import { leaveService } from '../../services/leaveService';
import { useToast } from '../../context/ToastContext';
import {
  AppButton,
  AppInput,
  Avatar,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  ScreenHeader,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';
import { LEAVE_STATUS_OPTIONS, LEAVE_TYPE_META } from '../../constants/options';
import { formatDateShort, getApiErrorMessage } from '../../utils/formatters';

const AdminLeavesScreen = () => {
  const toast = useToast();
  const [leaves, setLeaves] = useState([]);
  const [counts, setCounts] = useState({ all: 0, pending: 0, approved: 0, rejected: 0 });
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Review Modal (for adding optional comment or required rejection reason)
  const [reviewTarget, setReviewTarget] = useState(null); // { leave, action: 'approve' | 'reject' }
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLeaves = useCallback(
    async (st = filterStatus, showSpinner = false) => {
      if (showSpinner) setLoading(true);
      setError('');
      try {
        const res = await leaveService.getAllLeaves({ status: st });
        if (res?.success) {
          setLeaves(res.data.leaves || []);
          setCounts(res.data.counts || {});
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Unable to load leave requests.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [filterStatus]
  );

  useFocusEffect(
    useCallback(() => {
      fetchLeaves(filterStatus, false);
    }, [fetchLeaves, filterStatus])
  );

  const handleConfirmReview = async () => {
    if (!reviewTarget) return;
    const { leave, action } = reviewTarget;

    if (action === 'reject' && !comment.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }

    setSubmitting(true);
    try {
      const res =
        action === 'approve'
          ? await leaveService.approve(leave._id, comment.trim())
          : await leaveService.reject(leave._id, comment.trim());
      toast.success(res?.message || `Leave ${action}d successfully!`);
      setReviewTarget(null);
      setComment('');
      await fetchLeaves(filterStatus, false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Leave Requests"
        subtitle={`${counts.pending ?? 0} pending review`}
        variant="gradient"
      />

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chipRow}>
            {LEAVE_STATUS_OPTIONS.map((opt) => {
              const active = opt === filterStatus;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => {
                    setFilterStatus(opt);
                    fetchLeaves(opt, false);
                  }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {opt} ({counts[opt.toLowerCase()] ?? 0})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {loading && leaves.length === 0 ? (
        <LoadingView message="Loading leave requests..." />
      ) : (
        <FlatList
          data={leaves}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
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
          ListHeaderComponent={<ErrorBanner message={error} onRetry={() => fetchLeaves(filterStatus, true)} />}
          ListEmptyComponent={
            <Card>
              <EmptyState
                icon={CalendarDays}
                title="No Leave Requests"
                message="There are no employee leave applications matching this status."
              />
            </Card>
          }
          renderItem={({ item }) => {
            const meta = LEAVE_TYPE_META[item.leaveType] || { color: COLORS.primary, bg: COLORS.primarySoft };
            const empBalance = item.employeeId?.leaveBalance?.[meta.key];
            return (
              <Card style={styles.card}>
                <View style={styles.empTop}>
                  <Avatar name={item.employeeId?.name} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.empName} numberOfLines={1}>
                      {item.employeeId?.name || 'Employee'}
                    </Text>
                    <Text style={styles.empMeta} numberOfLines={1}>
                      {item.employeeId?.employeeId} • {item.employeeId?.department}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </View>

                <View style={styles.metaRow}>
                  <View style={[styles.typePill, { backgroundColor: meta.bg }]}>
                    <Text style={[styles.typeText, { color: meta.color }]}>{item.leaveType}</Text>
                  </View>
                  <Text style={styles.dates}>
                    {formatDateShort(item.startDate)} — {formatDateShort(item.endDate)} ({item.totalDays}d)
                  </Text>
                </View>

                {empBalance !== undefined && item.leaveType !== 'Unpaid Leave' && (
                  <Text style={styles.balanceHint}>
                    Current {item.leaveType} balance: {empBalance} day(s)
                  </Text>
                )}

                <Text style={styles.reason}>{item.reason}</Text>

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
                        { color: item.status === 'Rejected' ? COLORS.dangerDark : COLORS.successDark },
                      ]}
                    >
                      {item.adminComment}
                    </Text>
                  </View>
                ) : null}

                {item.status === 'Pending' && (
                  <View style={styles.actionRow}>
                    <AppButton
                      title="Approve"
                      variant="success"
                      size="sm"
                      icon={CheckCircle2}
                      onPress={() => {
                        setComment('');
                        setReviewTarget({ leave: item, action: 'approve' });
                      }}
                      style={{ flex: 1 }}
                    />
                    <AppButton
                      title="Reject"
                      variant="danger"
                      size="sm"
                      icon={XCircle}
                      onPress={() => {
                        setComment('');
                        setReviewTarget({ leave: item, action: 'reject' });
                      }}
                      style={{ flex: 1 }}
                    />
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {/* Review Comment Modal */}
      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <View style={[styles.dialog, SHADOWS.lg]}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>
                {reviewTarget?.action === 'approve' ? 'Approve Leave' : 'Reject Leave'}
              </Text>
              <TouchableOpacity onPress={() => setReviewTarget(null)}>
                <X size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            {reviewTarget && (
              <>
                <Text style={styles.dialogDesc}>
                  {reviewTarget.action === 'approve'
                    ? `Approving ${reviewTarget.leave.totalDays} day(s) of ${reviewTarget.leave.leaveType} for ${reviewTarget.leave.employeeId?.name} will automatically deduct their leave balance.`
                    : `Provide a reason for rejecting ${reviewTarget.leave.employeeId?.name}'s leave request.`}
                </Text>
                <AppInput
                  label={reviewTarget.action === 'approve' ? 'Admin Note (Optional)' : 'Rejection Reason'}
                  value={comment}
                  onChangeText={setComment}
                  placeholder={
                    reviewTarget.action === 'approve'
                      ? 'e.g. Approved, have a good break!'
                      : 'e.g. Critical project deadline during these dates'
                  }
                  multiline
                  numberOfLines={3}
                  required={reviewTarget.action === 'reject'}
                />
                <View style={styles.dialogActions}>
                  <AppButton
                    title="Cancel"
                    variant="outline"
                    onPress={() => setReviewTarget(null)}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    title={reviewTarget.action === 'approve' ? 'Confirm Approve' : 'Confirm Reject'}
                    variant={reviewTarget.action === 'approve' ? 'success' : 'danger'}
                    loading={submitting}
                    onPress={handleConfirmReview}
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filterBar: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  listContent: { padding: 16, paddingBottom: 30 },
  card: { marginBottom: 12, padding: 15 },
  empTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  empName: { fontSize: FONT_SIZES.base, fontWeight: '800', color: COLORS.text },
  empMeta: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  typePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.sm },
  typeText: { fontSize: FONT_SIZES.xs + 0.5, fontWeight: '800' },
  dates: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.text },
  balanceHint: { fontSize: FONT_SIZES.xs, color: COLORS.indigo, fontWeight: '600', marginBottom: 6 },
  reason: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, lineHeight: 20, marginBottom: 8 },
  commentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 9,
    borderRadius: RADIUS.sm,
    marginBottom: 8,
  },
  commentText: { flex: 1, fontSize: FONT_SIZES.xs + 0.5, fontWeight: '600' },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dialogTitle: { fontSize: FONT_SIZES.lg + 1, fontWeight: '800', color: COLORS.text },
  dialogDesc: {
    fontSize: FONT_SIZES.sm + 0.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  dialogActions: { flexDirection: 'row', gap: 10 },
});

export default AdminLeavesScreen;
