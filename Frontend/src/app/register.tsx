import { Text } from 'react-native';

import { AuthLayout } from '@/features/auth/AuthLayout';
import { colors } from '@/theme';

// Placeholder so the sign up link works. The real form comes later.
export default function Register() {
  return (
    <AuthLayout
      title="Create account"
      subtitle="Join your team on TeamLink."
      footer={{ question: 'Already have an account?', linkText: 'Sign in', href: '/login' }}
    >
      <Text style={{ color: colors.textMuted }}>The sign up form is coming soon.</Text>
    </AuthLayout>
  );
}
