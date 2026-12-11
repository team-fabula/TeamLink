import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
}

// A labelled input with its error message right under it.
export function TextField({ label, error, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        {...inputProps}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        // Order matters: an error keeps its red border even while the input is focused.
        style={[styles.input, focused && styles.focused, !!error && styles.invalid]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { color: colors.textMuted, fontSize: fontSize.sm, fontWeight: '600' },
  input: {
    backgroundColor: colors.input,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.sm,
    color: colors.text,
    fontSize: fontSize.md,
    padding: spacing.sm + spacing.xs,
    // The border shows focus, so hide the browser's own outline on web.
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  focused: { borderColor: colors.focus },
  invalid: { borderColor: colors.error },
  error: { color: colors.error, fontSize: fontSize.sm },
});
