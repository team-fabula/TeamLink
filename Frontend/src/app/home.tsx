import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { logout } from '@/api/auth';
import { Button } from '@/components/Button';
import { useSession } from '@/features/auth/useSession';
import { colors, fontSize, radius, spacing } from '@/theme';

export default function Home() {
  const router = useRouter();
  const session = useSession();
  const { width } = useWindowDimensions();
  const [showThread, setShowThread] = useState(false);
  const isCompact = width < 760;

  async function signOut() {
    // logout() forgets the token locally even if the server call fails.
    await logout().catch(() => {});
    router.replace('/login');
  }

  if (session === 'checking') return null;
  if (session === 'signedOut') return <Redirect href="/login" />;

  return (
    <View style={styles.page}>
      <View style={styles.workspace}>
        <View style={[styles.sidebar, isCompact && !showThread && styles.fullPane, isCompact && showThread && styles.hidden]}>
          <View style={styles.sidebarHeader}>
            <View>
              <Text style={styles.title}>Messages</Text>
              <Text style={styles.muted}>Your conversations</Text>
            </View>
            <View style={styles.signOut}>
              <Button title="Sign out" onPress={signOut} />
            </View>
          </View>
          <View style={styles.emptyList}>
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.muted}>Your chats will show up here.</Text>
          </View>
          {isCompact && (
            <Pressable onPress={() => setShowThread(true)} accessibilityRole="button" style={styles.mobileSwitch}>
              <Text style={styles.backText}>Open conversation view</Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.thread, isCompact && !showThread && styles.hidden, isCompact && showThread && styles.fullPane]}>
          {isCompact && (
            <Pressable onPress={() => setShowThread(false)} accessibilityRole="button" style={styles.back}>
              <Text style={styles.backText}>‹  Conversations</Text>
            </Pressable>
          )}
          <View style={styles.emptyThread}>
            <Text style={styles.threadTitle}>Your messages</Text>
            <Text style={styles.muted}>Choose a conversation to see your messages.</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: spacing.md, backgroundColor: colors.background },
  workspace: {
    flex: 1,
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  sidebar: { width: 320, borderRightWidth: 1, borderRightColor: colors.border },
  sidebarHeader: {
    minHeight: 88,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
  signOut: { width: 100 },
  emptyList: { padding: spacing.lg, gap: spacing.xs },
  emptyTitle: { color: colors.text, fontSize: fontSize.md, fontWeight: '700' },
  thread: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  emptyThread: { alignItems: 'center', gap: spacing.sm },
  threadTitle: { color: colors.text, fontSize: fontSize.xl, fontWeight: '800', textAlign: 'center' },
  back: { position: 'absolute', top: spacing.md, left: spacing.md, padding: spacing.sm },
  backText: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  mobileSwitch: { marginTop: spacing.lg, padding: spacing.sm },
  hidden: { display: 'none' },
  fullPane: { flex: 1, width: '100%', borderRightWidth: 0 },
});
