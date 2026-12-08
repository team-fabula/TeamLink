import { StyleSheet, Text } from 'react-native';

import { colors, fontSize } from '@/theme';

// An error about the whole form (wrong password, server unreachable), not one field.
export function FormError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <Text accessibilityRole="alert" style={styles.text}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.error, fontSize: fontSize.sm, textAlign: 'center' },
});
