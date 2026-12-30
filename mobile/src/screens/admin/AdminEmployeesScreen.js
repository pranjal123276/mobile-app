import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { Search, X, ChevronRight, Users, CheckCircle2, XCircle } from 'lucide-react-native';
import { employeeService } from '../../services/employeeService';
import { useToast } from '../../context/ToastContext';
import {
  Avatar,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  ScreenHeader,
  StatusBadge,
} from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS } from '../../constants/theme';
import { DEPARTMENTS, EMPLOYEE_STATUS_OPTIONS } from '../../constants/options';
import { getApiErrorMessage } from '../../utils/formatters';

const AdminEmployeesScreen = ({ navigation, route }) => {
  const toast = useToast();
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState(route?.params?.initialStatus || 'All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (route?.params?.initialStatus) {
      setStatus(route.params.initialStatus);
    }
  }, [route?.params?.initialStatus]);

  const fetchEmployees = useCallback(
    async (opts = {}) => {
      const q = opts.search !== undefined ? opts.search : search;
      const d = opts.department !== undefined ? opts.department : department;
      const s = opts.status !== undefined ? opts.status : status;
      if (opts.showSpinner) setLoading(true);
      setError('');
      try {
        const res = await employeeService.getAll({
          search: q.trim() || undefined,
          department: d !== 'All' ? d : undefined,
          status: s !== 'All' ? s : undefined,
        });
        if (res?.success) {
          setEmployees(res.data.employees || []);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to load employees.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, department, status]
  );

  useFocusEffect(
    useCallback(() => {
      fetchEmployees({ showSpinner: false });
    }, [fetchEmployees])
  );

  const handleQuickAction = async (id, action) => {
    try {
      const res = await employeeService.approveOrReject(id, action);
      toast.success(res?.message || 'Updated successfully!');
      fetchEmployees();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed.'));
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Employees"
        subtitle={`${employees.length} team member(s)`}
        variant="gradient"
      />

      <View style={styles.filterSection}>
        {/* Search Input */}
        <View style={styles.searchBar}>
          <Search size={18} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              fetchEmployees({ search: v });
            }}
            placeholder="Search by name, ID, email..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setSearch('');
                fetchEmployees({ search: '' });
              }}
            >
              <X size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Status Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
          <View style={styles.chipRow}>
            {EMPLOYEE_STATUS_OPTIONS.map((opt) => {
              const active = opt === status;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => {
                    setStatus(opt);
                    fetchEmployees({ status: opt });
                  }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Department Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
          <View style={styles.chipRow}>
            {['All', ...DEPARTMENTS].map((dept) => {
              const active = dept === department;
              return (
                <TouchableOpacity
                  key={dept}
                  style={[styles.deptChip, active && styles.deptChipActive]}
                  onPress={() => {
                    setDepartment(dept);
                    fetchEmployees({ department: dept });
                  }}
                >
                  <Text style={[styles.deptChipText, active && styles.deptChipTextActive]}>{dept}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {loading && employees.length === 0 ? (
        <LoadingView message="Loading directory..." />
      ) : (
        <FlatList
          data={employees}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchEmployees();
              }}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={<ErrorBanner message={error} onRetry={() => fetchEmployees({ showSpinner: true })} />}
          ListEmptyComponent={
            <Card>
              <EmptyState
                icon={Users}
                title="No Employees Found"
                message="Try adjusting your search or filter criteria."
              />
            </Card>
          }
          renderItem={({ item }) => (
            <Card
              style={styles.empCard}
              onPress={() => navigation.navigate('AdminEmployeeDetail', { employeeId: item._id })}
            >
              <View style={styles.empRow}>
                <Avatar name={item.name} size={46} />
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.empName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <StatusBadge status={item.status} />
                  </View>
                  <Text style={styles.empRole} numberOfLines={1}>
                    {item.designation} • {item.department}
                  </Text>
                  <Text style={styles.empSub} numberOfLines={1}>
                    {item.employeeId} • {item.email}
                  </Text>
                </View>
                <ChevronRight size={18} color={COLORS.textMuted} />
              </View>

              {item.status === 'Pending' && (
                <View style={styles.pendingActions}>
                  <TouchableOpacity
                    style={[styles.pBtn, { backgroundColor: COLORS.successSoft }]}
                    onPress={() => handleQuickAction(item._id, 'approve')}
                  >
                    <CheckCircle2 size={15} color={COLORS.successDark} />
                    <Text style={[styles.pBtnText, { color: COLORS.successDark }]}>Approve</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.pBtn, { backgroundColor: COLORS.dangerSoft }]}
                    onPress={() => handleQuickAction(item._id, 'reject')}
                  >
                    <XCircle size={15} color={COLORS.dangerDark} />
                    <Text style={[styles.pBtnText, { color: COLORS.dangerDark }]}>Reject</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Card>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filterSection: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: FONT_SIZES.base, color: COLORS.text },
  chipRow: { flexDirection: 'row', gap: 7 },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
  },
  chipActive: { backgroundColor: COLORS.primary },
  chipText: { fontSize: FONT_SIZES.xs + 0.5, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  deptChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  deptChipActive: { backgroundColor: COLORS.indigoSoft, borderColor: COLORS.indigo },
  deptChipText: { fontSize: FONT_SIZES.xs, fontWeight: '600', color: COLORS.textSecondary },
  deptChipTextActive: { color: COLORS.indigo, fontWeight: '700' },
  listContent: { padding: 16, paddingBottom: 30 },
  empCard: { marginBottom: 10, padding: 14 },
  empRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  empName: { flex: 1, fontSize: FONT_SIZES.base + 0.5, fontWeight: '800', color: COLORS.text },
  empRole: { fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 2, fontWeight: '600' },
  empSub: { fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  pendingActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  pBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  pBtnText: { fontSize: FONT_SIZES.sm, fontWeight: '700' },
});

export default AdminEmployeesScreen;
