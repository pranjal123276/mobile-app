import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Mail, KeyRound, Lock } from 'lucide-react-native';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';
import { AppButton, AppInput, Card, ScreenHeader } from '../../components/common';
import { COLORS, FONT_SIZES, RADIUS } from '../../constants/theme';
import { getApiErrorMessage } from '../../utils/formatters';
import { isValidEmail } from '../../utils/validators';

const ForgotPasswordScreen = ({ navigation }) => {
  const toast = useToast();
  const [step, setStep] = useState(1); // 1 = request code, 2 = reset password
  const [email, setEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async () => {
    if (!isValidEmail(email)) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim().toLowerCase());
      toast.success(res?.message || 'Reset code generated!');
      if (res?.data?.devResetCode) {
        setDevCodeHint(res.data.devResetCode);
        setResetCode(res.data.devResetCode);
      }
      setStep(2);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to process request.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!resetCode.trim()) {
      toast.error('Please enter the 6-digit reset code.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email: email.trim().toLowerCase(),
        resetCode: resetCode.trim(),
        newPassword,
      });
      toast.success(res?.message || 'Password reset successfully!');
      navigation.navigate('Login');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Invalid or expired reset code.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScreenHeader
        title="Forgot Password"
        subtitle={step === 1 ? 'Step 1 of 2: Verify email' : 'Step 2 of 2: Set new password'}
        variant="gradient"
        showBack
        onBack={() => (step === 2 ? setStep(1) : navigation.goBack())}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            {step === 1 ? (
              <>
                <Text style={styles.heading}>Reset your password</Text>
                <Text style={styles.desc}>
                  Enter your registered work email address. We'll generate a 6-digit password reset code valid for 15 minutes.
                </Text>
                <AppInput
                  label="Work Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@company.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  icon={Mail}
                  required
                />
                <AppButton title="Send Reset Code" onPress={handleRequestCode} loading={loading} size="lg" />
              </>
            ) : (
              <>
                <Text style={styles.heading}>Enter Reset Code</Text>
                <Text style={styles.desc}>Enter the 6-digit code and choose a strong new password.</Text>

                {devCodeHint ? (
                  <View style={styles.devBox}>
                    <Text style={styles.devText}>
                      DEV MODE RESET CODE: <Text style={{ fontWeight: '900' }}>{devCodeHint}</Text>
                    </Text>
                    <Text style={styles.devSub}>
                      (Configure SMTP/SendGrid in production to email this code.)
                    </Text>
                  </View>
                ) : null}

                <AppInput
                  label="6-Digit Reset Code"
                  value={resetCode}
                  onChangeText={setResetCode}
                  placeholder="123456"
                  keyboardType="number-pad"
                  icon={KeyRound}
                  required
                />
                <AppInput
                  label="New Password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Minimum 6 characters"
                  secureTextEntry
                  autoCapitalize="none"
                  icon={Lock}
                  required
                />
                <AppInput
                  label="Confirm New Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter new password"
                  secureTextEntry
                  autoCapitalize="none"
                  icon={Lock}
                  required
                />
                <AppButton title="Reset Password" onPress={handleResetPassword} loading={loading} size="lg" />
              </>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 18 },
  card: { padding: 20 },
  heading: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  desc: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginBottom: 18,
  },
  devBox: {
    backgroundColor: COLORS.warningSoft,
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 16,
  },
  devText: {
    color: COLORS.warningDark,
    fontSize: FONT_SIZES.sm + 0.5,
  },
  devSub: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.xs,
    marginTop: 3,
  },
});

export default ForgotPasswordScreen;
