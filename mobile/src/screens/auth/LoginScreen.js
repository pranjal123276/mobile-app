import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mail, Lock, Server, Shield, UserCheck, X, ArrowRight, RotateCcw } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiBaseUrl, resetApiBaseUrl, setApiBaseUrl } from '../../services/api';
import { authService } from '../../services/authService';
import { AppButton, AppInput, BrandLogo, Card } from '../../components/common';
import { COLORS, FONT_SIZES, GRADIENTS, RADIUS, SHADOWS } from '../../constants/theme';
import { validateLoginForm } from '../../utils/validators';
import { getApiErrorMessage } from '../../utils/formatters';

const LoginScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { login, setApiUrlState } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  // Server Config Modal
  const [serverModal, setServerModal] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());
  const [testingConn, setTestingConn] = useState(false);

  const handleLogin = async () => {
    setFormError('');
    const validation = validateLoginForm({ email, password });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      toast.success(result.message || 'Logged in successfully!');
    } else {
      setFormError(result.message);
      toast.error(result.message);
    }
  };

  const handleSaveServerUrl = async () => {
    if (!serverUrl.trim().startsWith('http')) {
      toast.error('URL must start with http:// or https://');
      return;
    }
    const saved = await setApiBaseUrl(serverUrl);
    setApiUrlState(saved);
    setServerUrl(saved);
    toast.success(`Server URL updated to ${saved}`);
    setServerModal(false);
  };

  const handleTestConnection = async () => {
    if (!serverUrl.trim().startsWith('http')) {
      toast.error('URL must start with http:// or https://');
      return;
    }
    setTestingConn(true);
    try {
      const saved = await setApiBaseUrl(serverUrl);
      setApiUrlState(saved);
      const res = await authService.healthCheck();
      toast.success(res?.message || 'Connected to backend API!');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not connect to backend server.'));
    } finally {
      setTestingConn(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrors({});
    setFormError('');
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <LinearGradient
            colors={GRADIENTS.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 20 }]}
          >
            <TouchableOpacity
              onPress={() => {
                setServerUrl(getApiBaseUrl());
                setServerModal(true);
              }}
              style={[styles.serverBtn, { top: Math.max(insets.top, 14) + 10 }]}
            >
              <Server size={18} color={COLORS.white} />
            </TouchableOpacity>
            <BrandLogo size={68} showLabel light />
            <Text style={styles.headerSub}>Sign in to access your workspace</Text>
          </LinearGradient>

          <View style={styles.body}>
            <Card style={styles.formCard}>
              <Text style={styles.cardTitle}>Welcome Back</Text>
              <Text style={styles.cardSub}>Enter your credentials to continue</Text>

              {formError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorBoxText}>{formError}</Text>
                </View>
              ) : null}

              <AppInput
                label="Work Email"
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  setErrors((p) => ({ ...p, email: '' }));
                }}
                placeholder="name@company.com"
                keyboardType="email-address"
                autoCapitalize="none"
                icon={Mail}
                error={errors.email}
                required
              />

              <AppInput
                label="Password"
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  setErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="Enter your password"
                autoCapitalize="none"
                secureTextEntry
                icon={Lock}
                error={errors.password}
                required
              />

              <TouchableOpacity
                onPress={() => navigation.navigate('ForgotPassword')}
                style={styles.forgotWrap}
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>

              <AppButton
                title="Sign In"
                onPress={handleLogin}
                loading={loading}
                icon={ArrowRight}
                iconPosition="right"
                size="lg"
              />

              <View style={styles.registerRow}>
                <Text style={styles.registerHint}>New employee? </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Register')}>
                  <Text style={styles.registerLink}>Create Account</Text>
                </TouchableOpacity>
              </View>
            </Card>

            {/* Quick Dev Demo Credentials */}
            <Card style={styles.demoCard}>
              <Text style={styles.demoTitle}>Development Demo Credentials</Text>
              <Text style={styles.demoNote}>Tap to autofill (change before production)</Text>
              <View style={styles.demoRow}>
                <TouchableOpacity
                  style={styles.demoChip}
                  onPress={() => fillDemo('admin@hrms.com', 'Admin@123')}
                >
                  <Shield size={16} color={COLORS.indigo} />
                  <View>
                    <Text style={styles.demoChipTitle}>Admin</Text>
                    <Text style={styles.demoChipSub}>admin@hrms.com</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.demoChip}
                  onPress={() => fillDemo('aarav.patel@hrms.com', 'Password@123')}
                >
                  <UserCheck size={16} color={COLORS.primary} />
                  <View>
                    <Text style={styles.demoChipTitle}>Employee</Text>
                    <Text style={styles.demoChipSub}>aarav.patel@hrms.com</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Server Config Modal */}
      <Modal visible={serverModal} transparent animationType="fade" onRequestClose={() => setServerModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, SHADOWS.lg]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Backend Server URL</Text>
              <TouchableOpacity onPress={() => setServerModal(false)}>
                <X size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>
              Configure the Node.js API base URL:{'\n'}
              • Android Emulator: http://10.0.2.2:5000/api{'\n'}
              • iOS Simulator / Web: http://localhost:5000/api{'\n'}
              • Physical Phone: http://YOUR_PC_IP:5000/api
            </Text>
            <AppInput
              label="API Base URL"
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="http://192.168.1.5:5000/api"
              autoCapitalize="none"
              icon={Server}
            />
            <View style={styles.modalActions}>
              <AppButton
                title="Test"
                variant="secondary"
                size="sm"
                loading={testingConn}
                onPress={handleTestConnection}
                style={{ flex: 1 }}
              />
              <AppButton
                title="Save"
                size="sm"
                onPress={handleSaveServerUrl}
                style={{ flex: 1 }}
              />
            </View>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={async () => {
                const def = await resetApiBaseUrl();
                setServerUrl(def);
                setApiUrlState(def);
                toast.info(`Reset to default: ${def}`);
              }}
            >
              <RotateCcw size={14} color={COLORS.textSecondary} />
              <Text style={styles.resetText}>Reset to Platform Default</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingBottom: 56,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  serverBtn: {
    position: 'absolute',
    right: 18,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: FONT_SIZES.md,
    marginTop: 10,
    fontWeight: '500',
  },
  body: {
    paddingHorizontal: 18,
    marginTop: -32,
    paddingBottom: 28,
  },
  formCard: {
    padding: 20,
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: FONT_SIZES.xxl - 2,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 18,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: 11,
    borderRadius: RADIUS.md,
    marginBottom: 14,
  },
  errorBoxText: {
    color: COLORS.dangerDark,
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '600',
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginBottom: 18,
    marginTop: -4,
  },
  forgotText: {
    color: COLORS.primary,
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '700',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  registerHint: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
  },
  registerLink: {
    color: COLORS.indigo,
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
  },
  demoCard: {
    backgroundColor: COLORS.indigoSoft,
    borderColor: '#C7D2FE',
    padding: 14,
  },
  demoTitle: {
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '800',
    color: COLORS.navy,
  },
  demoNote: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  demoChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  demoChipTitle: {
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '700',
    color: COLORS.text,
  },
  demoChipSub: {
    fontSize: 10.5,
    color: COLORS.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalDesc: {
    fontSize: FONT_SIZES.xs + 0.5,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  resetText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});

export default LoginScreen;
