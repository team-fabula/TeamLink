import { Text } from 'react-native';

import { AuthLayout } from '@/features/auth/AuthLayout';
import { colors } from '@/theme';

// Placeholder so the switch works. The real form comes later.
export default function Register() {
  return (
    <AuthLayout mode="register" title="Create your account" subtitle="Join your team on TeamLink.">
      <Text style={{ color: colors.textMuted }}>The sign up form is coming soon.</Text>
    </AuthLayout>
  );
}
