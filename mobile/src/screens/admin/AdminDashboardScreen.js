import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import {
  Users,
  UserCheck,
  UserPlus,
  UserX,
  CalendarClock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  ChevronRight,
  Building2,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import { employeeService } from '../../services/employeeService';
import {
  Avatar,
  Card,
  ErrorBanner,
  LoadingView,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, GRADIENTS, RADIUS } from '../../constants/theme';
import { formatDate, formatDateShort, getApiErrorMessage, getGreeting } from '../../utils/formatters';

const AdminDashboardScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const toast = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const [dashRes, anaRes] = await Promise.all([
        adminService.getDashboard(),
        adminService.getAnalytics(),
      ]);
      if (dashRes?.success) setDashboard(dashRes.data);
      if (anaRes?.success) setAnalytics(anaRes.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin dashboard.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const handleQuickApprove = async (empId, action) => {
    setBusyId(empId);
    try {
      const res = await employeeService.approveOrReject(empId, action);
      toast.success(res?.message || `Registration ${action}d.`);
      await loadData(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed.'));
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !dashboard) {
    return <LoadingView message="Loading organization overview..." />;
  }

  const stats = dashboard?.stats || {};
  const deptStats = dashboard?.departmentStats || [];
  const pendingEmps = dashboard?.recentPendingEmployees || [];
  const pendingLeaves = dashboard?.recentLeaves || [];
  const weeklyTrend = analytics?.weeklyTrend || [];
  const maxTrendCount = Math.max(1, ...weeklyTrend.map((d) => Math.max(d.present, d.absent, 1)));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData(false);
            }}
            colors={[COLORS.primary]}
          />
        }
      >
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: Math.max(insets.top, 14) + 12 }]}
        >
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>{getGreeting()}, Admin</Text>
              <Text style={styles.heroName} numberOfLines={1}>
                {user?.name || 'Administrator'}
              </Text>
              <Text style={styles.heroDate}>{formatDate(new Date(), { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
              <Avatar name={user?.name} size={48} bgColor="rgba(255,255,255,0.22)" color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.rateStrip}>
            <TrendingUp size={18} color="#86EFAC" />
            <Text style={styles.rateText}>
              Today's Attendance Rate:{' '}
              <Text style={{ fontWeight: '900', color: COLORS.white }}>
                {stats.attendanceRateToday ?? 0}%
              </Text>
            </Text>
            <Text style={styles.rateCount}>
              {stats.presentToday ?? 0}/{stats.activeEmployees ?? 0} in
            </Text>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <ErrorBanner message={error} onRetry={() => loadData(true)} />

          {/* KPI Grid */}
          <View style={styles.gridRow}>
            <StatCard
              label="Total Employees"
              value={stats.totalEmployees ?? 0}
              subtext={`${stats.activeEmployees ?? 0} active`}
              icon={Users}
              color={COLORS.primary}
              bgColor={COLORS.primarySoft}
              onPress={() => navigation.navigate('Employees')}
            />
            <StatCard
              label="Pending Approval"
              value={stats.pendingRegistrations ?? 0}
              subtext="New signups"
              icon={UserPlus}
              color={COLORS.warningDark}
              bgColor={COLORS.warningSoft}
              onPress={() => navigation.navigate('Employees', { initialStatus: 'Pending' })}
            />
          </View>
          <View style={[styles.gridRow, { marginTop: 12 }]}>
            <StatCard
              label="Present Today"
              value={stats.presentToday ?? 0}
              subtext={`${stats.lateToday ?? 0} late`}
              icon={UserCheck}
              color={COLORS.success}
              bgColor={COLORS.successSoft}
              onPress={() => navigation.navigate('Attendance')}
            />
            <StatCard
              label="Absent Today"
              value={stats.absentToday ?? 0}
              subtext={`${stats.onLeaveToday ?? 0} on leave`}
              icon={UserX}
              color={COLORS.danger}
              bgColor={COLORS.dangerSoft}
              onPress={() => navigation.navigate('Attendance')}
            />
          </View>
          <View style={[styles.gridRow, { marginTop: 12 }]}>
            <StatCard
              label="Pending Leaves"
              value={stats.pendingLeaves ?? 0}
              subtext="Need review"
              icon={CalendarClock}
              color={COLORS.indigo}
              bgColor={COLORS.indigoSoft}
              onPress={() => navigation.navigate('Leaves')}
            />
            <StatCard
              label="Active Staff"
              value={stats.activeEmployees ?? 0}
              subtext={`${stats.inactiveEmployees ?? 0} inactive`}
              icon={Building2}
              color={COLORS.infoDark}
              bgColor={COLORS.infoSoft}
              onPress={() => navigation.navigate('Employees', { initialStatus: 'Active' })}
            />
          </View>

          {/* 7-Day Attendance Trend Chart */}
          {weeklyTrend.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>7-Day Attendance Trend</Text>
              <Card>
                <View style={styles.chartRow}>
                  {weeklyTrend.map((day) => {
                    const heightPct = Math.max(8, Math.round((day.present / maxTrendCount) * 100));
                    return (
                      <View key={day.date} style={styles.barCol}>
                        <Text style={styles.barValue}>{day.present}</Text>
                        <View style={styles.barTrack}>
                          <LinearGradient
                            colors={GRADIENTS.indigo}
                            style={[styles.barFill, { height: `${heightPct}%` }]}
                          />
                        </View>
                        <Text style={styles.barLabel}>{day.label}</Text>
                      </View>
                    );
                  })}
                </View>
                <View style={styles.chartLegend}>
                  <Text style={styles.chartLegendText}>
                    Monthly Hours Logged:{' '}
                    <Text style={{ color: COLORS.primary, fontWeight: '800' }}>
                      {analytics?.monthlyBreakdown?.totalWorkingHours?.toFixed(1) || 0} hrs
                    </Text>
                  </Text>
                  <Text style={styles.chartLegendText}>
                    {analytics?.monthlyBreakdown?.totalRecords || 0} logs
                  </Text>
                </View>
              </Card>
            </>
          )}

          {/* Pending Registrations Action Card */}
          {pendingEmps.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitleNoMargin}>Pending Registrations</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Employees', { initialStatus: 'Pending' })}>
                  <Text style={styles.seeAll}>View All</Text>
                </TouchableOpacity>
              </View>
              {pendingEmps.map((emp) => (
                <Card key={emp._id} style={styles.actionCard}>
                  <View style={styles.empRow}>
                    <Avatar name={emp.name} size={42} color={COLORS.warningDark} bgColor={COLORS.warningSoft} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.empName}>{emp.name}</Text>
                      <Text style={styles.empMeta}>
                        {emp.designation} • {emp.department}
                      </Text>
                      <Text style={styles.empId}>{emp.employeeId} • {emp.email}</Text>
                    </View>
                  </View>
                  <View style={styles.quickBtnRow}>
                    <TouchableOpacity
                      disabled={busyId === emp._id}
                      onPress={() => handleQuickApprove(emp._id, 'approve')}
                      style={[styles.miniBtn, { backgroundColor: COLORS.successSoft }]}
                    >
                      <CheckCircle2 size={16} color={COLORS.successDark} />
                      <Text style={[styles.miniBtnText, { color: COLORS.successDark }]}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={busyId === emp._id}
                      onPress={() => handleQuickApprove(emp._id, 'reject')}
                      style={[styles.miniBtn, { backgroundColor: COLORS.dangerSoft }]}
                    >
                      <XCircle size={16} color={COLORS.dangerDark} />
                      <Text style={[styles.miniBtnText, { color: COLORS.dangerDark }]}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))}
            </>
          )}

          {/* Department-wise Stats */}
          <Text style={styles.sectionTitle}>Department Overview</Text>
          <Card>
            {deptStats.length === 0 ? (
              <Text style={{ color: COLORS.textMuted, textAlign: 'center', paddingVertical: 12 }}>
                No department statistics available yet.
              </Text>
            ) : (
              deptStats.map((dept, idx) => {
                const pct = dept.active > 0 ? Math.round((dept.presentToday / dept.active) * 100) : 0;
                return (
                  <View key={dept.department} style={idx > 0 ? { marginTop: 14 } : null}>
                    <View style={styles.deptTop}>
                      <Text style={styles.deptName}>{dept.department}</Text>
                      <Text style={styles.deptCount}>
                        {dept.presentToday}/{dept.active} present • {dept.total} total
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${Math.min(100, pct)}%` }]} />
                    </View>
                  </View>
                );
              })
            )}
          </Card>

          {/* Pending Leaves Preview */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitleNoMargin}>Pending Leave Requests</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Leaves')} style={styles.seeAllRow}>
              <Text style={styles.seeAll}>Manage</Text>
              <ChevronRight size={15} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
          <Card padded={false}>
            {pendingLeaves.length === 0 ? (
              <Text style={{ color: COLORS.textMuted, textAlign: 'center', padding: 18 }}>
                No pending leave requests right now!
              </Text>
            ) : (
              pendingLeaves.map((leave, idx) => (
                <TouchableOpacity
                  key={leave._id}
                  style={styles.leaveRow}
                  onPress={() => navigation.navigate('Leaves')}
                >
                  <Avatar name={leave.employeeId?.name} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.empName}>{leave.employeeId?.name || 'Employee'}</Text>
                    <Text style={styles.empMeta}>
                      {leave.leaveType} • {formatDateShort(leave.startDate)} – {formatDateShort(leave.endDate)} ({leave.totalDays}d)
                    </Text>
                  </View>
                  <StatusBadge status={leave.status} />
                  {idx < pendingLeaves.length - 1 && <View style={styles.rowDivider} />}
                </TouchableOpacity>
              ))
            )}
          </Card>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 52,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { color: 'rgba(255,255,255,0.8)', fontSize: FONT_SIZES.md, fontWeight: '500' },
  heroName: { color: COLORS.white, fontSize: FONT_SIZES.xxl, fontWeight: '800', marginTop: 1 },
  heroDate: { color: 'rgba(255,255,255,0.75)', fontSize: FONT_SIZES.sm, marginTop: 2 },
  rateStrip: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  rateText: { flex: 1, color: 'rgba(255,255,255,0.9)', fontSize: FONT_SIZES.sm + 0.5, fontWeight: '600' },
  rateCount: { color: '#BFDBFE', fontSize: FONT_SIZES.sm, fontWeight: '800' },
  content: { paddingHorizontal: 16, marginTop: -32 },
  gridRow: { flexDirection: 'row', gap: 12 },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitleNoMargin: { fontSize: FONT_SIZES.lg, fontWeight: '800', color: COLORS.text },
  seeAllRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAll: { fontSize: FONT_SIZES.sm + 0.5, fontWeight: '700', color: COLORS.primary },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    paddingTop: 12,
  },
  barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barValue: { fontSize: 11, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  barTrack: {
    width: 22,
    height: 76,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 6 },
  barLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted, marginTop: 6 },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  chartLegendText: { fontSize: FONT_SIZES.xs + 0.5, color: COLORS.textSecondary, fontWeight: '600' },
  actionCard: { marginBottom: 10, padding: 14 },
  empRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  empName: { fontSize: FONT_SIZES.base, fontWeight: '800', color: COLORS.text },
  empMeta: { fontSize: FONT_SIZES.xs + 0.5, color: COLORS.textSecondary, marginTop: 1 },
  empId: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  quickBtnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  miniBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  miniBtnText: { fontSize: FONT_SIZES.sm + 0.5, fontWeight: '700' },
  deptTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  deptName: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text },
  deptCount: { fontSize: FONT_SIZES.xs + 0.5, color: COLORS.textSecondary, fontWeight: '600' },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },
  leaveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
  },
  rowDivider: {
    position: 'absolute',
    bottom: 0,
    left: 14,
    right: 14,
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
});

export default AdminDashboardScreen;
