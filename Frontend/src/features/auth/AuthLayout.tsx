import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, shadow, spacing } from '@/theme';

import { AuthBackground } from './AuthBackground';
import { AuthTabs, type AuthMode } from './AuthTabs';

interface AuthLayoutProps {
  mode: AuthMode; // which tab is selected
  busy?: boolean; // a request is running, so the switch is locked
  title: string;
  subtitle: string;
  children: ReactNode;
}

// Shared by login and register: one centered card with a switch between the two.
export function AuthLayout({ mode, busy = false, title, subtitle, children }: AuthLayoutProps) {
  return (
    <View style={styles.page}>
      <AuthBackground />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>
          Team<Text style={styles.logoAccent}>Link</Text>
        </Text>

        <View style={styles.card}>
          <AuthTabs mode={mode} disabled={busy} />

          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <Text style={styles.muted}>{subtitle}</Text>
          </View>

          {children}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
  },
  logo: { color: colors.text, fontSize: fontSize.xl, fontWeight: '800' },
  logoAccent: { color: colors.focus },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    boxShadow: shadow.card,
  },
  header: { gap: spacing.xs, marginTop: spacing.sm, marginBottom: spacing.xs },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
});
