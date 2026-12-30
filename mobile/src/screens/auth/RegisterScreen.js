import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { User, Mail, Phone, Briefcase, Building2, Lock, CheckCircle2 } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AppButton, AppInput, Card, ScreenHeader, SelectField } from '../../components/common';
import { DEPARTMENTS } from '../../constants/options';
import { COLORS, FONT_SIZES, RADIUS } from '../../constants/theme';
import { validateRegisterForm } from '../../utils/validators';

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    designation: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submittedUser, setSubmittedUser] = useState(null);

  const setField = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleSubmit = async () => {
    const validation = validateRegisterForm(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    const result = await register(form);
    setLoading(false);

    if (result.success) {
      setSubmittedUser(result.user);
      toast.success('Registration submitted for admin approval!');
    } else {
      toast.error(result.message);
    }
  };

  if (submittedUser) {
    return (
      <View style={styles.root}>
        <StatusBar style="light" />
        <ScreenHeader title="Registration Complete" variant="gradient" showBack onBack={() => navigation.navigate('Login')} />
        <View style={styles.successWrap}>
          <Card style={styles.successCard}>
            <View style={styles.successIcon}>
              <CheckCircle2 size={46} color={COLORS.success} />
            </View>
            <Text style={styles.successTitle}>Account Pending Approval</Text>
            <Text style={styles.successMsg}>
              Thank you, <Text style={{ fontWeight: '800' }}>{submittedUser.name}</Text>. Your employee
              registration has been created and sent to HR Admin for review.
            </Text>
            <View style={styles.idBox}>
              <Text style={styles.idBoxLabel}>Auto-Generated Employee ID</Text>
              <Text style={styles.idBoxValue}>{submittedUser.employeeId}</Text>
            </View>
            <Text style={styles.successHint}>
              Once approved by your administrator, you can log in using {submittedUser.email}.
            </Text>
            <AppButton title="Back to Sign In" onPress={() => navigation.navigate('Login')} size="lg" />
          </Card>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Employee Registration"
        subtitle="Employee ID is auto-generated"
        variant="gradient"
        showBack
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerText}>
              New registrations start with <Text style={{ fontWeight: '800' }}>Pending</Text> status until approved by an HR Administrator.
            </Text>
          </View>

          <Card style={styles.formCard}>
            <AppInput
              label="Full Name"
              value={form.name}
              onChangeText={(v) => setField('name', v)}
              placeholder="e.g. Rahul Sharma"
              icon={User}
              error={errors.name}
              required
            />

            <AppInput
              label="Email Address"
              value={form.email}
              onChangeText={(v) => setField('email', v)}
              placeholder="rahul@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
              icon={Mail}
              error={errors.email}
              required
            />

            <AppInput
              label="Phone Number"
              value={form.phone}
              onChangeText={(v) => setField('phone', v)}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              icon={Phone}
              error={errors.phone}
              required
            />

            <SelectField
              label="Department"
              value={form.department}
              options={DEPARTMENTS}
              onSelect={(v) => setField('department', v)}
              placeholder="Select department"
              icon={Building2}
              error={errors.department}
              required
            />

            <AppInput
              label="Designation"
              value={form.designation}
              onChangeText={(v) => setField('designation', v)}
              placeholder="e.g. Software Engineer"
              icon={Briefcase}
              error={errors.designation}
              required
            />

            <AppInput
              label="Password"
              value={form.password}
              onChangeText={(v) => setField('password', v)}
              placeholder="Minimum 6 characters"
              autoCapitalize="none"
              secureTextEntry
              icon={Lock}
              error={errors.password}
              required
            />

            <AppInput
              label="Confirm Password"
              value={form.confirmPassword}
              onChangeText={(v) => setField('confirmPassword', v)}
              placeholder="Re-enter your password"
              autoCapitalize="none"
              secureTextEntry
              icon={Lock}
              error={errors.confirmPassword}
              required
            />

            <AppButton title="Submit Registration" onPress={handleSubmit} loading={loading} size="lg" style={{ marginTop: 6 }} />

            <View style={styles.loginRow}>
              <Text style={styles.loginHint}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 32 },
  infoBanner: {
    backgroundColor: COLORS.indigoSoft,
    borderColor: '#C7D2FE',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 14,
  },
  infoBannerText: {
    color: COLORS.navy,
    fontSize: FONT_SIZES.sm,
    lineHeight: 19,
  },
  formCard: { padding: 18 },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  loginHint: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
  },
  loginLink: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
  },
  successWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  successCard: {
    alignItems: 'center',
    padding: 26,
  },
  successIcon: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: {
    fontSize: FONT_SIZES.xl + 2,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
    textAlign: 'center',
  },
  successMsg: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 18,
  },
  idBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 22,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  idBoxLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  idBoxValue: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
    letterSpacing: 1,
  },
  successHint: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: 22,
  },
});

export default RegisterScreen;
