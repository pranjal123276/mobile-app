import React, { useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import {
  Mail,
  Phone,
  Building2,
  Briefcase,
  Calendar,
  MapPin,
  Shield,
  Lock,
  Edit3,
  LogOut,
  ChevronRight,
  X,
  BadgeCheck,
  User as UserIcon,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { COLORS, FONT_SIZES, GRADIENTS, RADIUS, SHADOWS } from '../../constants/theme';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';
import { Avatar, Card, StatusBadge } from './UIPrimitives';
import AppButton from './AppButton';
import AppInput from './AppInput';
import { ConfirmModal } from './Modals';
import ScreenHeader from './ScreenHeader';

const InfoRow = ({ icon: Icon, label, value }) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <Icon size={17} color={COLORS.primary} />
    </View>
    <View style={styles.infoText}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || 'Not provided'}</Text>
    </View>
  </View>
);

const ProfileView = ({ headerTitle = 'My Profile' }) => {
  const { user, logout, refreshUser, updateUserLocal } = useAuth();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);

  // Edit Profile Modal
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Modal
  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  // Logout confirmation
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshUser();
    setRefreshing(false);
  };

  const openEditModal = () => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setAddress(user?.address || '');
    setEditOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error('Please enter a valid full name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      toast.error('Please enter a valid phone number.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      if (res?.data?.user) {
        await updateUserLocal(res.data.user);
      }
      toast.success('Profile updated successfully!');
      setEditOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      toast.error('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await authService.changePassword({ currentPassword, newPassword, confirmPassword });
      toast.success('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdOpen(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to change password.'));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={headerTitle}
        subtitle={user?.role === 'admin' ? 'Administrator Account' : 'Employee Account'}
        variant="gradient"
        rightElement={
          <TouchableOpacity onPress={openEditModal} style={styles.headerEditBtn}>
            <Edit3 size={18} color={COLORS.white} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={[COLORS.primary]} />}
      >
        {/* Profile Hero Card */}
        <Card style={styles.heroCard}>
          <LinearGradient
            colors={GRADIENTS.indigo}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatarRing}
          >
            <Avatar name={user?.name} size={76} bgColor={COLORS.white} color={COLORS.indigo} />
          </LinearGradient>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userDesignation}>
            {user?.designation} • {user?.department}
          </Text>
          <View style={styles.badgeRow}>
            <View style={styles.idPill}>
              <BadgeCheck size={14} color={COLORS.indigo} />
              <Text style={styles.idText}>{user?.employeeId || 'N/A'}</Text>
            </View>
            <StatusBadge status={user?.status || 'Active'} />
          </View>
        </Card>

        {/* Personal & Employment Info */}
        <Text style={styles.sectionTitle}>Employment Details</Text>
        <Card style={styles.infoCard}>
          <InfoRow icon={Mail} label="Email Address" value={user?.email} />
          <View style={styles.divider} />
          <InfoRow icon={Phone} label="Phone Number" value={user?.phone} />
          <View style={styles.divider} />
          <InfoRow icon={Building2} label="Department" value={user?.department} />
          <View style={styles.divider} />
          <InfoRow icon={Briefcase} label="Designation" value={user?.designation} />
          <View style={styles.divider} />
          <InfoRow icon={Calendar} label="Joining Date" value={formatDate(user?.joiningDate)} />
          <View style={styles.divider} />
          <InfoRow icon={Shield} label="Role" value={user?.role === 'admin' ? 'Administrator (HR)' : 'Employee'} />
          <View style={styles.divider} />
          <InfoRow icon={MapPin} label="Address" value={user?.address || 'Not added yet'} />
        </Card>

        {/* Leave Balance (for employees) */}
        {user?.role !== 'admin' && user?.leaveBalance && (
          <>
            <Text style={styles.sectionTitle}>Leave Balance Overview</Text>
            <Card>
              <View style={styles.balanceGrid}>
                {[
                  { label: 'Casual', val: user.leaveBalance.casual, color: COLORS.primary, bg: COLORS.primarySoft },
                  { label: 'Sick', val: user.leaveBalance.sick, color: COLORS.danger, bg: COLORS.dangerSoft },
                  { label: 'Paid', val: user.leaveBalance.paid, color: COLORS.success, bg: COLORS.successSoft },
                  { label: 'Emergency', val: user.leaveBalance.emergency, color: COLORS.warningDark, bg: COLORS.warningSoft },
                ].map((item) => (
                  <View key={item.label} style={[styles.balanceTile, { backgroundColor: item.bg }]}>
                    <Text style={[styles.balanceNum, { color: item.color }]}>{item.val ?? 0}</Text>
                    <Text style={styles.balanceLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </Card>
          </>
        )}

        {/* Settings / Actions */}
        <Text style={styles.sectionTitle}>Account Settings</Text>
        <Card padded={false}>
          <TouchableOpacity style={styles.actionRow} onPress={openEditModal}>
            <View style={[styles.actionIcon, { backgroundColor: COLORS.primarySoft }]}>
              <Edit3 size={18} color={COLORS.primary} />
            </View>
            <View style={styles.actionBody}>
              <Text style={styles.actionTitle}>Edit Profile Details</Text>
              <Text style={styles.actionSub}>Update your name, phone number & address</Text>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={() => setPwdOpen(true)}>
            <View style={[styles.actionIcon, { backgroundColor: COLORS.indigoSoft }]}>
              <Lock size={18} color={COLORS.indigo} />
            </View>
            <View style={styles.actionBody}>
              <Text style={styles.actionTitle}>Change Password</Text>
              <Text style={styles.actionSub}>Keep your account secure</Text>
            </View>
            <ChevronRight size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.actionRow} onPress={() => setLogoutOpen(true)}>
            <View style={[styles.actionIcon, { backgroundColor: COLORS.dangerSoft }]}>
              <LogOut size={18} color={COLORS.danger} />
            </View>
            <View style={styles.actionBody}>
              <Text style={[styles.actionTitle, { color: COLORS.dangerDark }]}>Sign Out</Text>
              <Text style={styles.actionSub}>Log out from WorkPulse HRMS</Text>
            </View>
            <ChevronRight size={18} color={COLORS.danger} />
          </TouchableOpacity>
        </Card>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, SHADOWS.lg]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditOpen(false)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <AppInput label="Full Name" value={name} onChangeText={setName} icon={UserIcon} required />
              <AppInput
                label="Phone Number"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                icon={Phone}
                required
              />
              <AppInput
                label="Address"
                value={address}
                onChangeText={setAddress}
                placeholder="City, State"
                icon={MapPin}
                multiline
                numberOfLines={2}
              />
              <Text style={styles.noteText}>
                Email, Employee ID, Department, and Designation are managed by HR Admin.
              </Text>
              <AppButton title="Save Changes" onPress={handleSaveProfile} loading={savingProfile} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={pwdOpen} transparent animationType="slide" onRequestClose={() => setPwdOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, SHADOWS.lg]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setPwdOpen(false)}>
                <X size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <AppInput
              label="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Enter current password"
              icon={Lock}
              secureTextEntry
              autoCapitalize="none"
              required
            />
            <AppInput
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Minimum 6 characters"
              icon={Lock}
              secureTextEntry
              autoCapitalize="none"
              required
            />
            <AppInput
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter new password"
              icon={Lock}
              secureTextEntry
              autoCapitalize="none"
              required
            />
            <AppButton title="Update Password" onPress={handleChangePassword} loading={savingPwd} />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmModal
        visible={logoutOpen}
        title="Sign Out"
        message="Are you sure you want to log out of your WorkPulse HRMS account?"
        confirmText="Sign Out"
        variant="danger"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={async () => {
          setLogoutOpen(false);
          await logout();
          toast.info('You have been signed out.');
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 32 },
  headerEditBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    alignItems: 'center',
    paddingVertical: 22,
    marginBottom: 8,
  },
  avatarRing: {
    padding: 3.5,
    borderRadius: 44,
    marginBottom: 12,
  },
  userName: {
    fontSize: FONT_SIZES.xl + 1,
    fontWeight: '800',
    color: COLORS.text,
  },
  userDesignation: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 3,
    fontWeight: '500',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  idPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.indigoSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  idText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.indigo,
  },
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
  infoCard: { paddingVertical: 8 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { flex: 1 },
  infoLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: FONT_SIZES.base,
    color: COLORS.text,
    fontWeight: '600',
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  balanceGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  balanceTile: {
    flex: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  balanceNum: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
  },
  balanceLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBody: { flex: 1 },
  actionTitle: {
    fontSize: FONT_SIZES.base,
    fontWeight: '700',
    color: COLORS.text,
  },
  actionSub: {
    fontSize: FONT_SIZES.xs + 0.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xxl,
    borderTopRightRadius: RADIUS.xxl,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
  },
  noteText: {
    fontSize: FONT_SIZES.xs + 0.5,
    color: COLORS.textMuted,
    marginBottom: 16,
    lineHeight: 17,
  },
});

export default ProfileView;
