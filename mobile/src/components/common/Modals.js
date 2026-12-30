import React, { useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChevronDown, ChevronLeft, ChevronRight, Calendar, Check, X } from 'lucide-react-native';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS } from '../../constants/theme';
import { MONTHS, WEEKDAYS_SHORT } from '../../constants/options';
import { formatDate, toDateKey } from '../../utils/formatters';
import AppButton from './AppButton';

export const ConfirmModal = ({
  visible,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
    <View style={styles.backdrop}>
      <View style={[styles.dialog, SHADOWS.lg]}>
        <Text style={styles.dialogTitle}>{title}</Text>
        <Text style={styles.dialogMessage}>{message}</Text>
        <View style={styles.dialogActions}>
          <AppButton
            title={cancelText}
            variant="outline"
            onPress={onCancel}
            disabled={loading}
            style={{ flex: 1 }}
          />
          <AppButton
            title={confirmText}
            variant={variant}
            onPress={onConfirm}
            loading={loading}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </View>
  </Modal>
);

export const SelectField = ({
  label,
  value,
  options,
  onSelect,
  placeholder = 'Select an option',
  error,
  required = false,
  icon: Icon,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.fieldWrap}>
      {label && (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={{ color: COLORS.danger }}> *</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
        style={[styles.selectBtn, error && { borderColor: COLORS.danger }]}
      >
        <View style={styles.selectLeft}>
          {Icon && <Icon size={18} color={COLORS.textMuted} />}
          <Text style={[styles.selectText, !value && { color: COLORS.textMuted }]}>
            {value || placeholder}
          </Text>
        </View>
        <ChevronDown size={18} color={COLORS.textMuted} />
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label || 'Select'}</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item}
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => {
                const selected = item === value;
                return (
                  <TouchableOpacity
                    style={[styles.optionRow, selected && styles.optionSelected]}
                    onPress={() => {
                      onSelect(item);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.optionText, selected && { color: COLORS.primary, fontWeight: '700' }]}>
                      {item}
                    </Text>
                    {selected && <Check size={18} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export const DatePickerField = ({ label, value, onSelect, error, required = false, minDate }) => {
  const [open, setOpen] = useState(false);
  const initial = value ? new Date(`${value}T00:00:00`) : new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const openModal = () => {
    const base = value ? new Date(`${value}T00:00:00`) : new Date();
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setOpen(true);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);

  const changeMonth = (delta) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
  };

  return (
    <View style={styles.fieldWrap}>
      {label && (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={{ color: COLORS.danger }}> *</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={openModal}
        style={[styles.selectBtn, error && { borderColor: COLORS.danger }]}
      >
        <View style={styles.selectLeft}>
          <Calendar size={18} color={COLORS.primary} />
          <Text style={[styles.selectText, !value && { color: COLORS.textMuted }]}>
            {value ? formatDate(value) : 'Select date'}
          </Text>
        </View>
        <ChevronDown size={18} color={COLORS.textMuted} />
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.calendarDialog, SHADOWS.lg]}>
            <View style={styles.calHeader}>
              <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.calNavBtn}>
                <ChevronLeft size={20} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.calTitle}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity onPress={() => changeMonth(1)} style={styles.calNavBtn}>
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

            <View style={styles.daysGrid}>
              {cells.map((day, idx) => {
                if (!day) return <View key={`empty-${idx}`} style={styles.dayCell} />;
                const key = toDateKey(new Date(viewYear, viewMonth, day));
                const isSelected = key === value;
                const isDisabled = minDate && key < minDate;

                return (
                  <TouchableOpacity
                    key={key}
                    disabled={Boolean(isDisabled)}
                    style={[
                      styles.dayCell,
                      isSelected && { backgroundColor: COLORS.primary, borderRadius: 20 },
                      isDisabled && { opacity: 0.3 },
                    ]}
                    onPress={() => {
                      onSelect(key);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.dayText, isSelected && { color: COLORS.white, fontWeight: '700' }]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ marginTop: 14, flexDirection: 'row', justifyContent: 'space-between' }}>
              <AppButton
                title="Today"
                variant="secondary"
                size="sm"
                fullWidth={false}
                onPress={() => {
                  const todayKey = toDateKey(new Date());
                  if (!minDate || todayKey >= minDate) {
                    onSelect(todayKey);
                    setOpen(false);
                  }
                }}
              />
              <AppButton title="Close" variant="outline" size="sm" fullWidth={false} onPress={() => setOpen(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 22,
  },
  dialogTitle: {
    fontSize: FONT_SIZES.lg + 1,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  dialogMessage: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginBottom: 20,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldWrap: {
    marginBottom: 14,
  },
  label: {
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  selectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    minHeight: 48,
  },
  selectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  selectText: {
    fontSize: FONT_SIZES.base,
    color: COLORS.text,
    fontWeight: '500',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: FONT_SIZES.xs + 0.5,
    marginTop: 4,
    fontWeight: '500',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sheetTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  optionSelected: {
    backgroundColor: COLORS.primarySoft,
  },
  optionText: {
    fontSize: FONT_SIZES.base,
    color: COLORS.text,
  },
  calendarDialog: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  calNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
});
