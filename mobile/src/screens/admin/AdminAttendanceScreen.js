import React, { useCallback, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Calendar, MapPin, ClipboardList } from 'lucide-react-native';
import { attendanceService } from '../../services/attendanceService';
import {
  Avatar,
  Card,
  DatePickerField,
  EmptyState,
  ErrorBanner,
  LoadingView,
  ScreenHeader,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS } from '../../constants/theme';
import { ATTENDANCE_STATUS_OPTIONS, DEPARTMENTS } from '../../constants/options';
import { formatDate, formatHours, formatTime, getApiErrorMessage, toDateKey } from '../../utils/formatters';

const AdminAttendanceScreen = () => {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, late: 0, halfDay: 0, totalHours: 0 });
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const [useAllDates, setUseAllDates] = useState(false);
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchRecords = useCallback(
    async (opts = {}) => {
      const dateVal = opts.date !== undefined ? opts.date : selectedDate;
      const allDates = opts.allDates !== undefined ? opts.allDates : useAllDates;
      const dept = opts.department !== undefined ? opts.department : department;
      const st = opts.status !== undefined ? opts.status : status;

      if (opts.showSpinner) setLoading(true);
      setError('');
      try {
        const res = await attendanceService.getAllAttendance({
          date: allDates ? undefined : dateVal,
          department: dept !== 'All' ? dept : undefined,
          status: st !== 'All' ? st : undefined,
        });
        if (res?.success) {
          setRecords(res.data.records || []);
          setSummary(res.data.summary || {});
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to fetch attendance report.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedDate, useAllDates, department, status]
  );

  useFocusEffect(
    useCallback(() => {
      fetchRecords({ showSpinner: false });
    }, [fetchRecords])
  );

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Attendance Reports"
        subtitle={useAllDates ? 'Showing all dates' : `Date: ${formatDate(selectedDate)}`}
        variant="gradient"
      />

      <View style={styles.filterPanel}>
        <View style={styles.dateRow}>
          <View style={{ flex: 1 }}>
            <DatePickerField
              value={selectedDate}
              onSelect={(d) => {
                setSelectedDate(d);
                setUseAllDates(false);
                fetchRecords({ date: d, allDates: false });
              }}
            />
          </View>
          <TouchableOpacity
            style={[styles.allDatesBtn, useAllDates && styles.allDatesBtnActive]}
            onPress={() => {
              const next = !useAllDates;
              setUseAllDates(next);
              fetchRecords({ allDates: next });
            }}
          >
            <Calendar size={15} color={useAllDates ? COLORS.white : COLORS.primary} />
            <Text style={[styles.allDatesText, useAllDates && { color: COLORS.white }]}>All Dates</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: -4 }}>
          <View style={styles.chipRow}>
            {ATTENDANCE_STATUS_OPTIONS.map((opt) => {
              const active = opt === status;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => {
                    setStatus(opt);
                    fetchRecords({ status: opt });
                  }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          <View style={styles.chipRow}>
            {['All', ...DEPARTMENTS].map((d) => {
              const active = d === department;
              return (
                <TouchableOpacity
                  key={d}
                  style={[styles.deptChip, active && styles.deptChipActive]}
                  onPress={() => {
                    setDepartment(d);
                    fetchRecords({ department: d });
                  }}
                >
                  <Text style={[styles.deptChipText, active && styles.deptChipTextActive]}>{d}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Summary Strip */}
      <View style={styles.summaryStrip}>
        {[
          { label: 'Records', val: summary.total ?? 0, color: COLORS.text },
          { label: 'Present', val: summary.present ?? 0, color: COLORS.successDark },
          { label: 'Late', val: summary.late ?? 0, color: COLORS.warningDark },
          { label: 'Hours', val: `${Number(summary.totalHours || 0).toFixed(1)}h`, color: COLORS.primary },
        ].map((s) => (
          <View key={s.label} style={styles.sumItem}>
            <Text style={[styles.sumVal, { color: s.color }]}>{s.val}</Text>
            <Text style={styles.sumLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {loading && records.length === 0 ? (
        <LoadingView message="Loading attendance logs..." />
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchRecords();
              }}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={<ErrorBanner message={error} onRetry={() => fetchRecords({ showSpinner: true })} />}
          ListEmptyComponent={
            <Card>
              <EmptyState
                icon={ClipboardList}
                title="No Attendance Records"
                message="No check-ins match your selected date, status, or department filters."
              />
            </Card>
          }
          renderItem={({ item }) => (
            <Card style={styles.recCard}>
              <View style={styles.recTop}>
                <Avatar name={item.employeeId?.name} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.empName} numberOfLines={1}>
                    {item.employeeId?.name || 'Employee'}
                  </Text>
                  <Text style={styles.empDept} numberOfLines={1}>
                    {item.employeeId?.employeeId} • {item.employeeId?.department}
                  </Text>
                </View>
                <StatusBadge status={item.status} />
              </View>

              <View style={styles.timeGrid}>
                <View style={styles.timeCol}>
                  <Text style={styles.timeLabel}>Date</Text>
                  <Text style={styles.timeVal}>{formatDate(item.date, { month: 'short', day: 'numeric' })}</Text>
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.timeLabel}>In</Text>
                  <Text style={styles.timeVal}>{formatTime(item.checkIn)}</Text>
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.timeLabel}>Out</Text>
                  <Text style={styles.timeVal}>{formatTime(item.checkOut)}</Text>
                </View>
                <View style={[styles.timeCol, { alignItems: 'flex-end' }]}>
                  <Text style={styles.timeLabel}>Total</Text>
                  <Text style={[styles.timeVal, { color: COLORS.primary }]}>
                    {formatHours(item.workingHours)}
                  </Text>
                </View>
              </View>

              {item.location?.checkIn?.address ? (
                <View style={styles.locRow}>
                  <MapPin size={12} color={COLORS.textMuted} />
                  <Text style={styles.locText} numberOfLines={1}>
                    {item.location.checkIn.address}
                  </Text>
                </View>
              ) : null}
            </Card>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filterPanel: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  dateRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  allDatesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 48,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  allDatesBtnActive: { backgroundColor: COLORS.primary },
  allDatesText: { fontSize: FONT_SIZES.sm, fontWeight: '700', color: COLORS.primary },
  chipRow: { flexDirection: 'row', gap: 7 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: FONT_SIZES.xs + 0.5, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  deptChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  deptChipActive: { backgroundColor: COLORS.indigoSoft, borderColor: COLORS.indigo },
  deptChipText: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textSecondary },
  deptChipTextActive: { color: COLORS.indigo, fontWeight: '700' },
  summaryStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.indigoSoft,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#C7D2FE',
  },
  sumItem: { flex: 1, alignItems: 'center' },
  sumVal: { fontSize: FONT_SIZES.lg, fontWeight: '800' },
  sumLabel: { fontSize: 10.5, fontWeight: '600', color: COLORS.textSecondary },
  listContent: { padding: 16, paddingBottom: 30 },
  recCard: { marginBottom: 10, padding: 14 },
  recTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  empName: { fontSize: FONT_SIZES.base, fontWeight: '800', color: COLORS.text },
  empDept: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 1 },
  timeGrid: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  timeCol: { flex: 1 },
  timeLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase' },
  timeVal: { fontSize: FONT_SIZES.sm + 0.5, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  locText: { flex: 1, fontSize: FONT_SIZES.xs, color: COLORS.textSecondary },
});

export default AdminAttendanceScreen;
