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
import {
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  MapPin,
  Edit3,
  Trash2,
  CheckCircle2,
  XCircle,
  Power,
  X,
} from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { employeeService } from '../../services/employeeService';
import { useToast } from '../../context/ToastContext';
import {
  AppButton,
  AppInput,
  Avatar,
  Card,
  ConfirmModal,
  ErrorBanner,
  LoadingView,
  ScreenHeader,
  SelectField,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';
import { DEPARTMENTS } from '../../constants/options';
import { formatDate, formatHours, formatTime, getApiErrorMessage } from '../../utils/formatters';

const AdminEmployeeDetailScreen = ({ navigation, route }) => {
  const { employeeId } = route.params;
  const toast = useToast();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', phone: '', department: '', designation: '', address: '' });

  // Delete confirm
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setError('');
    try {
      const res = await employeeService.getById(employeeId);
      if (res?.success) {
        setDetail(res.data);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load employee details.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employeeId]);

  useFocusEffect(
    useCallback(() => {
      loadDetail();
    }, [loadDetail])
  );

  const employee = detail?.employee;
  const monthly = detail?.monthlySummary || {};
  const recentAtt = detail?.recentAttendance || [];

  const openEdit = () => {
    setEditForm({
      name: employee.name || '',
      phone: employee.phone || '',
      department: employee.department || '',
      designation: employee.designation || '',
      address: employee.address || '',
    });
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    setActionBusy(true);
    try {
      await employeeService.update(employeeId, editForm);
      toast.success('Employee updated successfully!');
      setEditOpen(false);
      await loadDetail();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update employee.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleApproveReject = async (action) => {
    setActionBusy(true);
    try {
      const res = await employeeService.approveOrReject(employeeId, action);
      toast.success(res?.message || 'Status updated.');
      await loadDetail();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleStatus = async () => {
    const nextStatus = employee.status === 'Active' ? 'Inactive' : 'Active';
    setActionBusy(true);
    try {
      const res = await employeeService.updateStatus(employeeId, nextStatus);
      toast.success(res?.message || `Status changed to ${nextStatus}`);
      await loadDetail();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update status.'));
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    setActionBusy(true);
    try {
      const res = await employeeService.delete(employeeId);
      toast.success(res?.message || 'Employee deleted.');
      setDeleteOpen(false);
      navigation.goBack();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete employee.'));
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !detail) {
    return (
      <View style={styles.root}>
        <ScreenHeader title="Employee Details" showBack onBack={() => navigation.goBack()} variant="gradient" />
        <LoadingView message="Loading employee profile..." />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Employee Details"
        subtitle={employee?.employeeId || ''}
        showBack
        onBack={() => navigation.goBack()}
        variant="gradient"
        rightElement={
          employee ? (
            <TouchableOpacity onPress={openEdit} style={styles.editIconBtn}>
              <Edit3 size={18} color={COLORS.white} />
            </TouchableOpacity>
          ) : null
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDetail();
            }}
            colors={[COLORS.primary]}
          />
        }
      >
        <ErrorBanner message={error} onRetry={loadDetail} />

        {employee && (
          <>
            <Card style={styles.heroCard}>
              <Avatar name={employee.name} size={74} />
              <Text style={styles.name}>{employee.name}</Text>
              <Text style={styles.role}>
                {employee.designation} • {employee.department}
              </Text>
              <View style={styles.badgeRow}>
                <View style={styles.idPill}>
                  <Text style={styles.idText}>{employee.employeeId}</Text>
                </View>
                <StatusBadge status={employee.status} />
              </View>

              {employee.status === 'Pending' && (
                <View style={styles.approveRow}>
                  <AppButton
                    title="Approve"
                    variant="success"
                    size="sm"
                    icon={CheckCircle2}
                    loading={actionBusy}
                    onPress={() => handleApproveReject('approve')}
                    style={{ flex: 1 }}
                  />
                  <AppButton
                    title="Reject"
                    variant="danger"
                    size="sm"
                    icon={XCircle}
                    loading={actionBusy}
                    onPress={() => handleApproveReject('reject')}
                    style={{ flex: 1 }}
                  />
                </View>
              )}
            </Card>

            {/* Monthly Stats */}
            <Text style={styles.sectionTitle}>This Month's Attendance</Text>
            <View style={styles.statsRow}>
              {[
                { label: 'Present', val: monthly.present ?? 0, color: COLORS.success },
                { label: 'Late', val: monthly.late ?? 0, color: COLORS.warningDark },
                { label: 'Half Day', val: monthly.halfDay ?? 0, color: COLORS.infoDark },
                { label: 'Hours', val: `${Number(monthly.totalHours || 0).toFixed(0)}h`, color: COLORS.primary },
              ].map((s) => (
                <Card key={s.label} style={styles.miniStat}>
                  <Text style={[styles.miniStatVal, { color: s.color }]}>{s.val}</Text>
                  <Text style={styles.miniStatLabel}>{s.label}</Text>
                </Card>
              ))}
            </View>

            {/* Details */}
            <Text style={styles.sectionTitle}>Profile Information</Text>
            <Card>
              {[
                { icon: Mail, label: 'Email', val: employee.email },
                { icon: Phone, label: 'Phone', val: employee.phone },
                { icon: Building2, label: 'Department', val: employee.department },
                { icon: Briefcase, label: 'Designation', val: employee.designation },
                { icon: Calendar, label: 'Joined', val: formatDate(employee.joiningDate) },
                { icon: MapPin, label: 'Address', val: employee.address || 'Not provided' },
              ].map((row, idx, arr) => {
                const Icon = row.icon;
                return (
                  <View key={row.label}>
                    <View style={styles.infoRow}>
                      <Icon size={17} color={COLORS.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.infoLabel}>{row.label}</Text>
                        <Text style={styles.infoVal}>{row.val}</Text>
                      </View>
                    </View>
                    {idx < arr.length - 1 && <View style={styles.divider} />}
                  </View>
                );
              })}
            </Card>

            {/* Recent Attendance */}
            <Text style={styles.sectionTitle}>Recent Attendance</Text>
            <Card padded={false}>
              {recentAtt.length === 0 ? (
                <Text style={{ color: COLORS.textMuted, padding: 18, textAlign: 'center' }}>
                  No attendance records yet.
                </Text>
              ) : (
                recentAtt.slice(0, 5).map((a, idx) => (
                  <View key={a._id}>
                    <View style={styles.attRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.attDate}>{formatDate(a.date)}</Text>
                        <Text style={styles.attTimes}>
                          {formatTime(a.checkIn)} — {formatTime(a.checkOut)} ({formatHours(a.workingHours)})
                        </Text>
                      </View>
                      <StatusBadge status={a.status} />
                    </View>
                    {idx < Math.min(recentAtt.length, 5) - 1 && <View style={styles.divider} />}
                  </View>
                ))
              )}
            </Card>

            {/* Admin Management Controls */}
            <Text style={styles.sectionTitle}>Admin Actions</Text>
            <View style={{ gap: 10 }}>
              <AppButton title="Edit Employee Details" variant="secondary" icon={Edit3} onPress={openEdit} />
              {employee.status !== 'Pending' && (
                <AppButton
                  title={employee.status === 'Active' ? 'Deactivate Employee' : 'Activate Employee'}
                  variant={employee.status === 'Active' ? 'outline' : 'success'}
                  icon={Power}
                  loading={actionBusy}
                  onPress={handleToggleStatus}
                />
              )}
              <AppButton
                title="Delete Employee"
                variant="danger"
                icon={Trash2}
                onPress={() => setDeleteOpen(true)}
              />
            </View>
          </>
        )}
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <View style={[styles.sheet, SHADOWS.lg]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Edit Employee</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <AppInput
                label="Full Name"
                value={editForm.name}
                onChangeText={(v) => setEditForm((p) => ({ ...p, name: v }))}
              />
              <AppInput
                label="Phone"
                value={editForm.phone}
                keyboardType="phone-pad"
                onChangeText={(v) => setEditForm((p) => ({ ...p, phone: v }))}
              />
              <SelectField
                label="Department"
                value={editForm.department}
                options={DEPARTMENTS}
                onSelect={(v) => setEditForm((p) => ({ ...p, department: v }))}
              />
              <AppInput
                label="Designation"
                value={editForm.designation}
                onChangeText={(v) => setEditForm((p) => ({ ...p, designation: v }))}
              />
              <AppInput
                label="Address"
                value={editForm.address}
                onChangeText={(v) => setEditForm((p) => ({ ...p, address: v }))}
              />
              <AppButton title="Save Changes" onPress={handleSaveEdit} loading={actionBusy} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmModal
        visible={deleteOpen}
        title="Delete Employee?"
        message={`Are you sure you want to permanently delete ${employee?.name}? All attendance and leave records for this employee will also be removed.`}
        confirmText="Delete"
        variant="danger"
        loading={actionBusy}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 34 },
  editIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: { alignItems: 'center', paddingVertical: 22 },
  name: { fontSize: FONT_SIZES.xl + 2, fontWeight: '800', color: COLORS.text, marginTop: 12 },
  role: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, marginTop: 2, fontWeight: '500' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  idPill: {
    backgroundColor: COLORS.indigoSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  idText: { fontSize: FONT_SIZES.xs, fontWeight: '800', color: COLORS.indigo },
  approveRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 18 },
  sectionTitle: {
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 18,
    marginBottom: 8,
    marginLeft: 4,
  },
  statsRow: { flexDirection: 'row', gap: 8 },
  miniStat: { flex: 1, padding: 10, alignItems: 'center' },
  miniStatVal: { fontSize: FONT_SIZES.xl, fontWeight: '800' },
  miniStatLabel: { fontSize: 10.5, fontWeight: '600', color: COLORS.textMuted, marginTop: 2 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  infoLabel: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontWeight: '600' },
  infoVal: { fontSize: FONT_SIZES.base, color: COLORS.text, fontWeight: '600' },
  divider: { height: 1, backgroundColor: COLORS.borderLight },
  attRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  attDate: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text },
  attTimes: { fontSize: FONT_SIZES.xs + 0.5, color: COLORS.textMuted, marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: COLORS.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    padding: 20,
    maxHeight: '88%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: FONT_SIZES.xl, fontWeight: '800', color: COLORS.text },
});

export default AdminEmployeeDetailScreen;
