import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, shadow, spacing } from '@/theme';

export type AuthMode = 'login' | 'register';

interface AuthLayoutProps {
  mode: AuthMode; // which tab is selected
  title: string;
  subtitle: string;
  children: ReactNode;
}

const TABS: { mode: AuthMode; label: string; href: Href }[] = [
  { mode: 'login', label: 'Sign in', href: '/login' },
  { mode: 'register', label: 'Create account', href: '/register' },
];

// Shared by login and register: one centered card with a switch between the two.
export function AuthLayout({ mode, title, subtitle, children }: AuthLayoutProps) {
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.logo}>
        Team<Text style={styles.logoAccent}>Link</Text>
      </Text>

      <View style={styles.card}>
        <View style={styles.tabs}>
          {TABS.map((tab) => {
            const active = tab.mode === mode;
            return (
              // replace: switching tabs should not fill the browser's back history.
              <Link key={tab.mode} href={tab.href} replace asChild>
                <Pressable
                  accessibilityRole="link"
                  accessibilityState={{ selected: active }}
                  // Flattened: Link asChild hands this style to the DOM, which cannot take an array.
                  style={StyleSheet.flatten([styles.tab, active && styles.tabActive])}
                >
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                    {tab.label}
                  </Text>
                </Pressable>
              </Link>
            );
          })}
        </View>

        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.muted}>{subtitle}</Text>
        </View>

        {children}
      </View>
    </ScrollView>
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
  // Two equal buttons sitting in a grooved track; the selected one looks raised.
  tabs: {
    flexDirection: 'row',
    padding: spacing.xs,
    borderRadius: radius.sm + spacing.xs,
    backgroundColor: colors.track,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + spacing.xs,
    borderRadius: radius.sm,
  },
  tabActive: { backgroundColor: colors.tabActive, boxShadow: shadow.raised },
  tabLabel: { color: colors.textMuted, fontSize: fontSize.md, fontWeight: '600' },
  tabLabelActive: { color: colors.text },
  header: { gap: spacing.xs, marginTop: spacing.sm, marginBottom: spacing.xs },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
});
