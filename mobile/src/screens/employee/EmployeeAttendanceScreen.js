import React, { useCallback, useState } from 'react';
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import {
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  MapPin,
  Clock,
  Calendar as CalendarIcon,
  X,
} from 'lucide-react-native';
import { attendanceService } from '../../services/attendanceService';
import { useToast } from '../../context/ToastContext';
import { captureCurrentLocation } from '../../utils/location';
import { sendLocalNotification } from '../../utils/notifications';
import {
  formatDate,
  formatHours,
  formatTime,
  getApiErrorMessage,
  getStatusTheme,
  toDateKey,
} from '../../utils/formatters';
import {
  AppButton,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  ScreenHeader,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';
import { MONTHS, WEEKDAYS_SHORT } from '../../constants/options';

const EmployeeAttendanceScreen = () => {
  const toast = useToast();
  const now = new Date();

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [records, setRecords] = useState([]);
  const [calendarMap, setCalendarMap] = useState({});
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);

  const fetchAttendance = useCallback(async (m = month, y = year, showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await attendanceService.getMyAttendance({ month: m, year: y });
      if (res?.success) {
        setRecords(res.data.records || []);
        setCalendarMap(res.data.calendarMap || {});
        setTodayAttendance(res.data.todayAttendance);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch attendance history.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year]);

  useFocusEffect(
    useCallback(() => {
      fetchAttendance(month, year, false);
    }, [fetchAttendance, month, year])
  );

  const changeMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
    fetchAttendance(m, y, true);
  };

  const handlePunch = async (type) => {
    setActionLoading(true);
    try {
      const loc = await captureCurrentLocation();
      const payload = { latitude: loc.latitude, longitude: loc.longitude, address: loc.address };
      const res =
        type === 'in'
          ? await attendanceService.checkIn(payload)
          : await attendanceService.checkOut(payload);
      toast.success(res?.message || (type === 'in' ? 'Checked in!' : 'Checked out!'));
      sendLocalNotification(
        type === 'in' ? 'Checked In' : 'Checked Out',
        res?.message || `Attendance updated at ${formatTime(new Date())}`
      );
      await fetchAttendance(month, year, false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to mark attendance.'));
    } finally {
      setActionLoading(false);
    }
  };

  const isCheckedIn = Boolean(todayAttendance?.checkIn);
  const isCheckedOut = Boolean(todayAttendance?.checkOut);

  // Build calendar cells
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDow = new Date(year, month - 1, 1).getDay();
  const cells = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  const todayKey = toDateKey(now);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Attendance"
        subtitle="Track daily check-ins & monthly history"
        variant="gradient"
      />

      {loading && records.length === 0 ? (
        <LoadingView message="Loading attendance records..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchAttendance(month, year, false);
              }}
              colors={[COLORS.primary]}
            />
          }
        >
          <ErrorBanner message={error} onRetry={() => fetchAttendance(month, year, true)} />

          {/* Quick Punch Bar */}
          <Card style={styles.punchCard}>
            <View style={styles.punchTop}>
              <View>
                <Text style={styles.punchTitle}>Today • {formatDate(todayKey)}</Text>
                <Text style={styles.punchMeta}>
                  {isCheckedIn ? `In: ${formatTime(todayAttendance.checkIn)}` : 'Not checked in'}
                  {isCheckedOut ? `  •  Out: ${formatTime(todayAttendance.checkOut)}` : ''}
                </Text>
              </View>
              <StatusBadge status={todayAttendance?.status || 'Absent'} />
            </View>
            <View style={styles.btnRow}>
              <AppButton
                title={isCheckedIn ? 'Checked In' : 'Check In'}
                variant={isCheckedIn ? 'outline' : 'success'}
                size="sm"
                icon={LogIn}
                disabled={isCheckedIn || actionLoading}
                loading={actionLoading && !isCheckedIn}
                onPress={() => handlePunch('in')}
                style={{ flex: 1 }}
              />
              <AppButton
                title={isCheckedOut ? 'Checked Out' : 'Check Out'}
                variant={!isCheckedIn || isCheckedOut ? 'outline' : 'danger'}
                size="sm"
                icon={LogOut}
                disabled={!isCheckedIn || isCheckedOut || actionLoading}
                loading={actionLoading && isCheckedIn}
                onPress={() => handlePunch('out')}
                style={{ flex: 1 }}
              />
            </View>
          </Card>

          {/* Monthly Calendar */}
          <Card style={styles.calendarCard}>
            <View style={styles.calHeader}>
              <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.navBtn}>
                <ChevronLeft size={20} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.calTitle}>
                {MONTHS[month - 1]} {year}
              </Text>
              <TouchableOpacity onPress={() => changeMonth(1)} style={styles.navBtn}>
                <ChevronRight size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS_SHORT.map((w) => (
                <Text key={w} style={styles.weekLabel}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((day, idx) => {
                if (!day) return <View key={`e-${idx}`} style={styles.cell} />;
                const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const entry = calendarMap[key];
                const isToday = key === todayKey;
                const theme = entry ? getStatusTheme(entry.status) : null;

                return (
                  <TouchableOpacity
                    key={key}
                    disabled={!entry}
                    onPress={() => {
                      const fullRec = records.find((r) => r.date === key);
                      if (fullRec) setSelectedRecord(fullRec);
                    }}
                    style={[
                      styles.cell,
                      entry && { backgroundColor: theme.bg, borderRadius: 10 },
                      isToday && { borderWidth: 1.8, borderColor: COLORS.primary, borderRadius: 10 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.cellText,
                        entry && { color: theme.text, fontWeight: '800' },
                        isToday && !entry && { color: COLORS.primary, fontWeight: '800' },
                      ]}
                    >
                      {day}
                    </Text>
                    {entry && <View style={[styles.cellDot, { backgroundColor: theme.dot }]} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Legend */}
            <View style={styles.legendRow}>
              {[
                { label: 'Present', color: COLORS.success },
                { label: 'Late', color: COLORS.warning },
                { label: 'Half Day', color: COLORS.info },
                { label: 'Absent', color: COLORS.danger },
              ].map((l) => (
                <View key={l.label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: l.color }]} />
                  <Text style={styles.legendText}>{l.label}</Text>
                </View>
              ))}
            </View>
          </Card>

          {/* Attendance History List */}
          <Text style={styles.sectionTitle}>
            Attendance History ({records.length})
          </Text>

          {records.length === 0 ? (
            <Card>
              <EmptyState
                icon={CalendarIcon}
                title="No Records Found"
                message={`No attendance entries were found for ${MONTHS[month - 1]} ${year}.`}
              />
            </Card>
          ) : (
            records.map((rec) => (
              <Card key={rec._id} style={styles.recordCard} onPress={() => setSelectedRecord(rec)}>
                <View style={styles.recHeader}>
                  <View>
                    <Text style={styles.recDate}>{formatDate(rec.date, { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Clock size={12} color={COLORS.textMuted} />
                      <Text style={styles.recHours}>{formatHours(rec.workingHours)}</Text>
                    </View>
                  </View>
                  <StatusBadge status={rec.status} />
                </View>

                <View style={styles.recTimes}>
                  <View style={styles.timeCol}>
                    <Text style={styles.timeLabel}>Check In</Text>
                    <Text style={styles.timeVal}>{formatTime(rec.checkIn)}</Text>
                  </View>
                  <View style={styles.timeCol}>
                    <Text style={styles.timeLabel}>Check Out</Text>
                    <Text style={styles.timeVal}>{formatTime(rec.checkOut)}</Text>
                  </View>
                  <View style={[styles.timeCol, { alignItems: 'flex-end' }]}>
                    <Text style={styles.timeLabel}>Working Hrs</Text>
                    <Text style={[styles.timeVal, { color: COLORS.primary }]}>
                      {rec.workingHours ? `${rec.workingHours.toFixed(2)}h` : '—'}
                    </Text>
                  </View>
                </View>

                {rec.location?.checkIn?.address ? (
                  <View style={styles.locRow}>
                    <MapPin size={12} color={COLORS.textMuted} />
                    <Text style={styles.locText} numberOfLines={1}>
                      {rec.location.checkIn.address}
                    </Text>
                  </View>
                ) : null}
              </Card>
            ))
          )}
        </ScrollView>
      )}

      {/* Detail Modal */}
      <Modal
        visible={Boolean(selectedRecord)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedRecord(null)}
      >
        <View style={styles.backdrop}>
          <View style={[styles.detailModal, SHADOWS.lg]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Attendance Details</Text>
              <TouchableOpacity onPress={() => setSelectedRecord(null)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            {selectedRecord && (
              <View style={{ gap: 10 }}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailVal}>{formatDate(selectedRecord.date)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <StatusBadge status={selectedRecord.status} />
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Check In</Text>
                  <Text style={styles.detailVal}>{formatTime(selectedRecord.checkIn)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Check Out</Text>
                  <Text style={styles.detailVal}>{formatTime(selectedRecord.checkOut)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Total Hours</Text>
                  <Text style={styles.detailVal}>{formatHours(selectedRecord.workingHours)}</Text>
                </View>
                {selectedRecord.location?.checkIn?.latitude != null && (
                  <View style={styles.locBox}>
                    <Text style={styles.locBoxTitle}>Check-In Location</Text>
                    <Text style={styles.locBoxText}>
                      {selectedRecord.location.checkIn.address || 'Coordinates saved'}
                    </Text>
                    <Text style={styles.locCoords}>
                      Lat: {selectedRecord.location.checkIn.latitude?.toFixed(5)}, Lng:{' '}
                      {selectedRecord.location.checkIn.longitude?.toFixed(5)}
                    </Text>
                  </View>
                )}
                {selectedRecord.notes ? (
                  <View style={styles.locBox}>
                    <Text style={styles.locBoxTitle}>Notes</Text>
                    <Text style={styles.locBoxText}>{selectedRecord.notes}</Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 30 },
  punchCard: { marginBottom: 14 },
  punchTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  punchTitle: { fontSize: FONT_SIZES.base, fontWeight: '800', color: COLORS.text },
  punchMeta: { fontSize: FONT_SIZES.xs + 0.5, color: COLORS.textSecondary, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 10 },
  calendarCard: { marginBottom: 18 },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: { fontSize: FONT_SIZES.lg, fontWeight: '800', color: COLORS.text },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { fontSize: FONT_SIZES.sm + 0.5, color: COLORS.text, fontWeight: '500' },
  cellDot: { width: 4.5, height: 4.5, borderRadius: 2.5, marginTop: 2 },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: '600' },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  recordCard: { marginBottom: 10, padding: 14 },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  recDate: { fontSize: FONT_SIZES.base, fontWeight: '800', color: COLORS.text },
  recHours: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  recTimes: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  timeCol: { flex: 1 },
  timeLabel: { fontSize: 10.5, color: COLORS.textMuted, fontWeight: '600' },
  timeVal: { fontSize: FONT_SIZES.md, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  locText: { flex: 1, fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  detailModal: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: FONT_SIZES.lg + 1, fontWeight: '800', color: COLORS.text },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  detailLabel: { fontSize: FONT_SIZES.md, color: COLORS.textSecondary, fontWeight: '600' },
  detailVal: { fontSize: FONT_SIZES.md, color: COLORS.text, fontWeight: '700' },
  locBox: {
    backgroundColor: COLORS.primarySoft,
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  locBoxTitle: { fontSize: FONT_SIZES.xs, fontWeight: '700', color: COLORS.primary },
  locBoxText: { fontSize: FONT_SIZES.sm + 0.5, color: COLORS.text, marginTop: 2, fontWeight: '600' },
  locCoords: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, marginTop: 2 },
});

export default EmployeeAttendanceScreen;
