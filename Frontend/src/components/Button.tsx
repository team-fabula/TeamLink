import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean; // shows a spinner and blocks a second press while a request runs
  disabled?: boolean;
}

export function Button({ title, onPress, loading = false, disabled = false }: ButtonProps) {
  const [hovered, setHovered] = useState(false); // only ever true with a mouse

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: loading || disabled, busy: loading }}
      disabled={loading || disabled}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.button,
        hovered && styles.hovered,
        pressed && styles.pressed,
        (loading || disabled) && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onAccent} />
      ) : (
        <Text style={styles.title}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48, // comfortable touch target for mobile later
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
  },
  hovered: { backgroundColor: colors.accentHover },
  pressed: { backgroundColor: colors.accentPressed },
  dimmed: { opacity: 0.7 },
  title: { color: colors.onAccent, fontSize: fontSize.md, fontWeight: '600' },
});
