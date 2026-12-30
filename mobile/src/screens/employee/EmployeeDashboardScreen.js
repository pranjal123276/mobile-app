import React, { useCallback, useEffect, useState } from 'react';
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
  LogIn,
  LogOut,
  Clock,
  CalendarCheck,
  CalendarX,
  AlertTriangle,
  CalendarDays,
  FileClock,
  MapPin,
  ChevronRight,
  User as UserIcon,
  CalendarPlus,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { attendanceService } from '../../services/attendanceService';
import { captureCurrentLocation } from '../../utils/location';
import { sendLocalNotification } from '../../utils/notifications';
import {
  formatDate,
  formatHours,
  formatTime,
  getApiErrorMessage,
  getGreeting,
} from '../../utils/formatters';
import {
  Avatar,
  Card,
  ErrorBanner,
  LoadingView,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, GRADIENTS, RADIUS, SHADOWS } from '../../constants/theme';
import { MONTHS } from '../../constants/options';

const EmployeeDashboardScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [liveTime, setLiveTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setLiveTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboard = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await attendanceService.getSummary();
      if (res?.success) {
        setData(res.data);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDashboard(false);
      refreshUser();
    }, [fetchDashboard, refreshUser])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboard(false);
    refreshUser();
  };

  const todayAttendance = data?.todayAttendance;
  const summary = data?.summary || {};
  const recentActivity = data?.recentActivity || [];

  const isCheckedIn = Boolean(todayAttendance?.checkIn);
  const isCheckedOut = Boolean(todayAttendance?.checkOut);

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const loc = await captureCurrentLocation();
      const res = await attendanceService.checkIn({
        latitude: loc.latitude,
        longitude: loc.longitude,
        address: loc.address,
      });
      toast.success(res?.message || 'Checked in successfully!');
      sendLocalNotification('Attendance Marked', `Checked in at ${formatTime(new Date())}`);
      await fetchDashboard(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Check-in failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const loc = await captureCurrentLocation();
      const res = await attendanceService.checkOut({
        latitude: loc.latitude,
        longitude: loc.longitude,
        address: loc.address,
      });
      toast.success(res?.message || 'Checked out successfully!');
      sendLocalNotification('Checked Out', res?.message || 'Have a great evening!');
      await fetchDashboard(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Check-out failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && !data) {
    return <LoadingView message="Loading your workspace..." />;
  }

  const currentMonthLabel = data?.month ? `${MONTHS[data.month - 1]} ${data.year}` : '';

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
      >
        {/* Gradient Welcome Header */}
        <LinearGradient
          colors={GRADIENTS.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { paddingTop: Math.max(insets.top, 14) + 12 }]}
        >
          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>{getGreeting()},</Text>
              <Text style={styles.heroName} numberOfLines={1}>
                {user?.name || 'Employee'}
              </Text>
              <Text style={styles.heroMeta}>
                {user?.designation} • {user?.employeeId}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
              <Avatar name={user?.name} size={50} bgColor="rgba(255,255,255,0.22)" color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <View style={styles.datePill}>
            <CalendarDays size={14} color="rgba(255,255,255,0.9)" />
            <Text style={styles.datePillText}>
              {formatDate(liveTime, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
            <Text style={styles.timePillText}>{formatTime(liveTime)}</Text>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <ErrorBanner message={error} onRetry={() => fetchDashboard(true)} />

          {/* Today's Attendance & Check-In/Out Card */}
          <Card style={styles.attendanceCard}>
            <View style={styles.attCardTop}>
              <View>
                <Text style={styles.attCardTitle}>Today's Attendance</Text>
                <Text style={styles.attCardSub}>
                  {isCheckedOut
                    ? 'Shift completed for today'
                    : isCheckedIn
                    ? 'Currently clocked in'
                    : 'Not checked in yet'}
                </Text>
              </View>
              <StatusBadge status={todayAttendance?.status || 'Absent'} />
            </View>

            <View style={styles.punchRow}>
              <View style={styles.punchBox}>
                <Text style={styles.punchLabel}>CHECK IN</Text>
                <Text style={styles.punchTime}>{formatTime(todayAttendance?.checkIn)}</Text>
              </View>
              <View style={styles.punchDivider} />
              <View style={styles.punchBox}>
                <Text style={styles.punchLabel}>CHECK OUT</Text>
                <Text style={styles.punchTime}>{formatTime(todayAttendance?.checkOut)}</Text>
              </View>
              <View style={styles.punchDivider} />
              <View style={styles.punchBox}>
                <Text style={styles.punchLabel}>HOURS</Text>
                <Text style={[styles.punchTime, { color: COLORS.indigo }]}>
                  {formatHours(data?.todayWorkingHours)}
                </Text>
              </View>
            </View>

            {todayAttendance?.location?.checkIn?.address ? (
              <View style={styles.locationRow}>
                <MapPin size={13} color={COLORS.textMuted} />
                <Text style={styles.locationText} numberOfLines={1}>
                  {todayAttendance.location.checkIn.address}
                </Text>
              </View>
            ) : null}

            <View style={styles.punchButtons}>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={isCheckedIn || actionLoading}
                onPress={handleCheckIn}
                style={[
                  styles.punchBtn,
                  { backgroundColor: isCheckedIn ? COLORS.surfaceAlt : COLORS.success },
                  !isCheckedIn && SHADOWS.sm,
                ]}
              >
                <LogIn size={18} color={isCheckedIn ? COLORS.textMuted : COLORS.white} />
                <Text style={[styles.punchBtnText, { color: isCheckedIn ? COLORS.textMuted : COLORS.white }]}>
                  {actionLoading && !isCheckedIn ? 'Marking...' : isCheckedIn ? 'Checked In' : 'Check In'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={!isCheckedIn || isCheckedOut || actionLoading}
                onPress={handleCheckOut}
                style={[
                  styles.punchBtn,
                  {
                    backgroundColor: !isCheckedIn || isCheckedOut ? COLORS.surfaceAlt : COLORS.danger,
                  },
                  isCheckedIn && !isCheckedOut && SHADOWS.sm,
                ]}
              >
                <LogOut size={18} color={!isCheckedIn || isCheckedOut ? COLORS.textMuted : COLORS.white} />
                <Text
                  style={[
                    styles.punchBtnText,
                    { color: !isCheckedIn || isCheckedOut ? COLORS.textMuted : COLORS.white },
                  ]}
                >
                  {actionLoading && isCheckedIn ? 'Marking...' : isCheckedOut ? 'Checked Out' : 'Check Out'}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>

          {/* Monthly Attendance Summary */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Monthly Summary</Text>
            <Text style={styles.sectionSub}>{currentMonthLabel}</Text>
          </View>

          <View style={styles.statsGrid}>
            <StatCard
              label="Present Days"
              value={summary.presentDays ?? 0}
              subtext={`of ${summary.expectedWorkingDays ?? 0} work days`}
              icon={CalendarCheck}
              color={COLORS.success}
              bgColor={COLORS.successSoft}
              onPress={() => navigation.navigate('Attendance')}
            />
            <StatCard
              label="Absent Days"
              value={summary.absentDays ?? 0}
              subtext={`${summary.halfDays ?? 0} half day(s)`}
              icon={CalendarX}
              color={COLORS.danger}
              bgColor={COLORS.dangerSoft}
              onPress={() => navigation.navigate('Attendance')}
            />
          </View>
          <View style={[styles.statsGrid, { marginTop: 12 }]}>
            <StatCard
              label="Late Arrivals"
              value={summary.lateArrivals ?? 0}
              subtext="After grace time"
              icon={AlertTriangle}
              color={COLORS.warningDark}
              bgColor={COLORS.warningSoft}
            />
            <StatCard
              label="Working Hours"
              value={`${Number(summary.totalWorkingHours || 0).toFixed(1)}h`}
              subtext={`Avg ${Number(summary.averageHours || 0).toFixed(1)}h/day`}
              icon={Clock}
              color={COLORS.primary}
              bgColor={COLORS.primarySoft}
            />
          </View>
          <View style={[styles.statsGrid, { marginTop: 12 }]}>
            <StatCard
              label="Leave Balance"
              value={summary.totalRemainingLeaves ?? 0}
              subtext="Days remaining"
              icon={CalendarDays}
              color={COLORS.indigo}
              bgColor={COLORS.indigoSoft}
              onPress={() => navigation.navigate('Leave')}
            />
            <StatCard
              label="Pending Leaves"
              value={summary.pendingLeaves ?? 0}
              subtext="Awaiting review"
              icon={FileClock}
              color={COLORS.infoDark}
              bgColor={COLORS.infoSoft}
              onPress={() => navigation.navigate('Leave')}
            />
          </View>

          {/* Quick Actions */}
          <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 10 }]}>Quick Actions</Text>
          <View style={styles.quickRow}>
            {[
              { label: 'Apply Leave', icon: CalendarPlus, color: COLORS.primary, bg: COLORS.primarySoft, tab: 'Leave' },
              { label: 'Calendar', icon: CalendarDays, color: COLORS.indigo, bg: COLORS.indigoSoft, tab: 'Attendance' },
              { label: 'My Profile', icon: UserIcon, color: COLORS.successDark, bg: COLORS.successSoft, tab: 'Profile' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.quickTile, SHADOWS.sm]}
                  onPress={() => navigation.navigate(item.tab)}
                >
                  <View style={[styles.quickIcon, { backgroundColor: item.bg }]}>
                    <Icon size={20} color={item.color} />
                  </View>
                  <Text style={styles.quickLabel}>{item.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Recent Activity */}
          <View style={[styles.sectionHeader, { marginTop: 22 }]}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Attendance')} style={styles.seeAllBtn}>
              <Text style={styles.seeAllText}>See All</Text>
              <ChevronRight size={15} color={COLORS.primary} />
            </TouchableOpacity>
          </View>

          <Card padded={false}>
            {recentActivity.length === 0 ? (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textMuted, fontSize: FONT_SIZES.md }}>
                  No attendance activity recorded yet.
                </Text>
              </View>
            ) : (
              recentActivity.map((item, idx) => (
                <View key={item._id}>
                  <View style={styles.activityRow}>
                    <View style={styles.activityDateBox}>
                      <Text style={styles.activityDay}>
                        {new Date(`${item.date}T00:00:00`).getDate()}
                      </Text>
                      <Text style={styles.activityMon}>
                        {new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short' })}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.activityTimes}>
                        {formatTime(item.checkIn)} — {item.checkOut ? formatTime(item.checkOut) : 'Active'}
                      </Text>
                      <Text style={styles.activityHours}>
                        {item.workingHours ? `${formatHours(item.workingHours)} logged` : 'Currently checked in'}
                      </Text>
                    </View>
                    <StatusBadge status={item.status} />
                  </View>
                  {idx < recentActivity.length - 1 && <View style={styles.divider} />}
                </View>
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
    paddingBottom: 56,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greeting: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: FONT_SIZES.md,
    fontWeight: '500',
  },
  heroName: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xxl,
    fontWeight: '800',
    marginTop: 1,
  },
  heroMeta: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: FONT_SIZES.sm,
    marginTop: 2,
    fontWeight: '600',
  },
  datePill: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  datePillText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xs + 0.5,
    fontWeight: '600',
  },
  timePillText: {
    color: '#BFDBFE',
    fontSize: FONT_SIZES.xs + 0.5,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 16,
    marginTop: -36,
  },
  attendanceCard: {
    padding: 18,
    marginBottom: 20,
  },
  attCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  attCardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
  },
  attCardSub: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  punchRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  punchBox: {
    flex: 1,
    alignItems: 'center',
  },
  punchDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  punchLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  punchTime: {
    fontSize: FONT_SIZES.base,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 3,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  locationText: {
    flex: 1,
    fontSize: FONT_SIZES.xs + 0.5,
    color: COLORS.textSecondary,
  },
  punchButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  punchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
  },
  punchBtnText: {
    fontSize: FONT_SIZES.base,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSub: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickTile: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickLabel: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.text,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  activityDateBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityDay: {
    fontSize: FONT_SIZES.base,
    fontWeight: '800',
    color: COLORS.primary,
    lineHeight: 18,
  },
  activityMon: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.indigo,
    textTransform: 'uppercase',
  },
  activityTimes: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  activityHours: {
    fontSize: FONT_SIZES.xs + 0.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
});

export default EmployeeDashboardScreen;
