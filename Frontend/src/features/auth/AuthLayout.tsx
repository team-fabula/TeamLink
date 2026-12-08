import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '@/theme';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  // The line under the form that leads to the other auth page.
  footer: { question: string; linkText: string; href: Href };
}

// Shared by login and register: brand panel beside the form, or above it on narrow screens.
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  const wide = useWindowDimensions().width >= 800;

  return (
    <View style={[styles.page, wide && styles.row]}>
      <View style={[styles.brand, wide ? styles.brandWide : styles.brandNarrow]}>
        <View style={[styles.circle, styles.circleLarge]} />
        <View style={[styles.circle, styles.circleSmall]} />
        <Text style={styles.logo}>
          Team<Text style={styles.logoAccent}>Link</Text>
        </Text>
        {wide ? <Text style={styles.slogan}>Where your team stays in sync.</Text> : null}
      </View>

      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.formArea}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.form}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <Text style={styles.muted}>{subtitle}</Text>
          </View>
          {children}
          <Text style={[styles.muted, styles.footer]}>
            {footer.question}{' '}
            <Link href={footer.href} style={styles.link}>
              {footer.linkText}
            </Link>
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row' },
  // Clips the circles to the panel.
  brand: { overflow: 'hidden', justifyContent: 'center', backgroundColor: colors.brand },
  brandWide: { flex: 1, gap: spacing.md, padding: spacing.xl * 2 },
  brandNarrow: { padding: spacing.lg },
  circle: { position: 'absolute', borderRadius: radius.pill },
  circleLarge: {
    width: 420,
    height: 420,
    right: -140,
    bottom: -160,
    backgroundColor: colors.brandShape,
  },
  circleSmall: { width: 140, height: 140, right: -30, top: -50, backgroundColor: colors.accent },
  logo: { color: colors.onDark, fontSize: fontSize.lg, fontWeight: '800' },
  logoAccent: { color: colors.highlight },
  slogan: {
    maxWidth: 420,
    color: colors.onDark,
    fontSize: fontSize.xl,
    fontWeight: '700',
  },
  formArea: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  form: { width: '100%', maxWidth: 380, gap: spacing.md },
  header: { gap: spacing.xs, marginBottom: spacing.sm },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
  footer: { textAlign: 'center', marginTop: spacing.sm },
  link: { color: colors.link, fontWeight: '700' },
});
