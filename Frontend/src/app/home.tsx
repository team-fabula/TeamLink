import { Redirect, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { logout } from '@/api/auth';
import { Button } from '@/components/Button';
import { useSession } from '@/features/auth/useSession';
import { colors, fontSize, spacing } from '@/theme';

// Stub so a successful sign in has somewhere to land. The real home page replaces it.
export default function Home() {
  const router = useRouter();
  const session = useSession();

  async function signOut() {
    // logout() forgets the token locally even if the server call fails.
    await logout().catch(() => {});
    router.replace('/login');
  }

  if (session === 'checking') return null;
  if (session === 'signedOut') return <Redirect href="/login" />;

  return (
    <View style={styles.page}>
      <Text style={styles.title}>You are signed in.</Text>
      <Text style={styles.muted}>The real home page is coming soon.</Text>
      <View style={styles.button}>
        <Button title="Sign out" onPress={signOut} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  title: { color: colors.text, fontSize: fontSize.lg, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: fontSize.md },
  button: { width: 200, marginTop: spacing.md },
});
