import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { COLORS, FONT_SIZES, RADIUS } from '../../constants/theme';

const AppInput = ({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  icon: Icon = null,
  secureTextEntry = false,
  multiline = false,
  numberOfLines = 1,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  editable = true,
  containerStyle,
  inputStyle,
  rightElement = null,
  required = false,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      )}
      <View
        style={[
          styles.inputRow,
          focused && styles.focused,
          error && styles.errorBorder,
          !editable && styles.disabled,
          multiline && { alignItems: 'flex-start', paddingVertical: 10 },
        ]}
      >
        {Icon && (
          <View style={[styles.iconWrap, multiline && { marginTop: 2 }]}>
            <Icon size={18} color={error ? COLORS.danger : focused ? COLORS.primary : COLORS.textMuted} />
          </View>
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={secureTextEntry && !showPassword}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            multiline && { minHeight: numberOfLines * 22, textAlignVertical: 'top' },
            inputStyle,
          ]}
          {...rest}
        />
        {secureTextEntry && (
          <TouchableOpacity
            onPress={() => setShowPassword((prev) => !prev)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            {showPassword ? (
              <EyeOff size={18} color={COLORS.textMuted} />
            ) : (
              <Eye size={18} color={COLORS.textMuted} />
            )}
          </TouchableOpacity>
        )}
        {rightElement}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 14,
  },
  label: {
    fontSize: FONT_SIZES.sm + 0.5,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  required: {
    color: COLORS.danger,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    minHeight: 48,
    gap: 10,
  },
  focused: {
    borderColor: COLORS.primary,
    backgroundColor: '#FAFCFF',
  },
  errorBorder: {
    borderColor: COLORS.danger,
  },
  disabled: {
    backgroundColor: COLORS.surfaceAlt,
  },
  iconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: FONT_SIZES.base,
    color: COLORS.text,
    paddingVertical: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: FONT_SIZES.xs + 0.5,
    marginTop: 4,
    fontWeight: '500',
  },
});

export default AppInput;
